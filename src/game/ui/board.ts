import { mine, minerals, type Point } from "../data/mine";
import { aim, preview, type Round } from "../core/round";
import { position, swingAngle } from "../core/hook";
import { box, claw, glow, ore, type Pen } from "./pixels";
import { hud, dialog } from "./hud";
import { label } from "./text";
import type { Arc } from "../core/reward";
import type { Layout, Region } from "../platform/viewport";

function frame(c: Pen, { x, y }: Point, r: number) {
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      box(c, x + i * r, y + j * r, -i * 8, -j * 2, "#ecfffc");
      box(c, x + i * r, y + j * r, -i * 2, -j * 8, "#ecfffc");
    }
}
function line(c: Pen, to: Point, dashed: boolean) {
  c.beginPath();
  c.moveTo(mine.origin.x, mine.origin.y);
  c.lineTo(to.x, to.y);
  c.strokeStyle = dashed ? "#b2ffe0cc" : "#ffcf60";
  c.lineWidth = dashed ? 2 : 3;
  c.setLineDash(dashed ? [5, 6] : []);
  c.stroke();
  c.setLineDash([]);
}
function lightning(c: Pen, { source, target }: Arc) {
  c.beginPath();
  c.moveTo(source.x, source.y);
  for (let i = 1; i < 8; i++) {
    const k = i / 8,
      offset = i % 2 ? 5 : -5;
    c.lineTo(
      source.x + (target.x - source.x) * k + offset,
      source.y + (target.y - source.y) * k - offset,
    );
  }
  c.lineTo(target.x, target.y);
  c.strokeStyle = "#13d2ff";
  c.lineWidth = 5;
  c.stroke();
  c.strokeStyle = "#f4ffff";
  c.lineWidth = 2;
  c.stroke();
}
export type Pulse = {
  arc?: Arc;
  at: Point;
  value: number;
  age: number;
  radius: number;
};

export function draw(c: Pen, cave: HTMLCanvasElement, s: Round, pulse?: Pulse) {
  c.save();
  c.translate(0, mine.top);
  c.beginPath();
  c.rect(0, 0, mine.width, mine.height);
  c.clip();
  c.drawImage(cave, 0, 0);
  const h = s.hook,
    tip = position(h);
  const flight =
    h.phase === "swing" ? aim(s) : h.phase === "extend" ? h.flight : undefined;
  const shock = preview(s)?.shock;
  const selected = shock?.collected ?? (flight?.ore ? [flight.ore] : []);
  if (flight) line(c, flight.end, true);
  if (shock) {
    const r = shock.radius;
    c.beginPath();
    c.arc(tip.x, tip.y, r, 0, Math.PI * 2);
    c.fillStyle = "#48ffc52a";
    c.fill();
    c.strokeStyle = "#73ffcd";
    c.setLineDash([6, 4]);
    c.lineWidth = 2;
    c.stroke();
    c.setLineDash([]);
  }
  for (const item of s.ores) {
    const { x, y, kind } = item;
    const lit = selected.includes(item);
    if (lit) {
      glow(c, x, y, 40, "#52ffca66");
      frame(c, item, minerals[kind].radius + 6);
    }
    ore(c, x, y, kind);
    const value = minerals[kind].value;
    const w = value ? 28 : 50;
    box(c, x - w / 2, y + 21, w, 18, "#070e22db");
    label(
      c,
      x,
      y + 29,
      value ? String(value) : "废石 0",
      13,
      lit ? "#79ffdb" : "#e7ecff",
    );
  }
  if (shock?.arc) lightning(c, shock.arc);
  if (h.phase === "snap") glow(c, h.cargo.x, h.cargo.y, 42, "#fffbbcca");
  const angle = swingAngle(s.elapsed);
  const rad = (angle * Math.PI) / 180;
  // 待机时已有一段外露绳索，伸出初段保持显示长度，避免瞬间缩回卷轴。
  const end =
    h.phase === "swing" || (h.phase === "extend" && h.distance < 44)
      ? {
          x: mine.origin.x + 44 * Math.sin(rad),
          y: mine.origin.y + 44 * Math.cos(rad),
        }
      : tip;
  line(c, end, false);
  const carrying = h.phase === "haul" || h.phase === "snap";
  if (carrying) {
    const cargoPosition = h.phase === "snap" ? h.cargo : tip;
    ore(c, cargoPosition.x, cargoPosition.y, h.cargo.kind);
  }
  claw(c, end.x, end.y - (carrying ? 9 : 0), carrying ? 0 : angle);
  if (pulse) {
    const { at, age, radius, value } = pulse;
    c.globalAlpha = 1 - age;
    if (pulse.arc) lightning(c, pulse.arc);
    if (radius) {
      c.strokeStyle = "#8affd7";
      c.lineWidth = 4;
      c.beginPath();
      c.arc(at.x, at.y, radius * (0.8 + age), 0, Math.PI * 2);
      c.stroke();
    }
    label(
      c,
      at.x,
      Math.max(54, at.y - 40 * age),
      "+" + value + " 电",
      22,
      "#baffea",
    );
  }
  c.restore();
  hud(c, s);
}

// 矿区和控件分层合成。窄屏优先让控件避开系统菜单，空余区域延展洞壁。
export function compose(
  c: Pen,
  board: HTMLCanvasElement,
  cave: HTMLCanvasElement,
  s: Round,
  v: Layout,
) {
  const { width, height } = c.canvas;
  c.imageSmoothingEnabled = false;
  box(c, 0, 0, width, height, "#0a1327");
  const tile = 128;
  for (let x = 0; x < width; x += tile)
    for (let y = 0; y < height; y += tile) {
      c.drawImage(cave, 0, 116, 64, 64, x, y, tile, tile);
    }
  box(c, 0, 0, width, height, "#040d20aa");
  const slice = (r: Region, start: number, h: number) =>
    c.drawImage(board, 0, start, 360, h, r.x, r.y, 360 * r.scale, h * r.scale);
  if (s.status === "selecting") {
    const { x, y, scale } = v.panel;
    c.drawImage(cave, x, y + 40 * scale, 360 * scale, 430 * scale);
  } else {
    slice(v.field, 80, 430);
    slice(v.header, 0, 80);
    slice(v.controls, 510, 130);
  }
  if (s.status !== "playing") {
    box(
      c,
      0,
      0,
      width,
      height,
      s.status === "selecting" ? "#02091b84" : "#03091ad9",
    );
    c.save();
    c.translate(v.panel.x, v.panel.y);
    c.scale(v.panel.scale, v.panel.scale);
    dialog(c, s);
    c.restore();
  }
}
