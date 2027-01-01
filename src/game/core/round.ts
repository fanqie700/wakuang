import { cards, type Talent } from "../data/talents";
import { level1A, mine, motion, type Ore } from "../data/mine";
import { trace } from "./collision";
import { advance, swingAngle, type Hook } from "./hook";
import { blast, deliver, type Reward } from "./reward";

export type Round = Readonly<{
  status: "selecting" | "playing" | "paused" | "won" | "lost";
  selected?: Talent;
  talent?: Talent;
  hint?: "aim" | "haul";
  elapsed: number;
  hook: Hook;
  ores: readonly Ore[];
  energy: number;
  hooks: number;
}>;
export function start(): Round {
  return {
    status: "playing",
    elapsed: 0,
    hook: { phase: "swing" },
    ores: level1A,
    energy: 0,
    hooks: mine.hooks,
  };
}
// 保留 start() 作为无牌规则基线，正式入口必须先选牌再确认。
export function opening(): Round {
  return { ...start(), status: "selecting" };
}
export function aim(s: Round) {
  return trace(swingAngle(s.elapsed), s.ores);
}
export function preview(s: Round) {
  const h = s.hook;
  return h.phase === "haul"
    ? {
        direct: deliver(h.cargo, s.talent),
        shock: blast(h.cargo, h.tip, s.ores, s.talent),
      }
    : undefined;
}
function credit(s: Round, reward: Reward): Round {
  const ids = new Set(reward.collected.map((o) => o.id));
  return {
    ...s,
    energy: s.energy + reward.value,
    ores: s.ores.filter((o) => !ids.has(o.id)),
  };
}
function finish(s: Round): Round {
  // 所有回程结束才判胜负，最后一钩仍有机会达标。
  const status =
    s.energy >= mine.target
      ? "won"
      : s.hooks === 0 || !s.ores.length
        ? "lost"
        : "playing";
  return { ...s, status };
}
export type Action =
  | Talent
  | "confirm"
  | "skip"
  | "press"
  | "pause"
  | "resume"
  | "restart";
export function act(s: Round, action: Action): Round {
  if (action === "restart")
    return s.talent || s.status === "selecting" ? opening() : start();
  if (s.status === "selecting") {
    if (action === "confirm" && s.selected)
      return { ...start(), talent: s.selected, hint: "aim" };
    const selected = cards.find((card) => card === action);
    if (selected) return { ...s, selected };
    return s;
  }
  if (s.status === "paused" && action === "resume")
    return { ...s, status: "playing" };
  if (s.status !== "playing") return s;
  if (action === "pause") return { ...s, status: "paused" };
  if (action === "skip") return { ...s, hint: undefined };
  if (action !== "press") return s;
  if (s.hook.phase === "swing") {
    return {
      ...s,
      hooks: s.hooks - 1,
      hint: s.hint === "aim" ? "haul" : s.hint,
      hook: { phase: "extend", flight: aim(s), distance: 0 },
    };
  }
  if (s.hook.phase === "haul") {
    const result = preview(s)!;
    // 起爆当下入账并切为空返，后续点击无法再次消费主货。
    return {
      ...credit(s, result.shock),
      hint: undefined,
      hook: { phase: "empty", tip: s.hook.tip },
    };
  }
  return s;
}
export function tick(s: Round): Round {
  if (s.status !== "playing") return s;
  const prev = s.hook;
  if (prev.phase === "swing") return { ...s, elapsed: s.elapsed + motion.step };
  const hook = advance(prev, motion.step);
  if (prev.phase === "extend" && hook.phase === "snap") {
    return { ...s, hook, ores: s.ores.filter((o) => o.id !== hook.cargo.id) };
  }
  const next = { ...s, hook };
  if (hook.phase !== "swing") return next;
  return finish(
    prev.phase === "haul"
      ? credit({ ...next, hint: undefined }, deliver(prev.cargo, s.talent))
      : next,
  );
}
