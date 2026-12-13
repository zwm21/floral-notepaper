# Windows x64 Portable 构建与手动发布

本文面向花笺维护者，说明 Windows x64 Portable EXE 的基础版本同步、干净 HEAD 构建、动态版本规则、PE 校验和手动 GitHub Release 发布。发布产物仅包含 x64 未签名 Portable EXE，构建、上传和更新均由维护者或用户手动完成。

## 1. 同步基础版本

使用项目脚本同步基础版本：

```bash
npm run version:sync -- 1.2.3
```

脚本会更新：

- `package.json` 的 `version`
- `src-tauri/tauri.conf.json` 的 `version`
- `src-tauri/Cargo.toml` 的 package `version`

基础版本必须是稳定的 `MAJOR.MINOR.PATCH`，不能包含 `v` 前缀、预发布后缀或构建元数据；每一段都不能大于 `65535`。同步后按项目约定更新 `package-lock.json` 与 `src-tauri/Cargo.lock`，并提交版本变更。

## 2. 确认干净 HEAD

发布构建必须从干净 HEAD 开始：

```bash
git status --short
```

命令必须没有输出。已暂存、未暂存的已跟踪改动，以及未被忽略的未跟踪文件都会使工作区变为 dirty。dirty 构建只用于本地调试，不作为 GitHub Release 资产。

## 3. 构建 Windows x64 Portable EXE

在 Windows 上运行：

```bash
npm run build:portable
```

脚本使用 `tauri build --no-bundle --no-sign`，只生成未签名的 Windows x64 Portable EXE，并按 PotatoVN 的发布目录形式输出：

```text
publish/
  floral-notepaper-1.2.0.6-x64-portable/
    floral-notepaper.exe
```

每个版本使用独立目录，目录内只保留运行文件。构建过程中的 commit、分支、提交数和 dirty 信息会打印到控制台，不生成额外 sidecar 文件。

## 4. 动态版本规则

`scripts/build-windows-portable.mjs` 从 `package.json` 和 Git 历史计算版本：

| 项目             | 规则                                                                                      |
| ---------------- | ----------------------------------------------------------------------------------------- |
| `baseVersion`    | `package.json` 中的稳定 `MAJOR.MINOR.PATCH`                                               |
| `buildNumber`    | 上次 `package.json` 版本变更提交到 HEAD 的提交数，不是仓库总提交数；范围为 `0` 到 `65535` |
| `dynamicVersion` | `baseVersion + buildNumber`，不补零                                                       |
| `windowsVersion` | `baseVersion.buildNumber`，用于 Windows PE 数值版本                                       |
| 发布目录         | `floral-notepaper-<baseVersion>.<buildNumber>-x64-portable[-d<hash>]`                     |
| 运行文件         | `floral-notepaper.exe`                                                                    |

示例：

- 基础版本：`1.2.0`
- 构建序号：`6`
- 动态版本：`1.2.0+6`
- PE 数值版本：`1.2.0.6`
- 发布目录：`publish/floral-notepaper-1.2.0.6-x64-portable/`
- 运行文件：`publish/floral-notepaper-1.2.0.6-x64-portable/floral-notepaper.exe`

构建需要完整 Git 历史，不支持 shallow clone。

## 5. 使用 assert-pe-version.ps1 校验 PE 版本

对 x64 EXE 运行现有校验脚本：

```powershell
pwsh -NoProfile -File scripts/assert-pe-version.ps1 `
  -Path "publish/floral-notepaper-1.2.0.6-x64-portable/floral-notepaper.exe" `
  -Version "1.2.0+6"
```

`-Version` 应传动态版本 `1.2.0+6`，而不是 PE 数值版本 `1.2.0.6`。脚本会严格比较 EXE 的 `FileVersion` 和 `ProductVersion`；任一不一致都会失败。

## 6. dirty 的含义

当 `git status --porcelain` 非空时，构建为 dirty：

- dirty 不增加 `buildNumber`，也不改变 `dynamicVersion` 或 `windowsVersion`
- 发布目录名在 `-portable` 后追加 `-d<hash>`，例如 `floral-notepaper-1.2.0.6-x64-portable-d40bc03bb/`
- `<hash>` 是 8 位小写十六进制指纹，根据已跟踪改动的二进制 diff，以及未被忽略的未跟踪文件路径和内容计算
- 相同 dirty 内容得到相同指纹；任何已跟踪或未跟踪内容变化都会得到不同指纹

Release 资产必须来自干净 HEAD，因此发布目录名不应包含 `-d<hash>`。

## 7. 手动上传 GitHub Release

1. 从干净 HEAD 完成 x64 构建。
2. 确认构建日志中的 `arch` 为 `x64`、`dirty` 为 `no`。
3. 对 EXE 运行 `scripts/assert-pe-version.ps1`，确认 PE 版本通过。
4. 在 GitHub Releases 页面为对应版本创建 Release。
5. 手动上传发布目录中的 `floral-notepaper.exe`。
6. 核对资产名称和版本后再发布 Release。

所有上传的 EXE 均为未签名文件，不依赖外部签名或自动发布服务。

## 8. 手动更新

用户需要手动更新：

1. 从托盘完全退出花笺。
2. 前往 [GitHub Releases](https://github.com/Achilng/floral-notepaper/releases/latest) 下载最新的 x64 Portable EXE。
3. 关闭旧进程，用新 EXE 覆盖旧 EXE。
4. 重新启动花笺。配置和笔记仍保留在原有数据目录中。
