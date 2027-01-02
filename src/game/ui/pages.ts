import { minerals, stations, type Kind } from "../data/mine";
import { catalog, talents } from "../data/talents";
import type { Round } from "../core/round";
import type { Settings, Records } from "../platform/save";
import { ore, box, type Pen } from "./pixels";
import { back, button, gold, label, mint, pale, plate } from "./text";

export type Page =
  | "home"
  | "guide"
  | "book"
  | "settings"
  | "reset"
  | "map"
  | "game"
  | "practice";
export function page(
  c: Pen,
  id: Page,
  s: Round,
  settings: Settings,
  records: Records,
  issue: string,
) {
  box(c, 10, 9, 340, 622, "#09152bed");
  back(c);
  if (id === "guide") {
    label(c, 180, 40, "玩法手册", 22, gold);
    const lines = [
      [
        "01   看准方向，点一下",
        "白框标出最先命中的矿物。",
        "点击矿区、主按钮或按空格出钩。",
      ],
      [
        "02   等它回来，直送入仓",
        "不操作就能获得矿物标注的电量。",
        "粉色日晶值 26 电，废石值 0 电。",
      ],
      [
        "03   回程再点一次，震采",
        "牺牲主货，收走圈内的其他矿。",
        "留意实时预览，废石的圈更大。",
      ],
      [
        "04   送末班车回家",
        "每站达标选一张天赋，2 零件可刷新。",
        "末站左右分账，各 40 电才能点亮。",
      ],
    ];
    lines.forEach(([heading, a, b], i) => {
      const y = 82 + i * 106;
      plate(c, 24, y, 312, 94, "#172b49", "#060d20");
      label(c, 41, y + 20, heading, 16, mint, "left");
      label(c, 41, y + 49, a, 14, "#f8f0cd", "left");
      label(c, 41, y + 73, b, 14, pale, "left");
    });
    button(c, 57, 541, 246, 54, "重播教学", true, 19);
  }
  if (id === "settings") {
    label(c, 180, 40, "设置", 22, gold);
    label(c, 180, 156, "偏好会保存在此浏览器中", 14, pale);
    button(
      c,
      40,
      204,
      280,
      56,
      "画面动效      " + (settings.motion ? "开启" : "关闭"),
      settings.motion,
    );
    button(
      c,
      40,
      290,
      280,
      56,
      "操作提示      " + (settings.tips ? "开启" : "关闭"),
      settings.tips,
    );
    label(c, 180, 415, issue || "暂停后可保存并返回首页", 14, pale);
    label(c, 180, 577, "钩下有光   /   四站内测版", 15, mint);
  }
  if (id === "book") {
    label(c, 180, 40, "矿井图鉴", 22, gold);
    label(
      c,
      180,
      79,
      "最多点亮 " +
        records.best +
        " 站  ·  通关最多剩余 " +
        records.spare +
        " 钩",
      14,
      pale,
    );
    (Object.keys(minerals) as Kind[]).forEach((k, i) => {
      const x = 52 + i * 64;
      ore(c, x, 121, k);
      label(c, x, 156, minerals[k].name + " " + minerals[k].value, 12);
    });
    label(
      c,
      180,
      196,
      "起手与站间天赋     ◆ 已选过 " + records.selected.length + "/12",
      14,
      mint,
    );
    catalog.forEach((id, i) => {
      const t = talents[id],
        y = 228 + i * 32;
      if (!(i % 2)) box(c, 21, y - 14, 318, 30, "#17294a");
      label(
        c,
        31,
        y,
        (records.selected.includes(id) ? "◆ " : "◇ ") + t.name,
        14,
        t.color,
        "left",
      );
      label(c, 107, y, t.description, 13, "#e4f0fa", "left");
    });
  }
  if (id === "map") {
    const station = stations[s.stage];
    label(
      c,
      188,
      37,
      s.map + "   " + station.name + (s.mirror ? " · 镜像" : ""),
      21,
      gold,
    );
    label(
      c,
      180,
      83,
      s.hooks +
        " 钩   /   " +
        (s.stage === 3 ? "左右各 40" : station.target) +
        " 电",
      16,
      mint,
    );
    c.save();
    c.translate(18, 114);
    c.scale(0.9, 0.9);
    box(c, 0, 0, 360, 430, "#102744");
    box(c, 174, 14, 12, 14, gold);
    if (s.stage === 3) box(c, 179, 30, 2, 392, "#43859d");
    for (const o of s.ores) ore(c, o.x, o.y, o.kind);
    c.restore();
    button(c, 55, 540, 250, 54, "返回选牌", true);
  }
  if (id === "reset") {
    label(c, 180, 201, "重新开始？", 26, gold);
    label(c, 180, 251, "将覆盖本局进度，保留图鉴与设置。", 15);
    button(c, 48, 312, 264, 56, "确认开始新路线", true);
    button(c, 48, 391, 264, 52, "保留进度");
  }
}
