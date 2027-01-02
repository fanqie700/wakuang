import { mine, minerals, motion, type Ore, type Point } from "../data/mine";
export type Flight = { end: Point; distance: number; ore?: Ore };

export function trace(angle: number, ores: readonly Ore[]): Flight {
  const a = (angle * Math.PI) / 180;
  const dx = Math.sin(a),
    dy = Math.cos(a);
  const { x, y } = mine.origin;
  const wall =
    dx === 0 ? Infinity : (dx > 0 ? mine.width - x : x) / Math.abs(dx);
  let distance = Math.min(wall, (mine.height - y) / dy);
  let ore: Ore | undefined;
  // 矿物静止，发射时即可一次求完有限射线的首碰，杜绝逐帧穿透。
  for (const item of ores) {
    const u = item.x - x,
      v = item.y - y;
    const along = u * dx + v * dy;
    const perpendicular = u * dy - v * dx;
    const square =
      (minerals[item.kind].radius + motion.tip) ** 2 - perpendicular ** 2;
    if (square < 0) continue;
    const half = Math.sqrt(square);
    if (along + half < 0) continue;
    const entry = Math.max(0, along - half);
    if (
      entry < distance ||
      (entry === distance && (!ore || item.id < ore.id))
    ) {
      distance = entry;
      ore = item;
    }
  }
  return { distance, ore, end: { x: x + dx * distance, y: y + dy * distance } };
}
