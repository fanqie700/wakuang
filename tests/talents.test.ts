import { expect, test } from "vitest";
import {
  act,
  opening,
  preview,
  tick,
  start,
  type Round,
} from "../src/game/core/round";
import { blast, deliver } from "../src/game/core/reward";
import { level1A, type Ore } from "../src/game/data/mine";
import { pointerAction } from "../src/game/ui/hud";
import type { Talent } from "../src/game/data/talents";

const rock = level1A[6],
  center = { x: 180, y: 218 };
const play = (id: Talent) => act(act(opening(), id), "confirm");
function atCenter(id?: Talent): Round {
  return {
    ...(id ? play(id) : start()),
    hook: { phase: "haul", tip: center, cargo: rock },
    ores: level1A.slice(0, 6),
  };
}
test.each([
  [undefined, 34],
  ["A1", 52],
  ["B1", 44],
  ["C1", 34],
] as const)("中央废石 %s 预览与实际同为 %i", (id, value) => {
  const s = atCenter(id);
  const plan = preview(s)!.shock;
  expect(plan.value).toBe(value);
  expect(plan.radius).toBe(id === "A1" ? 92 : 76);
  let next = act(s, "press");
  expect(next.energy).toBe(plan.value);
  expect(next.ores).toEqual(s.ores.filter((o) => !plan.collected.includes(o)));
  expect(act(next, "press")).toBe(next);
  for (let i = 0; i < 30; i++) next = tick(next);
  expect(next.status).toBe(value >= 40 ? "won" : "playing");
});
test("扩腔不改普通矿半径，保价不修改附带收益和震采", () => {
  expect(blast(level1A[2], center, level1A, "A1").radius).toBe(48);
  expect(blast(rock, center, [level1A[4]], "C1").value).toBe(0);
  expect(blast(rock, level1A[4], [level1A[4]], "C1").value).toBe(18);
  expect(deliver(level1A[2], "C1").value).toBe(14);
});
test.each([
  [4, 36],
  [5, 28],
])("保价 %i 号直送预览与入账都是 %i", (id, value) => {
  const cargo = level1A[id - 1];
  const s: Round = {
    ...play("C1"),
    hook: { phase: "haul", tip: { x: 180, y: 23 }, cargo },
    ores: level1A.filter((o) => o !== cargo),
  };
  expect(preview(s)?.direct.value).toBe(value);
  expect(tick(s).energy).toBe(value);
});
const copper = (id: number, x: number, y = 0): Ore => ({ id, x, y, kind: "C" });
const chain = (...ores: Ore[]) => blast(rock, { x: 0, y: 0 }, ores, "B1");
test("跳线按距离、目标、来源依次排序，与数组顺序无关", () => {
  const p = chain(
    copper(8, 60, 2),
    copper(3, -60),
    copper(2, 60, -2),
    copper(6, -100, 2),
    copper(1, 100),
    copper(4, 140),
  );
  expect(p.arc).toMatchObject({ target: { id: 1 }, source: { id: 2 } });
  expect(
    chain(copper(3, 60), copper(1, 130), copper(4, 110)).arc?.target.id,
  ).toBe(4);
});
test("跳线压线90可连，超出即断，不重复、不递归", () => {
  const p = chain(
    copper(1, 76),
    copper(2, 166),
    copper(2, 166),
    copper(3, 167),
  );
  expect(p.collected.map((o) => o.id)).toEqual([1, 2]);
  expect(chain(copper(1, 76), copper(2, 166.01)).arc).toBeUndefined();
  expect(
    chain({ ...copper(1, 76), kind: "B" }, copper(2, 100)).arc,
  ).toBeUndefined();
});
test("1A 跳线只连 1 到 6", () => {
  expect(preview(atCenter("B1"))?.shock.arc).toMatchObject({
    source: { id: 1 },
    target: { id: 6 },
  });
});
test("选牌与确认分开，不穿透，跳过引导，暂停冻结，重开清空", () => {
  const s = opening();
  expect(act(s, "press")).toBe(s);
  expect(pointerAction(s, 180, 560)).toBeUndefined();
  const chosen = act(s, pointerAction(s, 150, 200)!);
  expect(chosen.status).toBe("selecting");
  expect(tick(chosen)).toBe(chosen);
  const ready = act(chosen, pointerAction(chosen, 180, 560)!);
  expect(ready).toMatchObject({
    hooks: 5,
    energy: 0,
    talent: "A1",
    hint: "aim",
    hook: { phase: "swing" },
  });
  expect(act(ready, "confirm")).toBe(ready);
  expect(act(ready, pointerAction(ready, 310, 588)!).hint).toBeUndefined();
  const paused = act(atCenter("B1"), "pause");
  expect(tick(act(paused, "press"))).toBe(paused);
  expect(act(paused, "restart")).toEqual(opening());
  expect(act(act(atCenter("A1"), "press"), "restart")).toEqual(opening());
});
