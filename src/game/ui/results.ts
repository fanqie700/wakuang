import { stations } from "../data/mine";
import { talents } from "../data/talents";
import { bonus, type Round } from "../core/round";
import { box, cart, glow, type Pen } from "./pixels";
import { button, label, plate, mint, pale, gold } from "./text";

function arrival(c: Pen, stage: number, progress: number) {
  const k = Math.min(progress, 1);
  box(c, 30, 77, 300, 75, "#091429");
  if (stage === 2) {
    const water = Math.floor(58 - k * 52);
    box(c, 30, 152 - water, 300, water, "#214f77");
    box(c, 30, 152 - water, 300, 2, "#7cd6ec");
  }
  if (stage === 1) {
    for (let j = 0; j < 28; j++)
      box(c, 175 + j * 5, 135 - Math.round(j * 1.5 * k), 6, 3, "#ffc24a");
  }
  box(c, 30, 135, 300, 4, "#566f87");
  for (const x of [64, 296]) {
    box(c, x - 3, 105, 6, 30, "#637082");
    box(c, x - 9, 87, 18, 24, "#895a24");
    glow(c, x, 100, 16 + 18 * k, "#ffc653c9");
    box(c, x - 5, 92, 10, 14, k > 0.12 ? "#fff29d" : "#a97439");
  }
  c.save();
  c.beginPath();
  c.rect(31, 78, 298, 60);
  c.clip();
  c.translate(stage === 3 ? Math.max(progress - 0.5, 0) * 177 : 0, 100);
  cart(c);
  c.restore();
}
function lamps(c: Pen, s: Round) {
  [s.left, s.right].forEach((v, i) => {
    const x = 105 + i * 150;
    label(
      c,
      x,
      255,
      (i ? "右" : "左") + "灯 " + Math.min(v, 40) + "/40",
      16,
      v >= 40 ? mint : gold,
    );
    label(
      c,
      x,
      279,
      v >= 40 ? "溢出 " + (v - 40) + " 电" : "还差 " + (40 - v) + " 电",
      14,
      pale,
    );
  });
}
export function result(c: Pen, s: Round, time: number) {
  const won = s.status === "won",
    next = won && s.stage < 3;
  plate(c, 21, 21, 318, 593, "#122641", "#05091a");
  const station = stations[s.stage];
  label(
    c,
    180,
    53,
    s.map + "    " + station.name + "    /    第 " + (s.stage + 1) + " 站",
    16,
    pale,
  );
  if (won) arrival(c, s.stage, time);
  else
    label(c, 180, 113, "最后一钩  +" + (s.last?.value ?? 0) + " 电", 18, gold);
  label(
    c,
    180,
    182,
    won
      ? ["月台已点亮", "道岔已切换", "井水已退去", "双灯齐亮，末班车回家了"][
          s.stage
        ]
      : "电量不足",
    s.stage === 3 ? 21 : 25,
    won ? mint : "#ff967b",
  );
  for (let i = 0; i < 4; i++)
    box(
      c,
      59 + i * 62,
      211,
      56,
      6,
      i < s.stage + Number(won) ? mint : "#384e69",
    );
  if (s.stage === 3) lamps(c, s);
  else
    label(
      c,
      180,
      254,
      s.energy +
        " / " +
        station.target +
        " 电  ·  " +
        (won
          ? "获得 " + bonus(s) + " 零件"
          : "还差 " + (station.target - s.energy) + " 电"),
      17,
    );
  label(
    c,
    180,
    306,
    "剩余 " +
      s.hooks +
      " 钩   ·   " +
      (won
        ? "最后一钩 +" + (s.last?.value ?? 0) + " 电"
        : "点亮 " + s.stage + " / 4 站"),
    15,
    pale,
  );
  label(
    c,
    180,
    350,
    s.held.map((t) => talents[t].name).join("  +  "),
    16,
    gold,
  );
  if (next) {
    button(c, 49, 413, 262, 56, "前往" + stations[s.stage + 1].name, true, 19);
    button(c, 49, 493, 262, 50, "保存并返回首页");
  } else {
    button(c, 49, 390, 262, 56, "同图重试", true, 19);
    button(c, 49, 466, 262, 50, "换条线");
    button(c, 49, 534, 262, 50, "返回首页");
  }
}
export function pausePanel(c: Pen, s: Round, lesson: boolean) {
  plate(c, 22, 96, 316, 421, "#132746", "#071329");
  label(c, 180, 130, "已暂停", 22, gold);
  if (lesson) label(c, 180, 232, "教学不影响本局资源", 16, pale);
  s.held.forEach((t, i) => {
    const y = 178 + i * 38;
    label(c, 39, y, talents[t].name, 15, talents[t].color, "left");
    label(c, 95, y, talents[t].description, 13, "#e3f2fc", "left");
  });
  button(c, 60, 342, 240, 54, "继续游戏", true);
  if (!lesson) label(c, 180, 425, "重新开始", 15, pale);
  button(c, 60, 454, 240, 43, lesson ? "退出教学" : "保存并返回首页");
}
