export type Point = Readonly<{ x: number; y: number }>;
export const mine = {
  width: 360,
  height: 430,
  top: 80,
  origin: { x: 180, y: 22 },
  target: 40,
  hooks: 5,
} as const;
export const motion = {
  limit: 52,
  sweepSeconds: 2.4,
  tip: 5,
  extend: 480,
  empty: 600,
  snapSeconds: 0.06,
  step: 1 / 60,
} as const;

export const minerals = {
  C: { name: "铜粒", value: 10, radius: 12, speed: 220, blast: 48 },
  B: { name: "蓝晶", value: 14, radius: 13, speed: 200, blast: 48 },
  A: { name: "琥珀", value: 18, radius: 14, speed: 170, blast: 48 },
  D: { name: "日晶", value: 26, radius: 15, speed: 155, blast: 48 },
  R: { name: "废石", value: 0, radius: 18, speed: 140, blast: 76 },
} as const;
export type Kind = keyof typeof minerals;
export type Ore = Point & Readonly<{ id: number; kind: Kind }>;

// 顺序即策划书中的编号，坐标相对矿区左上角。
const layout: [Kind, number, number][] = [
  ["C", 128, 199],
  ["C", 236, 206],
  ["B", 142, 265],
  ["D", 296, 125],
  ["A", 93, 238],
  ["C", 64, 155],
  ["R", 180, 380],
];
export const level1A: readonly Ore[] = layout.map(([kind, x, y], i) => ({
  id: i + 1,
  kind,
  x,
  y,
}));
