# ToolBox

[简体中文](README.md) | [English](README.en.md)

本地运行的 Windows 工具箱（Go + Wails v2），单文件 portable，数据加密保存在程序目录。

## 功能

- JSON 工作台：格式化、压缩、校验、转义 / 去转义
- 编码 / 哈希：Base64、图片 Base64、URL、Unicode、Hex、HTML 实体、MD5
  - 图片 Base64 支持 PNG / JPG / GIF / WebP / BMP / SVG / ICO，单张最大 20 MB
- 时间戳：时间戳与日期时间双向转换、多时区
- 文本处理、数字进制、颜色（HEX/RGB/HSL）、URL 解析、UUID、密码生成、正则测试
- 加解密：AES（CBC/GCM/CTR，WebCrypto）、DES / 3DES（crypto-js）、RSA-OAEP
- 涨跌幅 / 杠杆收益实时计算，持仓写入加密保险库，台账「持仓资产」同步汇总
- 二维码生成（qrcode-generator，支持中文、尺寸、容错、配色、导出 PNG）
- 多功能台账（自定义分组、多行文本、加密图片）
- 全部数据保存在 `ToolBox.exe` 同目录的 `data/`

界面已就绪、逻辑待接入：文件转换（PDF/Word/Markdown）。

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

## 开发环境

仓库不包含 `.tools/` 便携工具链（体积较大）。本地开发时如果存在 `.tools/`，构建脚本会优先使用；从 GitHub 克隆后，也可以直接使用系统安装的 Go 1.27+ 与 Wails CLI。

本地便携工具链结构（不纳入仓库）：

```text
.tools/go/          # Go 1.27.4
.tools/bin/wails.exe
.tools/gopath/      # 模块缓存
```

如果使用系统环境，安装 Wails CLI：

```powershell
go install github.com/wailsapp/wails/v2/cmd/wails@latest
```

构建：

```powershell
.\build.cmd
```

如果 PowerShell 脚本被策略拦截，可改用：

```powershell
powershell -ExecutionPolicy Bypass -File .\build.ps1
```

构建脚本会按以下顺序选择工具链：项目内 `.tools/` → 系统 `go` / `wails`。

界面缩放：`Ctrl` + `+` / `-` 调整，`Ctrl` + `0` 恢复 100%，也支持 `Ctrl` + 滚轮和状态栏右侧的缩放按钮。首页为自适应网格，窗口变宽或缩小后会自动调整列数。

界面外观：标题栏右上角的按钮可在浅色 / 深色外观之间切换，默认跟随 Windows 系统设置；选择会保存在本机。

产物：`build/bin/ToolBox.exe`。第一次运行会在 exe 同目录创建 `data/`。

## 目录结构

```text
main.go                 Wails 入口
app.go                  暴露给前端的后端方法
internal/dpapi          Windows DPAPI 包装
internal/vault          XChaCha20-Poly1305 + Argon2id 保险库
internal/store          台账数据结构与 CRUD
internal/paths          便携数据目录解析
frontend/dist           前端源码（index.html / app.css / app.js）
build/appicon.png       原创应用图标
```

## 支持作者

ToolBox 完全免费、离线运行。如果它帮到了你，欢迎扫码支持作者；打赏完全自愿，不影响任何功能。

<p align="center">
  <img src="frontend/dist/assets/donate.png" alt="支付宝 / 微信收款码" width="420">
</p>

作者 QQ：`2535829040`

更多说明见 [DONATE.md](DONATE.md)。

## 许可证

源代码采用 MIT 许可证，见 [LICENSE](LICENSE)。第三方组件见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
