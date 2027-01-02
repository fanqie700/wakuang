// 这里的尺寸都是 CSS 像素。宿主能力只在本模块读取。
type Tap = { getMenuButtonBoundingClientRect?: () => unknown };
type Insets = { top: number; right: number; bottom: number; left: number };
export function menuBottom(
  tap: Tap | undefined,
  width: number,
  height: number,
) {
  try {
    if (typeof tap?.getMenuButtonBoundingClientRect !== "function") return 0;
    const rect = tap.getMenuButtonBoundingClientRect() as
      | Partial<DOMRect>
      | undefined;
    if (!rect) return 0;
    const {
      left = 0,
      top = 0,
      right = width,
      bottom = top + (rect.height ?? 0),
    } = rect;
    if (
      ![left, top, right, bottom].every(Number.isFinite) ||
      left >= width ||
      right <= 0 ||
      bottom <= top ||
      bottom > height / 2
    )
      return 0;
    return Math.max(0, bottom);
  } catch {
    return 0;
  }
}
export function readInsets(width: number, height: number): Insets {
  const css = getComputedStyle(document.querySelector("#game")!);
  const px = (value: string) => Math.max(0, parseFloat(value) || 0);
  let capsule = 0;
  try {
    capsule = menuBottom((window as Window & { tap?: Tap }).tap, width, height);
  } catch {
    /* 旧宿主可能在读取桥接对象时抛错 */
  }
  return {
    top: Math.max(px(css.paddingTop), capsule),
    right: px(css.paddingRight),
    bottom: px(css.paddingBottom),
    left: px(css.paddingLeft),
  };
}
export type Region = { x: number; y: number; scale: number };
export function layout(w: number, h: number, insets: Insets) {
  const { top, right, bottom, left } = insets;
  const usableW = Math.max(1, w - left - right),
    usableH = Math.max(1, h - top - bottom);
  // 矿区保持原比例。空间不足时先缩放上下控件，只有极端矮屏才同时缩小矿区。
  const scale = Math.min(w / 360, h / 640, usableH / (430 + 210 * 0.7));
  const ui = Math.min(scale, usableW / 360, (usableH - 430 * scale) / 210);
  const uiX = left + (usableW - 360 * ui) / 2;
  const mineY = Math.max(
    top + 80 * ui,
    Math.min(
      (h - 640 * scale) / 2 + 80 * scale,
      h - bottom - 130 * ui - 430 * scale,
    ),
  );
  const overlay = Math.min(usableW / 360, usableH / 640);
  return {
    field: { x: (w - 360 * scale) / 2, y: mineY, scale },
    header: { x: uiX, y: mineY - 80 * ui, scale: ui },
    controls: { x: uiX, y: mineY + 430 * scale, scale: ui },
    panel: {
      x: left + (usableW - 360 * overlay) / 2,
      y: top + (usableH - 640 * overlay) / 2,
      scale: overlay,
    },
  };
}
export type Layout = ReturnType<typeof layout>;
export function logicalPoint(
  view: Layout,
  x: number,
  y: number,
  modal: boolean,
) {
  const [r, offset] = modal
    ? [view.panel, 0]
    : y < view.field.y
      ? [view.header, 0]
      : y < view.controls.y
        ? [view.field, 80]
        : [view.controls, 510];
  return { x: (x - r.x) / r.scale, y: (y - r.y) / r.scale + offset };
}
