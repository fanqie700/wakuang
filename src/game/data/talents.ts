export const cards = ["A1", "B1", "C1"] as const;
export type Talent = keyof typeof talents;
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

  A2: {
    name: "尾震",
    school: "爆破",
    color: "#ffaf63",
    description: "原位追加半径 72 的震采圈",
    radius: 72,
  },
  A3: {
    name: "熔芯",
    school: "爆破",
    color: "#ffaf63",
    description: "两圈收 ≥2 颗非废石矿 +6 电",
    bonus: 6,
  },
  B2: {
    name: "蓝桥",
    school: "导电",
    color: "#6beaff",
    description: "直送蓝晶，原位 84 内带 1 铜",
    range: 84,
  },
  B3: {
    name: "蓄电",
    school: "导电",
    color: "#6beaff",
    description: "收 2 铜，下钩直送矿物 +10 电",
    bonus: 10,
  },
  C2: {
    name: "侧袋",
    school: "运输",
    color: "#fba4ed",
    description: "直送矿物，沿途 46 内带 1 铜",
    range: 46,
  },
  C3: {
    name: "换挡",
    school: "运输",
    color: "#fba4ed",
    description: "直送矿物，下钩主圈半径 +20",
    extra: 20,
  },
  U1: {
    name: "备索",
    school: "通用",
    color: "#92ef9c",
    description: "每站首次空返退还 1 钩",
  },
  U2: {
    name: "保温",
    school: "通用",
    color: "#92ef9c",
    description: "震采保留主货面值的一半",
  },
  U3: {
    name: "底火",
    school: "通用",
    color: "#92ef9c",
    description: "每站首次震采主圈半径 +16",
    extra: 16,
  },
} as const;
export const catalog = (Object.keys(talents) as Talent[]).sort();
