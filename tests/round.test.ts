import { expect, test } from "vitest";
import {
  act,
  aim,
  start,
  tick,
  preview,
  type Round,
} from "../src/game/core/round";
import { swingAngle } from "../src/game/core/hook";
import { trace } from "../src/game/core/collision";
import { blast } from "../src/game/core/reward";
import { level1A, motion } from "../src/game/data/mine";

const press = (s: Round) => act(s, "press");
function run(s: Round, until: (s: Round) => boolean) {
  for (let i = 0; i < 600; i++) {
    if (until(s)) return s;
    s = tick(s);
  }
  throw new Error("十秒内没有到达预期状态");
}
const finish = (s: Round) => run(s, (t) => t.hook.phase === "swing");
const haul = () => run(press(start()), (s) => s.hook.phase === "haul");
// 只在测试里指定摆动时钟，实际游戏从按下时的快照读角度。
const at = (degrees: number, s = start()): Round => ({
  ...s,
  elapsed: (degrees * motion.sweepSeconds) / (2 * motion.limit),
});
test("单程2.4秒，左右端点反向", () => {
  expect([0, 1.2, 2.4, 3.6, 4.8].map(swingAngle)).toEqual([0, 52, 0, -52, 0]);
});
test("正下方先碰废石外缘，吸附后移出矿图", () => {
  expect(aim(start()).distance).toBe(335);
  const s = haul();
  expect(s.hook).toMatchObject({ cargo: { id: 7 }, tip: { x: 180, y: 380 } });
  expect(s.ores).toHaveLength(6);
});
test("废石 y=218 精确预览与入账，重复点击不能再结算", () => {
  const s = haul();
  if (s.hook.phase !== "haul") throw Error();
  const ready = { ...s, hook: { ...s.hook, tip: { x: 180, y: 218 } } };
  const p = preview(ready)!;
  expect(p.direct.value).toBe(0);
  expect(p.shock.collected.map((o) => o.id)).toEqual([1, 2, 3]);
  expect(p.shock.value).toBe(34);
  const after = press(ready);
  expect(press(after)).toBe(after);
  expect(finish(after).energy).toBe(34);
  expect(after.ores.map((o) => o.id)).toEqual([4, 5, 6]);
});
test("按固定步长真实回程可获得34，之后日晶直送通关", () => {
  const s = run(haul(), (t) => preview(t)?.shock.value === 34);
  const next = finish(press(s));
  expect(next.energy).toBe(34);
  expect(finish(press(at(48, next)))).toMatchObject({
    energy: 60,
    status: "won",
  });
});
test("4号日晶直送26，下一钩无法重复命中", () => {
  const s = at(48);
  expect(aim(s).ore?.id).toBe(4);
  const next = finish(press(s));
  expect(next.energy).toBe(26);
  expect(aim(next).ore).toBeUndefined();
  expect(finish(press(next)).energy).toBe(26);
});
test("空钩在发射时扣次，五次后失败", () => {
  let s = at(30);
  expect(aim(s).ore).toBeUndefined();
  for (let i = 4; i >= 0; i--) {
    const out = press(s);
    expect(out.hooks).toBe(i);
    s = finish(out);
  }
  expect(s).toMatchObject({ status: "lost", energy: 0 });
  expect(press(s)).toBe(s);
  expect(act(s, "restart")).toEqual(start());
});
test("伸出连点不重复发射", () => {
  const out = press(start());
  expect(press(press(tick(out)))).toEqual(tick(out));
  expect(out.hooks).toBe(4);
});
test("最后一钩恰好40电优先判胜", () => {
  const blue = finish(press(at(-9)));
  expect(blue.energy).toBe(14);
  const won = finish(press({ ...at(48, blue), hooks: 1 }));
  expect(won).toMatchObject({ status: "won", hooks: 0, energy: 40 });
});
test("摆动和带货暂停后冻结，继续不会穿透", () => {
  for (const s of [tick(start()), haul()]) {
    const paused = act(s, "pause");
    expect(tick(press(paused))).toBe(paused);
    expect(act(paused, "resume")).toEqual(s);
  }
});
test("前排遮挡、同距选小编号，圆周压线有效", () => {
  const ore = { ...level1A[0], x: 180, y: 160 };
  expect(trace(0, [level1A[6], { ...ore, id: 9 }, ore]).ore?.id).toBe(1);
  expect(blast(level1A[6], { x: 180, y: 236 }, [ore]).value).toBe(10);
});
test("没有剩余物体且未达标时失败", () => {
  expect(finish(press({ ...start(), ores: [level1A[6]] })).status).toBe("lost");
});

test("废石回程每秒移动140，途中不再次抓取", () => {
  let s = haul();
  for (let i = 0; i < 60; i++) s = tick(s);
  if (s.hook.phase !== "haul") throw Error();
  expect(s.hook.tip.y).toBeCloseTo(240);
  expect(s.ores).toHaveLength(6);
  expect(finish(s).energy).toBe(0);
});
test.each([
  [330, 14],
  [218, 34],
  [165, 20],
])("策划书废石高度 %i 对应 %i 电", (y, value) => {
  expect(blast(level1A[6], { x: 180, y }, level1A.slice(0, 6)).value).toBe(
    value,
  );
});
