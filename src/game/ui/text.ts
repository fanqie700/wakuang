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
    "bold " + size + 'px "Noto Sans CJK SC","Microsoft YaHei",sans-serif';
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
