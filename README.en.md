# ToolBox

[简体中文](README.md) | English

A portable Windows toolbox built with Go + Wails v2. It ships as a single executable and keeps its encrypted data next to the app.

## Features

- JSON workspace: format, minify, validate, escape and unescape
- Encoding and hashing: Base64, Image Base64, URL, Unicode, Hex, HTML entities and MD5
  - Image Base64 supports PNG / JPG / GIF / WebP / BMP / SVG / ICO, up to 20 MB per image
- Timestamps: bidirectional conversion between timestamps and date-time values, with multiple time zones
- Text processing, number bases, colors (HEX/RGB/HSL), URL parsing, UUID, password generation and regex testing
- Cryptography: AES (CBC/GCM/CTR, WebCrypto), DES / 3DES (crypto-js) and RSA-OAEP
- Real-time price change and leveraged profit calculation, with positions stored in the encrypted vault and summarized under Ledger → Holdings
- QR code generation (qrcode-generator; supports Chinese text, size, error correction, colors and PNG export)
- Multi-purpose ledger (custom groups, multi-line text and encrypted images)
- All data is stored in the `data/` folder beside `ToolBox.exe`

The UI is ready; file conversion (PDF/Word/Markdown) is not implemented yet.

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

## Development

This repository does not include the `.tools/` portable toolchain because of its size. If `.tools/` exists in a local checkout, the build scripts use it first. After cloning from GitHub, you can also use a system-installed Go 1.27+ and the Wails CLI.

Local portable toolchain layout (not committed):

```text
.tools/go/          # Go 1.27.4
.tools/bin/wails.exe
.tools/gopath/      # module cache
```

Install the Wails CLI for a system toolchain:

```powershell
go install github.com/wailsapp/wails/v2/cmd/wails@latest
```

Build:

```powershell
.\build.cmd
```

If PowerShell scripts are blocked by policy, use:

```powershell
powershell -ExecutionPolicy Bypass -File .\build.ps1
```

The build scripts resolve the toolchain in this order: local `.tools/` → system `go` / `wails`.

UI zoom: use `Ctrl` + `+` / `-` to adjust, `Ctrl` + `0` to reset to 100%, or use `Ctrl` + mouse wheel and the zoom controls on the right side of the status bar. The home page uses a responsive grid that adapts to the window width.

Appearance: the button in the top-right corner of the title bar switches between light and dark appearance. It follows the Windows system setting by default, and the choice is saved locally.

Output: `build/bin/ToolBox.exe`. On first launch, a `data/` folder is created beside the executable.

## Project layout

```text
main.go                 Wails entry point
app.go                  Backend methods exposed to the frontend
internal/dpapi          Windows DPAPI wrapper
internal/vault          XChaCha20-Poly1305 + Argon2id vault
internal/store          Ledger data structures and CRUD
internal/paths          Portable data directory resolution
frontend/dist           Frontend source (index.html / app.css / app.js)
build/appicon.png       Original application icon
```

## Support the author

ToolBox is completely free and runs offline. If it has been useful to you, you are welcome to support the author by scanning the QR code below. Donations are entirely optional and do not affect any functionality.

<p align="center">
  <img src="frontend/dist/assets/donate.png" alt="Alipay / WeChat donation QR code" width="420">
</p>

Author QQ: `2535829040`

See [DONATE.md](DONATE.md) for more information.

## License

The source code is released under the MIT License. See [LICENSE](LICENSE). Third-party components are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
