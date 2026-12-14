@echo off
setlocal
set "ROOT=%~dp0"
set "GOROOT=%ROOT%.tools\go"
set "GOPATH=%ROOT%.tools\gopath"
set "GOBIN=%ROOT%.tools\bin"
set "PATH=%GOROOT%\bin;%GOBIN%;%PATH%"
set "GOPROXY=https://goproxy.cn,direct"
set "GOSUMDB=sum.golang.google.cn"

if not exist "%GOBIN%\wails.exe" (
  echo 未找到 Wails CLI: %GOBIN%\wails.exe
  exit /b 1
)

"%GOBIN%\wails.exe" build -platform windows/amd64 -trimpath -ldflags "-s -w"
if errorlevel 1 exit /b 1

echo.
echo 构建完成: %ROOT%build\bin\ToolBox.exe
