import { cards, type Talent } from "../data/talents";
import { level1A, motion, stations, type Ore } from "../data/mine";
import { trace } from "./collision";
import { advance, swingAngle, type Hook } from "./hook";
import { blast, deliver, type Buffs, type Reward } from "./reward";
import { deal, replacement, terrain, type Seeds } from "./route";

export type Round = Readonly<{
  status: "selecting" | "playing" | "paused" | "won" | "lost";
  selected?: Talent;
  talent?: Talent;
  held: readonly Talent[];
  choices: readonly Talent[];
  seeds: Seeds;
  stage: number;
  map: string;
  mirror: boolean;
  parts: number;
  refreshed: boolean;
  buffs: Buffs;
  last?: Reward;
  hint?: "aim" | "haul";
  elapsed: number;
  hook: Hook;
  ores: readonly Ore[];
  energy: number;
  left: number;
  right: number;
  hooks: number;
}>;
export function start(): Round {
  return {
    status: "playing",
    elapsed: 0,
    hook: { phase: "swing" },
    ores: level1A,
    energy: 0,
    left: 0,
    right: 0,
    hooks: 5,
    stage: 0,
    map: "1A",
    mirror: false,
    parts: 1,
    refreshed: false,
    buffs: {},
    held: [],
    choices: cards,
    seeds: { mapSeed: 0, dealSeed: 0, first: true },
  };
}
export function opening(seeds = start().seeds): Round {
  return { ...start(), ...terrain(seeds, 0), seeds, status: "selecting" };
}
export function bonus(s: Round) {
  return s.stage < 3 && s.status === "won"
    ? Math.min(
        5 - s.parts,
        1 + Number(s.energy >= stations[s.stage].target + 12),
      )
    : 0;
}
export function nextStation(s: Round): Round {
  if (s.status !== "won" || s.stage === 3) return s;
  const stage = s.stage + 1;
  return {
    ...start(),
    ...terrain(s.seeds, stage),
    stage,
    seeds: s.seeds,
    status: "selecting",
    held: s.held,
    choices: deal(s.held, s.seeds.dealSeed),
    parts: s.parts + bonus(s),
    hooks: stations[stage].hooks,
  };
}
export function refresh(s: Round, slot: number): Round {
  const t = replacement(s, slot);
  if (s.status !== "selecting" || !t) return s;
  const choices = [...s.choices];
  choices[slot] = t;
  return {
    ...s,
    choices,
    parts: s.parts - 2,
    refreshed: true,
    selected: s.selected === s.choices[slot] ? undefined : s.selected,
  };
}
export function aim(s: Round) {
  return trace(swingAngle(s.elapsed), s.ores);
}
export function direct(s: Round, o: Ore) {
  return deliver(o, s.held, s.ores, s.buffs);
}
export function preview(s: Round) {
  const h = s.hook;
  if (h.phase === "haul")
    return {
      direct: direct(s, h.cargo),
      shock: blast(h.cargo, h.tip, s.ores, s.held, s.buffs),
    };
}
export function credit(s: Round, last: Reward): Round {
  const ids = new Set(last.collected.map((o) => o.id));
  return {
    ...s,
    last,
    buffs: last.next,
    energy: s.energy + last.value,
    left: s.left + last.left,
    right: s.right + last.right,
    ores: s.ores.filter((o) => !ids.has(o.id)),
  };
}
export function finish(s: Round): Round {
  const target = stations[s.stage].target;
  const won =
    s.stage === 3 ? s.left >= target && s.right >= target : s.energy >= target;
  return {
    ...s,
    status: won ? "won" : s.hooks === 0 || !s.ores.length ? "lost" : "playing",
  };
}
export type Action =
  | "home"
  | "map"
  | "refresh"
  | "new"
  | Talent
  | "confirm"
  | "skip"
  | "press"
  | "pause"
  | "resume"
  | "restart"
  | "next";
export function act(s: Round, action: Action): Round {
  if (action === "restart")
    return s.held.length || s.status === "selecting"
      ? opening(s.seeds)
      : start();
  if (action === "next") return nextStation(s);
  if (action === "refresh") return refresh(s, s.choices.indexOf(s.selected!));
  if (s.status === "selecting") {
    if (action === "confirm" && s.selected)
      return {
        ...s,
        status: "playing",
        talent: s.selected,
        held: [...s.held, s.selected],
        selected: undefined,
        choices: [],
        hint: s.stage === 0 ? "aim" : undefined,
      };
    const selected = s.choices.find((t) => t === action);
    return selected ? { ...s, selected } : s;
  }
  if (s.status === "paused" && action === "resume")
    return { ...s, status: "playing" };
  if (s.status !== "playing") return s;
  if (action === "pause") return { ...s, status: "paused" };
  if (action === "skip") return { ...s, hint: undefined };
  if (action !== "press") return s;
  if (s.hook.phase === "swing")
    return {
      ...s,
      hooks: s.hooks - 1,
      hint: s.hint === "aim" ? "haul" : s.hint,
      hook: { phase: "extend", flight: aim(s), distance: 0 },
    };
  if (s.hook.phase === "haul") {
    return {
      ...credit(s, preview(s)!.shock),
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
  if (prev.phase === "extend" && hook.phase === "snap")
    return { ...s, hook, ores: s.ores.filter((o) => o.id !== hook.cargo.id) };
  // 未命中才触发备索，震采后的空索已经结算过，不能再扣除跨钩状态。
  if (prev.phase === "extend" && hook.phase === "empty") {
    const refund = s.held.includes("U1") && !s.buffs.spareUsed;
    const buffs = {
      ...s.buffs,
      charged: false,
      gear: false,
      spareUsed: s.buffs.spareUsed || refund,
    };
    return {
      ...s,
      hook,
      hooks: s.hooks + Number(refund),
      buffs,
      last: { value: 0, left: 0, right: 0, next: buffs, collected: [] },
    };
  }
  const next = { ...s, hook };
  if (hook.phase !== "swing") return next;
  return finish(
    prev.phase === "haul"
      ? credit({ ...next, hint: undefined }, direct(s, prev.cargo))
      : next,
  );
}
