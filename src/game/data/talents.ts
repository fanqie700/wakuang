export const cards = ["A1", "B1", "C1"] as const;
export type Talent = (typeof cards)[number];
export const talents = {
  A1: {
    name: "扩腔",
    school: "爆破",
    radius: 92,
    description: "废石震采半径 76 → 92",
    color: "#ffaf63",
  },
  B1: {
    name: "跳线",
    school: "导电",
    range: 90,
    description: "震采收铜，90 内再牵 1 铜",
    color: "#6beaff",
  },
  C1: {
    name: "保价",
    school: "运输",
    minimum: 18,
    bonus: 10,
    description: "直送面值 ≥18 的主货 +10 电",
    color: "#fba4ed",
  },
} as const;
