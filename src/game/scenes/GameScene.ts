import Phaser from "phaser";
import {
  act,
  opening,
  tick,
  preview,
  type Round,
  type Action,
} from "../core/round";
import { practice, lessonPress, lessonTick, type Lesson } from "../core/lesson";
import { motion } from "../data/mine";
import {
  layout,
  logicalPoint,
  readInsets,
  type Layout,
} from "../platform/viewport";
import { Saves } from "../platform/save";
import { pointerAction } from "../ui/hud";
import { Display } from "../ui/display";
import type { Page } from "../ui/pages";
import type { Pulse } from "../ui/board";

export class GameScene extends Phaser.Scene {
  private saves = new Saves();
  private settings = this.saves.settings();
  private records = this.saves.records();
  private saved = this.saves.run();
  private round = opening();
  private screen: Page = "home";
  private lesson?: Lesson;
  private replay = false;
  private accumulator = 0;
  private visualTime = 0;
  private pressed?: { x: number; y: number };
  private surface!: Phaser.Textures.CanvasTexture;
  private display!: Display;
  private view!: Layout;
  private pulse?: Pulse;
  private skipDelta = false;

  create() {
    this.display = new Display(() => this.paint());
    this.surface = this.textures.createCanvas(
      "board",
      this.scale.width,
      this.scale.height,
    )!;
    const image = this.add.image(0, 0, "board").setOrigin(0);
    const resize = () => {
      const { width, height } = this.scale;
      if (!width || !height) return;
      this.view = layout(width, height, readInsets(width, height));
      this.surface.setSize(width, height);
      image.setSizeToFrame();
      this.paint();
    };
    this.scale.on(Phaser.Scale.Events.RESIZE, resize);
    const refresh = () => {
      // 旋转时宿主先更新容器。先读新边界，再让 Phaser 同步画布与输入矩阵。
      this.scale.getParentBounds();
      this.scale.refresh();
    };
    this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      if (!pointer.leftButtonDown()) return;
      const point = logicalPoint(this.view, pointer.x, pointer.y, !this.live());
      if (this.live()) this.tap(point.x, point.y);
      else {
        this.pressed = point;
        this.paint();
      }
    });
    this.input.on("pointerup", (p: Phaser.Input.Pointer) => {
      const down = this.pressed;
      this.pressed = undefined;
      if (!down) return;
      const end = logicalPoint(this.view, p.x, p.y, true);
      if (Math.hypot(end.x - down.x, end.y - down.y) < 20)
        this.tap(down.x, down.y);
      this.paint();
    });
    this.input.on("pointerupoutside", () => {
      this.pressed = undefined;
      this.paint();
    });
    this.input.keyboard?.on("keydown-SPACE", (e: KeyboardEvent) => {
      if (!e.repeat && this.live()) this.dispatch("press");
    });
    const pause = () => {
      this.pressed = undefined;
      if (this.live()) this.dispatch("pause");
    };
    const events = Phaser.Core.Events;
    this.game.events.on(events.HIDDEN, pause);
    this.game.events.on(events.BLUR, pause);
    this.game.events.on(events.VISIBLE, refresh);
    this.game.events.on(events.FOCUS, refresh);
    const observer =
      typeof ResizeObserver === "undefined"
        ? undefined
        : new ResizeObserver(refresh);
    observer?.observe(this.game.canvas.parentElement!);
    window.addEventListener("resize", refresh);
    window.addEventListener("orientationchange", refresh);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(events.HIDDEN, pause);
      this.game.events.off(events.BLUR, pause);
      this.game.events.off(events.VISIBLE, refresh);
      this.game.events.off(events.FOCUS, refresh);
      observer?.disconnect();
      window.removeEventListener("resize", refresh);
      window.removeEventListener("orientationchange", refresh);
      this.scale.off(Phaser.Scale.Events.RESIZE, resize);
    });
    resize();
  }

  private live() {
    return (
      (this.screen === "game" || this.screen === "practice") &&
      this.round.status === "playing"
    );
  }
  private show(page: Page) {
    this.screen = page;
    this.visualTime = 0;
    this.accumulator = 0;
    this.skipDelta = true;
    this.pulse = undefined;
    this.paint();
  }
  private checkpoint() {
    if (this.screen !== "game") return;
    const s = this.round;
    // 恢复途中继续保留可恢复的暂停快照，等钩子落定后再替换。
    if (s.status === "playing" && s.hook.phase !== "swing") return;
    if (s.status === "won" || s.status === "lost") {
      this.records.best = Math.max(
        this.records.best,
        s.stage + Number(s.status === "won"),
      );
      if (s.status === "won" && s.stage === 3)
        this.records.spare = Math.max(this.records.spare, s.hooks);
      this.saves.write("records", this.records);
    }
    this.saved = s;
    this.saves.write("run", s);
  }
  private newRun() {
    const seed = (previous: number) => {
      const next = Math.floor(Math.random() * 4294967296);
      return next === previous ? (next + 1) >>> 0 : next;
    };
    const previous = this.saved?.seeds ?? this.round.seeds;
    this.round = opening({
      mapSeed: seed(previous.mapSeed),
      dealSeed: seed(previous.dealSeed),
      first: !this.records.played,
    });
    this.show("game");
    this.checkpoint();
  }
  private teach(replay: boolean) {
    this.replay = replay;
    this.lesson = "sun";
    this.round = practice("sun");
    this.show("practice");
  }
  private exitLesson() {
    this.settings.taught = true;
    this.saves.write("settings", this.settings);
    this.lesson = undefined;
    if (this.replay || !this.saved) this.show("guide");
    else {
      this.round = this.saved;
      this.show("game");
    }
  }
  private tap(x: number, y: number) {
    if (x < 0 || x >= 360 || y < 0 || y >= 640) return;
    if (this.screen === "home") {
      if (x >= 56 && x <= 304) {
        if (this.saved && y >= 410 && y <= 469) {
          this.round = this.settings.tips
            ? this.saved
            : { ...this.saved, hint: undefined };
          this.show("game");
        } else if (!this.saved && y >= 444 && y <= 503) this.newRun();
        else if (this.saved && x >= 110 && x <= 250 && y >= 473 && y <= 513)
          this.show("reset");
        else if (y >= 521 && y <= 587) {
          const i = Math.floor((x - 56) / 87);
          if ((x - 56) % 87 <= 74)
            this.show((["guide", "book", "settings"] as const)[i]);
        }
      }
      return;
    }
    if (this.screen !== "game" && this.screen !== "practice") {
      if (x <= 65 && y <= 66)
        this.show(this.screen === "map" ? "game" : "home");
      else if (
        this.screen === "guide" &&
        y >= 541 &&
        y <= 599 &&
        x >= 57 &&
        x <= 303
      )
        this.teach(true);
      else if (
        this.screen === "map" &&
        y >= 540 &&
        y <= 598 &&
        x >= 55 &&
        x <= 305
      )
        this.show("game");
      else if (this.screen === "reset" && x >= 48 && x <= 312) {
        if (y >= 312 && y <= 372) this.newRun();
        if (y >= 391 && y <= 447) this.show("home");
      } else if (this.screen === "settings" && x >= 40 && x <= 320) {
        if (y >= 204 && y <= 264) this.settings.motion = !this.settings.motion;
        if (y >= 290 && y <= 350) this.settings.tips = !this.settings.tips;
        this.saves.write("settings", this.settings);
      }
      return;
    }
    if (this.lesson && this.live() && y >= 558 && y <= 619) {
      if (x >= 254) {
        this.exitLesson();
        return;
      }
      this.dispatch("press");
      return;
    }
    const action = pointerAction(this.round, x, y);
    if (action) this.dispatch(action);
  }
  private dispatch(action: Action) {
    const before = this.round;
    if (this.lesson) {
      if (action === "home") {
        this.exitLesson();
        return;
      }
      if (action === "restart") return;
      if (
        action === "press" &&
        before.energy > 0 &&
        before.hook.phase === "swing"
      ) {
        if (this.lesson === "sun") {
          this.lesson = "stone";
          this.round = practice("stone");
          this.show("practice");
        } else this.exitLesson();
        return;
      }
    }
    if (action === "home") {
      if (
        before.status === "lost" ||
        (before.status === "won" && before.stage === 3)
      ) {
        this.saved = undefined;
        this.saves.write("run", null);
      }
      this.show("home");
      return;
    }
    if (action === "map") {
      this.show("map");
      return;
    }
    if (action === "new") {
      this.newRun();
      return;
    }
    if (action === "restart" && before.status === "paused") {
      this.show("reset");
      return;
    }
    this.round =
      this.lesson && action === "press"
        ? lessonPress(before)
        : act(before, action);
    if (this.round === before) return;
    if (action === "confirm") {
      const t = this.round.talent!;
      if (!this.records.selected.includes(t)) this.records.selected.push(t);
      this.records.played = true;
      this.saves.write("records", this.records);
      if (!this.settings.tips) this.round = act(this.round, "skip");
    }
    if (action !== "press") {
      this.checkpoint();
      if (action === "confirm" && !this.settings.taught) {
        this.teach(false);
        return;
      }
      if (
        action === "restart" ||
        action === "next" ||
        action === "resume" ||
        action === "confirm"
      )
        this.show(this.screen);
    }
    if (action === "press" && before.hook.phase === "haul") {
      const { value, arc, radius } = preview(before)!.shock;
      this.pulse = { at: before.hook.tip, radius, value, arc, age: 0 };
    }
    this.paint();
  }
  update(_time: number, delta: number) {
    const lastTime = this.visualTime;
    this.visualTime += Math.min(delta, 250) / 1000;
    if (!this.live()) {
      if (
        this.settings.motion &&
        (this.screen === "home" ||
          (this.screen === "game" &&
            this.round.status === "won" &&
            this.visualTime < 2.5)) &&
        Math.floor(lastTime * 20) !== Math.floor(this.visualTime * 20)
      )
        this.paint();
      return;
    }
    if (this.skipDelta) {
      this.skipDelta = false;
      return;
    }
    this.accumulator += Math.min(delta, 250) / 1000;
    if (this.accumulator < motion.step) return;
    while (this.accumulator >= motion.step && this.live()) {
      const prev = this.round;
      this.round = this.lesson ? lessonTick(prev) : tick(prev);
      if (prev.hook.phase !== "swing" && this.round.hook.phase === "swing") {
        if (prev.hook.phase === "haul")
          this.pulse = {
            at: { x: 180, y: 88 },
            value: this.round.energy - prev.energy,
            radius: 0,
            age: 0,
          };
        this.visualTime = 0;
        this.checkpoint();
      }
      if (this.pulse) {
        this.pulse.age += motion.step / 0.55;
        if (this.pulse.age >= 1) this.pulse = undefined;
      }
      this.accumulator -= motion.step;
    }
    this.paint();
  }
  private paint() {
    if (!this.view) return;
    this.display.paint(this.surface.context, this.view, {
      page: this.screen,
      round: this.round,
      lesson: this.lesson,
      hasSave: !!this.saved,
      settings: this.settings,
      records: this.records,
      issue: this.saves.issue,
      time: this.visualTime,
      pressed: this.pressed,
      pulse: this.pulse,
    });
    this.surface.refresh();
  }
}
