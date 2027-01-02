# 裁月 · 雨巷篇

第一幕「门底下有人」。Unity 6.0 LTS 2D 工程独立放在仓库的 SilkEclipse 目录。策划原文见 [Design.md](Documentation/Design.md)。

| 首页 | 双灯护盾 | 听霖收伞 | 裁线共鸣 |
|---|---|---|---|
| ![首页](Documentation/Shots/home.png) | ![道中](Documentation/Shots/shield.png) | ![收伞](Documentation/Shots/close.png) | ![反击](Documentation/Shots/cut.png) |

## 立即试玩

从本次 GitHub Actions 的 **SilkEclipse-Offline-HTML** 产物解压出 SilkEclipse.html，用桌面浏览器打开。第一次点击后才会启用声音。无外部资源请求，所有图片、字体、音频与代码已内嵌。浏览器原型与 Unity 共用 C# 规则和绘制指令。截图来自离线 Chromium，本次云环境未安装 Unity，尚未完成 Unity 导入、Play 和平台构建验证。

| 操作 | 键鼠 | 触屏 |
|---|---|---|
| 飞行 / 瞄准 | 方向键、WASD 或鼠标相对拖动，自动开火 | 拖动任意空白区 |
| 收翼慢移 | 按住 Shift | 点慢移切换 |
| 裁线 | 按住 X 拉线，横穿弹群再松开 | 点裁线，移动后再点裁断 |
| 选择 / 确认 | 左右切换，Enter 或空格确认，也可直接点击 | 选中后点确认 |
| 暂停 / 音乐 | P 或 Esc 暂停，M 切换音乐 | 右上角暂停，首页设置 |
| 回敲 | 数字键 1 短、2 长 | 点短或长 |

第一次点「开始夜行」播六镜序章，主动跳过或播完才标记已看。教学等首次移动后开始计时，可以跳过。只有半径 2.7 的白心判弹，擦弹回线。第四波先拆橙灯给机关鸮卸盾。第二波后选武器，第四波后进第二轴，第五波后一次裁中至少六发可强化三秒。打完听霖四章可选择回敲，两短一长得 3000 分，答错可重试。选针法、换装后显示战绩。

- 续关回到本波或本弹章开头，恢复基础生命与丝线，分数归零，已领线轴保留。退出到首页再继续使用段首检查点，未结束的段落需重打。
- 练习可以直接选择十段之一及武器、轴数与针法。幕末换装会带入练习配置，成绩仍记录实际使用的武器。正式新局从双针开始。当前只有第一幕。
- 常、险难度分别记分。旧事收录剧情、双方战败插画、信件与所选针法。浏览器使用 localStorage，Unity 使用 PlayerPrefs，两者存档独立。部分浏览器会按文件路径隔离或禁止本地存档。

## 用 Unity 打开

1. 通过 Unity Hub 安装 **6000.0.38f1**，需要 Web 构建时添加 Web Build Support。首次打开需让 Package Manager 恢复清单中的包。
2. 解压 **SilkEclipse-Unity-Source** 产物及其中的工程 ZIP，或检出本分支。用 Hub 添加直接包含 Assets、Packages 和 ProjectSettings 的 SilkEclipse 文件夹。
3. 打开 `Assets/Scenes/Boot.unity`，按 Play。相机、监听器和 SilkHost 已序列化，运行时创建音轨并分片，不用拖 Inspector 引用。可用菜单「Silk → 检查资源与入口」校验贴图尺寸、中文字体、音乐并重设启动场景。
4. 2017 Intel Mac 建议先用 420×744 的 Game 视图，关闭其他重型工具，必要时在设置关闭雨丝与粒子。内存及帧率需在目标机器测量。

退出编辑器后，在工程根目录依次运行所需命令。脚本默认使用 macOS Hub 标准路径，可设置 UNITY_EDITOR 指向 Unity 可执行文件。

```bash
bash Tools/unity.sh test  # EditMode 与 PlayMode，结果及日志在 Build
bash Tools/unity.sh web   # Build/Web 及 Build/SilkEclipse-Web.zip
bash Tools/unity.sh serve # 在本机 8300 端口提供已构建的 Web 目录
bash Tools/unity.sh mac   # Build/Mac/SilkEclipse.app
```

Web 构建需要通过 HTTP 打开。只有单文件浏览器原型支持直接双击。Mac 的签名、公证与分发未配置。

## 模块与扩展

| 文件 | 改动入口 |
|---|---|
| Assets/Scripts/Core/Game.cs | Journal 版本与检查点、输入分发、状态流转。Step 每次仅推进 1/60 秒。Clock 计镜头，World 计受拉线影响的敌方时间。 |
| Core/Formation.cs、Patterns.cs | 出场帧、敌人序号及坐标，灯灵与机关鸮、听霖四段的出招时序。增加一波时同步补名字、提示与段落转换。 |
| Core/Combat.cs、Weapons.cs | 对象池、白心、线段最近点、击中、擦弹、穿透去重、射击与反击。弹体用尾元素交换回收。 |
| Core/Choreography.cs、Board.cs | 阿梭分翼、飘带与收线，听霖拨骨、收伞、锁定及破伞。预告与弹型读取相同的 BossPose。 |
| Core/Draw.cs、Story.cs | ICanvas 绘制与热区、对话文本、分镜、插画与回信。零件轮廓在 Assets/Resources/Parts.json。 |
| Assets/Scripts/View | SilkHost 负责安全区、输入、失焦、固定步进和存档，Canvas2D 缓存贴图与分片，Soundscape 管理配乐、雨声和短音效。 |
| Assets/Editor/Assembly.cs | 图集导入规则、资源检查及批处理平台构建。 |
| Tools/Rules、Preview/browser.js | 用 Roslyn 从 Core 导出浏览器可用的规则和绘制代码。JS 只适配输入、声音、Canvas、存储与时钟。 |

使用附件提供的六张原画及 Moon.mp3，沿用 Reference 的阵列、相对移动等设计。战斗动作采用手标多边形分层与程序伞骨，开场与胜败采用插画分镜、字幕和环境声，未配人声。中文字体为 Noto Serif CJK SC Bold 子集，见 [字体授权](Documentation/FontLicense.txt)。新增文案需同步补充字形。

## 可重跑的测试和打包

使用 .NET 8 SDK、Node、Python 3。命令从 SilkEclipse 目录运行。

```bash
dotnet run --project Tools/Rules
node --check Build/game.js
python3 Tools/package.py
python3 Tools/verify.py
python3 -m pip install playwright==1.55.0
python3 -m playwright install --only-shell chromium
python3 Tools/browser_test.py
```

可设置 CHROMIUM 指向已有 Chromium。断网测试接管浏览器帧时钟，通过键盘、触摸和鼠标操作，只读游戏状态，截图写入 Build/Shots。规则回归还会独立用三种武器各打一遍六波四章。verify.py 核查资源 GUID、入口关联、图集、内嵌资源与工程 ZIP。CI 不需要 Unity 许可证，只覆盖上述流程。

导出器只支持目前 Core 使用的 C# 语法子集。Core 不使用重载、继承、LINQ 或 Unity API。取整要显式表达。引入新语法时需同步扩展 Emitter.cs 并对比双端结果。生成的 Build/game.js 和打包文件无需提交。
