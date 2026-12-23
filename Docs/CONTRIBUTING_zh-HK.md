[简体中文](../CONTRIBUTING.md) | **繁體中文** | [English](CONTRIBUTING_en-US.md)

# 貢獻指南

感謝你對花箋（Floral Notepaper）的關注！這份指南會幫助你了解如何參與專案開發。

## 開發環境配置

### 依賴

- **Windows** — Windows 10/11，x64
- **MSVC** — Visual Studio 2022 Build Tools，安裝「Desktop development with C++」工作負載（包含 MSVC 和 Windows SDK）
- **WebView2** — [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/)（Evergreen Runtime）
- **Node** — [Node.js](https://nodejs.org/) 22.12+（22.x）或 24+，隨附 npm
- **Rust** — [Rust](https://www.rust-lang.org/tools/install) 穩定版工具鏈（Windows MSVC target）

### 複製與啟動

```bash
git clone git@github.com:Achilng/floral-notepaper.git
cd floral-notepaper
npm install

# 啟動開發版
npm run tauri dev
```

### 建置 Windows x64 Portable EXE

```bash
npm run build:portable
```

建置產物位於 `publish/floral-notepaper-<版本>-x64-portable/`，目錄內只有未簽署的 `floral-notepaper.exe`。動態版本規則見 [Windows x64 Portable 建置與自動發佈](RELEASE_WORKFLOW.md)。

## 分支與提交規範

本專案採用 [Conventional Commits](https://www.conventionalcommits.org/zh-hant/) 規範。提交資訊和 PR 標題使用英文。

### Commit Message 格式

```text
<type>: <short description>
```

範例：

```text
feat: add note tagging
fix: prevent window flicker on startup
docs: clarify portable update steps
```

常用 type：

| type       | 說明                         |
| ---------- | ---------------------------- |
| `feat`     | 新功能                       |
| `fix`      | 修復 bug                     |
| `docs`     | 文件變更                     |
| `style`    | 格式調整（不影響程式碼邏輯） |
| `refactor` | 重構（既非新功能也非修復）   |
| `perf`     | 效能優化                     |
| `test`     | 新增或修改測試               |
| `chore`    | 建置、依賴等雜項             |
| `revert`   | 回滾提交                     |

### 分支命名

分支名稱應與 commit type 對應：`feat/description`、`fix/description`、`refactor/description` 等。

範例：

- `feat/note-tagging` → 新功能分支
- `fix/startup-crash` → 修復分支

## 程式碼風格與測試

提交 PR 前，請在本機通過以下檢查：

```bash
# 後端
cd src-tauri
cargo test -p floral-notepaper --lib        # 單元測試
cargo clippy --all-targets -- -D warnings   # 靜態檢查
cargo fmt --check                           # 格式檢查

# 前端
npm test                                    # 單元測試
npx oxlint                                  # 靜態檢查
npx oxfmt --check                           # 格式檢查
```

## Pull Request 流程

1. **先搜尋** [已有 PR](https://github.com/Achilng/floral-notepaper/pulls)，確認沒有雷同的提交，避免重複勞動
2. Fork 本倉庫，從 `main` 分支創建你的功能/修復分支
3. 開發完成後，確保本機檢查全部通過
4. 提交 PR 到 `main` 分支，**填寫 PR 模板**中的各項內容
5. 至少一位 maintainer **review 通過**後方可合併
6. Maintainer 使用 **squash merge** 合入，合入後自動刪除遠端分支

PR 標題同樣遵循英文 Conventional Commits 格式，例如 `feat: add note tagging`。

## 發佈流程（維護者）

Windows x64 未簽署 Portable EXE 的動態版本、PE 校驗和 GitHub Actions 自動發佈，請參考 [Windows x64 Portable 建置與自動發佈](RELEASE_WORKFLOW.md)。push 到 `main` 後會自動建置 `.7z` 可攜包並發佈 Release。

## 問題回饋

- 報告 bug：[提交 Issue](https://github.com/Achilng/floral-notepaper/issues/new?template=bug.yml)
- 功能請求：[提交 Issue](https://github.com/Achilng/floral-notepaper/issues/new?template=enhancement.yml)
- 一般討論：[GitHub Discussions](https://github.com/Achilng/floral-notepaper/discussions)
