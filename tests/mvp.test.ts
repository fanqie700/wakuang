import { priceTags } from "../src/game/ui/board";
import { describe, it, expect } from "vitest";
import {
  act,
  start,
  opening,
  finish,
  refresh,
  tick,
  nextStation,
  bonus,
  type Round,
} from "../src/game/core/round";
import { deal, terrain } from "../src/game/core/route";
import {
  practice,
  lessonPress,
  lessonTick,
  waiting,
} from "../src/game/core/lesson";
import { blast, deliver } from "../src/game/core/reward";
import { mapOres, level1A, stations, type Ore } from "../src/game/data/mine";
import { catalog } from "../src/game/data/talents";
import { Saves } from "../src/game/platform/save";

const [c1, c2, blue, sun, amber, , stone] = level1A;
const center = { x: 180, y: 218 };
const copper = (id: number, x: number, y = 218): Ore => ({
  id,
  x,
  y,
  kind: "C",
});
const seeds = { mapSeed: 573, dealSeed: 918, first: true };
const launch = () => act(act(opening(seeds), "A1"), "confirm");
function send(s: Round, degrees: number) {
  const elapsed =
    degrees < 0 ? 2.4 - (degrees * 2.4) / 104 : (degrees * 2.4) / 104;
  let state = act({ ...s, elapsed }, "press");
  for (let i = 0; i < 300 && state.hook.phase !== "swing"; i++)
    state = tick(state);
  expect(state.hook.phase).toBe("swing");
  return state;
}

describe("四站矿图", () => {
  const routes = [
    [3, 4],
    [1, 8],
    [1, 6, 7],
    [1, 2, 3, 6],
    [1, 3, 10, 11, 4],
    [1, 2, 5, 8, 11],
    [1, 5, 2, 6, 12, 13],
    [1, 2, 3, 11, 13],
  ];
  routes.forEach((route, i) => {
    for (const mirror of [false, true])
      it("矿图 " + (i + 1) + " 镜像 " + mirror + " 可按原路径直送通关", () => {
        const stage = i >> 1;
        let s: Round = {
          ...start(),
          stage,
          ores: mapOres(i, mirror),
          hooks: stations[stage].hooks,
        };
        for (const id of route) {
          const o = s.ores.find((item) => item.id === id)!;
          s = send(s, (Math.atan2(o.x - 180, o.y - 22) * 180) / Math.PI);
          expect(s.last?.collected[0].id).toBe(id);
        }
        expect(s.status).toBe("won");
      });
  });
  it("双灯尾钩各算各的，无矿直接结束", () => {
    const s = {
      ...start(),
      stage: 3,
      hooks: 0,
      energy: 104,
      left: 65,
      right: 39,
    };
    expect(finish(s).status).toBe("lost");
    expect(finish({ ...s, energy: 80, left: 40, right: 40 }).status).toBe(
      "won",
    );
    expect(finish({ ...start(), ores: [] }).status).toBe("lost");
  });
  it("教学独立，日晶入仓后可继续，废石精确停在 218", () => {
    let sun = lessonPress({ ...practice("sun"), elapsed: 1.1 });
    let rock = lessonPress(practice("stone"));
    for (let i = 0; i < 250; i++) {
      sun = lessonTick(sun);
      rock = lessonTick(rock);
    }
    expect(sun).toMatchObject({ status: "playing", energy: 26, hooks: 5 });
    expect(waiting(rock)).toBe(true);
    expect(lessonTick(rock)).toBe(rock);
    expect(lessonPress(rock)).toMatchObject({ energy: 34, hooks: 5, held: [] });
  });
});
describe("天赋和分账", () => {
  it("1A 三核心及未触发时的基准", () => {
    const shock = blast(stone, center, level1A);
    expect(shock.value).toBe(34);
    expect(blast(stone, center, level1A, "A1").value).toBe(52);
    expect(blast(blue, center, level1A, "A1").radius).toBe(48);
    expect(blast(stone, center, level1A, "B1").value).toBe(44);
    expect(
      blast(stone, center, [blue, copper(5, 275)], "B1").arc,
    ).toBeUndefined();
    expect(deliver(sun).value).toBe(26);
    expect(deliver(sun, "C1").value).toBe(36);
    expect(deliver(amber, "C1").value).toBe(28);
    expect(deliver(blue, "C1").value).toBe(14);
  });
  it("尾震压线算一次，重复 ID 和主货排除，熔芯平局归左", () => {
    const overlapping = copper(10, 179, 322),
      edge = copper(11, 252, 380);
    const shock = blast(
      stone,
      { x: 180, y: 300 },
      [stone, overlapping, overlapping, edge, copper(12, 253, 380)],
      ["A2", "A3"],
    );
    expect(shock).toMatchObject({ echo: 72, left: 16, right: 10, value: 26 });
    expect(shock.collected.map((o) => o.id)).toEqual([10, 11]);
    expect(
      blast(stone, center, [blue, c2, copper(8, 210)], "A3"),
    ).toMatchObject({ left: 14, right: 26 });
  });
  it("跳线只有一跳，圈外铜不触发熔芯", () => {
    const shock = blast(
      stone,
      center,
      [copper(1, 200), copper(2, 290), copper(3, 350)],
      ["B1", "A3"],
    );
    expect(shock.value).toBe(20);
    expect(shock.arc?.target.id).toBe(2);
  });
  it("3A 蓝桥先于侧袋，剩一个铜不能重复拿", () => {
    const ores = mapOres(4);
    const s = deliver(ores[2], ["B2", "C2"], ores);
    expect(s.collected.map((o) => o.id)).toEqual([3, 11, 1]);
    expect(s.value).toBe(34);
    expect(deliver(ores[2], ["C2", "B2"], ores.slice(1)).value).toBe(24);
    expect(deliver(stone, ["B2", "C2"], [copper(1, 180)]).value).toBe(0);
    expect(deliver(sun, "B2", [copper(1, 296, 125)]).value).toBe(26);
    expect(deliver(blue, "C2", [copper(1, 142, 355)]).value).toBe(14);
    expect(deliver(blue, "B2", [copper(1, 181, 265)])).toMatchObject({
      left: 14,
      right: 10,
    });
  });
  it("蓄电和换挡可同时就绪，震采与落空消耗下一钩状态", () => {
    const prev = deliver(c1, ["B3", "C3", "C2"], [copper(9, 130, 200)]).next;
    expect(prev).toMatchObject({ charged: true, gear: true });
    expect(deliver(sun, ["B3", "C1"], [], prev)).toMatchObject({
      left: 0,
      right: 46,
      next: { charged: false },
    });
    expect(deliver(stone, ["B3", "C3"], [], prev)).toMatchObject({
      value: 0,
      next: { gear: false, charged: false },
    });
    expect(
      blast(sun, center, [], ["C3", "B3", "U2", "C1"], prev),
    ).toMatchObject({
      right: 13,
      radius: 68,
      next: { gear: false, charged: false },
    });
    expect(send({ ...start(), buffs: prev }, 30).buffs).toMatchObject({
      gear: false,
      charged: false,
    });
    expect(blast(stone, center, [c1], "B3").next.charged).toBe(false);
  });
  it("底火只用一次，主圈不超过 120，尾震固定，保温不影响直送", () => {
    const first = blast(stone, center, [], ["A1", "A2", "U3", "C3"], {
      gear: true,
    });
    expect(first).toMatchObject({ radius: 120, echo: 72 });
    expect(blast(stone, center, [], "U3", first.next).radius).toBe(76);
    expect(blast(stone, center, [], "U3", deliver(sun, "U3").next).radius).toBe(
      92,
    );
    expect(deliver(sun, "U2").value).toBe(26);
    expect(blast(stone, center, [], "U2").value).toBe(0);
  });
  it("备索只退首次空返，空爆不退", () => {
    const s: Round = { ...start(), held: ["U1"] };
    const first = send(s, 30);
    expect(first.hooks).toBe(5);
    expect(send(first, 30).hooks).toBe(4);
    let empty = act(s, "press");
    for (let i = 0; i < 100 && empty.hook.phase !== "haul"; i++)
      empty = tick(empty);
    empty = act(empty, "press");
    for (let i = 0; i < 80; i++) empty = tick(empty);
    expect(empty.hooks).toBe(4);
    expect(empty.buffs.spareUsed).toBeFalsy();
  });
});
describe("路线与检查点", () => {
  const win: Round = {
    ...launch(),
    status: "won",
    energy: 52,
    left: 52,
    buffs: { charged: true, gear: true, blasted: true, spareUsed: true },
  };
  const offer = nextStation(win);
  it("奖励压线与上限，清空增益和电量，禁止重复领奖", () => {
    expect(bonus({ ...win, energy: 51 })).toBe(1);
    expect(bonus({ ...win, parts: 4 })).toBe(1);
    expect(offer).toMatchObject({ energy: 0, hooks: 5, buffs: {}, parts: 3 });
    expect(nextStation(offer)).toBe(offer);
    const end = { ...win, stage: 3 };
    expect(nextStation(end)).toBe(end);
    expect(bonus(end)).toBe(0);
  });
  it("主系、跨系、通用，抽空回填，不重复发牌", () => {
    expect(offer.choices.map((t) => t[0])).toEqual([
      "A",
      expect.stringMatching(/[BC]/),
      "U",
    ]);
    for (let i = 0; i < 60; i++) {
      const choices = deal(["B1", "B2", "B3"], i);
      expect(new Set(choices).size).toBe(3);
      expect(choices.some((t) => t.startsWith("B"))).toBe(false);
    }
  });
  it("只换一格，钱不足、已刷新、无替代不扣款", () => {
    const next = refresh(offer, 1);
    expect(next.parts).toBe(1);
    expect(next.choices).toEqual([
      offer.choices[0],
      expect.not.stringMatching("^" + offer.choices[1] + "$"),
      offer.choices[2],
    ]);
    expect(refresh({ ...next, parts: 4 }, 0).parts).toBe(4);
    expect(refresh({ ...offer, parts: 1 }, 0).parts).toBe(1);
    const full = {
      ...offer,
      held: catalog.filter((t) => !offer.choices.includes(t)),
    };
    expect(refresh(full, 1)).toBe(full);
  });
  it("同图重试重发，地图不受发牌种子影响", () => {
    const retry = act(refresh(offer, 0), "restart");
    expect(retry).toEqual(opening(seeds));
    const next = act(act(retry, "A1"), "confirm");
    expect(
      refresh(nextStation({ ...next, status: "won", energy: 52 }), 0),
    ).toEqual(refresh(offer, 0));
    expect(terrain({ ...seeds, dealSeed: 789 }, 3)).toEqual(terrain(seeds, 3));
    expect(terrain(seeds, 0)).toMatchObject({ map: "1A", mirror: false });
  });
  it("暂停、刷新和结算可恢复，坏档和禁用存储可降级", () => {
    const data = new Map<string, string>();
    const saves = new Saves(() => ({
      getItem: (k) => data.get(k) ?? null,
      setItem: (k, v) => data.set(k, v),
    }));
    saves.write("settings", { tips: false, motion: false, taught: true });
    for (const s of [
      act(act(launch(), "press"), "pause"),
      refresh(offer, 2),
      win,
    ]) {
      saves.write("run", s);
      expect(saves.run()).toEqual(s);
    }
    expect(saves.settings().motion).toBe(false);
    for (const raw of [
      "{",
      '{"version":0}',
      JSON.stringify({ version: 1, data: { ...win, ores: [{}] } }),
    ]) {
      data.set("glow.run", raw);
      expect(saves.run()).toBeUndefined();
    }
    const blocked = new Saves(() => {
      throw Error();
    });
    expect(blocked.run()).toBeUndefined();
    expect(() => blocked.write("run", win)).not.toThrow();
  });
});

it("八图及镜像标价不会盖住矿心或其他标价", () => {
  for (let i = 0; i < 8; i++)
    for (const mirror of [false, true]) {
      const ores = mapOres(i, mirror);
      const tags = [...priceTags(ores).values()];
      for (const { x, y, w } of tags) {
        expect(
          ores.some(
            (m) => Math.abs(m.x - x) < w / 2 + 15 && Math.abs(m.y - y) < 24,
          ),
          JSON.stringify({ i, mirror, x, y }),
        ).toBe(false);
        expect(
          tags.filter(
            (t) => Math.abs(t.x - x) < (w + t.w) / 2 && Math.abs(t.y - y) < 18,
          ),
        ).toHaveLength(1);
      }
    }
});
