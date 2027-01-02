import { mine, motion, minerals, type Point, type Ore } from "../data/mine";
import type { Flight } from "./collision";

export type Hook =
  | { phase: "swing" }
  | { phase: "extend"; flight: Flight; distance: number }
  | { phase: "snap"; start: Point; cargo: Ore; progress: number }
  | { phase: "haul"; cargo: Ore; tip: Point }
  | { phase: "empty"; tip: Point };

export function swingAngle(seconds: number) {
  const t = seconds / motion.sweepSeconds;
  // 从正下方开始，周期为两次单程。三角波让端点和中线速度一致。
  return motion.limit * (1 - 2 * Math.abs(((t + 0.5) % 2) - 1));
}
function lerp(a: Point, b: Point, k: number): Point {
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
}
export function position(hook: Hook): Point {
  switch (hook.phase) {
    case "swing":
      return mine.origin;
    case "extend":
      return lerp(
        mine.origin,
        hook.flight.end,
        hook.distance / hook.flight.distance,
      );
    case "snap":
      return lerp(hook.start, hook.cargo, hook.progress);
    default:
      return hook.tip;
  }
}

// 只有从伸出转到吸附时才移除目标，回程不再做碰撞。
export function advance(
  h: Exclude<Hook, { phase: "swing" }>,
  dt: number,
): Hook {
  switch (h.phase) {
    case "extend": {
      const distance = h.distance + motion.extend * dt;
      if (distance < h.flight.distance) return { ...h, distance };
      const { ore, end } = h.flight;
      return ore
        ? { phase: "snap", cargo: ore, start: end, progress: 0 }
        : { phase: "empty", tip: end };
    }
    case "snap": {
      const progress = h.progress + dt / motion.snapSeconds;
      return progress >= 1
        ? { phase: "haul", cargo: h.cargo, tip: h.cargo }
        : { ...h, progress };
    }
    default: {
      const speed =
        h.phase === "haul" ? minerals[h.cargo.kind].speed : motion.empty;
      const remaining = Math.hypot(
        h.tip.x - mine.origin.x,
        h.tip.y - mine.origin.y,
      );
      if (remaining <= speed * dt) return { phase: "swing" };
      return { ...h, tip: lerp(h.tip, mine.origin, (speed * dt) / remaining) };
    }
  }
}
