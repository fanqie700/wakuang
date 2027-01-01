import { minerals, type Ore, type Point } from "../data/mine";
import { talents, type Talent } from "../data/talents";

export type Arc = { source: Ore; target: Ore };
export type Reward = { value: number; collected: readonly Ore[]; arc?: Arc };

export function deliver(cargo: Ore, talent?: Talent): Reward {
  const value = minerals[cargo.kind].value;
  const bonus =
    talent === "C1" && value >= talents.C1.minimum ? talents.C1.bonus : 0;
  return { value: value + bonus, collected: [cargo] };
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

export function blast(
  cargo: Ore,
  center: Point,
  remaining: readonly Ore[],
  talent?: Talent,
) {
  const radius =
    talent === "A1" && cargo.kind === "R"
      ? talents.A1.radius
      : minerals[cargo.kind].blast;
  const collected: Ore[] = [],
    outside: Ore[] = [];
  const seen = new Set([cargo.id]);
  for (const ore of remaining) {
    if (seen.has(ore.id)) continue;
    seen.add(ore.id);
    const group = squared(ore, center) <= radius ** 2 ? collected : outside;
    group.push(ore);
  }
  const arc = talent === "B1" ? jump(collected, outside) : undefined;
  if (arc) collected.push(arc.target);
  return {
    collected,
    radius,
    arc,
    value: collected.reduce((sum, o) => sum + minerals[o.kind].value, 0),
  };
}
