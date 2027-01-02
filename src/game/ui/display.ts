import { type Round } from "../core/round";
import type { Lesson } from "../core/lesson";
import type { Records, Settings } from "../platform/save";
import type { Layout } from "../platform/viewport";
import { compose, draw, type Pulse } from "./board";
import { makeCave } from "./cave";
import { lights, makeHome } from "./home";
import { page, type Page } from "./pages";
import { pausePanel, result } from "./results";
import { selection } from "./selection";
import { box, type Pen } from "./pixels";
import { label } from "./text";
import night from "../../assets/station-night.png";

export type Screen = {
  page: Page;
  round: Round;
  lesson?: Lesson;
  hasSave: boolean;
  settings: Settings;
  records: Records;
  issue: string;
  time: number;
  pressed?: { x: number; y: number };
  pulse?: Pulse;
};
export class Display {
  private board = document.createElement("canvas");
  private cave = makeCave();
  private image = new Image();
  private home?: HTMLCanvasElement;
  private resume = false;
  private background = document.createElement("canvas");
  private mode?: boolean;
  // 窗口尺寸、页面背景类型或素材就绪状态变化时，才重铺边缘。
  private backdrop(c: Pen, game: boolean) {
    const bg = this.background,
      { width, height } = c.canvas;
    if (bg.width !== width || bg.height !== height || this.mode !== game) {
      this.mode = game;
      bg.width = width;
      bg.height = height;
      const p = bg.getContext("2d")!;
      box(p, 0, 0, width, height, "#070d21");
      if (game) {
        p.imageSmoothingEnabled = false;
        for (let x = 0; x < width; x += 128)
          for (let y = 0; y < height; y += 128)
            p.drawImage(this.cave, 0, 116, 64, 64, x, y, 128, 128);
        box(p, 0, 0, width, height, "#040d20aa");
      } else if (this.image.naturalWidth) {
        p.globalAlpha = 0.25;
        const k = Math.max(width / 360, height / 640);
        p.drawImage(
          this.image,
          (width - 360 * k) / 2,
          (height - 640 * k) / 2,
          360 * k,
          640 * k,
        );
      }
    }
    c.drawImage(bg, 0, 0);
  }
  constructor(repaint: () => void) {
    this.board.width = 360;
    this.board.height = 640;
    this.image.onload = () => {
      this.mode = undefined;
      this.home = undefined;
      repaint();
    };
    this.image.src = night;
  }
  paint(c: Pen, v: Layout, state: Screen) {
    const { round: s, page: id, settings, lesson, time } = state;
    const active = id === "game" || id === "practice";
    const { width, height } = c.canvas;
    c.imageSmoothingEnabled = false;
    if (active && s.status !== "selecting") {
      draw(
        this.board.getContext("2d")!,
        this.cave,
        s,
        settings.motion ? state.pulse : undefined,
        lesson,
      );
      this.backdrop(c, true);
      compose(c, this.board, v);
      if (s.status === "playing") return;
      box(c, 0, 0, width, height, "#010719c9");
    } else {
      this.backdrop(c, false);
    }
    c.save();
    c.translate(v.panel.x, v.panel.y);
    c.scale(v.panel.scale, v.panel.scale);
    if (id === "home") {
      if (
        this.image.naturalWidth &&
        (!this.home || this.resume !== state.hasSave)
      ) {
        this.resume = state.hasSave;
        this.home = makeHome(this.image, state.hasSave);
      }
      if (this.home) c.drawImage(this.home, 0, 0);
      if (settings.motion) lights(c, time);
      if (state.issue) label(c, 180, 613, state.issue, 13, "#ffe8af");
    } else if (!active) page(c, id, s, settings, state.records, state.issue);
    else if (s.status === "selecting") selection(c, s);
    else if (s.status === "paused") pausePanel(c, s, !!lesson);
    else result(c, s, settings.motion ? time : 1);
    if (state.pressed) {
      const { x, y } = state.pressed;
      box(c, x - 15, y - 4, 30, 8, "#fff9c6a0");
      box(c, x - 4, y - 15, 8, 30, "#fff9c6a0");
    }
    c.restore();
  }
}
