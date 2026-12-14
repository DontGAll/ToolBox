# ToolBox 一键构建脚本（使用项目内便携 Go + Wails）
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

$env:GOROOT  = Join-Path $root '.tools\go'
$env:GOPATH  = Join-Path $root '.tools\gopath'
$env:GOBIN   = Join-Path $root '.tools\bin'
$env:PATH    = "$env:GOROOT\bin;$env:GOBIN;$env:PATH"
$env:GOPROXY = 'https://goproxy.cn,direct'
$env:GOSUMDB = 'sum.golang.google.cn'

$wails = Join-Path $root '.tools\bin\wails.exe'
if (-not (Test-Path $wails)) {
  throw "未找到 Wails CLI：$wails"
}

& $wails build -platform windows/amd64 -trimpath -ldflags "-s -w"
if ($LASTEXITCODE -ne 0) { throw "构建失败，退出码 $LASTEXITCODE" }

Write-Host ""
Write-Host "构建完成：$root\build\bin\ToolBox.exe" -ForegroundColor Green
