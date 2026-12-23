[简体中文](../CONTRIBUTING.md) | [繁體中文](CONTRIBUTING_zh-HK.md) | **English**

# Contributing Guide

Thank you for your interest in Floral Notepaper! This guide will help you get started with contributing to the project.

## Development Environment Setup

### Dependencies

- **Windows** — Windows 10/11 on x64
- **MSVC** — Visual Studio 2022 Build Tools with the "Desktop development with C++" workload (includes MSVC and the Windows SDK)
- **WebView2** — [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) (Evergreen Runtime)
- **Node** — [Node.js](https://nodejs.org/) 22.12+ (22.x) or 24+, with npm
- **Rust** — [Rust](https://www.rust-lang.org/tools/install) stable toolchain (Windows MSVC target)

### Clone & Launch

```bash
git clone git@github.com:Achilng/floral-notepaper.git
cd floral-notepaper
npm install

# Start development build
npm run tauri dev
```

### Build a Windows x64 Portable EXE

```bash
npm run build:portable
```

Build output is written to `publish/floral-notepaper-<version>-x64-portable/` and contains only the unsigned `floral-notepaper.exe`. See [Windows x64 Portable Build and Automatic Release](RELEASE_WORKFLOW.md) for the dynamic version rules.

## Branch & Commit Conventions

This project follows the [Conventional Commits](https://www.conventionalcommits.org/) specification. Commit messages and PR titles must use English.

### Commit Message Format

```text
<type>: <short description>
```

Examples:

```text
feat: add note tagging
fix: prevent window flicker on startup
docs: clarify portable update steps
```

Common types:

| type       | Description                                    |
| ---------- | ---------------------------------------------- |
| `feat`     | New feature                                    |
| `fix`      | Bug fix                                        |
| `docs`     | Documentation changes                          |
| `style`    | Formatting (no logic changes)                  |
| `refactor` | Code refactoring (neither new feature nor fix) |
| `perf`     | Performance optimization                       |
| `test`     | Adding or modifying tests                      |
| `chore`    | Build, dependencies, and other maintenance     |
| `revert`   | Revert a commit                                |

### Branch Naming

Branch names should correspond to the commit type: `feat/description`, `fix/description`, `refactor/description`, etc.

Examples:

- `feat/note-tagging` → new feature branch
- `fix/startup-crash` → bug fix branch

## Code Style & Testing

Before submitting a PR, ensure all local checks pass:

```bash
# Backend
cd src-tauri
cargo test -p floral-notepaper --lib        # Unit tests
cargo clippy --all-targets -- -D warnings   # Lint
cargo fmt --check                           # Format check

# Frontend
npm test                                    # Unit tests
npx oxlint                                  # Lint
npx oxfmt --check                           # Format check
```

## Pull Request Process

1. **Search** [existing PRs](https://github.com/Achilng/floral-notepaper/pulls) first to avoid duplicate work
2. Fork this repository and create your feature/fix branch from `main`
3. Once development is complete, ensure all local checks pass
4. Submit a PR to the `main` branch, filling out all sections of the **PR template**
5. At least one maintainer must **approve the review** before merging
6. Maintainers use **squash merge**; remote branches are automatically deleted after merging

PR titles should also follow English Conventional Commits, for example `feat: add note tagging`.

## Release Process (Maintainers)

See [Windows x64 Portable Build and Automatic Release](RELEASE_WORKFLOW.md) for dynamic versioning, PE verification, and the GitHub Actions workflow that builds a `.7z` portable package and publishes a Release after every push to `main`.

## Feedback

- Report a bug: [Submit an Issue](https://github.com/Achilng/floral-notepaper/issues/new?template=bug.yml)
- Feature request: [Submit an Issue](https://github.com/Achilng/floral-notepaper/issues/new?template=enhancement.yml)
- General discussion: [GitHub Discussions](https://github.com/Achilng/floral-notepaper/discussions)
