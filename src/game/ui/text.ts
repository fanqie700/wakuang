import { box, type Pen } from "./pixels";
const white = "#f6f7ef";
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
    "bold " +
    size +
    'px "Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif';
  c.textAlign = align;
  c.textBaseline = "middle";
  c.fillText(text, x, y);
}
export function plate(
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
export const gold = "#ffcd59",
  mint = "#73f6e7",
  pale = "#aac5de",
  navy = "#080e24";
export function button(
  c: Pen,
  x: number,
  y: number,
  w: number,
  h: number,
  text: string,
  primary = false,
  size = 16,
) {
  plate(c, x, y, w, h, primary ? "#ff8a31" : "#446182", "#04091c");
  plate(
    c,
    x + 2,
    y + 2,
    w - 4,
    h - 6,
    primary ? "#ffe788" : "#12203b",
    primary ? "#922e19" : "#091326",
  );
  plate(
    c,
    x + 5,
    y + 5,
    w - 10,
    h - 12,
    primary ? gold : "#1c3352",
    primary ? "#e07927" : "#112846",
  );
  box(c, x + 7, y + 5, w - 14, 2, primary ? "#fffac9" : "#344e6c");
  if (primary)
    for (const dx of [12, w - 17]) {
      box(c, x + dx, y + h / 2, 5, 5, "#bb6424");
      box(c, x + dx, y + h / 2 - 1, 4, 3, "#fff8cd");
    }
  if (text)
    label(c, x + w / 2, y + h / 2, text, size, primary ? "#391b25" : "#d7eefc");
}
export function back(c: Pen) {
  button(c, 16, 18, 42, 40, "");
  for (let i = -3; i <= 3; i++)
    box(c, 28 + Math.abs(i) * 3, 37 + i * 3, 6, 3, "#fff6d5");
  box(c, 33, 34, 14, 8, "#fff6d5");
}
