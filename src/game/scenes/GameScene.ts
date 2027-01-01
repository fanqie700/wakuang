import Phaser from "phaser";
import { act, start, tick, preview, type Action } from "../core/round";
import { minerals, motion } from "../data/mine";
import { makeCave } from "../ui/cave";
import { draw, type Pulse } from "../ui/board";
import { pointerAction } from "../ui/hud";

export class GameScene extends Phaser.Scene {
  private round = start();
  private accumulator = 0;
  private cave = makeCave();
  private surface!: Phaser.Textures.CanvasTexture;
  private pulse?: Pulse;
  private skipDelta = false;

  create() {
    this.surface = this.textures.createCanvas("board", 360, 640)!;
    this.add.image(0, 0, "board").setOrigin(0);
    this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      if (!pointer.leftButtonDown()) return;
      const action = pointerAction(this.round, pointer.x, pointer.y);
      if (action) this.dispatch(action);
    });
    this.input.keyboard?.on("keydown-SPACE", (e: KeyboardEvent) => {
      if (!e.repeat) this.dispatch("press");
    });
    const pause = () => this.dispatch("pause");
    this.game.events.on(Phaser.Core.Events.HIDDEN, pause);
    this.game.events.on(Phaser.Core.Events.BLUR, pause);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(Phaser.Core.Events.HIDDEN, pause);
      this.game.events.off(Phaser.Core.Events.BLUR, pause);
    });
    this.paint();
  }

  private dispatch(action: Action) {
    const before = this.round;
    this.round = act(before, action);
    if (this.round === before) return;
    if (action === "resume" || action === "restart") {
      this.accumulator = 0;
      this.skipDelta = true;
    }
    if (action === "restart") this.pulse = undefined;
    if (action === "press" && before.hook.phase === "haul") {
      this.pulse = {
        at: before.hook.tip,
        radius: minerals[before.hook.cargo.kind].blast,
        value: preview(before)!.shock.value,
        age: 0,
      };
    }
    this.paint();
  }

  update(_time: number, delta: number) {
    if (this.round.status !== "playing") return;
    // 只累计活动时间。切回前台时丢弃旧帧，防止暂停期间的时间被补算。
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
    draw(this.surface.context, this.cave, this.round, this.pulse);
    this.surface.refresh();
  }
}
