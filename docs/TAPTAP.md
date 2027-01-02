# 中国大陆 TapTap H5 交付手册

当前是独立 H5，入口为 index.html。只使用宿主可选注入的 window.tap，不覆盖真实对象，不要求登录。没有 game.json、H5 内购或平台离线服务。

## 试玩与打包

- Node.js 24.22.3、pnpm 11.25.0、Python 3（ZIP 使用标准库）。`pnpm install --frozen-lockfile` 安装锁定的 @taptap/cli 2026.12.31，仅开发使用。发行包的 npm 包装器要求 Node.js 16 以上，自带 Linux x64/arm64/riscv64、macOS 与 Windows x64/arm64 二进制。本次使用 Linux x64。无头预览另需 Chrome、Chromium 或 Edge。
- `pnpm build:h5` 执行类型检查和 Vite 相对路径构建，再以 `pnpm pack:h5` 校验运行资源、打 ZIP 并在临时目录解压逐字节复核。release/wakuang-mvp-h5.zip 直接包含 index.html 和 assets 下的哈希脚本、首页 PNG。脚本引用的背景文件必须与实际清单一致。新增外部素材时先扩展白名单和引用检查。使用 HTTP 子路径加载解压目录，在网络面板确认入口和资源都返回 200 并实际出钩。
- `pnpm play` 从 dist 提供 4173 端口私有试玩。云环境休眠后在原任务重启。仅开通 Environment → HTTP Previews → 4173 → Apply → Apply to this chat。如预览主机被 Vite 拒绝，用当前已验证的预览域名设置 __VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS，不使用通配符。
- `pnpm build:offline` 单独生成 release/wakuang-mvp.html。把 Phaser、首页 PNG、游戏和样式放在同一个文件，断网用桌面浏览器直接打开。手机的文件预览器可能禁止脚本。此文件不交给平台。
- Actions 在功能分支 push 及面向 main 的 PR 上以只读权限运行，分别下载名称含提交号的 offline 与 h5 产物。解开 Actions 外包装即可获得 HTML 或平台 ZIP。PR 的合并测试提交与功能分支提交可能不同。

## 本地 CLI 检查

以下命令无需平台登录，包管理器脚本调用本地 taptap-cli。检查工具版本和命令参数时使用 pnpm exec taptap-cli version 与子命令 --help。

```sh
pnpm tap:check
pnpm tap:build
pnpm tap:preview
pnpm tap:inspect
pnpm tap:logs
pnpm exec taptap-cli development preview stop --port 4193
```

- 源码使用 development check --runtime h5 --region cn --dir ./src --json，当前扫描 23 个源文件。Android、iOS 静态检查通过。development build check ./dist --json 识别 h5、根入口及其运行资源，共三个文件。工具从 dist 寻找项目描述和嵌套构建目录，报告 package_json_missing 警告和 build_dir_missing 提示。请核实 h5_upload_dir，不将 package.json 复制进运行包。
- 预览采用 web 无头模式，4193 与 4173 分开。无法定位浏览器时追加 --browser-path 指定可执行文件。会话目录需要可写，在同一用户环境执行各项命令，端口冲突时勿替换无关进程。CLI 的本地地址不作远程入口。
- iPhone 15 Pro 竖屏模拟为 393×852、DPR 3。inspect 无横向溢出，日志 error、exception 为零。canvas_only_uninspected 表示无法透过 DOM 检查游戏内部控件。需实际点击复核，另做 Android 与 iOS 宿主真机测试。
- 页面声明 viewport-fit=cover，100vh 回退到支持时的 100dvh。平台层以 CSS 像素读取 env 和可用胶囊底边，取较大值，禁止相加或再乘 DPR。示例中顶边 45、胶囊底 72，使用 72。无 tap、部分桥接、无效返回值和抛错均回退到 CSS。矿区等比绘制，控件与弹窗分别映射，旋转、恢复时重算。

## 登录与只读核对

内测版仅执行免登录开发检查。授权必须由账号持有人在可信环境执行 `pnpm exec taptap-cli auth login`，在命令返回的官方浏览器授权页确认账号与权限，回终端等待完成，再用 `pnpm exec taptap-cli auth status` 核实。不要在聊天中传密码、Cookie、设备码或 Token。若官方站点访问失败，先核实网络策略。凭据不放入前端、仓库、日志或工作流。

以下示例假设使用 pnpm exec 运行项目内 CLI。先通过开发者后台和只读 developer 命令核实账号、开发者 ID、应用 ID、名称和 H5 类型，不按同名推断。DEV_ID、APP_ID 由已核实的目标提供。缺任一项就停止平台操作。先查看 schema，再查支持的类型，只有明确支持 H5 才查版本。

```sh
pnpm exec taptap-cli schema package-management get-available-package-types
pnpm exec taptap-cli schema package-management list-h5-packages
pnpm exec taptap-cli package-management get-available-package-types --dev-id "$DEV_ID" --app-id "$APP_ID" --json
# 仅确认 H5 可用后
pnpm exec taptap-cli package-management list-h5-packages --dev-id "$DEV_ID" --app-id "$APP_ID" --data '{"page":1,"page_size":20}' --json
```

## 预检和单独授权

为指定版本准备稳定的 INTENT_KEY。重新核实上传帮助、分支完整 SHA、dist 内容、包大小、方向和目标。缺变量不执行。以下命令仅作预检记录，可能读取线上元数据，本次未运行。

```sh
pnpm exec taptap-cli upload-h5-package ./dist --dev-id "$DEV_ID" --app-id "$APP_ID" --screen-orientation 1 --idempotency-key "$INTENT_KEY" --dry-run --json
```

1. 报告应用名、开发者及 ID、应用 ID、提交 SHA、包大小、竖屏方向 1 和预检结果。等待用户对**本次具体版本**另行批准。
2. 仅获准后，对同一构建、同一目标和同一幂等键将上面的 --dry-run 换为 --yes。顶层命令已负责上传、解析、创建 H5 版本，勿重复创建。状态不明先查询上传状态和版本列表，不盲重试。
3. 用 list-h5-packages 核实同一版本的 package_id、screen_orientation。查询结果中的 package_id 是 H5 版本 ID，不能用 artifact_id 或解析包 ID。确认权限和版本后才可在私有目录生成并私下交付自测码。命令使用当前帮助要求的整数版本 ID。

```sh
pnpm exec taptap-cli test-qr-code --dev-id "$DEV_ID" --app-id "$APP_ID" --data "{\"package_id\":$H5_VERSION_ID}" --output release/qr-private.png --json
```

需绑定草稿或更多权限时停止并说明。自测码不进 Git 和 Actions。二维码生成与通过真机验收分开记录。真实上传、绑定、改后台、提审、开放测试和上线各有授权边界，不自动执行。

## 发布前复核

- 逐项核实资质、备案、隐私、版权、目标账号、H5 包大小限制和平台最新规范。确认同版 iOS 与 Android 实机可启动、首屏与胶囊无冲突、旋转触控准确、切后台冻结、性能和弱网可接受。
- 后续接入登录前核对 H5 能力、账户授权、隐私告知与失败回退。成就和排行榜需先有对应服务配置、标识和可信成绩校验。云存档需身份、授权、冲突处理与版本迁移。激励视频需核实资格、广告位、用户主动选择和完整播放奖励去重。本版均未接入。
- 本环境访问下列官方正文时代理返回 403。上述命令依据已安装版本的帮助、内置 schema、API 索引及实测。发行资质、实时限制、授权页面流程与宿主实际返回值仍需按最新官方正文复核。

[CLI](https://developer.taptap.cn/docs/zh-cn/developer/agents/cli/) · [H5 发行](https://developer.taptap.cn/docs/zh-cn/product/publish/h5/) · [H5 适配](https://developer.taptap.cn/docs/zh-cn/developer/minigame/engines/h5-adaptation/) · [开发检查](https://developer.taptap.cn/docs/zh-cn/developer/agents/cli/development/) · [包体管理](https://developer.taptap.cn/docs/zh-cn/developer/agents/cli/packages/)
