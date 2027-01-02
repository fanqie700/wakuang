import { mine, minerals, type Ore, type Point } from "../data/mine";
import { talents, type Talent } from "../data/talents";
export type Arc = { source: Ore; target: Ore };
export type Buffs = {
  charged?: boolean;
  gear?: boolean;
  blasted?: boolean;
  spareUsed?: boolean;
};
type Deck = Talent | readonly Talent[];
function list(deck?: Deck) {
  return typeof deck === "string" ? [deck] : (deck ?? []);
}
export type Reward = {
  value: number;
  left: number;
  right: number;
  collected: readonly Ore[];
  arc?: Arc;
  next: Buffs;
};
const face = (o: Ore) => minerals[o.kind].value;
function sum(ores: Ore[], side: "left" | "right") {
  return ores.reduce(
    (acc, o) => acc + (o.x < 180 === (side === "left") ? face(o) : 0),
    0,
  );
}
// 分账只读原始矿心，额外铜不会继承主货奖励。
function account(
  cargo: Ore,
  collected: Ore[],
  bonus: number,
  deck: readonly Talent[],
  prev: Buffs,
  shock: boolean,
): Reward {
  const left = sum(collected, "left") + (cargo.x < 180 ? bonus : 0);
  const right = sum(collected, "right") + (cargo.x >= 180 ? bonus : 0);
  const next = {
    ...prev,
    charged:
      deck.includes("B3") &&
      collected.filter((o) => o.kind === "C").length >= 2,
    gear: !shock && cargo.kind !== "R" && deck.includes("C3"),
    blasted: shock || prev.blasted,
  };
  return { value: left + right, left, right, collected, next };
}
const squared = (a: Point, b: Point) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

// 仅在原始圈内外两组之间寻找一条边，新增的目标不再当作来源。
function jump(inside: Ore[], outside: Ore[]): Arc | undefined {
  let best: (Arc & { distance: number }) | undefined;
  for (const source of inside) {
    if (source.kind !== "C") continue;
    for (const target of outside) {
      if (target.kind !== "C") continue;
      const distance = squared(source, target);
      if (distance > talents.B1.range ** 2) continue;
      if (
        !best ||
        distance < best.distance ||
        (distance === best.distance &&
          (target.id < best.target.id ||
            (target.id === best.target.id && source.id < best.source.id)))
      ) {
        best = { distance, source, target };
      }
    }
  }
  return best;
}

function segmentDistance(o: Point, cargo: Ore) {
  const { x, y } = mine.origin,
    dx = cargo.x - x,
    dy = cargo.y - y;
  const t = Math.min(
    1,
    Math.max(0, ((o.x - x) * dx + (o.y - y) * dy) / (dx * dx + dy * dy || 1)),
  );
  return squared(o, { x: x + dx * t, y: y + dy * t });
}
export function deliver(
  cargo: Ore,
  talent?: Deck,
  remaining: readonly Ore[] = [],
  prev: Buffs = {},
) {
  const deck = list(talent),
    collected = [cargo];
  const pickup = (range: number, distance: (o: Ore) => number) => {
    const choice = remaining
      .filter(
        (o) =>
          o.kind === "C" &&
          !collected.some((item) => item.id === o.id) &&
          distance(o) <= range ** 2,
      )
      .sort((a, b) => distance(a) - distance(b) || a.id - b.id)[0];
    if (choice) collected.push(choice);
  };
  if (deck.includes("B2") && cargo.kind === "B")
    pickup(talents.B2.range, (o) => squared(o, cargo));
  if (deck.includes("C2") && cargo.kind !== "R")
    pickup(talents.C2.range, (o) => segmentDistance(o, cargo));
  const insurance =
    deck.includes("C1") && face(cargo) >= talents.C1.minimum
      ? talents.C1.bonus
      : 0;
  const charge = prev.charged && cargo.kind !== "R" ? talents.B3.bonus : 0;
  return account(cargo, collected, insurance + charge, deck, prev, false);
}
export function blast(
  cargo: Ore,
  center: Point,
  remaining: readonly Ore[],
  talent?: Deck,
  prev: Buffs = {},
) {
  const deck = list(talent);
  const base =
    cargo.kind === "R" && deck.includes("A1")
      ? talents.A1.radius
      : minerals[cargo.kind].blast;
  const radius = Math.min(
    120,
    base +
      (prev.gear ? talents.C3.extra : 0) +
      (deck.includes("U3") && !prev.blasted ? talents.U3.extra : 0),
  );
  const echo = deck.includes("A2") ? talents.A2.radius : 0;
  const inside: Ore[] = [],
    outside: Ore[] = [];
  const seen = new Set([cargo.id]);
  for (const item of remaining) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    const hit =
      squared(item, center) <= radius ** 2 ||
      (echo > 0 && squared(item, cargo) <= echo ** 2);
    (hit ? inside : outside).push(item);
  }
  // 熔芯只看两圈并集。先定归属，再加跳线。
  const fusion =
    deck.includes("A3") && inside.filter((o) => o.kind !== "R").length >= 2
      ? talents.A3.bonus
      : 0;
  const side = sum(inside, "left") >= sum(inside, "right") ? "left" : "right";
  const arc = deck.includes("B1") ? jump(inside, outside) : undefined;
  const result = account(
    cargo,
    arc ? [...inside, arc.target] : inside,
    deck.includes("U2") ? face(cargo) / 2 : 0,
    deck,
    prev,
    true,
  );
  return {
    ...result,
    arc,
    echo,
    radius,
    value: result.value + fusion,
    [side]: result[side] + fusion,
  };
}
