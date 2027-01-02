import { type Round } from "../core/round";
import { terrain } from "../core/route";
import { catalog, type Talent } from "../data/talents";
import type { Ore } from "../data/mine";
export type Settings = { motion: boolean; tips: boolean; taught: boolean };
export type Records = {
  selected: Talent[];
  best: number;
  spare: number;
  played: boolean;
};
type StoragePort = Pick<Storage, "getItem" | "setItem">;
const prefix = "glow.";
const finite = (n: number) => Number.isFinite(n) && n >= 0;
const validDeck = (t: Talent[]) =>
  Array.isArray(t) &&
  t.every((id) => catalog.includes(id)) &&
  new Set(t).size === t.length;
function valid(s: Round) {
  const h = s.hook;
  if (
    !Number.isInteger(s.stage) ||
    s.stage < 0 ||
    s.stage > 3 ||
    !s.buffs ||
    typeof s.buffs !== "object" ||
    Object.values(s.buffs).some((v) => typeof v !== "boolean") ||
    typeof s.refreshed !== "boolean" ||
    ![
      s.hooks,
      s.parts,
      s.left,
      s.right,
      s.energy,
      s.seeds?.dealSeed,
      s.seeds?.mapSeed,
    ].every(Number.isInteger) ||
    s.energy !== s.left + s.right ||
    !s.seeds ||
    !h ||
    ![
      s.energy,
      s.left,
      s.right,
      s.hooks,
      s.parts,
      s.elapsed,
      s.seeds.mapSeed,
      s.seeds.dealSeed,
    ].every(finite) ||
    typeof s.seeds.first !== "boolean" ||
    !validDeck([...s.held, ...s.choices]) ||
    s.parts > 5 ||
    s.hooks > 6 ||
    !["selecting", "playing", "paused", "won", "lost"].includes(s.status)
  )
    return false;
  const selecting = s.status === "selecting";
  if (
    !Array.isArray(s.choices) ||
    !Array.isArray(s.held) ||
    s.held.length !== s.stage + Number(!selecting) ||
    s.choices.length !== (selecting ? 3 : 0) ||
    (s.selected && !s.choices.includes(s.selected)) ||
    (!selecting && !s.held.includes(s.talent!))
  )
    return false;
  const { ores, map, mirror } = terrain(s.seeds, s.stage);
  const matches = (o: Ore) =>
    ores.some(
      (a) => a.id === o.id && a.kind === o.kind && a.x === o.x && a.y === o.y,
    );
  if (
    s.map !== map ||
    s.mirror !== mirror ||
    !Array.isArray(s.ores) ||
    !s.ores.every(matches) ||
    new Set(s.ores.map((o) => o.id)).size !== s.ores.length
  )
    return false;
  if (h.phase === "swing")
    return (
      !(s.status === "playing" || s.status === "paused") ||
      (s.hooks > 0 && s.ores.length > 0)
    );
  if (s.status !== "paused") return false;
  switch (h.phase) {
    case "haul":
      return matches(h.cargo) && finite(h.tip.x) && finite(h.tip.y);
    case "snap":
      return (
        matches(h.cargo) &&
        finite(h.start.x) &&
        finite(h.start.y) &&
        finite(h.progress)
      );
    case "empty":
      return Number.isFinite(h.tip.x) && finite(h.tip.y);
    case "extend":
      return (
        finite(h.distance) &&
        finite(h.flight.distance) &&
        h.flight.distance > 0 &&
        Number.isFinite(h.flight.end.x) &&
        finite(h.flight.end.y) &&
        (!h.flight.ore || matches(h.flight.ore))
      );
    default:
      return false;
  }
}
export class Saves {
  issue = "";
  constructor(private access: () => StoragePort = () => window.localStorage) {}
  private read(key: string) {
    try {
      const raw = this.access().getItem(prefix + key);
      if (!raw) return;
      const box = JSON.parse(raw);
      if (box.version !== 1) throw Error();
      return box.data;
    } catch {
      this.issue = "存储不可用或记录损坏";
    }
  }
  write(
    key: "settings" | "records" | "run",
    data: Settings | Records | Round | null,
  ) {
    try {
      this.access().setItem(prefix + key, JSON.stringify({ version: 1, data }));
    } catch {
      this.issue = "仅本次打开期间保存";
    }
  }
  settings(): Settings {
    const data = this.read("settings");
    return {
      motion: data?.motion !== false,
      tips: data?.tips !== false,
      taught: data?.taught === true,
    };
  }
  records(): Records {
    const data = this.read("records");
    return {
      selected: validDeck(data?.selected) ? data.selected : [],
      best: finite(data?.best) ? data.best : 0,
      spare: finite(data?.spare) ? data.spare : 0,
      played: data?.played === true,
    };
  }
  run(): Round | undefined {
    const data = this.read("run");
    if (data == null) return;
    try {
      if (valid(data)) return data;
    } catch {
      /* 缺失的嵌套字段也视为坏档 */
    }
    this.issue = "旧进度无法读取，可开始新局";
  }
}
