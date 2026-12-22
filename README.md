**简体中文** | [繁體中文](README_zh-HK.md) | [English](README_en-US.md)

<!-- markdownlint-disable -->

<div align="center">

<img src="./src-tauri/icons/icon.png" width="120" alt="花笺图标">

# 花笺 Floral Notepaper

轻量、优雅、现代化的本地便签工具<br>
基于 Tauri 2 + React 构建

[反馈问题](https://github.com/Achilng/floral-notepaper/issues) · [更新日志](https://github.com/Achilng/floral-notepaper/releases) <br>
[快速开始](#快速开始) · [FAQ](https://github.com/Achilng/floral-notepaper/wiki) · [构建指南](#从源码构建)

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

## 为什么选择花笺

市面上现有的笔记或便签软件，要么功能繁重、上手门槛高，要么界面陈旧、久未更新。花笺因此而生，其特点是轻便、随呼随用，同时提供现代化的界面与舒适的编辑体验。

## 功能特点

- **Markdown 编辑与预览** — 支持 GitHub Flavored Markdown 语法，实时切换编辑和预览模式

  ![主窗口截图](Docs/images/主窗口截图.png)

- **快捷便签** — 通过托盘或全局快捷键（默认 `Ctrl+Space`）随时唤出便签窗口
- **磁贴模式** — 将笔记固定在桌面某处，以便快速查阅和复制
- **导入导出** — 支持 `.md` 文件的导入和导出

## 应用场景

- 当作随时可见的剪贴板，快速暂存和复制文本
- 游戏、看视频时随手记点东西
- 临时记录思路或灵感
- 桌面待办清单

## 快速开始

### 下载与运行

花笺仅提供 Windows 10/11 的 x64 便携版（Portable EXE）。下载后直接运行，无需安装。

| 系统    | 架构 | 类型         | 下载                                                                           |
| ------- | ---- | ------------ | ------------------------------------------------------------------------------ |
| Windows | x64  | Portable EXE | [GitHub Releases](https://github.com/Achilng/floral-notepaper/releases/latest) |

发布目录示例：

```text
publish/floral-notepaper-1.2.0.6-x64-portable/
  floral-notepaper.exe
```

dirty 构建会在目录名后追加 `-d<hash>`，例如 `floral-notepaper-1.2.0.6-x64-portable-d40bc03bb/`。

#### 运行要求

- 需要 [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/)。Windows 11 通常已内置；如果 Windows 10 或系统中没有 WebView2，请先安装 Evergreen Runtime。
- 所有便携版 EXE 均未签名。Windows SmartScreen 或 Microsoft Defender 可能提示未知发布者或阻止运行。请仅从项目 GitHub Releases 下载并核对文件来源；确认文件来自本项目后，可按 Windows 提示选择“更多信息”→“仍要运行”，或按 Defender 提示允许该文件。不要运行来源不明的文件。

#### 数据位置

便携版不会把数据放在 EXE 旁边。默认配置位于 `%APPDATA%\floral-notepaper`，默认笔记位于 `Documents\花笺`；也可以在设置中更改笔记数据目录。移动或替换 EXE 不需要迁移这些数据。

#### 手动更新

应用不自动检查或安装更新，请按以下步骤手动更新：

1. 从托盘完全退出花笺。
2. 前往 [GitHub Releases](https://github.com/Achilng/floral-notepaper/releases/latest)，下载最新的 x64 Portable EXE。
3. 用新 EXE 替换旧 EXE，或将其放到新的位置运行；旧 EXE 可保留作为备份。
4. 重新启动花笺。配置和笔记仍保留在原有数据目录中。

### 从源码构建

请先按 [CONTRIBUTING.md](CONTRIBUTING.md) 准备 Windows、MSVC、WebView2、Node 和 Rust 环境，然后运行：

```bash
npm install
npm run build:portable
```

构建产物位于 `publish/floral-notepaper-<版本>-x64-portable/`，目录内只有未签名的 `floral-notepaper.exe`，并带有 Git 派生的动态版本。版本规则见 [Windows x64 Portable 构建与自动发布](Docs/RELEASE_WORKFLOW.md)。

## Star History

[![Star History Chart](https://star-history.dera.page/svg?repos=Achilng/floral-notepaper&type=Date&legend=top-left)](https://star-history.dera.page/#Achilng/floral-notepaper&Date)

## 贡献者

[![contrib.rocks](https://contrib.rocks/image?repo=Achilng/floral-notepaper&max=1000)](https://contrib.rocks)

## 许可证

[MIT](LICENSE)
