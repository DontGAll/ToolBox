# 第三方组件与素材说明

ToolBox 只使用开源、免费且允许再分发的组件，界面素材均为原创或由作者提供。

## 运行依赖

| 组件 | 用途 | 许可证 |
|---|---|---|
| Go 标准库 | 运行时、HTTP、加密原语 | BSD-3-Clause |
| [Wails v2](https://github.com/wailsapp/wails) | 桌面窗口与前端资源打包 | MIT |
| [golang.org/x/crypto](https://pkg.go.dev/golang.org/x/crypto) | Argon2id、XChaCha20-Poly1305 | BSD-3-Clause |
| [golang.org/x/sys](https://pkg.go.dev/golang.org/x/sys) | Windows 系统调用 | BSD-3-Clause |
| [crypto-js 4.2.0](https://github.com/brix/crypto-js) | DES / 3DES 加解密 | MIT |
| [qrcode-generator 1.4.4](https://github.com/kazuhikoarase/qrcode-generator) | 二维码生成 | MIT |

## 系统组件（不随软件分发）

- **Microsoft Edge WebView2 Runtime**：Windows 10/11 自带的系统组件，由微软提供，不属于本项目的分发内容。

## 素材与字体

- 界面图标：全部为项目内手写的内联 SVG，无第三方图标包。
- 字体：仅使用系统字体（Segoe UI、微软雅黑、Consolas 等），未嵌入或分发任何字体文件。
- 样式与图片：无外部 CDN、无 Web 字体、无远程请求。
- 应用图标：项目原创，使用 `{}` 工具符号生成。
- 收款码图片：由作者本人提供；支付宝、微信支付相关名称与标识归其各自权利人所有，仅用于说明收款方式。

## 生成物

`build/bin/ToolBox.exe` 为静态编译产物，前端资源内嵌，不携带第三方素材文件。

完整许可证全文内置于程序（打赏弹窗 → 开源许可 → 查看许可证全文），源码 `licenses/` 目录同时保留原始文本。
