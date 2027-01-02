# 钩下有光

竖屏单机像素挖矿。驾驶检修车穿过旧月台、转辙道、深水井和双灯桥，送地底末班车回家。

## 直接试玩

在当前功能分支成功的 GitHub Actions「H5 构建与试玩」中下载名字含提交号的 **wakuang-mvp-offline** 产物，解压后双击 `wakuang-mvp.html`，用浏览器打开即可。图片和游戏都已内嵌，无需安装 Node.js。**wakuang-mvp-h5** 产物内另有供 HTTP 服务使用的 ZIP。

| 首页 | 起手选牌 | 回程震采 |
| --- | --- | --- |
| ![月台](docs/screenshots/mvp/home.png) | ![选牌](docs/screenshots/mvp/select.png) | ![震采52电](docs/screenshots/mvp/shock.png) |
| 站间选牌 | 双灯桥 | 结局 |
| ![站间](docs/screenshots/mvp/between.png) | ![双灯](docs/screenshots/mvp/dual.png) | ![通关](docs/screenshots/mvp/win.png) |

先看右上角矿图，选一张天赋并确认。首次可跟随教学直送日晶，再震采废石。教学可跳过，在「玩法」里重播。正式局点顶部天赋区可查阅组合。白框显示当前方向的首个目标。

- **扩腔**　正下方废石回程时，圈住两铜一蓝和琥珀可得 52 电。
- **跳线**　同一位置从铜粒向外多连一铜，共 44 电。
- **保价**　日晶直接运回 36 电，琥珀直接运回 28 电。

每站以电量为目标。前三站分别需要 40、54、70 电，各 5 钩。过站拿零件，再选一张牌，2 零件可刷新指定卡位一次。末站有 6 钩，左右各 40 电，溢出不能转移。失败或通关都能从首站同图重试或换线。

「保存并返回首页」保留本局。存档仅在当前浏览器中，换设备、移动离线文件或清空网站数据可能丢失进度。关闭本地存储时仍可单次游玩。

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

构建产物在 `dist/`，可整体部署到静态站点的子目录。通过 HTTP 加载入口。四站各有两张可镜像矿图，共十二张天赋。平台层可选读取宿主胶囊位置。无账号、支付、广告或后台服务。

- [TapTap 中国区 H5 检查与交付](docs/TAPTAP.md)

- [设计依据与后续规划](docs/GDD.md)
- [代码架构与一钩的执行过程](docs/ARCHITECTURE.md)
- [调试、复测与构建](docs/DEVELOPMENT.md)
- [原始互动策划书](钩下有光_互动策划书.html)
