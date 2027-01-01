# 钩下有光

竖屏单机挖矿游戏。末班车停在了地底，能不能用五钩为旧月台补够 40 电？

## Day 02 试玩

| 三选一 | 跳线预览 | 达标 |
| --- | --- | --- |
| ![选牌](docs/screenshots/day02/cards.png) | ![震采44电](docs/screenshots/day02/b1.png) | ![点灯](docs/screenshots/day02/win.png) |

在 GitHub Actions 成功运行的「H5 构建与试玩」中下载 offline 产物，解压后用浏览器打开 wakuang-day02.html，无需安装 Node.js。h5 产物解压后得到供静态服务使用的 ZIP。两者都不包含平台凭据。

选择一张天赋后点击「确认出发」。点顶部天赋名可暂停查阅，重开可重选。

- **扩腔**　正下方废石回程时，圈住两铜一蓝和琥珀可得 52 电。
- **跳线**　同一位置从铜粒向外多连一铜，共 44 电。
- **保价**　日晶直接运回 36 电，琥珀直接运回 28 电。

## 本地开发

使用 Node.js 24 和 pnpm 11。仓库记录的验证版本为 Node.js 24.22.3、pnpm 11.25.0。

```sh
pnpm install
pnpm dev
```

打开终端给出的地址。点击矿区或底部按钮，也可以按空格。白色角标显示将抓到的第一块矿。抓住后松手等待即可直送，再按一次会消耗主货，获得光圈内被标记的其他矿。右上角可暂停，暂停和结算界面都能重开。

## 验证和打包

```sh
pnpm test
pnpm typecheck
pnpm build
pnpm build:offline
pnpm pack:h5
pnpm play
```

构建产物在 `dist/`，可整体部署到静态站点的子目录。通过 HTTP 加载入口。当前只启用 1A 和三张起手牌。平台层可选读取宿主胶囊位置。无账号、支付、广告或后台服务。

- [TapTap 中国区 H5 检查与交付](docs/TAPTAP.md)

- [设计依据与后续规划](docs/GDD.md)
- [代码架构与一钩的执行过程](docs/ARCHITECTURE.md)
- [调试、复测与构建](docs/DEVELOPMENT.md)
- [原始互动策划书](钩下有光_互动策划书.html)
