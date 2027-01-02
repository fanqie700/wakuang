import type { Lesson } from "../core/lesson";
import { mine, minerals, type Ore, type Point } from "../data/mine";
import { aim, preview, type Round } from "../core/round";
import { position, swingAngle } from "../core/hook";
import { box, claw, glow, ore, type Pen } from "./pixels";
import { hud } from "./hud";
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

type Tag = Point & { w: number };
const tagCache = new WeakMap<readonly Ore[], Map<number, Tag>>();
// 标签优先放下方。密集矿群按矿心和已排标签避让，列表未变化时复用结果。
export function priceTags(ores: readonly Ore[]) {
  const cached = tagCache.get(ores);
  if (cached) return cached;
  const tags = new Map<number, Tag>();
  for (const o of ores) {
    const w = o.kind === "R" ? 50 : 28;
    const offsets = [
      [0, 29],
      [0, -29],
      [w / 2 + 21, 0],
      [-w / 2 - 21, 0],
      [23, 28],
      [-23, 28],
      [23, -28],
      [-23, -28],
    ];
    const options = offsets.map(([dx, dy]) => ({
      x: o.x + dx,
      y: o.y + dy,
      w,
    }));
    const free = options.find(
      ({ x, y }) =>
        x > w / 2 &&
        x < 360 - w / 2 &&
        y >= 89 &&
        y <= 419 &&
        !ores.some(
          (m) => Math.abs(m.x - x) < w / 2 + 17 && Math.abs(m.y - y) < 26,
        ) &&
        ![...tags.values()].some(
          (t) =>
            Math.abs(t.x - x) < (w + t.w) / 2 + 2 && Math.abs(t.y - y) < 20,
        ),
    );
    tags.set(o.id, free ?? options[0]);
  }
  tagCache.set(ores, tags);
  return tags;
}
export function draw(
  c: Pen,
  cave: HTMLCanvasElement,
  s: Round,
  pulse?: Pulse,
  lesson?: Lesson,
) {
  c.save();
  c.translate(0, mine.top);
  c.beginPath();
  c.rect(0, 0, mine.width, mine.height);
  c.clip();
  c.drawImage(cave, 0, 0);
  if (s.stage === 3) {
    box(c, 179, 32, 2, 392, "#81e9f333");
    label(c, 38, 45, "左灯", 14, "#b9e7ee");
    label(c, 322, 45, "右灯", 14, "#b9e7ee");
  }
  const buffs = [
    s.buffs.gear ? "换挡 +20" : "",
    s.buffs.charged ? "蓄电 +10" : "",
    s.held.includes("U3") && !s.buffs.blasted ? "底火 +16" : "",
  ].filter(Boolean);
  buffs.forEach((text, i) => {
    const x = [44, 316, 107][i];
    box(c, x - 30, 61, 60, 18, "#071329d9");
    label(c, x, 70, text, 12, "#ffd976");
  });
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
    if (shock.echo && h.phase === "haul") {
      c.beginPath();
      c.arc(h.cargo.x, h.cargo.y, shock.echo, 0, Math.PI * 2);
      c.strokeStyle = "#ffb463";
      c.stroke();
    }
    c.setLineDash([]);
  }
  const tags = priceTags(s.ores);
  for (const item of s.ores) {
    const { x, y, kind } = item;
    const lit = selected.some((o) => o.id === item.id);
    if (lit) {
      glow(c, x, y, 40, "#52ffca66");
      frame(c, item, minerals[kind].radius + 6);
    }
    ore(c, x, y, kind);
    const value = minerals[kind].value;
    const tag = tags.get(item.id)!;
    box(c, tag.x - tag.w / 2, tag.y - 8, tag.w, 18, "#070e22db");
    label(
      c,
      tag.x,
      tag.y,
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
  hud(c, s, lesson);
}

// 矿区和控件分层合成。窄屏优先让控件避开系统菜单，空余区域延展洞壁。
export function compose(c: Pen, board: HTMLCanvasElement, v: Layout) {
  const slice = (r: Region, start: number, h: number) =>
    c.drawImage(board, 0, start, 360, h, r.x, r.y, 360 * r.scale, h * r.scale);
  slice(v.field, 80, 430);
  slice(v.header, 0, 80);
  slice(v.controls, 510, 130);
}
