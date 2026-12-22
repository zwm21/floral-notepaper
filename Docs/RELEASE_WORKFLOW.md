# Windows x64 Portable 构建与自动发布

本文面向花笺维护者，说明 Windows x64 Portable EXE 的基础版本同步、动态版本规则、GitHub Actions 自动构建与发布，以及 Release 资产校验。发布产物为未签名的 `.7z` 便携包，并附带 SHA256 校验文件。

## 1. 自动发布触发

`.github/workflows/release.yml` 支持以下事件：

| 事件                          | 行为                                                                 |
| ----------------------------- | -------------------------------------------------------------------- |
| push 到 `main`                | 运行完整检查、构建 portable、打包 `.7z` 并发布 GitHub Release        |
| PR 到 `main`                  | 运行完整检查、构建 portable 并上传 workflow artifact，不创建 Release |
| 在 `main` 上手动运行 workflow | 与 push 到 `main` 相同，用于补发或重跑                               |

每次发布使用动态版本生成唯一 tag，例如 `v1.2.0.28`。Release 标题为 `花笺 <dynamicVersion>`，说明由 GitHub 根据提交历史自动生成。

## 2. 同步基础版本

基础版本仍由维护者手动同步：

```bash
npm run version:sync -- 1.2.3
```

脚本会更新：

- `package.json` 的 `version`
- `src-tauri/tauri.conf.json` 的 `version`
- `src-tauri/Cargo.toml` 的 package `version`

基础版本必须是稳定的 `MAJOR.MINOR.PATCH`，不能包含 `v` 前缀、预发布后缀或构建元数据；每一段都不能大于 `65535`。同步后按项目约定更新 `package-lock.json` 与 `src-tauri/Cargo.lock`，并提交版本变更。

工作流会在构建前校验三处版本一致，不一致时直接失败。

## 3. 动态版本规则

`scripts/build-windows-portable.mjs` 从 `package.json` 和 Git 历史计算版本：

| 项目             | 规则                                                                    |
| ---------------- | ----------------------------------------------------------------------- |
| `baseVersion`    | `package.json` 中的稳定 `MAJOR.MINOR.PATCH`                             |
| `buildNumber`    | 上次 `package.json` 版本变更提交到 HEAD 的提交数，范围为 `0` 到 `65535` |
| `dynamicVersion` | `baseVersion.buildNumber`，不补零，用于 CLI、关于页面和 Release tag     |
| `windowsVersion` | `baseVersion.buildNumber`，用于 Windows PE 数值版本和产物命名           |
| 发布目录         | `floral-notepaper-<baseVersion>.<buildNumber>-x64-portable[-d<hash>]`   |
| Release tag      | `v<dynamicVersion>`                                                     |

Tauri 配置内部仍需合法 semver，因此构建脚本会单独生成 `baseVersion+buildNumber` 供构建使用；随后将 EXE 版本资源改写为点号。CLI、关于页面、产物命名和 Release tag 均使用点号版本。

示例：

- 基础版本：`1.2.0`
- 构建序号：`28`
- 动态版本：`1.2.0.28`
- PE 数值版本：`1.2.0.28`
- Release tag：`v1.2.0.28`
- 发布目录：`publish/floral-notepaper-1.2.0.28-x64-portable/`

构建需要完整 Git 历史，因此 workflow 使用 `fetch-depth: 0`。

## 4. CI 检查与构建

工作流在 `windows-2022` 上执行：

1. 使用 Node.js 22 和 `npm ci` 安装前端依赖。
2. 校验 `package.json`、`tauri.conf.json` 与 `Cargo.toml` 版本一致。
3. 运行前端测试、lint、格式检查。
4. 运行 Rust fmt、全量测试和 Clippy 零警告检查。
5. 执行 `npm run build:portable`，生成未签名的 Windows x64 Portable EXE，并通过 `scripts/set-dotted-exe-version.ps1` 将 PE `FileVersion` / `ProductVersion` 改写为点号版本。
6. 使用 `scripts/assert-pe-version.ps1` 严格校验 EXE 的 `FileVersion` 与 `ProductVersion`。
7. 使用 Windows runner 自带的 7-Zip 打包 `.7z`，并生成 SHA256 校验文件。

Release 只接受干净 HEAD。dirty 构建仍可用于本地调试，其目录名会追加 `-d<hash>`，但不会进入自动发布流程。

## 5. Release 资产

每个 Release 包含两个资产：

```text
floral-notepaper-1.2.0.28-x64-portable.7z
floral-notepaper-1.2.0.28-x64-portable.7z.sha256
```

`.7z` 内保留与本地构建一致的顶层目录：

```text
floral-notepaper-1.2.0.28-x64-portable/
  floral-notepaper.exe
```

用户解压后直接运行 `floral-notepaper.exe`。所有便携版 EXE 均未签名，运行时需要 Microsoft Edge WebView2 Runtime。

## 6. 权限与幂等发布

- workflow 默认权限为 `contents: read`。
- 只有 `release` job 额外获得 `contents: write`，用于创建 tag、Release 和上传资产。
- 使用仓库内置的 `GITHUB_TOKEN`，不需要额外配置 secrets。
- tag 按动态版本唯一生成；同一提交重跑时会使用 `--clobber` 更新资产，不会重复创建 Release。
- 构建与发布分离，发布 job 只在构建和产物校验全部通过后执行。

## 7. 本地构建

维护者仍可在 Windows 上本地构建：

```bash
npm run build:portable
```

产物位于：

```text
publish/floral-notepaper-<版本>-x64-portable/
  floral-notepaper.exe
```

本地构建不会自动发布；正式发布由 push 到 `main` 后的 GitHub Actions 完成。

## 8. 手动更新

应用不自动检查或安装更新，用户仍需手动更新：

1. 从托盘完全退出花笺。
2. 前往本仓库的 GitHub Releases 页面下载最新的 `.7z` 便携包。
3. 解压后用新 EXE 替换旧 EXE，或放到新的位置运行。
4. 重新启动花笺。配置和笔记仍保留在原有数据目录中。
