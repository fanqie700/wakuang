import { expect, test } from "vitest";
import {
  layout,
  logicalPoint,
  menuBottom,
} from "../src/game/platform/viewport";
test("普通浏览器、缺失方法、宿主异常、无效矩形均回退", () => {
  for (const tap of [
    undefined,
    {},
    {
      getMenuButtonBoundingClientRect() {
        throw Error();
      },
    },
    { getMenuButtonBoundingClientRect: () => ({ bottom: NaN }) },
  ]) {
    expect(menuBottom(tap, 360, 640)).toBe(0);
  }
});
test("胶囊取实际底边，保留 CSS 单位", () => {
  expect(
    menuBottom(
      { getMenuButtonBoundingClientRect: () => ({ top: 24, height: 36 }) },
      390,
      844,
    ),
  ).toBe(60);
});
test.each([
  [360, 640],
  [320, 568],
  [390, 844],
  [844, 390],
  [1280, 800],
])("视口 %i × %i 保持矿区比例和输入对齐", (w, h) => {
  const v = layout(w, h, { top: 60, bottom: 28, left: 8, right: 8 });
  expect(v.header.y).toBeGreaterThanOrEqual(59.999);
  expect(v.controls.y + 130 * v.controls.scale).toBeLessThanOrEqual(h - 27.999);
  for (const [box, offset, x, y, modal] of [
    [v.field, 80, 180, 218, false],
    [v.panel, 0, 150, 560, true],
    [v.header, 0, 325, 28, false],
    [v.controls, 510, 180, 78, false],
  ] as const) {
    const point = logicalPoint(
      v,
      box.x + x * box.scale,
      box.y + y * box.scale,
      modal,
    );
    expect(point.x).toBeCloseTo(x);
    expect(point.y).toBeCloseTo(y + offset);
  }
});
