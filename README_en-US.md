[简体中文](README.md) | [繁體中文](README_zh-HK.md) | **English**

<!-- markdownlint-disable -->

<div align="center">

<img src="./src-tauri/icons/icon.png" width="120" alt="Floral Notepaper Icon">

# Floral Notepaper

A lightweight, elegant, and modern sticky note app for Windows<br>
Built with Tauri 2 + React

[Report an Issue](https://github.com/Achilng/floral-notepaper/issues) · [Changelog](https://github.com/Achilng/floral-notepaper/releases) <br>
[Quick Start](#quick-start) · [FAQ](https://github.com/Achilng/floral-notepaper/wiki) · [Building from Source](#building-from-source)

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

## Why Floral Notepaper

Most note-taking or sticky note apps out there are either bloated and steep to learn, or dated and long abandoned. Floral Notepaper was built to be different — quick to summon, light to use, and a pleasure to look at.

## Features

- **Markdown Editing & Preview** — Full GitHub Flavored Markdown support with seamless toggling between edit and preview modes

  ![Main window screenshot](Docs/images/主窗口截图.png)

- **Quick Note** — Summon a note window instantly from the system tray or via a global hotkey (default: `Ctrl+Space`)
- **Pin Mode** — Pin a note to a fixed spot on your desktop for quick reference and easy copying
- **Import & Export** — Import and export notes as `.md` files

## Use Cases

- Use it as an always-visible clipboard to stash and copy text on the fly
- Jot things down while gaming or watching videos
- Capture a quick thought or burst of inspiration
- Keep a to-do list right on your desktop

## Quick Start

### Download and Run

Floral Notepaper is available only as an x64 portable Windows 10/11 EXE. Download it and run it directly; no installation is required.

| System  | Arch | Type         | Download                                                                       |
| ------- | ---- | ------------ | ------------------------------------------------------------------------------ |
| Windows | x64  | Portable EXE | [GitHub Releases](https://github.com/Achilng/floral-notepaper/releases/latest) |

Example package layout:

```text
publish/floral-notepaper-1.2.0.6-x64-portable/
  floral-notepaper.exe
```

Dirty builds append `-d<hash>` to the directory name, for example `floral-notepaper-1.2.0.6-x64-portable-d40bc03bb/`.

#### Runtime Requirements

- [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) is required. Windows 11 usually includes it; on Windows 10 or systems without WebView2, install the Evergreen Runtime first.
- All portable EXEs are unsigned. Windows SmartScreen or Microsoft Defender may report an unknown publisher or block the app. Download only from the project's GitHub Releases and verify the file source. After confirming that the file comes from this project, you can follow the Windows prompt through "More info" → "Run anyway", or allow the file if Defender prompts you. Never run files from unknown sources.

#### Data Location

The portable EXE does not store data next to itself. Configuration is stored in `%APPDATA%\floral-notepaper` by default, and notes are stored in `Documents\花笺` by default. You can change the notes data directory in Settings. Moving or replacing the EXE does not require migrating this data.

#### Manual Updates

The app does not check for or install updates automatically. To update manually:

1. Exit Floral Notepaper completely from the system tray.
2. Open [GitHub Releases](https://github.com/Achilng/floral-notepaper/releases/latest) and download the latest x64 Portable EXE.
3. Replace the old EXE with the new one, or run the new EXE from a different location. You can keep the old EXE as a backup.
4. Restart Floral Notepaper. Your configuration and notes remain in their existing data directories.

### Building from Source

Prepare the Windows, MSVC, WebView2, Node, and Rust environment described in [CONTRIBUTING.md](CONTRIBUTING.md), then run:

```bash
npm install
npm run build:portable
```

Build output is written to `publish/floral-notepaper-<version>-x64-portable/` and contains only the unsigned `floral-notepaper.exe` with a Git-derived dynamic version. See [Windows x64 Portable Build and Automatic Release](Docs/RELEASE_WORKFLOW.md) for the version rules.

## Star History

[![Star History Chart](https://star-history.dera.page/svg?repos=Achilng/floral-notepaper&type=Date&legend=top-left)](https://star-history.dera.page/#Achilng/floral-notepaper&Date)

## Contributors

[![contrib.rocks](https://contrib.rocks/image?repo=Achilng/floral-notepaper&max=1000)](https://contrib.rocks)

## License

[MIT](LICENSE)
