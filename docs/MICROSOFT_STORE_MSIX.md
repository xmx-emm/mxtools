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

## 3. 提交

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

### 商店描述（中文）

> 萌新工具箱是一款完全免费的游戏配置工具：没有付费功能、没有广告、不收集遥测数据。
>
> **Apex 英雄**
> - 可视化编辑画面配置（videoconfig）、游戏设置和启动项，修改前可预览差异并自动备份。
> - 导入、导出和分享配置预设；可选登录后浏览和发布在线预设。
> - 检查语音包是否完整，提供手动下载指引；诊断常见的游戏启动问题。
>
> **PUBG：绝地求生**
> - 管理启动项和常用配置。
>
> **Windows 工具**
> - 网络修复、远程桌面、文件夹共享、输入法、端口转发、雷蛇鼠标回报率等常用设置。
>
> 本应用只修改本地配置文件和启动选项，不读写游戏内存、不注入代码、不提供任何作弊功能。
>
> 系统更改说明：网络修复、远程桌面、文件夹共享、端口转发等功能会修改 Windows 系统设置，每次操作都需要你确认，并经 Windows UAC 授权后执行。
>
> 本应用为独立第三方工具，与 Electronic Arts、Respawn Entertainment、KRAFTON、PUBG Studios、Razer、Valve 均无关联，也未获其认可。所有商标归各自权利人所有。

### Store description (English)

> MXTools is a completely free game configuration toolkit: no paid features, no ads, no telemetry.
>
> **Apex Legends**
> - Edit video config, game settings and launch options visually, with a diff preview and automatic backups.
> - Import, export and share presets; optionally sign in to browse and publish online presets.
> - Check voice pack completeness with manual download guidance, and diagnose common launch problems.
>
> **PUBG: BATTLEGROUNDS**
> - Manage launch options and common settings.
>
> **Windows tools**
> - Network repair, Remote Desktop, folder sharing, input method, port forwarding and Razer mouse polling rate.
>
> MXTools only edits local configuration files and launch options. It never reads or writes game memory, injects code or provides cheats.
>
> System changes: network repair, Remote Desktop, folder sharing and port forwarding change Windows settings. Each action asks for your confirmation and runs only after Windows UAC approval.
>
> MXTools is an independent third-party tool. It is not affiliated with or endorsed by Electronic Arts, Respawn Entertainment, KRAFTON, PUBG Studios, Razer or Valve. All trademarks belong to their respective owners.

截图使用应用真实界面（1366×768 以上），不要使用游戏官方美术素材。

### 商店图片素材

由 `scripts/make-store-art.py` 生成到 `artifacts/marketing/covers/<版本>/`，需要 Python 和 Pillow。
只使用应用图标和实机截图，不含游戏官方美术；改动界面后重新生成即可：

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
- 内置在线更新关闭，由商店负责更新。
- 开机自启（Run 键）不可用，设置页和雷蛇回报率页隐藏该开关。以后如需支持，要在清单里添加 `StartupTask`。
- 设置页隐藏“应用更新”区（含 GitHub 发布页链接）。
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
