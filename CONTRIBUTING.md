**简体中文** | [繁體中文](Docs/CONTRIBUTING_zh-HK.md) | [English](Docs/CONTRIBUTING_en-US.md)

# 贡献指南

感谢你对花笺（Floral Notepaper）的关注！这份指南会帮助你了解如何参与项目开发。

## 开发环境配置

### 依赖

- **Windows** — Windows 10/11，x64
- **MSVC** — Visual Studio 2022 Build Tools，安装“Desktop development with C++”工作负载（包含 MSVC 和 Windows SDK）
- **WebView2** — [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/)（Evergreen Runtime）
- **Node** — [Node.js](https://nodejs.org/) 22.12+（22.x）或 24+，随附 npm
- **Rust** — [Rust](https://www.rust-lang.org/tools/install) 稳定版工具链（Windows MSVC target）

### 克隆与启动

```bash
git clone git@github.com:Achilng/floral-notepaper.git
cd floral-notepaper
npm install

# 启动开发版
npm run tauri dev
```

### 构建 Windows x64 Portable EXE

```bash
npm run build:portable
```

构建产物位于 `publish/floral-notepaper-<版本>-x64-portable/`，目录内只有未签名的 `floral-notepaper.exe`。动态版本规则见 [Windows x64 Portable 构建与自动发布](Docs/RELEASE_WORKFLOW.md)。

## 分支与提交规范

本项目采用 [Conventional Commits](https://www.conventionalcommits.org/zh-hans/) 规范。提交信息和 PR 标题使用英文。

### Commit Message 格式

```text
<type>: <short description>
```

示例：

```text
feat: add note tagging
fix: prevent window flicker on startup
docs: clarify portable update steps
```

常用 type：

| type       | 说明                       |
| ---------- | -------------------------- |
| `feat`     | 新功能                     |
| `fix`      | 修复 bug                   |
| `docs`     | 文档变更                   |
| `style`    | 格式调整（不影响代码逻辑） |
| `refactor` | 重构（既非新功能也非修复） |
| `perf`     | 性能优化                   |
| `test`     | 添加或修改测试             |
| `chore`    | 构建、依赖等杂项           |
| `revert`   | 回滚提交                   |

### 分支命名

分支名应与 commit type 对应：`feat/description`、`fix/description`、`refactor/description` 等。

示例：

- `feat/note-tagging` → 新功能分支
- `fix/startup-crash` → 修复分支

## 代码风格与测试

提交 PR 前，请在本地通过以下检查：

```bash
# 后端
cd src-tauri
cargo test -p floral-notepaper --lib        # 单元测试
cargo clippy --all-targets -- -D warnings   # 静态检查
cargo fmt --check                           # 格式检查

# 前端
npm test                                    # 单元测试
npx oxlint                                  # 静态检查
npx oxfmt --check                           # 格式检查
```

## Pull Request 流程

1. **先搜索** [已有 PR](https://github.com/Achilng/floral-notepaper/pulls)，确认没有雷同的提交，避免重复劳动
2. Fork 本仓库，从 `main` 分支创建你的功能/修复分支
3. 开发完成后，确保本地检查全部通过
4. 提交 PR 到 `main` 分支，**填写 PR 模板**中的各项内容
5. 至少一位 maintainer **review 通过**后方可合并
6. Maintainer 使用 **squash merge** 合入，合入后自动删除远程分支

PR 标题同样遵循英文 Conventional Commits 格式，例如 `feat: add note tagging`。

## 发布流程（维护者）

Windows x64 未签名 Portable EXE 的动态版本、PE 校验和 GitHub Actions 自动发布，请参考 [Windows x64 Portable 构建与自动发布](Docs/RELEASE_WORKFLOW.md)。push 到 `main` 后会自动构建 `.7z` 便携包并发布 Release。

## 问题反馈

- 报告 bug：[提交 Issue](https://github.com/Achilng/floral-notepaper/issues/new?template=bug.yml)
- 功能请求：[提交 Issue](https://github.com/Achilng/floral-notepaper/issues/new?template=enhancement.yml)
- 一般讨论：[GitHub Discussions](https://github.com/Achilng/floral-notepaper/discussions)
