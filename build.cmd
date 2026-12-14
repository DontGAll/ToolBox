@echo off
setlocal enabledelayedexpansion
set "ROOT=%~dp0"
set "LOCAL_GO=%ROOT%.tools\go"
set "LOCAL_BIN=%ROOT%.tools\bin"
set "WAILS=%LOCAL_BIN%\wails.exe"

if exist "%LOCAL_GO%\bin\go.exe" (
  set "GOROOT=%LOCAL_GO%"
  set "GOPATH=%ROOT%.tools\gopath"
  set "GOBIN=%LOCAL_BIN%"
  set "PATH=!GOROOT!\bin;!GOBIN!;!PATH!"
  if not defined GOPROXY set "GOPROXY=https://goproxy.cn,direct"
  if not defined GOSUMDB set "GOSUMDB=sum.golang.google.cn"
)

where go >nul 2>nul
if errorlevel 1 (
  echo Go was not found. Install Go 1.27+ or restore .tools\go.
  exit /b 1
)

if not exist "%WAILS%" (
  where wails >nul 2>nul
  if errorlevel 1 (
    echo Wails CLI was not found. Install it with: go install github.com/wailsapp/wails/v2/cmd/wails@latest
    exit /b 1
  )
  set "WAILS=wails"
)

"%WAILS%" build -platform windows/amd64 -trimpath -ldflags "-s -w"
if errorlevel 1 exit /b 1

echo.
echo Built: %ROOT%build\bin\ToolBox.exe
