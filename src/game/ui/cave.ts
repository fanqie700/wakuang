import { box, cart, glow } from "./pixels";
import { mine } from "../data/mine";

// 静态洞壁只绘制一次。固定种子使重开时的景物保持一致。
export function makeCave() {
  const canvas = document.createElement("canvas");
  canvas.width = mine.width;
  canvas.height = mine.height;
  const c = canvas.getContext("2d")!;
  const rect = (x: number, y: number, w: number, h: number, color: string) =>
    box(c, x, y, w, h, color);
  let seed = 171;
  function random(limit: number) {
    seed = (seed * 48271) % 2147483647;
    return Math.floor((seed / 2147483647) * limit);
  }
  const sky = c.createLinearGradient(0, 0, 0, 430);
  ["#081028", "#193c64", "#122c50", "#0a1732", "#254775"].forEach((color, i) =>
    sky.addColorStop(i / 4, color),
  );
  c.fillStyle = sky;
  c.fillRect(0, 0, 360, 430);
  glow(c, 174, 108, 165, "#1b9ac238");
  // 远景竖井、吊桥、桁架
  for (let x = 0; x < 360; x += 12) {
    const height = random(40) * 2 + 22;
    rect(x, 0, 12, height, "#102341");
    rect(x, 430 - height, 12, height, "#101e3d");
    rect(x, 0, 2, height + 12, "#142c4d");
  }
  for (const [y, color] of [
    [104, "#112844"],
    [342, "#0d1d38"],
  ] as const) {
    for (let x = 0; x < 360; x += 48) {
      rect(x, y - 10, 2, 12, color);
      rect(x, y, 6, 100, color);
      rect(x, y - 10, 48, 2, color);
      rect(x, y, 48, 6, color);
      for (let i = 0; i < 12; i++) {
        rect(x + i * 4, y + i * 4 + 4, 4, 6, color);
        rect(x + 46 - i * 4, y + i * 4 + 4, 4, 6, color);
      }
      if (x % 96 === 0) rect(x, y - 12, 4, 4, "#a28563");
    }
  }
  for (let i = 0; i < 150; i++)
    rect(
      random(180) * 2,
      random(215) * 2,
      2,
      2,
      random(3) ? "#2a4864" : "#4785a1",
    );
  // 两侧分层岩壁、结晶和矿灯
  for (let side = 0; side < 2; side++) {
    c.save();
    if (side) {
      c.translate(360, 0);
      c.scale(-1, 1);
    }
    for (const [layer, color, edge] of [
      [62, "#142746", "#1d3657"],
      [36, "#0d1933", "#182d4b"],
      [16, "#080f24", "#132544"],
    ] as const) {
      for (let y = 0; y < 430; ) {
        const w = layer - 2 * random(layer / 3) + Math.max(0, 52 - y, y - 380);
        const h = 8 + random(14) * 2;
        rect(0, y, w, h, color);
        rect(w - 6, y, 6, h - 4, edge);
        rect(w - 16, y, 14, 4, edge);
        rect(w - 12, y + 6, 4, 4, edge);
        y += h;
      }
    }
    for (const [x, y] of [
      [20, 214],
      [32, 398],
      [52, 418],
      [10, 332],
    ]) {
      for (let i = 0; i < 3; i++) {
        const h = 10 + random(12) * 2;
        rect(x + 8 * i, y - h, 6, h, "#274488");
        rect(x + 8 * i, y - h, 2, h - 4, "#387ab5");
        rect(x + 8 * i + 2, y - h - 4, 2, 6, "#50a0c2");
        rect(x - 4 + 8 * i, y, 10, 6, "#080f24");
      }
    }
    for (let x = 0; x < 156; x += 2) {
      const y = 14 + Math.sin((x / 156) * Math.PI) * (side ? 46 : 34);
      rect(x, y, 2, 3, "#080f21");
      rect(x, y * 0.65, 2, 2, "#050d20");
    }
    const lamp = (x: number, y: number) => {
      rect(x - 1, 6, 2, y - 6, "#060e1e");
      glow(c, x, y, 32, "#ff962b66");
      rect(x - 7, y - 7, 14, 14, "#100f23");
      rect(x - 5, y - 4, 10, 10, "#fa8133");
      rect(x - 3, y - 4, 6, 8, "#fff5a4");
      rect(x - 5, y - 9, 10, 3, "#59738a");
    };
    lamp(side ? 46 : 78, side ? 62 : 68);
    lamp(18, side ? 270 : 300);
    c.restore();
  }
  for (let i = 0; i < 80; i++)
    rect(
      random(180) * 2,
      414 + random(8) * 2,
      random(12) * 2 + 4,
      2,
      random(2) ? "#285897" : "#173667",
    );
  rect(0, 0, 360, 14, "#0a1327");
  rect(0, 2, 360, 3, "#536e87");
  rect(0, 10, 360, 2, "#3d526e");
  for (let x = 4; x < 360; x += 22) {
    rect(x, 0, 6, 14, "#394d67");
    rect(x + 2, 4, 2, 2, "#9cbacd");
  }
  cart(c);
  return canvas;
}
