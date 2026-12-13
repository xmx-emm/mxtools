# Microsoft Store (MSIX) 发布

## 1. Partner Center 准备（一次性）

1. 在 Partner Center 注册个人开发者账号（免费），新建应用并保留名称“萌新工具箱”。
2. 打开 **产品管理 → 产品标识**，记下三项值：
   - `Package/Identity/Name`，例如 `12345emm.MxTools`
   - `Package/Identity/Publisher`，例如 `CN=XXXXXXXX-XXXX-...`
   - `Package/Properties/PublisherDisplayName`
3. 隐私政策 URL：https://mxtools.0w0.online/privacy/ （由 mxtools-web 部署）。

## 2. 打包

已保留的产品标识已作为默认值写入 `scripts/msix-manifest.mjs`（公开信息，非机密）：
Name `E07AF1E3.32085AA70E6E3`，Publisher `CN=F6867E07-8222-4811-89A6-2D342305EFCF`，
PublisherDisplayName `小萌新`。如需覆盖，设置 `MXTOOLS_MSIX_*` 环境变量：

```powershell
npm run "build window msix"
```

- 打包已有的 exe：`npm run "build window msix" -- --skip-build`。
- 产物路径：`src-tauri/target/release/<version>/msix/MxTools_<version>.0_x64.msix`。
- 需要安装 Windows 10/11 SDK（提供 makeappx）。
- 包不签名，商店上传后会自动签名。
- 版本号取自 `tauri.conf.json`，格式为 `X.Y.Z.0`。每次提交的版本号必须比上次高。

也可以直接用发布工作流的产物：每次 **Publish signed Windows release** 成功后，
在该次运行页面的 Artifacts 中下载 `microsoft-store-msix`，解压得到 `.msix`。

## 3. 提交

新版本在 Partner Center 中点 **更新**（或“创建新提交”），只替换“程序包”页的 `.msix`，
其余页面沿用上次内容，有变化时再改“商店一览”的描述/截图，然后提交认证。

在“程序包”页上传 `.msix`，然后填写年龄分级、商店描述和截图。

- 隐私政策 URL：https://mxtools.0w0.online/privacy/
- 使用条款（“其他许可条款”）：https://mxtools.0w0.online/terms/
- 支持联系：https://github.com/xmx-emm/mxtools/issues
- 类别：实用工具和工具（Utilities & tools）；价格：免费，无应用内购买。

清单只声明 `internetClient` 和一个受限功能 `runFullTrust`，说明可填：

- `runFullTrust`：桌面 Win32 应用（Tauri/WebView2），需要完整信任才能运行。

不要再添加 `allowElevation`、`unvirtualizedResources` 或其他受限功能：个人开发者账号申请这些功能会按政策 10.6.3 被拒（`tests/scripts/msix-manifest.test.ts` 会拦截）。替代做法：

- 管理员功能（网络修复、远程桌面、文件夹共享等）由用户点击后经 UAC `runas` 以管理员身份重新启动，与 PowerShell 商店版相同，不需要 `allowElevation`。
- 包内写 HKCU 会被重定向到应用私有副本。输入法、右键菜单、用户代理清理这类必须让系统和其他程序看到的 HKCU 写入，经 `src-tauri/src/package_breakaway.rs` 以“脱离包容器”的子进程执行。游戏配置文件是修改已有文件，不受虚拟化影响。

被拒后重新提交：提高版本号后重新打包上传，在“认证说明”里写明已移除 `allowElevation` 和 `unvirtualizedResources`，只保留 `runFullTrust`。

### 商店文案

Partner Center 的描述框是纯文本，不渲染 Markdown：直接复制下面代码块里的内容，
不要带 `>`、`**` 或 `-`，列表用全角“•”。

简短描述（≤ 200 字，显示在“获取”按钮上方）：

```text
免费的 Apex / PUBG 游戏配置工具箱：启动项、画面、键位一键调好，在线预设一键套用。无广告、无付费、不收集遥测。
```

描述（中文）：

```text
萌新工具箱把游戏里藏得很深的配置，整理成一眼看懂的开关。完全免费，没有广告、没有付费功能，也不收集遥测数据。

【Apex 英雄】
• 启动项：FOV、帧率上限、窗口模式、跳过开场动画，勾选即可生成，Steam / EA 账户分别保存
• 画面配置：直接读写 videoconfig，修改前后对照，写入前自动备份
• 游戏设置与键位：按游戏菜单分类，支持搜索，键位直接录制键鼠输入
• 快速预设：竞技画面、常用设置一键套用，可随时撤销
• 在线预设：浏览别人分享的配置，逐项确认后导入；登录后可发布自己的配置
• 语音包：中文语音配其它语言文字，一键下载并生效

【PUBG：绝地求生】
• 管理启动项和常用配置

【Windows 工具】
• 微软商店 / 网络修复、Edge 登录修复、远程桌面、文件夹共享、输入法、端口转发、雷蛇鼠标回报率

【安全说明】
• 只修改本地配置文件和启动选项，不读写游戏内存、不注入代码、不提供任何作弊功能
• 网络修复、远程桌面、文件夹共享、端口转发等会修改 Windows 设置，每次都需要你确认，并经 Windows UAC 授权

本应用为独立第三方工具，与 Electronic Arts、Respawn Entertainment、KRAFTON、PUBG Studios、Razer、Valve 均无关联，也未获其认可。所有商标归各自权利人所有。
```

“此版本中的新增功能”（每次提交更新时替换，取 `docs/releases/{version}.md` 的“本次更新”，同类标签连续）：

```text
【上新】在线预设：浏览、搜索别人分享的 Apex 配置，逐项确认后一键导入
【上新】登录 0w0 账号即可发布自己的配置，本机参数自动去掉
【新增】配置历史可以随时手动存一份快照并命名，命名的快照不会被自动清理
【新增】启动修复会检查当前配音语言的语音包是否缺失或过期
【优化】更新提示改版，下载、校验、安装进度分步显示
【优化】快速预设会提前提示只读锁定，启动项可逐项同步到其他账户
【优化】移除 Apex Q，安装包更小
【修复】切换启动账户时不再悄悄丢掉未保存的启动项修改
【修复】微软商店修复可识别本地代理导致的断网，新增 Edge 登录修复
```

Description (English):

```text
MXTools turns the game settings buried in config files into clear switches. Completely free: no ads, no paid features, no telemetry.

[Apex Legends]
• Launch options: FOV, FPS cap, window mode, skip intro. Tick to build them, saved separately for Steam and EA
• Video config: edit videoconfig directly with a before/after diff and automatic backups
• Game settings and key bindings: grouped like the in-game menu, searchable, bindings recorded from your keyboard and mouse
• Quick presets: apply competitive video and common settings in one click, undo any time
• Online presets: browse shared configs and import them item by item; sign in to publish your own
• Voice packs: pair Chinese voice with another text language, downloaded and applied in one click

[PUBG: BATTLEGROUNDS]
• Manage launch options and common settings

[Windows tools]
• Microsoft Store / network repair, Edge sign-in repair, Remote Desktop, folder sharing, input method, port forwarding, Razer mouse polling rate

[Safety]
• Only edits local configuration files and launch options. Never reads or writes game memory, injects code or provides cheats
• Network repair, Remote Desktop, folder sharing and port forwarding change Windows settings; each action asks for confirmation and runs only after Windows UAC approval

MXTools is an independent third-party tool, not affiliated with or endorsed by Electronic Arts, Respawn Entertainment, KRAFTON, PUBG Studios, Razer or Valve. All trademarks belong to their respective owners.
```

截图使用应用真实界面（1366×768 以上），不要使用游戏官方美术素材。

### 商店图片素材

由 `scripts/make-store-art.py` 生成到 `artifacts/marketing/covers/<版本>/`，需要 Python 和 Pillow。
背景用应用内自带的 Apex 训练场实机画面（轻度模糊、压暗），前景是应用图标和真实界面截图，不含游戏官方宣传美术；改动界面后重新生成即可：

```bash
python scripts/make-store-art.py --version 0.1.3
```

| 用途 | 文件 | 尺寸 |
| --- | --- | --- |
| 2:3 竖版封面（海报图） | `mxtools-0.1.3-store-poster-1440x2160.png` | 1440×2160，标题在上 2/3 |
| 16:9 主视觉（Super hero） | `mxtools-0.1.3-store-hero-1920x1080.png` | 1920×1080 |
| 1:1 方形图（Box art） | `mxtools-0.1.3-store-boxart-2160x2160.png` | 2160×2160 |
| 商店徽标 1:1 | `mxtools-0.1.3-store-logo-1080x1080.png` | 1080×1080，透明底 |
| 商店徽标小图 | `mxtools-0.1.3-store-logo-300x300.png` | 300×300，透明底 |
| 截图（至少 1 张，建议 4 张以上） | `store-screenshots/01…07-*.png` | 1366×768 |

- 海报图必须带产品名，且名字放在画面上 2/3：商店会在下 1/3 叠加文字和渐变。
- 主视觉和方形图不放年龄分级图标、奖项、开发商 logo 或促销语。

### 年龄分级（IARC 问卷）

- 应用类型选“非游戏应用”（工具）。
- 无暴力、性、赌博、毒品内容；不分享用户位置；无应用内购买。
- 存在用户生成内容：在线预设和评论（需登录、可举报、管理员可删除）。如实回答“用户可以互动或分享内容”。
- 预期结果约为 12+ / PEGI 12（因用户互动），以问卷实际结果为准。

### 提交前自检（WACK）

- 在本机用 Windows App Certification Kit 测试已旁加载的包（见第 5 节），重点看“包合规性”“受限功能”“二进制检查”。
- “受限功能”一项只应出现 `runFullTrust`。WebView2 未打包等警告属于全信任桌面应用的预期情况；失败项必须修复。
- 确认安装后能正常启动、卸载后无残留进程；首次启动不需要管理员权限。

## 4. 商店版行为差异

- 商店版带有包标识，关于页显示“微软商店版”。
- 不会自己下载安装更新，由商店负责更新。软件仍会读取官网发布清单，发现新版本时照常弹窗提示，
  按钮改为“前往微软商店更新”，打开商店页面。
- 商店更新要先过审核，通常比官网晚几小时到几天。软件会询问商店是否已经提供这个更新：
  已提供就提示直接去商店更新；还没有就提示“正在微软商店审核中”；查询失败时提示可能仍在审核中。
- 开机自启（Run 键）不可用，设置页和雷蛇回报率页隐藏该开关。以后如需支持，要在清单里添加 `StartupTask`。
- 设置页“应用更新”区保留检查更新，但安装按钮换成“前往微软商店更新”。
- MSIX 不包含 WebView2 运行时。Win11 已自带；Win10 极少数精简系统需要另装 WebView2。

## 5. 本地旁加载测试（可选）

本地安装前，需要自签名证书，并且证书主题要等于 Publisher：

```powershell
$cert = New-SelfSignedCertificate -Type Custom -Subject "CN=F6867E07-8222-4811-89A6-2D342305EFCF" `
  -KeyUsage DigitalSignature -CertStoreLocation Cert:\CurrentUser\My `
  -TextExtension @("2.5.29.37={text}1.3.6.1.5.5.7.3.3", "2.5.29.19={text}")
signtool sign /fd SHA256 /sha1 $cert.Thumbprint <msix>
```

签名后，把证书导入“受信任的人”存储，再双击 `.msix` 安装。

安装后重点验证：

- 管理员功能会弹出 UAC，确认后重新启动并能完成操作。
- 输入法排序/添加/删除、右键菜单开关、网络修复的“清除用户代理”“关闭 WinINet 代理”在注销或重启后仍然生效，并且在系统设置/注册表编辑器里可见（说明写进了真实 HKCU）。
