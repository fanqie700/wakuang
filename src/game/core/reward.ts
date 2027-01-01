import { minerals, type Ore, type Point } from "../data/mine";
export type Reward = { value: number; collected: readonly Ore[] };

export function deliver(cargo: Ore): Reward {
  return { value: minerals[cargo.kind].value, collected: [cargo] };
}

// 主货此时已离开矿图。只判定其他矿的中心，压线也计入。
export function blast(
  cargo: Ore,
  center: Point,
  remaining: readonly Ore[],
): Reward {
  const radius = minerals[cargo.kind].blast;
  const collected = remaining.filter(
    (o) =>
      o.id !== cargo.id &&
      (o.x - center.x) ** 2 + (o.y - center.y) ** 2 <= radius ** 2,
  );
  return {
    collected,
    value: collected.reduce((sum, o) => sum + minerals[o.kind].value, 0),
  };
}
