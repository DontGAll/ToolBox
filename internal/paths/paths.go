package paths

import (
	"os"
	"path/filepath"
)

// Info 描述数据目录的解析结果。
type Info struct {
	DataDir    string `json:"dataDir"`
	Portable   bool   `json:"portable"`
	Executable string `json:"executable"`
}

// Resolve 优先使用 exe 同目录下的 data/，不可写时回退到用户配置目录。
// 可用 TOOLBOX_DATA_DIR 环境变量覆盖（开发调试用）。
func Resolve() (Info, error) {
	exe, err := os.Executable()
	if err != nil {
		return Info{}, err
	}
	exeDir := filepath.Dir(exe)

	if override := os.Getenv("TOOLBOX_DATA_DIR"); override != "" {
		if err := os.MkdirAll(override, 0o755); err != nil {
			return Info{}, err
		}
		return Info{DataDir: override, Portable: true, Executable: exe}, nil
	}

	portableDir := filepath.Join(exeDir, "data")
	if err := os.MkdirAll(portableDir, 0o755); err == nil && writable(portableDir) {
		return Info{DataDir: portableDir, Portable: true, Executable: exe}, nil
	}

	base, err := os.UserConfigDir()
	if err != nil || base == "" {
		base = os.TempDir()
	}
	fallback := filepath.Join(base, "ToolBox", "data")
	if err := os.MkdirAll(fallback, 0o755); err != nil {
		return Info{}, err
	}
	return Info{DataDir: fallback, Portable: false, Executable: exe}, nil
}

func writable(dir string) bool {
	f, err := os.CreateTemp(dir, ".write-test-*")
	if err != nil {
		return false
	}
	name := f.Name()
	_ = f.Close()
	_ = os.Remove(name)
	return true
}
