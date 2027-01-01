import { expect, test } from "vitest";
import { start, act } from "../src/game/core/round";
import { pointerAction } from "../src/game/ui/hud";

test("信息栏、黑边、暂停弹窗不会出钩", () => {
  const s = start();
  expect(pointerAction(s, 100, 40)).toBeUndefined();
  expect(pointerAction(s, 180, 530)).toBeUndefined();
  expect(pointerAction(s, -1, 300)).toBeUndefined();
  expect(pointerAction(s, 324, 36)).toBe("pause");
  expect(pointerAction(s, 180, 300)).toBe("press");
  expect(pointerAction(s, 180, 589)).toBe("press");
  const paused = act(s, "pause");
  expect(pointerAction(paused, 180, 589)).toBeUndefined();
  expect(pointerAction(paused, 180, 369)).toBe("resume");
  expect(pointerAction(paused, 180, 425)).toBe("restart");
});
