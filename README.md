# ToolBox

[简体中文](README.md) | [English](README.en.md)

[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11-0078D4?logo=windows)](https://www.microsoft.com/windows)
[![Go](https://img.shields.io/badge/Go-1.27-00ADD8?logo=go)](https://go.dev/)
[![Wails](https://img.shields.io/badge/Wails-v2.17-DF0000)](https://wails.io/)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)

**在 Windows 上离线处理 JSON、截图和文本，并加密保存工作记录。** ToolBox 面向开发和运维中不适合把数据粘贴到在线工具的场景。它使用 Go 和 Wails v2 构建，以 MIT 许可开源。

- **处理接口数据：**在本地格式化、校验 JSON，转换 URL 或 Base64，不必将接口报文粘贴到网页。
- **处理截图：**直接粘贴剪贴板截图并与 Base64 互转；转换在内存中进行，不生成明文临时文件。
- **保存工作记录：**将排查笔记和图片附件保存到本地加密台账。默认使用 Windows DPAPI 保护密钥，跨设备迁移前请先阅读下方的数据与加密说明。

**试用：**在 Windows 10/11（64 位）上从源码构建，或运行已有的 `ToolBox.exe`。程序不需要 Node.js、Java 或 Python 运行时，但需要 WebView2。PDF、Word、Markdown 文件转换暂未实现。

## 功能

| 分类 | 功能 |
| --- | --- |
| 数据处理 | JSON 格式化、压缩、校验、转义；Base64、图片 Base64、URL、Unicode、Hex、HTML、MD5；文本处理；数字进制 |
| 文档与记录 | 多功能台账（自定义分组、多行文本、加密图片）；持仓资产汇总；文件转换界面（PDF / Word / Markdown） |
| 时间与计算 | 时间戳与日期时间双向转换、多时区；涨跌幅、杠杆收益、保证金、强平价 |
| 安全加密 | AES（CBC / GCM / CTR）、DES / 3DES、RSA-OAEP、哈希；随机密码生成 |
| 开发辅助 | 正则测试、UUID 生成、二维码生成、颜色转换、URL 解析 |

### 图片 Base64

- 图片转 Base64：选择文件、拖拽图片，或按 `Ctrl + V` 粘贴截图
- Base64 转图片：支持带 `data:image/...;base64,` 前缀或纯 Base64，自动识别格式
- 支持 PNG / JPG / GIF / WebP / BMP / SVG / ICO，单张最大 20 MB
- 默认输出 Data URI，可切换纯 Base64；支持复制图片、下载图片和导出 `.txt`
- 图片只在内存中读取和转换，不生成明文临时文件

> 文件转换（PDF / Word / Markdown）目前只完成了界面和流程，实际转换逻辑尚未接入。

## 快速开始

### 直接运行

当前没有可下载的 GitHub Release。没有可执行文件时，请按下方步骤从源码构建；如果你已经有自己构建的 `ToolBox.exe`：

1. 把 `ToolBox.exe` 放到任意可写目录
2. 双击运行
3. 第一次启动会在 exe 同目录创建 `data/`
4. 关闭软件即可退出；所有数据都保存在 `data/` 中

建议把整个目录一起移动或备份：

```text
ToolBox.exe
data/
  vault.tbx
  attachments/
  backups/
```

### 系统要求

- Windows 10 / 11（64 位）
- Microsoft Edge WebView2 Runtime
  - Windows 11 通常已经自带
  - Windows 10 如提示缺少 WebView2，请安装 Evergreen Runtime：
    <https://developer.microsoft.com/microsoft-edge/webview2/>
- 如果从源码构建，还需要 Go 1.27+ 与 Wails CLI（见下一节）

## 从源码构建

### 1. 获取源码

```powershell
git clone https://github.com/DontGAll/ToolBox.git
cd ToolBox
```

### 2. 准备工具链

仓库**不包含** `.tools/` 便携工具链（体积较大）。构建脚本会按以下顺序查找：

1. 项目内 `.tools/go` + `.tools/bin/wails.exe`
2. 系统已安装的 `go` + `wails`

如果使用系统环境：

```powershell
go version
wails version
```

如果还没有 Wails CLI：

```powershell
go install github.com/wailsapp/wails/v2/cmd/wails@latest
```

> 前端是原生 HTML / CSS / JavaScript，不需要 Node.js、npm 或前端打包步骤。

### 3. 执行构建

在项目根目录运行：

```powershell
.\build.cmd
```

或者：

```powershell
powershell -ExecutionPolicy Bypass -File .\build.ps1
```

构建脚本会：

1. 优先使用项目内 `.tools/` 工具链
2. 找不到时回退到系统 `go` / `wails`
3. 编译 Go 后端
4. 把 `frontend/dist` 嵌入可执行文件
5. 输出 `build/bin/ToolBox.exe`

构建成功后可以直接运行：

```powershell
.\build\bin\ToolBox.exe
```

### 4. 开发模式（可选）

如果系统已经安装 Go 和 Wails：

```powershell
wails dev
```

如果使用项目内便携工具链，可先设置环境再启动：

```powershell
$env:GOROOT = "$PWD\.tools\go"
$env:GOPATH = "$PWD\.tools\gopath"
$env:PATH   = "$env:GOROOT\bin;$PWD\.tools\bin;$env:PATH"
.\.tools\bin\wails.exe dev
```

### 5. 运行测试

```powershell
go test ./...
```

如果使用项目内 Go：

```powershell
.\.tools\go\bin\go.exe test ./...
```

## 数据与加密

```text
data/
  vault.tbx          # 加密后的台账、分组、设置
  attachments/       # 加密图片附件（每张单独加密）
  backups/           # 自动保留最近 7 份加密备份
```

- 默认模式：随机 32 字节数据密钥，由 Windows DPAPI 包装（绑定当前 Windows 用户）
- 可选启动密码：Argon2id（64 MB / 3 轮）派生 KEK，再包装数据密钥
- 业务数据使用 XChaCha20-Poly1305 加密，落盘没有明文
- 空闲 5 分钟自动锁定；关闭软件时清空内存密钥
- 图片解码只在内存中进行，不生成明文临时文件

> 便携提示：exe 本身可以复制到其他电脑运行。但默认 DPAPI 模式下的 `data/` 与当前 Windows 用户绑定；如果需要跨电脑迁移数据，建议先启用启动密码并备份整个 `data/` 目录。

## 目录结构

```text
main.go                 Wails 入口
app.go                  暴露给前端的后端方法
internal/dpapi          Windows DPAPI 包装
internal/vault          XChaCha20-Poly1305 + Argon2id 保险库
internal/store          台账数据结构与 CRUD
internal/paths          便携数据目录解析
frontend/dist           前端源码（index.html / app.css / app.js）
frontend/dist/vendor    前端第三方库（crypto-js / qrcode-generator）
build/appicon.png       原创应用图标
build.ps1               构建脚本（优先 .tools，回退系统工具链）
build.cmd               Windows 批处理构建入口
```

说明：仓库根目录的 `index.html` 是早期单文件原型，不参与正式构建；正式前端在 `frontend/dist/`。

## 常见问题

### `build.ps1` 无法运行，提示执行策略限制

使用：

```powershell
powershell -ExecutionPolicy Bypass -File .\build.ps1
```

### 提示找不到 Go 或 Wails

- 安装 Go 1.27+ 并确保 `go` 在 `PATH` 中
- 安装 Wails CLI：`go install github.com/wailsapp/wails/v2/cmd/wails@latest`
- 或者恢复项目内的 `.tools/go` 与 `.tools/bin/wails.exe`

### 启动后白屏或提示 WebView2 缺失

安装 Microsoft Edge WebView2 Evergreen Runtime：

<https://developer.microsoft.com/microsoft-edge/webview2/>

### Windows 提示未知发布者 / SmartScreen

当前 exe 没有代码签名，Windows 可能显示安全提示。你可以：

- 选择“更多信息 → 仍要运行”
- 或者从源码自行构建
- 不要从非官方渠道下载来源不明的 exe

### 为什么文件转换不能用

文件转换页面目前只完成了界面与交互流程，PDF / Word / Markdown 的实际转换逻辑尚未接入。

### 数据保存在哪里

在 `ToolBox.exe` 同目录的 `data/`。备份时请复制整个 `data/` 目录，不要只复制 `vault.tbx`。

## 安全与隐私

- 完全离线运行，不包含遥测、统计或联网上传逻辑
- 台账、持仓和图片附件加密后落盘
- 密钥仅保存在内存中，关闭软件时清空
- 默认由 Windows DPAPI 保护；可额外设置启动密码
- 请定期备份 `data/`，并妥善保管启动密码

## 参与贡献

欢迎提交 Issue 或 Pull Request：

1. Fork 本仓库
2. 创建分支：`git checkout -b feature/your-feature`
3. 提交修改：`git commit -m "Add your feature"`
4. 推送分支并发起 Pull Request

提交前请：

- 运行 `go test ./...`
- 不要提交 `.tools/`、`build/bin/`、`data/` 或任何密钥
- 保持界面风格和现有代码结构一致

## 支持作者

ToolBox 完全免费、离线运行。如果它帮到了你，欢迎扫码支持作者；打赏完全自愿，不影响任何功能。

<p align="center">
  <img src="frontend/dist/assets/donate.png" alt="支付宝 / 微信收款码" width="420">
</p>

作者 QQ：`2535829040`

更多说明见 [DONATE.md](DONATE.md)。

## 许可证

源代码采用 MIT 许可证，见 [LICENSE](LICENSE)。第三方组件与许可证文本见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) 和 `licenses/`。
