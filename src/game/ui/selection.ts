import { cards, talents, type Talent } from "../data/talents";
import { box, glow, type Pen } from "./pixels";
import { label, plate, gold, mint, pale, button, back } from "./text";
import { stations } from "../data/mine";
import type { Round } from "../core/round";
import { replacement } from "../core/route";
import { ore } from "./pixels";

const icons = {
  U1: [
    "....xxx....",
    "...xxwxx...",
    "...xxwxx...",
    "...xxwxx...",
    "xxxxxxxxxxx",
    "xxwwwwwwwxx",
    "xxxxxxxxxxx",
    "...xxwxx...",
    "...xxwxx...",
    "...xxxxx...",
    "....xxx....",
  ],
  A1: [
    ".....o.....",
    "..o..o..o..",
    "...o...o...",
    ".....x.....",
    "....xxx....",
    "oo.xxxwx.oo",
    "....xxx....",
    ".....x.....",
    "...o...o...",
    "..o..o..o..",
    ".....o.....",
  ],
  B1: [
    "......xxxx.",
    ".....xxxx..",
    "....xxxx...",
    "...xxxw....",
    "..xxxw.....",
    ".xxxxxxxxx.",
    ".....wxxx..",
    "....wxxx...",
    "...wxxx....",
    "...xxx.....",
    "..xx.......",
  ],
  C1: [
    "....xxx....",
    "..xxwwwxx..",
    ".xwwxxxwwx.",
    ".xwxxxxxwx.",
    ".xxxxxwwxx.",
    ".xxwxwwxxx.",
    ".xxwwwxxxx.",
    "..xxwxxxx..",
    "...xxxxx...",
    "....xxx....",
    ".....x.....",
  ],
};
function icon(c: Pen, t: Talent, y: number) {
  const color = talents[t].color;
  glow(c, 60, y, 36, color + "44");
  icons[
    t[0] === "A" ? "A1" : t[0] === "B" ? "B1" : t[0] === "U" ? "U1" : "C1"
  ].forEach((row, j) =>
    [...row].forEach((pixel, i) => {
      if (pixel !== ".")
        box(
          c,
          38 + i * 4,
          y - 22 + j * 4,
          4,
          4,
          pixel === "w" ? "#ffffdf" : pixel === "o" ? "#ffdf77" : color,
        );
    }),
  );
}
const top = 132,
  gap = 107;
export function choose(
  x: number,
  y: number,
  selected?: Talent,
  choices: readonly Talent[] = cards,
) {
  if (x < 18 || x > 342) return;
  if (y >= 532 && y <= 595 && selected) return "confirm";
  return choices.find((_, i) => y >= top + i * gap && y <= top + i * gap + 101);
}
const notes: Partial<Record<Talent, string>> = {
  A1: "抓废石，等它靠近矿群再引爆。",
  B1: "瞄准铜粒，连起两片矿。",
  C1: "看准大矿，让它安全回仓。",
};
export function selection(c: Pen, s: Round) {
  const station = stations[s.stage];
  back(c);
  label(c, 162, 34, s.stage ? "选择新天赋" : "选择起手天赋", 21, gold);
  label(
    c,
    145,
    74,
    s.map + "  " + station.name + "  ·  " + s.hooks + " 钩",
    15,
  );
  label(
    c,
    145,
    101,
    s.stage === 3 ? "左右各 40 电" : "目标 " + station.target + " 电",
    15,
    mint,
  );
  // 缩略图和实际出钩使用同一张已镜像矿图。
  plate(c, 261, 11, 87, 106, "#263954", "#050d20");
  box(c, 264, 14, 81, 100, "#08152d");
  c.save();
  c.translate(265, 16);
  c.scale(0.22, 0.22);
  for (const o of s.ores) ore(c, o.x, o.y, o.kind);
  c.restore();
  s.choices.forEach((id, i) => {
    const t = talents[id],
      y = top + i * gap,
      active = s.selected === id;
    plate(c, 18, y, 324, 99, active ? gold : "#46607e", "#050819");
    plate(c, 21, y + 3, 318, 92, active ? "#402b34" : "#172b49", "#0b1830");
    icon(c, id, y + 49);
    label(c, 100, y + 25, t.name, 20, t.color, "left");
    label(c, 158, y + 26, t.school + "系  " + id, 12, pale, "left");
    const note =
      notes[id] ?? (i === 0 ? "主系补强" : i === 1 ? "跨系搭配" : "通用强化");
    label(c, 100, y + 54, note, 13, "#fff2d7", "left");
    label(c, 100, y + 78, t.description, 14, t.color, "left");
    box(c, 306, y + 17, 15, 15, active ? gold : "#61748d");
    box(c, 309, y + 20, 9, 9, "#112441");
    if (active) box(c, 311, y + 22, 5, 5, gold);
  });
  const slot = s.choices.indexOf(s.selected!);
  if (s.stage) {
    label(c, 28, 480, "零件  " + s.parts + " / 5", 15, gold, "left");
    const can = replacement(s, slot);
    button(
      c,
      148,
      457,
      190,
      43,
      s.refreshed
        ? "本站已刷新"
        : s.parts < 2
          ? "还需 1 零件"
          : slot < 0
            ? "选中卡片可刷新"
            : can
              ? "刷新此牌 · 2 零件"
              : "没有可换天赋",
      !!can,
      14,
    );
  } else label(c, 180, 483, "点选一张卡片  ·  右上角查看矿图", 14, pale);
  button(
    c,
    35,
    528,
    290,
    56,
    s.selected ? "确认出发  ·  " + talents[s.selected].name : "请选择天赋",
    !!s.selected,
    20,
  );
  label(c, 180, 609, "本局生效   ·   每过一站再选一张", 13, pale);
}
