import { level1A } from "../data/mine";
import { act, start, tick, type Round } from "./round";
export type Lesson = "sun" | "stone";
export function practice(step: Lesson): Round {
  return { ...start(), ores: step === "sun" ? [level1A[3]] : level1A };
}
export function waiting(s: Round) {
  return (
    s.hook.phase === "haul" && s.hook.cargo.kind === "R" && s.hook.tip.y === 218
  );
}
export function lessonTick(s: Round) {
  if (waiting(s)) return s;
  const t = tick(s);
  if (s.hook.phase !== "swing" && t.hook.phase === "swing")
    return { ...t, status: "playing" as const, elapsed: 0 };
  if (
    t.hook.phase === "haul" &&
    t.hook.cargo.kind === "R" &&
    t.hook.tip.y <= 218
  )
    return { ...t, hook: { ...t.hook, tip: { x: 180, y: 218 } } };
  return t;
}
export function lessonPress(s: Round) {
  if (waiting(s)) return act(s, "press");
  if (s.hook.phase !== "swing") return s;
  const shot = act(s, "press");
  if (
    shot.hook.phase !== "extend" ||
    shot.hook.flight.ore?.id !== (s.ores.length === 1 ? 4 : 7)
  )
    return s;
  return { ...shot, hooks: s.hooks };
}
