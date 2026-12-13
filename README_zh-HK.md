[简体中文](README.md) | **繁體中文** | [English](README_en-US.md)

<!-- markdownlint-disable -->

<div align="center">

<img src="./src-tauri/icons/icon.png" width="120" alt="花箋圖示">

# 花箋 Floral Notepaper

輕巧、優雅、現代化的 Windows 本機便箋工具<br>
基於 Tauri 2 + React 構建

[回報問題](https://github.com/Achilng/floral-notepaper/issues) · [更新日誌](https://github.com/Achilng/floral-notepaper/releases) <br>
[快速開始](#快速開始) · [FAQ](https://github.com/Achilng/floral-notepaper/wiki) · [構建指南](#從原始碼構建)

[![Version](https://img.shields.io/github/v/release/Achilng/floral-notepaper)](https://github.com/Achilng/floral-notepaper/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
![Stars](https://img.shields.io/github/stars/Achilng/floral-notepaper?color=ffcb47&labelColor=black)</br>
![React 19](https://img.shields.io/badge/React-19-blue?logo=react)
![Tauri v2](https://img.shields.io/badge/Tauri-v2-%2324C8D8?logo=tauri)
![Rust Edition 2021](https://img.shields.io/badge/Rust-2021-%23000000?logo=rust)<br>
[![Ask DeepWiki](https://deepwiki.com/badge.svg)](https://deepwiki.com/Achilng/floral-notepaper)

</div>

<!-- markdownlint-restore -->

---

## 為什麼選擇花箋

市面上現有的筆記或便箋軟件，要麼功能繁重、上手門檻高，要麼介面陳舊、久未更新。花箋因此而生，其特點是輕巧、隨呼隨用，同時提供現代化的介面與舒適的編輯體驗。

## 功能特點

- **Markdown 編輯與預覽** — 支援 GitHub Flavored Markdown 語法，可即時切換編輯及預覽模式

  ![主視窗截圖](Docs/images/主窗口截图.png)

- **快速便箋** — 透過系統匣或全域快速鍵（預設 `Ctrl+Space`）隨時喚出便箋視窗
- **磁貼模式** — 將筆記固定於桌面某處，以便快速查閱及複製
- **匯入匯出** — 支援 `.md` 檔案的匯入及匯出

## 應用場景

- 用作隨時可見的剪貼簿，快速暫存及複製文字
- 遊戲、觀看影片時隨手記錄
- 臨時記錄思路或靈感
- 桌面待辦清單

## 快速開始

### 下載與執行

花箋僅提供 Windows 10/11 的 x64 可攜版（Portable EXE）。下載後直接執行，無需安裝。

| 系統    | 架構 | 類型         | 下載                                                                           |
| ------- | ---- | ------------ | ------------------------------------------------------------------------------ |
| Windows | x64  | Portable EXE | [GitHub Releases](https://github.com/Achilng/floral-notepaper/releases/latest) |

發佈目錄示例：

```text
publish/floral-notepaper-1.2.0.6-x64-portable/
  floral-notepaper.exe
```

dirty 建置會在目錄名後附加 `-d<hash>`，例如 `floral-notepaper-1.2.0.6-x64-portable-d40bc03bb/`。

#### 執行要求

- 需要 [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/)。Windows 11 通常已內建；如果 Windows 10 或系統中沒有 WebView2，請先安裝 Evergreen Runtime。
- 所有可攜版 EXE 均未簽署。Windows SmartScreen 或 Microsoft Defender 可能提示未知發佈者或阻止執行。請僅從專案 GitHub Releases 下載並核對檔案來源；確認檔案來自本專案後，可按 Windows 提示選擇「更多資訊」→「仍要執行」，或按 Defender 提示允許該檔案。不要執行來源不明的檔案。

#### 資料位置

可攜版不會把資料放在 EXE 旁邊。預設設定位於 `%APPDATA%\floral-notepaper`，預設筆記位於 `Documents\花箋`；也可以在設定中更改筆記資料目錄。移動或替換 EXE 不需要遷移這些資料。

#### 手動更新

應用程式不會自動檢查或安裝更新，請按以下步驟手動更新：

1. 從系統匣完全退出花箋。
2. 前往 [GitHub Releases](https://github.com/Achilng/floral-notepaper/releases/latest)，下載最新的 x64 Portable EXE。
3. 用新 EXE 替換舊 EXE，或將其放到新的位置執行；舊 EXE 可保留作為備份。
4. 重新啟動花箋。設定和筆記仍保留在原有資料目錄中。

### 從原始碼構建

請先按 [CONTRIBUTING.md](CONTRIBUTING.md) 準備 Windows、MSVC、WebView2、Node 和 Rust 環境，然後執行：

```bash
npm install
npm run build:portable
```

建置產物位於 `publish/floral-notepaper-<版本>-x64-portable/`，目錄內只有未簽署的 `floral-notepaper.exe`，並帶有 Git 派生的動態版本。版本規則見 [Windows x64 Portable 建置與手動發佈](Docs/RELEASE_WORKFLOW.md)。

## Star History

[![Star History Chart](https://star-history.dera.page/svg?repos=Achilng/floral-notepaper&type=Date&legend=top-left)](https://star-history.dera.page/#Achilng/floral-notepaper&Date)

## 貢獻者

[![contrib.rocks](https://contrib.rocks/image?repo=Achilng/floral-notepaper&max=1000)](https://contrib.rocks)

## 授權條款

[MIT](LICENSE)
