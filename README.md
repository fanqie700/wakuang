# 钩下有光

竖屏单机挖矿游戏。末班车停在了地底，能不能用五钩为旧月台补够 40 电？

| 瞄准日晶 | 废石震采 | 月台亮灯 |
| --- | --- | --- |
| ![日晶直送预览](docs/screenshots/aim.png) | ![废石圈中两铜一蓝](docs/screenshots/shock.png) | ![两钩取得60电](docs/screenshots/win.png) |

## 运行

使用 Node.js 24 和 pnpm 11。仓库记录的验证版本为 Node.js 24.22.3、pnpm 11.25.0。

```sh
pnpm install
pnpm dev
```

打开终端给出的地址。点击矿区或底部按钮，也可以按空格。白色角标显示将抓到的第一块矿。抓住后松手等待即可直送，再按一次会消耗主货，获得光圈内被标记的其他矿。右上角可暂停，暂停和结算界面都能重开。

**试一试**　等正下方的废石出现角标，出钩。等回程按钮显示「震采 +34」再点。下一钩瞄准右上的粉色日晶，抓住后不再点，获得 26 电。也可以先直送蓝晶，再直送日晶，刚好 40 电。

## 验证和打包

```sh
pnpm test
pnpm typecheck
pnpm build
pnpm preview
```

构建产物在 `dist/`，可整体部署到静态站点的子目录。通过 HTTP 加载入口。当前仅实现 DAY 01 无牌 1A。没有存档、后端或平台 SDK。

- [设计依据与后续规划](docs/GDD.md)
- [代码架构与一钩的执行过程](docs/ARCHITECTURE.md)
- [调试、复测与构建](docs/DEVELOPMENT.md)
- [原始互动策划书](钩下有光_互动策划书.html)
