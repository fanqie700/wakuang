import { mine, minerals } from "../data/mine";
import { aim, preview, type Action, type Round } from "../core/round";
import { box, type Pen } from "./pixels";

const gold = "#ffcb50",
  white = "#f6f7ef",
  mint = "#68f7cf",
  pale = "#a5bbd5",
  ink = "#0b1528";
export function label(
  c: Pen,
  x: number,
  y: number,
  text: string,
  size: number,
  color = white,
  align: CanvasTextAlign = "center",
) {
  c.fillStyle = color;
  c.font =
    "bold " + size + 'px "Noto Sans CJK SC","Microsoft YaHei",sans-serif';
  c.textAlign = align;
  c.textBaseline = "middle";
  c.fillText(text, x, y);
}
function plate(
  c: Pen,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  shadow: string,
) {
  box(c, x + 4, y + 4, w - 8, h, shadow);
  box(c, x, y + 4, w, h - 4, shadow);
  box(c, x + 4, y, w - 8, h, fill);
  box(c, x, y + 4, w, h - 8, fill);
}
function bolt(c: Pen, x: number, y: number) {
  for (let i = 0; i < 5; i++) {
    box(c, x + 6 - i, y + i * 2, 7, 2, gold);
    box(c, x + 7 - i, y + 10 + i * 2, 6 - i, 2, gold);
  }
  box(c, x + 1, y + 8, 13, 3, gold);
}
function header(c: Pen, s: Round) {
  box(c, 0, 0, 360, 80, ink);
  plate(c, 16, 12, 43, 25, gold, "#b26525");
  label(c, 38, 24, "1A", 16, ink);
  label(c, 70, 24, "旧月台", 19, white, "left");
  label(c, 213, 25, "余钩", 14, pale, "left");
  label(c, 272, 24, String(s.hooks), 23, gold);
  plate(c, 304, 12, 40, 48, "#263957", "#151e37");
  for (const x of [316, 327]) box(c, x, 27, 5, 18, white);
  bolt(c, 16, 47);
  label(c, 40, 56, String(s.energy), 20, mint, "left");
  label(c, 72, 57, "/ " + mine.target, 15, pale, "left");
  box(c, 117, 50, 169, 14, "#344a69");
  box(c, 119, 52, 165, 10, "#060d1a");
  const progress = Math.min(1, s.energy / mine.target);
  box(c, 119, 52, Math.round(165 * progress), 10, mint);
  for (let i = 1; i < 10; i++) box(c, 119 + 16.5 * i, 52, 2, 10, ink);
}
function controls(c: Pen, s: Round) {
  box(c, 0, 510, 360, 130, ink);
  box(c, 0, 510, 360, 3, "#405472");
  const p = preview(s);
  const h = s.hook;
  const target =
    h.phase === "swing"
      ? aim(s).ore
      : h.phase === "extend"
        ? h.flight.ore
        : h.phase === "snap"
          ? h.cargo
          : undefined;
  const direct =
    p?.direct.value ?? (target ? minerals[target.kind].value : undefined);
  label(c, 26, 536, "自动运回", 15, pale, "left");
  label(c, 130, 536, direct === undefined ? "—" : "+" + direct, 20, gold);
  box(c, 179, 527, 2, 18, "#334564");
  label(c, 205, 536, "震采收益", 15, pale, "left");
  label(c, 310, 536, p ? "+" + p.shock.value : "—", 20, mint);
  const active = p || h.phase === "swing";
  const color = p ? mint : active ? gold : "#293e59";
  plate(
    c,
    16,
    559,
    328,
    60,
    color,
    p ? "#228975" : active ? "#b45a24" : "#15283f",
  );
  if (active) {
    box(c, 22, 559, 316, 3, "#ffffff83");
    for (let i = 0; i < 3; i++) {
      for (const x of [36, 312]) {
        box(c, x + 4 * i, 581 + i * 4, 20 - i * 8, 4, ink + "55");
      }
    }
  }
  const caption = p
    ? "震采  +" + p.shock.value
    : h.phase === "swing"
      ? "点击出钩"
      : h.phase === "empty"
        ? "收索中…"
        : target
          ? "回程再点可震采"
          : "出钩中…";
  label(c, 180, 588, caption, 22, active ? ink : pale);
}
function dialog(c: Pen, s: Round) {
  const paused = s.status === "paused",
    won = s.status === "won";
  box(c, 0, 0, 360, 640, "#03091ad9");
  plate(c, 36, 187, 288, 266, "#162744", "#060d1e");
  box(c, 42, 187, 276, 4, won ? mint : gold);
  label(c, 180, 225, "1A   /   旧月台", 15, pale);
  label(
    c,
    180,
    268,
    paused ? "已暂停" : won ? "月台已点亮" : "电量不足",
    28,
    won ? mint : gold,
  );
  label(
    c,
    180,
    310,
    s.energy +
      " / " +
      mine.target +
      " 电   ·   " +
      (s.status === "lost"
        ? "还差 " + (mine.target - s.energy) + " 电"
        : "剩余 " + s.hooks + " 钩"),
    16,
  );
  plate(c, 60, 342, 240, 56, gold, "#af5b25");
  label(c, 180, 369, paused ? "继续游戏" : "重新开始", 19, ink);
  if (paused) label(c, 180, 425, "重新开始", 15, white);
}
export function hud(c: Pen, s: Round) {
  header(c, s);
  controls(c, s);
  if (s.status !== "playing") dialog(c, s);
}

// 只分发一个动作。信息栏和弹窗背景不允许点击穿透。
export function pointerAction(
  s: Round,
  x: number,
  y: number,
): Action | undefined {
  if (x < 0 || x >= 360 || y < 0 || y >= 640) return;
  if (s.status !== "playing") {
    if (x >= 60 && x <= 300 && y >= 342 && y <= 402)
      return s.status === "paused" ? "resume" : "restart";
    if (s.status === "paused" && x >= 100 && x <= 260 && y >= 405 && y <= 451)
      return "restart";
    return;
  }
  if (y < mine.top) return x >= 296 ? "pause" : undefined;
  if (
    y < mine.top + mine.height ||
    (x >= 16 && x <= 344 && y >= 559 && y <= 623)
  )
    return "press";
}
