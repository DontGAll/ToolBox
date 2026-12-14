package main

import (
	"context"
	"encoding/base64"
	"errors"
	"fmt"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"sync"
	"time"

	"github.com/wailsapp/wails/v2/pkg/runtime"

	"toolbox/internal/paths"
	"toolbox/internal/store"
	"toolbox/internal/vault"
)

const appVersion = "0.1.0"

// App 是暴露给前端的后端对象。
type App struct {
	ctx   context.Context
	mu    sync.Mutex
	info  paths.Info
	vault *vault.Vault
}

// Status 是前端启动时需要的整体状态。
type Status struct {
	DataDir     string `json:"dataDir"`
	Portable    bool   `json:"portable"`
	Locked      bool   `json:"locked"`
	HasPassword bool   `json:"hasPassword"`
	Records     int    `json:"records"`
	Version     string `json:"version"`
}

// Attachment 是导入图片后返回的引用。
type Attachment struct {
	ID   string `json:"id"`
	Name string `json:"name"`
}

func NewApp() *App { return &App{} }

func (a *App) startup(ctx context.Context) {
	a.ctx = ctx
	info, err := paths.Resolve()
	if err != nil {
		return
	}
	v, err := vault.Open(info.DataDir)
	if err != nil {
		return
	}
	a.info = info
	a.vault = v
}

func (a *App) shutdown(ctx context.Context) {
	a.Lock()
}

// GetStatus 返回数据目录、锁定状态等。
func (a *App) GetStatus() Status {
	a.mu.Lock()
	defer a.mu.Unlock()
	st := Status{Version: appVersion}
	if a.vault == nil {
		return st
	}
	st.DataDir = a.info.DataDir
	st.Portable = a.info.Portable
	st.Locked = !a.vault.Unlocked()
	st.HasPassword = a.vault.HasPassword()
	if !st.Locked {
		if snap, err := store.Load(a.vault); err == nil {
			st.Records = len(snap.Records)
		}
	}
	return st
}

// Unlock 用启动密码解锁。
func (a *App) Unlock(password string) error {
	a.mu.Lock()
	defer a.mu.Unlock()
	if a.vault == nil {
		return errors.New("保险库未初始化")
	}
	return a.vault.Unlock(password)
}

// Lock 立即锁定并清空内存密钥。
func (a *App) Lock() {
	a.mu.Lock()
	defer a.mu.Unlock()
	if a.vault != nil {
		a.vault.Lock()
	}
}

// SetPassword 启用、修改或关闭启动密码（空字符串表示关闭）。
func (a *App) SetPassword(password string) error {
	a.mu.Lock()
	defer a.mu.Unlock()
	if a.vault == nil {
		return errors.New("保险库未初始化")
	}
	if password != "" && len(password) < 4 {
		return errors.New("密码至少 4 位")
	}
	return a.vault.SetPassword(password)
}

// LoadLedger 返回全部分组与记录（需要已解锁）。
func (a *App) LoadLedger() (*store.Snapshot, error) {
	a.mu.Lock()
	defer a.mu.Unlock()
	if a.vault == nil {
		return nil, errors.New("保险库未初始化")
	}
	return store.Load(a.vault)
}

// SaveRecord 新增或更新一条记录。
func (a *App) SaveRecord(rec store.Record) (store.Record, error) {
	a.mu.Lock()
	defer a.mu.Unlock()
	if a.vault == nil {
		return store.Record{}, errors.New("保险库未初始化")
	}
	return store.Upsert(a.vault, rec)
}

// DeleteRecord 删除一条记录。
func (a *App) DeleteRecord(id string) error {
	a.mu.Lock()
	defer a.mu.Unlock()
	if a.vault == nil {
		return errors.New("保险库未初始化")
	}
	return store.Delete(a.vault, id)
}

// SaveHolding 新增或更新一条持仓记录。
func (a *App) SaveHolding(h store.Holding) (store.Holding, error) {
	a.mu.Lock()
	defer a.mu.Unlock()
	if a.vault == nil {
		return store.Holding{}, errors.New("保险库未初始化")
	}
	return store.UpsertHolding(a.vault, h)
}

// DeleteHolding 删除一条持仓记录。
func (a *App) DeleteHolding(id string) error {
	a.mu.Lock()
	defer a.mu.Unlock()
	if a.vault == nil {
		return errors.New("保险库未初始化")
	}
	return store.DeleteHolding(a.vault, id)
}

// SaveGroup 新增或更新分组。
func (a *App) SaveGroup(g store.Group) (store.Group, error) {
	a.mu.Lock()
	defer a.mu.Unlock()
	if a.vault == nil {
		return store.Group{}, errors.New("保险库未初始化")
	}
	return store.UpsertGroup(a.vault, g)
}

// DeleteGroup 删除分组。
func (a *App) DeleteGroup(id string) error {
	a.mu.Lock()
	defer a.mu.Unlock()
	if a.vault == nil {
		return errors.New("保险库未初始化")
	}
	return store.DeleteGroup(a.vault, id)
}

// ImportImage 打开系统文件选择框，把截图加密后存到 attachments/。
func (a *App) ImportImage() (Attachment, error) {
	a.mu.Lock()
	defer a.mu.Unlock()
	if a.vault == nil || !a.vault.Unlocked() {
		return Attachment{}, vault.ErrLocked
	}

	path, err := runtime.OpenFileDialog(a.ctx, runtime.OpenDialogOptions{
		Title: "选择图片",
		Filters: []runtime.FileFilter{
			{DisplayName: "图片 (*.png;*.jpg;*.jpeg;*.webp;*.gif)", Pattern: "*.png;*.jpg;*.jpeg;*.webp;*.gif"},
		},
	})
	if err != nil || path == "" {
		return Attachment{}, errors.New("已取消")
	}

	raw, err := os.ReadFile(path)
	if err != nil {
		return Attachment{}, err
	}
	if len(raw) > 12*1024*1024 {
		return Attachment{}, errors.New("图片不能超过 12 MB")
	}
	id := store.NewID(24)
	sealed, err := a.vault.SealAttachment(id, raw)
	if err != nil {
		return Attachment{}, err
	}
	if err := os.MkdirAll(filepath.Join(a.info.DataDir, "attachments"), 0o755); err != nil {
		return Attachment{}, err
	}
	if err := os.WriteFile(filepath.Join(a.info.DataDir, "attachments", id+".bin"), sealed, 0o600); err != nil {
		return Attachment{}, err
	}
	return Attachment{ID: id, Name: filepath.Base(path)}, nil
}

// GetImage 解密附件并返回 data URL（仅用于界面展示）。
func (a *App) GetImage(id string) (string, error) {
	a.mu.Lock()
	defer a.mu.Unlock()
	if a.vault == nil || !a.vault.Unlocked() {
		return "", vault.ErrLocked
	}
	if !validID(id) {
		return "", errors.New("非法附件 ID")
	}
	sealed, err := os.ReadFile(filepath.Join(a.info.DataDir, "attachments", id+".bin"))
	if err != nil {
		return "", err
	}
	raw, err := a.vault.OpenAttachment(id, sealed)
	if err != nil {
		return "", err
	}
	mime := http.DetectContentType(raw)
	if !strings.HasPrefix(mime, "image/") {
		mime = "application/octet-stream"
	}
	return "data:" + mime + ";base64," + base64.StdEncoding.EncodeToString(raw), nil
}

// OpenDataDir 在资源管理器中打开数据目录。
func (a *App) OpenDataDir() error {
	if a.info.DataDir == "" {
		return errors.New("数据目录未初始化")
	}
	return exec.Command("explorer", a.info.DataDir).Start()
}

// BackupNow 手动触发一次加密备份。
func (a *App) BackupNow() error {
	a.mu.Lock()
	defer a.mu.Unlock()
	if a.vault == nil || !a.vault.Unlocked() {
		return vault.ErrLocked
	}
	snap, err := store.Load(a.vault)
	if err != nil {
		return err
	}
	if err := store.Save(a.vault, snap); err != nil {
		return err
	}
	src, err := os.ReadFile(a.vault.Path())
	if err != nil {
		return err
	}
	name := fmt.Sprintf("manual-%s.tbx", time.Now().Format("20060102-150405"))
	return os.WriteFile(filepath.Join(a.info.DataDir, "backups", name), src, 0o600)
}

func validID(id string) bool {
	if len(id) < 8 || len(id) > 64 {
		return false
	}
	for _, r := range id {
		if !(r >= '0' && r <= '9' || r >= 'a' && r <= 'f' || r >= 'A' && r <= 'F') {
			return false
		}
	}
	return true
}
