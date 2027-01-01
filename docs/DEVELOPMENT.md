# 开发与验收

## 工具和命令

在仓库根目录操作。验证环境为 Node.js 24.22.3、pnpm 11.25.0。使用 Phaser 3.90.0、TypeScript 5.9.3、Vite 7.3.1 和 Vitest 4.0.18。pnpm-workspace.yaml 只允许 esbuild 执行依赖构建脚本。

| 命令 | 用途 |
| --- | --- |
| `pnpm install` | 按锁文件安装依赖，持续集成使用 `pnpm install --frozen-lockfile` |
| `pnpm dev` | 启动 Vite 开发服务器，终端显示访问地址 |
| `pnpm test` | 运行全部 Vitest 测试并退出 |
| `pnpm exec vitest tests/round.test.ts` | 监听规则测试，修改即重跑 |
| `pnpm typecheck` | 对源码与测试执行严格类型检查 |
| `pnpm build` | 先检查类型，再构建相对路径的 dist 目录 |
| `pnpm preview` | 本机预览现有生产包，改动后须重新构建 |

真机联调可在可信局域网运行 `pnpm dev --host 0.0.0.0`，手机与电脑连接同一网络，打开终端显示的局域网地址。通过远程调试检查输入事件、切后台和横竖屏切换。无需后端或密钥。

## 第一次调试

1. 在浏览器开发者工具的源文件面板打开 src/game/core/round.ts。在 act 的 swing 分支打断点，点击后查看 hooks、elapsed 和 aim(s)。注意切换窗口可能触发自动暂停。
2. 在 collision.ts 的 trace 返回处打条件断点，条件为 `angle === 0`。用测试复现精确角度更稳定。观察 distance 代表钩尖接触距离，end 是接触点，ore 是主货原位。
3. 在 tick 的吸附分支观察编号 7 从 ores 中消失，随后检查 hook.tip 沿中线移动。对高频 update 优先使用条件断点或性能面板，逐帧打印会改变手感。
4. 在 act 的 haul 分支查看 result.shock.collected 和 result.shock.value。对照 tests/round.test.ts 的固定坐标与完整回程两个用例。固定步长未必恰好采到 y=218，实机在预览显示 +34 时点击即可。
5. 如果预览正确但按钮无反应，依次检查 pointerAction 的区域、round.status、hook.phase 和输入是否为键盘自动重复。

## DAY 01 复测表

- 规则与输入共 16 个测试。覆盖摆动、首碰、同距编号顺序、震采边界、回速、直送、空钩、重复输入、尾钩胜利、无矿失败、暂停恢复及界面拦截。
- Chromium 生产包复测使用移动视口触控、键盘和鼠标。两钩得到 34 + 26 电，重开恢复 0 电 5 钩。另用五次空钩验证失败和重开。检查失焦暂停、继续及窗口缩放。
- 截图见 [瞄准](screenshots/aim.png)、[震采](screenshots/shock.png)、[通关](screenshots/win.png)、[失败](screenshots/loss.png)。
- Vite 提示主脚本超过 500 kB。首版包含完整 Phaser，主脚本约 1.22 MB，gzip 约 339 kB。下一步在真机测首屏、弱网和帧耗时，再决定引擎裁剪与缓存方案。当前尚未验证真实 iOS、Android 或 TapTap 宿主。

## Day 02 增量复测

- 使用 pnpm install --frozen-lockfile。新增的 tests/talents.test.ts 和 tests/viewport.test.ts 与原 16 项一起执行，合计 34 项。核对无牌 34、扩腔 52、跳线 44，保价日晶 36、琥珀 28。
- 浏览器输入依次验证选中、确认后仍有 5 钩、出钩、回程再按、预览与最终电量一致、重开。复测跳过、天赋暂停、失焦恢复和五钩空返。检查 360×640、320×568、390×844 高 DPR、横屏和桌面，另在同一页面连续旋转后点击天赋名。只在测试环境模拟胶囊、缺失方法和抛错。
- [平台与两种构建说明](TAPTAP.md)　[模拟胶囊截图](screenshots/day02/capsule.png)
