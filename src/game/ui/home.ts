import { box, glow, ore, type Pen } from "./pixels";
import { button, gold, label, mint } from "./text";

// 以 20×20 字模逐格着色，再叠加侧面、高光和阴影，只在生成首页缓存时执行。
function title(c: Pen) {
  const mask = document.createElement("canvas");
  mask.width = mask.height = 22;
  const p = mask.getContext("2d")!;
  p.font =
    '900 20px "Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif';
  p.textBaseline = "middle";
  p.textAlign = "center";
  Array.from("钩下有光").forEach((ch, i) => {
    p.clearRect(0, 0, 22, 22);
    p.fillText(ch, 11, 10);
    const data = p.getImageData(0, 0, 22, 22).data;
    const ink = (k: number) => data[k * 4 + 3] > 94;
    for (let layer = 2; layer >= 0; layer--) {
      for (let k = 0; k < 484; k++) {
        if (!ink(k)) continue;
        const x = 49 + i * 65 + (k % 22) * 3,
          y = 54 + Math.floor(k / 22) * 3;
        if (layer === 2) box(c, x - 3, y - 2, 10, 16, "#2a1022");
        if (layer === 1) box(c, x - 1, y, 7, 11, "#a0461d");
        if (!layer) {
          box(
            c,
            x,
            y,
            4,
            4,
            y < 80 ? "#ffda62" : y < 90 ? "#ffb139" : "#ff9323",
          );
          if (!ink(k - 22)) box(c, x, y, 4, 2, "#fff6ae");
        }
      }
    }
  });
}
function book(c: Pen, x: number, y: number) {
  for (const d of [-1, 1]) {
    box(c, x, y, d * 13, 18, "#98512c");
    box(c, x + 2 * d, y - 2, d * 10, 17, "#ffc967");
    box(c, x + 2 * d, y, d * 8, 11, "#ffe3a1");
    for (let j = 0; j < 3; j++)
      box(c, x + 4 * d, y + 2 + j * 3, d * 5, 1, "#ba7044");
  }
  box(c, x - 1, y, 2, 17, "#733826");
}
function gear(c: Pen, x: number, y: number) {
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    box(
      c,
      x + 11 * Math.cos(angle) - 3,
      y + 11 * Math.sin(angle) - 3,
      6,
      6,
      "#afc9ee",
    );
  }
  box(c, x - 10, y - 9, 20, 18, "#98b3db");
  box(c, x - 8, y - 10, 16, 16, "#d4ebff");
  box(c, x - 5, y - 5, 10, 10, "#243552");
  box(c, x - 2, y - 2, 4, 4, "#557295");
}
export function makeHome(image: HTMLImageElement, hasSave: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = 360;
  canvas.height = 640;
  const c = canvas.getContext("2d")!;
  c.drawImage(image, 0, 0, 360, 640);
  title(c);
  for (const d of [-1, 1]) {
    box(c, 180 + 14 * d, 32, 32 * d, 2, gold);
    box(c, 180 + 14 * d, 37, 22 * d, 1, "#ef9642");
  }
  c.save();
  c.translate(180, 34);
  c.scale(0.72, 0.72);
  ore(c, 0, 0, "B");
  c.restore();
  label(c, 180, 140, "点 亮 四 站   ·   送 末 班 车 回 家", 14, "#ffe9a5");
  const y = hasSave ? 410 : 444;
  button(c, 56, y, 248, 55, "", true);
  for (let j = 0; j < 6; j++)
    box(c, 110 + j * 3, y + 16 + j * 2, 3, 22 - 4 * j, "#381725");
  label(c, 194, y + 27, hasSave ? "继续游戏" : "开始游戏", 23, "#3a1920");
  if (hasSave) button(c, 110, 473, 140, 36, "重新开始", false, 15);
  ["玩法", "图鉴", "设置"].forEach((name, i) => {
    const x = 56 + i * 87;
    button(c, x, 521, 74, 62, "");
    label(c, x + 37, 568, name, 14);
    if (!i) book(c, x + 37, 535);
    if (i === 1) ore(c, x + 37, 543, "B");
    if (i === 2) gear(c, x + 37, 543);
  });
  return canvas;
}
export function lights(c: Pen, time: number) {
  for (let i = 0; i < 15; i++) {
    const t = i * 47 + time;
    const x = 18 + ((i * 113) % 325) + Math.sin(t * 0.8) * 7,
      y = 158 + ((i * 37) % 247) + Math.cos(t * 0.6) * 12;
    c.globalAlpha = 0.5 + 0.48 * Math.sin(t * 1.8);
    glow(c, x, y, 6, "#ffcf5777");
    box(c, x, y, 2, 2, i % 3 ? "#ffe797" : mint);
  }
  c.globalAlpha = 1;
}
