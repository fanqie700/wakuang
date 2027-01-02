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

export const stations = [
  { name: "旧月台", target: 40, hooks: 5 },
  { name: "转辙道", target: 54, hooks: 5 },
  { name: "深水井", target: 70, hooks: 5 },
  { name: "双灯桥", target: 40, hooks: 6 },
] as const;
// 从互动策划书 levels 提取，顺序即原始编号。
const templates: [Kind, number, number][][] = [
  [
    ["C", 128, 199],
    ["C", 236, 206],
    ["B", 142, 265],
    ["D", 296, 125],
    ["A", 93, 238],
    ["C", 64, 155],
    ["R", 180, 380],
  ],
  [
    ["A", 82, 118],
    ["C", 231, 205],
    ["C", 120, 236],
    ["C", 232, 265],
    ["A", 289, 300],
    ["B", 89, 314],
    ["R", 180, 345],
    ["D", 270, 159],
  ],
  [
    ["B", 74, 136],
    ["R", 177, 183],
    ["A", 172, 337],
    ["C", 125, 252],
    ["C", 231, 238],
    ["D", 324, 206],
    ["B", 244, 147],
    ["C", 60, 301],
    ["R", 90, 226],
    ["C", 318, 159],
  ],
  [
    ["R", 123, 165],
    ["D", 64, 266],
    ["A", 278, 135],
    ["R", 204, 356],
    ["B", 261, 263],
    ["C", 155, 256],
    ["B", 148, 316],
    ["C", 294, 204],
    ["C", 85, 325],
    ["C", 218, 162],
  ],
  [
    ["C", 141, 126],
    ["C", 72, 206],
    ["B", 160, 278],
    ["A", 123, 329],
    ["R", 207, 376],
    ["B", 251, 303],
    ["C", 261, 225],
    ["R", 252, 158],
    ["D", 322, 246],
    ["A", 60, 303],
    ["C", 139, 201],
  ],
  [
    ["R", 184, 175],
    ["A", 186, 322],
    ["B", 112, 304],
    ["R", 66, 348],
    ["C", 65, 237],
    ["C", 126, 193],
    ["B", 290, 135],
    ["D", 304, 256],
    ["C", 236, 214],
    ["C", 259, 328],
    ["A", 90, 130],
  ],
  [
    ["C", 79, 133],
    ["R", 115, 184],
    ["B", 74, 280],
    ["A", 135, 318],
    ["C", 134, 152],
    ["D", 87, 235],
    ["R", 187, 384],
    ["C", 233, 263],
    ["B", 275, 299],
    ["C", 298, 204],
    ["R", 240, 157],
    ["A", 216, 337],
    ["D", 290, 112],
  ],
  [
    ["D", 78, 127],
    ["R", 84, 197],
    ["A", 42, 277],
    ["C", 135, 260],
    ["C", 135, 332],
    ["B", 112, 385],
    ["R", 182, 355],
    ["C", 237, 313],
    ["R", 251, 212],
    ["B", 289, 256],
    ["D", 326, 243],
    ["C", 221, 158],
    ["A", 286, 133],
  ],
];
export function mapOres(index: number, mirror = false): Ore[] {
  return templates[index].map(([kind, x, y], i) => ({
    id: i + 1,
    kind,
    x: mirror ? mine.width - x : x,
    y,
  }));
}
export const level1A: readonly Ore[] = mapOres(0);
