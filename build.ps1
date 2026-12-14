# ToolBox build script
# Prefers the bundled .tools toolchain; falls back to system Go + Wails CLI.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

$localGo = Join-Path $root '.tools\go'
$localBin = Join-Path $root '.tools\bin'
$hasLocal = Test-Path (Join-Path $localGo 'bin\go.exe')

if ($hasLocal) {
  $env:GOROOT = $localGo
  $env:GOPATH = Join-Path $root '.tools\gopath'
  $env:GOBIN = $localBin
  $env:PATH = "$($env:GOROOT)\bin;$($env:GOBIN);$($env:PATH)"
  if (-not $env:GOPROXY) { $env:GOPROXY = 'https://goproxy.cn,direct' }
  if (-not $env:GOSUMDB) { $env:GOSUMDB = 'sum.golang.google.cn' }
}

if (-not (Get-Command go -ErrorAction SilentlyContinue)) {
  throw 'Go was not found. Install Go 1.27+ or restore the local .tools/go toolchain.'
}

$wails = Join-Path $localBin 'wails.exe'
if (-not (Test-Path $wails)) {
  $cmd = Get-Command wails -ErrorAction SilentlyContinue
  if (-not $cmd) {
    throw 'Wails CLI was not found. Install it with: go install github.com/wailsapp/wails/v2/cmd/wails@latest'
  }
  $wails = $cmd.Source
}

& $wails build -platform windows/amd64 -trimpath -ldflags "-s -w"
if ($LASTEXITCODE -ne 0) { throw "Build failed with exit code $LASTEXITCODE" }

Write-Host ''
Write-Host "Built: $root\build\bin\ToolBox.exe" -ForegroundColor Green
