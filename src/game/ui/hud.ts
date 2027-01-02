import { talents } from "../data/talents";
import { choose } from "./selection";
import { plate, label, button } from "./text";
import { mine, stations } from "../data/mine";
import {
  aim,
  preview,
  direct as delivery,
  type Action,
  type Round,
} from "../core/round";
import { box, type Pen } from "./pixels";
import { waiting, type Lesson } from "../core/lesson";
import type { Reward } from "../core/reward";
const gold = "#ffcb50",
  white = "#f6f7ef",
  mint = "#68f7cf",
  pale = "#a5bbd5",
  ink = "#0b1528";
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
  label(c, 38, 24, s.map, 16, ink);
  label(c, 70, 24, stations[s.stage].name, 19, white, "left");
  if (s.talent) {
    const t = talents[s.talent];
    plate(c, 146, 11, 52, 24, "#243551", "#162035");
    label(
      c,
      172,
      23,
      s.held.length > 1 ? "天赋 " + s.held.length : t.name,
      14,
      t.color,
    );
  }
  label(c, 213, 25, "余钩", 14, pale, "left");
  label(c, 272, 24, String(s.hooks), 23, gold);
  plate(c, 304, 12, 40, 48, "#263957", "#151e37");
  for (const x of [316, 327]) box(c, x, 27, 5, 18, white);
  if (s.stage === 3) {
    [s.left, s.right].forEach((v, i) => {
      const x = 18 + 140 * i;
      label(
        c,
        x,
        56,
        (i ? "右 " : "左 ") + Math.min(40, v) + "/40",
        16,
        v >= 40 ? mint : gold,
        "left",
      );
      if (v > 40) label(c, x + 99, 56, "溢" + (v - 40), 13, pale);
    });
    return;
  }
  bolt(c, 16, 47);
  label(c, 40, 56, String(s.energy), 20, mint, "left");
  label(c, 72, 57, "/ " + stations[s.stage].target, 15, pale, "left");
  box(c, 117, 50, 169, 14, "#344a69");
  box(c, 119, 52, 165, 10, "#060d1a");
  const progress = Math.min(1, s.energy / stations[s.stage].target);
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
  const direct = p?.direct ?? (target ? delivery(s, target) : undefined);
  if (s.stage === 3) {
    function split(r?: Reward) {
      if (!r) return "—";
      const l = Math.min(r.left, Math.max(0, 40 - s.left)),
        right = Math.min(r.right, Math.max(0, 40 - s.right));
      const overflow = r.value - l - right;
      return "左+" + l + " 右+" + right + (overflow ? " 溢" + overflow : "");
    }
    label(c, 90, 522, "自动运回", 12, pale);
    label(c, 270, 522, "震采收益", 12, pale);
    label(c, 90, 544, split(direct), 13, gold);
    label(c, 270, 544, split(p?.shock), 13, mint);
  } else {
    label(c, 26, 536, "自动运回", 15, pale, "left");
    label(c, 130, 536, direct ? "+" + direct.value : "—", 20, gold);
    label(c, 205, 536, "震采收益", 15, pale, "left");
    label(c, 310, 536, p ? "+" + p.shock.value : "—", 20, mint);
  }
  box(c, 179, 527, 2, 18, "#334564");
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
  if (active && !s.hint) {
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
  const hint =
    s.hint === "aim"
      ? "看准方向，点击出钩"
      : s.hint === "haul" && (p || target)
        ? "回程再点一次，震采周围矿物"
        : "";
  if (hint) {
    label(c, 164, 575, caption, 18, active ? ink : pale);
    label(c, 164, 602, hint, 13, active ? ink : pale);
    label(c, 311, 588, "跳过", 13, active ? ink : pale);
  } else label(c, 180, 588, caption, 22, active ? ink : pale);
}
export function hud(c: Pen, s: Round, lesson?: Lesson) {
  header(c, s);
  controls(c, s);
  if (lesson) {
    const done = s.energy > 0 && s.hook.phase === "swing";
    const title =
      lesson === "sun" ? "教学 1/2 · 日晶直送" : "教学 2/2 · 废石震采";
    box(c, 0, 0, 295, 80, ink);
    label(c, 18, 23, title, 17, gold, "left");
    label(c, 18, 54, "练习不消耗正式钩数", 14, pale, "left");
    box(c, 0, 510, 360, 130, ink);
    const prompt = done
      ? "本次获得 " + s.energy + " 电"
      : lesson === "sun"
        ? "瞄准右上日晶，命中后等待直送"
        : waiting(s)
          ? "再点一下，用石头换 34 电"
          : s.hook.phase === "swing"
            ? "对准正下方的废石出钩"
            : "等废石回到矿群中央";
    label(c, 180, 535, prompt, 16, mint);
    const caption = done
      ? lesson === "sun"
        ? "下一步"
        : "完成教学"
      : waiting(s)
        ? "震采 +34"
        : s.hook.phase === "swing"
          ? "点击出钩"
          : "等待回收";
    button(c, 18, 558, 227, 57, caption, true, 18);
    button(c, 254, 558, 88, 57, "跳过");
  }
}
// 只分发一个动作。信息栏和弹窗背景不允许点击穿透。
export function pointerAction(
  s: Round,
  x: number,
  y: number,
): Action | undefined {
  if (x < 0 || x >= 360 || y < 0 || y >= 640) return;
  if (s.status === "selecting") {
    if (y < 65 && x < 65) return "home";
    if (x >= 255 && y < 126) return "map";
    if (s.stage && x >= 148 && y >= 457 && y <= 503) return "refresh";
    return choose(x, y, s.selected, s.choices);
  }
  if (s.status === "won" || s.status === "lost") {
    if (x < 49 || x > 311) return;
    if (s.status === "won" && s.stage < 3) {
      if (y >= 413 && y <= 473) return "next";
      if (y >= 493 && y <= 547) return "home";
      return;
    }
    if (y >= 390 && y <= 450) return "restart";
    if (y >= 466 && y <= 520) return "new";
    if (y >= 534 && y <= 588) return "home";
    return;
  }
  if (s.status !== "playing") {
    if (y >= 454 && y <= 501 && x >= 60 && x <= 300) return "home";
    if (x >= 60 && x <= 300 && y >= 342 && y <= 402)
      return s.status === "paused" ? "resume" : "restart";
    if (s.status === "paused" && x >= 100 && x <= 260 && y >= 405 && y <= 451)
      return "restart";
    return;
  }
  if (y < mine.top)
    return x >= 296 || (s.talent && x >= 140 && x < 204 && y <= 44)
      ? "pause"
      : undefined;
  if (
    s.hint &&
    x >= 284 &&
    x <= 344 &&
    y >= 559 &&
    y <= 623 &&
    (s.hint === "aim" ||
      s.hook.phase === "haul" ||
      s.hook.phase === "snap" ||
      (s.hook.phase === "extend" && s.hook.flight.ore))
  )
    return "skip";
  if (
    y < mine.top + mine.height ||
    (x >= 16 && x <= 344 && y >= 559 && y <= 623)
  )
    return "press";
}
