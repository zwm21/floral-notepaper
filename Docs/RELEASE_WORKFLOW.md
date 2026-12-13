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
npm run build:portable -- --output local-build/portable
```

构建必须从干净 HEAD 开始，产物写入 `local-build/portable/`。脚本使用 `tauri build --no-bundle --no-sign`，只生成未签名的 Windows x64 Portable EXE。

## 4. 动态版本规则

`scripts/build-windows-portable.mjs` 从 `package.json` 和 Git 历史计算版本：

| 项目             | 规则                                                                                      |
| ---------------- | ----------------------------------------------------------------------------------------- |
| `baseVersion`    | `package.json` 中的稳定 `MAJOR.MINOR.PATCH`                                               |
| `buildNumber`    | 上次 `package.json` 版本变更提交到 HEAD 的提交数，不是仓库总提交数；范围为 `0` 到 `65535` |
| `dynamicVersion` | `baseVersion + BBBBB`，其中 `BBBBB` 是左侧补零到 5 位的构建序号                           |
| `windowsVersion` | `baseVersion.BBBBB`，用于 Windows PE 数值版本，不补零                                     |
| 文件名           | `floral-notepaper_<baseVersion>.<BBBBB>-g<shortCommit>-x64[-d<hash>].exe`                 |

示例：

- 基础版本：`1.2.0`
- 构建序号：`6`
- 动态版本：`1.2.0+00006`
- PE 数值版本：`1.2.0.6`
- x64 文件：`floral-notepaper_1.2.0.00006-gfbd71ce-x64.exe`

`shortCommit` 是 Git 生成的 7 位短 commit。构建需要完整 Git 历史，不支持 shallow clone。

## 5. Sidecar

每个 EXE 旁边都会生成同名的 `.exe.build-info.json`，例如：

```text
floral-notepaper_1.2.0.00006-gfbd71ce-x64.exe.build-info.json
```

Sidecar 记录构建来源与版本信息，主要字段包括：

- `schemaVersion`
- `baseVersion`、`dynamicVersion`、`windowsVersion`、`buildNumber`
- `totalCommitCount`、`versionBaseCommit`、`commitsSinceVersion`
- `commit`、`shortCommit`、`branch`
- `arch`（`x64`）、`target`（`x86_64-pc-windows-msvc`）、`artifactStem`
- `dirty`、`dirtyHash`、`builtAt`

Sidecar 不参与应用运行，但用于发布前核验，并应与 EXE 一起上传到 GitHub Release。

## 6. 使用 assert-pe-version.ps1 校验 PE 版本

对 x64 EXE 运行现有校验脚本：

```powershell
pwsh -NoProfile -File scripts/assert-pe-version.ps1 `
  -Path "local-build/portable/floral-notepaper_1.2.0.00006-gfbd71ce-x64.exe" `
  -Version "1.2.0+00006"
```

`-Version` 应传动态版本 `1.2.0+00006`，而不是 PE 数值版本 `1.2.0.6`。脚本会严格比较 EXE 的 `FileVersion` 和 `ProductVersion`；任一不一致都会失败。

## 7. dirty 的含义

当 `git status --porcelain` 非空时，构建为 dirty：

- dirty 不增加 `buildNumber`，也不改变 `dynamicVersion` 或 `windowsVersion`
- 文件名在 `-x64` 后追加 `-d<hash>`，例如 `floral-notepaper_1.2.0.00006-gfbd71ce-x64-d40bc03bb.exe`
- `<hash>` 是 8 位小写十六进制指纹，根据已跟踪改动的二进制 diff，以及未被忽略的未跟踪文件路径和内容计算
- 相同 dirty 内容得到相同指纹；任何已跟踪或未跟踪内容变化都会得到不同指纹
- Sidecar 中会记录 `dirty: true` 和对应的 `dirtyHash`

Release 资产必须来自干净 HEAD，因此文件名不应包含 `-d<hash>`，Sidecar 中应为 `dirty: false`。

## 8. 手动上传 GitHub Release

1. 从干净 HEAD 完成 x64 构建。
2. 核对 Sidecar 中的 `commit`、`arch`、`dynamicVersion` 和 `dirty`，确认 `arch` 为 `x64` 且 `dirty` 为 `false`。
3. 对 EXE 运行 `scripts/assert-pe-version.ps1`，确认 PE 版本通过。
4. 在 GitHub Releases 页面为对应版本创建 Release。
5. 手动上传 x64 EXE 和对应的 `.exe.build-info.json` sidecar。
6. 核对资产名称、x64 标识和版本后再发布 Release。

所有上传的 EXE 均为未签名文件，不依赖外部签名或自动发布服务。

## 9. 手动更新

用户需要手动更新：

1. 从托盘完全退出花笺。
2. 从 GitHub Releases 下载最新的 x64 Portable EXE。
3. 替换旧 EXE，或将新 EXE 放到新的位置运行。
4. 重新启动花笺。

配置仍保存在 `%APPDATA%\floral-notepaper`，笔记仍保存在 `Documents\花笺`（除非用户更改了数据目录）。替换或移动 Portable EXE 不会迁移或删除这些数据，应用也不会自动安装更新。
