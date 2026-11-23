# SignPath Foundation 代码签名申请准备

目标：为 GitHub Release 中的便携版 exe 和 NSIS 安装包申请 SignPath Foundation
免费代码签名。Microsoft Store 的 MSIX 由商店重新签名，不走本流程。

条件原文：<https://signpath.org/terms>；申请入口：<https://signpath.org/apply>。

## 条件核对

| 条件 | 状态 | 说明 |
|---|---|---|
| OSI 开源许可证，无商业双重许可 | 已满足 | 根目录 `LICENSE` 改为 MIT |
| 不含专有组件 | 已满足 | Apex Q 角度算法与 OCR 代码已移除；`windows_tool` 为公开仓库、MIT。游戏截图、品牌图标属于第三方媒体，见 `THIRD_PARTY_NOTICES.md` |
| 只签自己维护的源码构建产物 | 已满足 | 主仓库与 `xmx-emm/windows_tool` 均由本人维护，CI 从两个公开仓库构建 |
| 已发布、持续维护、功能有说明 | 已满足 | GitHub Releases 已发布多个版本，README 和商店页描述功能 |
| 无恶意软件、无“黑客工具” | 已满足 | 无漏洞扫描或绕过安全机制的功能；远程端口检查只检测用户填写的单个地址 |
| 隐私 | 已满足 | README「隐私说明」：无遥测；更新检查可关闭；在线功能仅在用户主动使用时联网 |
| 修改系统配置前提示 | 已满足 | 修复、注册表、服务类操作均由用户点击触发，管理员操作有 UAC 确认 |
| 提供卸载 | 已满足 | NSIS 安装包自带卸载程序；便携版删除文件即可 |
| 所有成员开启 MFA | **需本人确认** | GitHub 账号与之后的 SignPath 账号都要开启两步验证 |
| 首页与下载页有 Code signing policy | **批准后添加** | 段落见下文，批准前写入会构成不实声明 |
| 每次发布人工审批签名 | 批准后配置 | SignPath 后台由本人审批 |

## 申请表草稿

- Project name：MxTools（萌新工具箱）
- Repository：<https://github.com/xmx-emm/mxtools>
- Additional repository：<https://github.com/xmx-emm/windows_tool>（Rust 依赖，构建时检出）
- License：MIT
- Homepage / download page：<https://github.com/xmx-emm/mxtools/releases>
- Description：Windows desktop toolbox built with Tauri 2 and Vue 3. Manages local
  Apex Legends / PUBG configuration files and launch options, and provides
  Windows maintenance tools (Microsoft Store / OneDrive repair, network repair,
  port forwarding, Remote Desktop settings). No telemetry.
- Artifacts to sign：`MxTools_<version>_x64_setup.exe`（NSIS 安装包）、
  `MxTools_<version>_x64_portable.exe`（便携版）
- Build system：GitHub Actions（`.github/workflows/publish-signed-release.yml`，
  `windows-latest`）
- Maintainers / roles：xmx-emm（Author、Reviewer、Approver）
- Reputation：GitHub 公开仓库、Releases 下载记录、Microsoft Store 上架、Bilibili
  频道 <https://space.bilibili.com/231639322>

## 批准后写入 README 与 Release 说明的段落

```markdown
## Code signing policy

Free code signing provided by [SignPath.io](https://about.signpath.io/),
certificate by [SignPath Foundation](https://signpath.org/).

- Committers and reviewers: [xmx-emm](https://github.com/xmx-emm)
- Approvers: [xmx-emm](https://github.com/xmx-emm)

Privacy policy: see the 隐私说明 section above. This program will not transfer
any information to other networked systems unless specifically requested by the
user or the person installing or operating it, except the optional daily update
check, which can be disabled in Settings.
```

发布脚本生成的 Release 说明也需要带上 “Code signing policy” 链接。

## 批准后的 CI 接入要点

1. SignPath 后台建项目和签名策略，记录 organization id、project slug、
   signing policy slug；API token 存为仓库 secret。
2. 在 artifact configuration 中强制 product name = `MxTools`、product version
   与本次构建一致。
3. 发布流程顺序：
   1. 构建便携版 exe，用 `actions/upload-artifact` 上传。
   2. 用 `signpath/github-action-submit-signing-request` 提交并等待人工审批，下载已签名 exe。
   3. 用已签名 exe 打 NSIS 安装包，再提交一次签名。
   4. 对已签名文件重新生成 Tauri 更新签名（`.sig`）和 `latest.json`。
      Authenticode 签名会改变文件字节，旧 `.sig` 会失效。
4. 上传资产仍按 `AGENTS.md` 的顺序逐个上传：中文便携版、中文安装包，然后是签名和更新清单。
