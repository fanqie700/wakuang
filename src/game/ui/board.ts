import { mine, minerals, type Point } from "../data/mine";
import { aim, preview, type Round } from "../core/round";
import { position, swingAngle } from "../core/hook";
import { box, claw, glow, ore, type Pen } from "./pixels";
import { hud, label } from "./hud";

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
export type Pulse = { at: Point; value: number; age: number; radius: number };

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
  const selected =
    preview(s)?.shock.collected ?? (flight?.ore ? [flight.ore] : []);
  if (flight) line(c, flight.end, true);
  if (h.phase === "haul") {
    const r = minerals[h.cargo.kind].blast;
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
