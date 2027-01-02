import { cards, catalog, type Talent } from "../data/talents";
import { mapOres } from "../data/mine";
export type Seeds = { mapSeed: number; dealSeed: number; first: boolean };

// 每站占用独立的随机序号。刷新只读自己的序号，不消耗后续矿图或发牌。
function random(seed: number, slot: number) {
  let n = (seed + Math.imul(slot + 1, 0x9e3779b9)) | 0;
  n = Math.imul(n ^ (n >>> 16), 0x85ebca6b);
  n = Math.imul(n ^ (n >>> 13), 0xc2b2ae35);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
export function terrain(seed: Seeds, stage: number) {
  const fixed = seed.first && stage === 0;
  const b = !fixed && random(seed.mapSeed, stage * 2) < 0.5;
  const mirror = !fixed && random(seed.mapSeed, stage * 2 + 1) < 0.5;
  return {
    map: stage + 1 + (b ? "B" : "A"),
    mirror,
    ores: mapOres(stage * 2 + Number(b), mirror),
  };
}
export function drawCard(
  held: readonly Talent[],
  shown: readonly Talent[],
  slot: number,
  roll: number,
) {
  const free = catalog.filter((t) => !held.includes(t) && !shown.includes(t));
  const pool = free.filter((t) =>
    slot === 0
      ? t[0] === held[0][0]
      : slot === 1
        ? t[0] !== held[0][0] && t[0] !== "U"
        : t[0] === "U",
  );
  const options = pool.length ? pool : free;
  return options[Math.floor(roll * options.length)] as Talent | undefined;
}
export function deal(held: readonly Talent[], seed: number) {
  if (!held.length) return [...cards];
  const choices: Talent[] = [];
  for (let slot = 0; slot < 3; slot++) {
    const t = drawCard(
      held,
      choices,
      slot,
      random(seed, held.length * 6 + slot),
    );
    if (t) choices.push(t);
  }
  return choices;
}
export function replacement(
  s: {
    parts: number;
    refreshed: boolean;
    held: readonly Talent[];
    choices: readonly Talent[];
    seeds: Seeds;
  },
  slot: number,
) {
  if (!s.held.length || s.parts < 2 || s.refreshed || !s.choices[slot]) return;
  return drawCard(
    s.held,
    s.choices,
    slot,
    random(s.seeds.dealSeed, s.held.length * 6 + 3 + slot),
  );
}
