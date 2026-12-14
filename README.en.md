# ToolBox

[简体中文](README.md) | English

[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11-0078D4?logo=windows)](https://www.microsoft.com/windows)
[![Go](https://img.shields.io/badge/Go-1.27-00ADD8?logo=go)](https://go.dev/)
[![Wails](https://img.shields.io/badge/Wails-v2.17-DF0000)](https://wails.io/)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)

**Process JSON, screenshots, and text offline on Windows, and keep an encrypted local work log.** ToolBox is for developers and operators who need to inspect data they should not paste into an online utility. It is built with Go and Wails v2 and released under the MIT license.

- **Inspect API data:** Format and validate JSON or convert URL and Base64 values without pasting request data into a website.
- **Work with screenshots:** Paste an image from the clipboard and convert it to or from Base64 in memory without creating a plaintext temporary file.
- **Keep a work log:** Save troubleshooting notes and image attachments in a local encrypted ledger. Windows DPAPI protects the key by default; see the data and encryption section below before moving the data to another computer.

**Try it:** Build from source on 64-bit Windows 10 or 11, or run a copy of `ToolBox.exe` you already built. It does not require Node.js, Java, or Python at runtime, but it does require WebView2. PDF, Word, and Markdown conversion is not implemented yet.

## Features

| Category | Features |
| --- | --- |
| Data | JSON format, minify, validate, escape; Base64, Image Base64, URL, Unicode, Hex, HTML, MD5; text processing; number bases |
| Documents & records | Multi-purpose ledger (custom groups, multi-line text, encrypted images); holdings summary; file conversion UI (PDF / Word / Markdown) |
| Time & calculation | Timestamp ↔ date-time conversion, multiple time zones; price change, leveraged profit, margin and liquidation price |
| Security | AES (CBC / GCM / CTR), DES / 3DES, RSA-OAEP, hashing; random password generator |
| Developer tools | Regex testing, UUID generation, QR codes, color conversion, URL parsing |

### Image Base64

- Image → Base64: choose a file, drag an image in, or press `Ctrl + V` to paste a screenshot
- Base64 → image: accepts a `data:image/...;base64,` URI or raw Base64, with automatic format detection
- Supports PNG / JPG / GIF / WebP / BMP / SVG / ICO, up to 20 MB per image
- Data URI output by default, with a raw Base64 option; copy the image, download it, or export `.txt`
- Images are read and converted in memory only; no plaintext temporary files are created

> File conversion (PDF / Word / Markdown) currently provides the UI and workflow only. The actual conversion logic is not implemented yet.

## Quick start

### Run the app

There is no downloadable GitHub release yet. Build from source below. If you already have a copy of `ToolBox.exe` that you built:

1. Put `ToolBox.exe` in any writable folder
2. Double-click it
3. On first launch, a `data/` folder is created beside the executable
4. Close the app to exit; all data stays in `data/`

Back up or move the whole folder together:

```text
ToolBox.exe
data/
  vault.tbx
  attachments/
  backups/
```

### Requirements

- Windows 10 / 11 (64-bit)
- Microsoft Edge WebView2 Runtime
  - Windows 11 usually includes it
  - If Windows 10 reports WebView2 missing, install the Evergreen Runtime:
    <https://developer.microsoft.com/microsoft-edge/webview2/>
- To build from source: Go 1.27+ and the Wails CLI (see below)

## Build from source

### 1. Get the source

```powershell
git clone https://github.com/DontGAll/ToolBox.git
cd ToolBox
```

### 2. Prepare the toolchain

This repository does **not** include the `.tools/` portable toolchain because of its size. The build scripts look for:

1. The local `.tools/go` + `.tools/bin/wails.exe`
2. System-installed `go` + `wails`

With a system toolchain:

```powershell
go version
wails version
```

If the Wails CLI is missing:

```powershell
go install github.com/wailsapp/wails/v2/cmd/wails@latest
```

> The frontend is plain HTML / CSS / JavaScript. Node.js, npm and a frontend bundling step are not required.

### 3. Build

From the repository root:

```powershell
.\build.cmd
```

Or:

```powershell
powershell -ExecutionPolicy Bypass -File .\build.ps1
```

The build script:

1. Prefers the local `.tools/` toolchain
2. Falls back to system `go` / `wails`
3. Compiles the Go backend
4. Embeds `frontend/dist` into the executable
5. Writes `build/bin/ToolBox.exe`

Run the result:

```powershell
.\build\bin\ToolBox.exe
```

### 4. Development mode (optional)

With system Go and Wails installed:

```powershell
wails dev
```

To use the local portable toolchain:

```powershell
$env:GOROOT = "$PWD\.tools\go"
$env:GOPATH = "$PWD\.tools\gopath"
$env:PATH   = "$env:GOROOT\bin;$PWD\.tools\bin;$env:PATH"
.\.tools\bin\wails.exe dev
```

### 5. Run tests

```powershell
go test ./...
```

With the local Go toolchain:

```powershell
.\.tools\go\bin\go.exe test ./...
```

## Data and encryption

```text
data/
  vault.tbx          # encrypted ledger, groups and settings
  attachments/       # encrypted image attachments (each file encrypted separately)
  backups/           # keeps the 7 most recent encrypted backups
```

- Default mode: a random 32-byte data key wrapped by Windows DPAPI (bound to the current Windows user)
- Optional startup password: Argon2id (64 MB / 3 iterations) derives a KEK that wraps the data key
- Application data is encrypted with XChaCha20-Poly1305; no plaintext is written to disk
- Automatically locks after 5 minutes of inactivity; clears in-memory keys when the app closes
- Images are decoded in memory only; no plaintext temporary files are created

> Portability note: the executable itself can be copied to another PC. However, in the default DPAPI mode the `data/` folder is bound to the current Windows user. To migrate data across PCs, enable a startup password first and back up the entire `data/` folder.

## Project layout

```text
main.go                 Wails entry point
app.go                  Backend methods exposed to the frontend
internal/dpapi          Windows DPAPI wrapper
internal/vault          XChaCha20-Poly1305 + Argon2id vault
internal/store          Ledger data structures and CRUD
internal/paths          Portable data directory resolution
frontend/dist           Frontend source (index.html / app.css / app.js)
frontend/dist/vendor    Frontend third-party libraries (crypto-js / qrcode-generator)
build/appicon.png       Original application icon
build.ps1               Build script (local .tools first, then system toolchain)
build.cmd               Windows batch build entry point
```

The root `index.html` is an early single-file prototype and is not part of the production build. The real frontend lives in `frontend/dist/`.

## FAQ

### `build.ps1` is blocked by the execution policy

Use:

```powershell
powershell -ExecutionPolicy Bypass -File .\build.ps1
```

### Go or Wails is not found

- Install Go 1.27+ and make sure `go` is on `PATH`
- Install the Wails CLI: `go install github.com/wailsapp/wails/v2/cmd/wails@latest`
- Or restore the local `.tools/go` and `.tools/bin/wails.exe`

### The window is blank or WebView2 is missing

Install the Microsoft Edge WebView2 Evergreen Runtime:

<https://developer.microsoft.com/microsoft-edge/webview2/>

### Windows shows "Unknown publisher" / SmartScreen

The executable is not code-signed, so Windows may show a warning. You can:

- Choose "More info → Run anyway"
- Build from source yourself
- Never run an executable from an untrusted third party

### Why doesn't file conversion work?

The file conversion page currently provides only the UI and interaction flow. PDF / Word / Markdown conversion is not implemented yet.

### Where is my data?

In the `data/` folder beside `ToolBox.exe`. Back up the entire `data/` folder, not just `vault.tbx`.

## Security and privacy

- Fully offline; no telemetry, analytics or upload logic
- Ledger, positions and image attachments are encrypted on disk
- Keys are kept in memory and cleared when the app closes
- Protected by Windows DPAPI by default; an additional startup password is optional
- Back up `data/` regularly and keep the startup password safe

## Contributing

Issues and pull requests are welcome:

1. Fork this repository
2. Create a branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m "Add your feature"`
4. Push the branch and open a pull request

Before submitting:

- Run `go test ./...`
- Do not commit `.tools/`, `build/bin/`, `data/` or any secrets
- Keep the UI style and existing code structure consistent

## Support the author

ToolBox is completely free and runs offline. If it has been useful to you, you are welcome to support the author by scanning the QR code below. Donations are entirely optional and do not affect any functionality.

<p align="center">
  <img src="frontend/dist/assets/donate.png" alt="Alipay / WeChat donation QR code" width="420">
</p>

Author QQ: `2535829040`

See [DONATE.md](DONATE.md) for more information.

## License

The source code is released under the MIT License. See [LICENSE](LICENSE). Third-party components and license texts are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and `licenses/`.
