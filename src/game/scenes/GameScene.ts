import Phaser from "phaser";
import { act, opening, tick, preview, type Action } from "../core/round";
import { motion } from "../data/mine";
import {
  layout,
  logicalPoint,
  readInsets,
  type Layout,
} from "../platform/viewport";
import { makeCave } from "../ui/cave";
import { compose, draw, type Pulse } from "../ui/board";
import { pointerAction } from "../ui/hud";

export class GameScene extends Phaser.Scene {
  private round = opening();
  private accumulator = 0;
  private cave = makeCave();
  private surface!: Phaser.Textures.CanvasTexture;
  private board = document.createElement("canvas");
  private view!: Layout;
  private pulse?: Pulse;
  private skipDelta = false;

  create() {
    this.board.width = 360;
    this.board.height = 640;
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
      const { x, y } = logicalPoint(
        this.view,
        pointer.x,
        pointer.y,
        this.round.status !== "playing",
      );
      const action = pointerAction(this.round, x, y);
      if (action) this.dispatch(action);
    });
    this.input.keyboard?.on("keydown-SPACE", (e: KeyboardEvent) => {
      if (!e.repeat) this.dispatch("press");
    });
    const pause = () => this.dispatch("pause");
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

  private dispatch(action: Action) {
    const before = this.round;
    this.round = act(before, action);
    if (this.round === before) return;
    if (action === "resume" || action === "restart" || action === "confirm") {
      this.accumulator = 0;
      this.skipDelta = true;
    }
    if (action === "restart") this.pulse = undefined;
    if (action === "press" && before.hook.phase === "haul") {
      const { value, arc, radius } = preview(before)!.shock;
      this.pulse = { at: before.hook.tip, radius, value, arc, age: 0 };
    }
    this.paint();
  }

  update(_time: number, delta: number) {
    if (this.round.status !== "playing") return;
    // 切回前台后不补算离开时的帧。
    if (this.skipDelta) {
      this.skipDelta = false;
      return;
    }
    this.accumulator += Math.min(delta, 250) / 1000;
    if (this.accumulator < motion.step) return;
    while (this.accumulator >= motion.step && this.round.status === "playing") {
      const prev = this.round;
      this.round = tick(prev);
      if (prev.hook.phase === "haul" && this.round.hook.phase === "swing") {
        this.pulse = {
          at: { x: 180, y: 88 },
          value: this.round.energy - prev.energy,
          radius: 0,
          age: 0,
        };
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
    draw(this.board.getContext("2d")!, this.cave, this.round, this.pulse);
    compose(this.surface.context, this.board, this.cave, this.round, this.view);
    this.surface.refresh();
  }
}
