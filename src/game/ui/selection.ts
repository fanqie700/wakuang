import { cards, talents, type Talent } from "../data/talents";
import { box, glow, type Pen } from "./pixels";
import { label, plate } from "./text";

const icons = {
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
  icons[t].forEach((row, j) =>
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
const top = 172,
  gap = 107;
export function choose(x: number, y: number, selected?: Talent) {
  if (x < 22 || x > 338) return;
  if (y >= 532 && y <= 596 && selected) return "confirm";
  return cards.find((_, i) => y >= top + i * gap && y <= top + i * gap + 96);
}
export function selection(c: Pen, selected?: Talent) {
  label(c, 180, 26, "钩 下 有 光", 27, "#ffda76");
  label(c, 180, 103, "旧月台   /   选择起手天赋", 19);
  label(c, 180, 134, "本局生效     ·     5 钩收集 40 电", 14, "#a6c1d8");
  cards.forEach((id, i) => {
    const t = talents[id],
      y = top + i * gap,
      active = selected === id;
    plate(c, 22, y, 316, 92, active ? t.color : "#425679", "#050c1d");
    plate(c, 25, y + 3, 310, 86, active ? "#203954" : "#12243f", "#09192e");
    icon(c, id, y + 46);
    label(c, 101, y + 28, t.name, 21, t.color, "left");
    label(c, 162, y + 29, id + "  /  " + t.school, 13, "#bdd1e8", "left");
    label(c, 101, y + 63, t.description, 14, "#ecf6ff", "left");
    box(c, 301, y + 20, 14, 14, active ? t.color : "#536883");
    box(c, 303, y + 22, 10, 10, "#132240");
    if (active) box(c, 305, y + 24, 6, 6, t.color);
  });
  plate(c, 22, 532, 316, 60, selected ? "#ffcc56" : "#263b58", "#061127");
  label(
    c,
    180,
    561,
    selected ? "确认出发  ·  " + talents[selected].name : "先选择一张天赋",
    19,
    selected ? "#111c31" : "#a0b2c9",
  );
}
