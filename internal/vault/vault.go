// Package vault 实现本地的加密保险库文件。
//
// 结构（vault.tbx，JSON 包装）：
//
//	version     格式版本
//	mode        dpapi（默认，无感）| password（启动密码）
//	salt        密码模式下的 Argon2id 盐
//	wrapNonce   包装主密钥用的 nonce
//	wrappedKey  被 DPAPI 或密码派生的 KEK 包装的 32 字节数据密钥
//	nonce/data  用数据密钥加密后的业务数据
//
// 业务数据（台账、分组、设置）只在内存中解密，落盘永远是密文。
package vault

import (
	"crypto/rand"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"time"

	"golang.org/x/crypto/argon2"
	"golang.org/x/crypto/chacha20poly1305"

	"toolbox/internal/dpapi"
)

const (
	version      = 1
	keyLen       = 32
	argonTime    = 3
	argonMemory  = 64 * 1024 // 64 MB
	argonThreads = 1
)

var (
	// ErrLocked 表示保险库尚未解锁。
	ErrLocked = errors.New("保险库已锁定")
	// ErrNoPassword 表示当前不是密码模式。
	ErrNoPassword = errors.New("当前未启用启动密码")

	aadData = []byte("toolbox-vault-v1")
	aadKey  = []byte("toolbox-dek-v1")
)

// Envelope 是 vault.tbx 的文件结构。
type Envelope struct {
	Version      int    `json:"version"`
	Mode         string `json:"mode"`
	Salt         []byte `json:"salt,omitempty"`
	WrapNonce    []byte `json:"wrapNonce,omitempty"`
	WrappedKey   []byte `json:"wrappedKey"`
	Nonce        []byte `json:"nonce"`
	Data         []byte `json:"data"`
	ArgonTime    uint32 `json:"argonTime,omitempty"`
	ArgonMemory  uint32 `json:"argonMemory,omitempty"`
	ArgonThreads uint8  `json:"argonThreads,omitempty"`
}

// Vault 持有解密后的数据密钥。
type Vault struct {
	path string
	dir  string
	dek  []byte
	env  Envelope
}

// Open 打开（或首次创建）数据目录下的 vault.tbx。
func Open(dir string) (*Vault, error) {
	if err := os.MkdirAll(filepath.Join(dir, "attachments"), 0o755); err != nil {
		return nil, err
	}
	if err := os.MkdirAll(filepath.Join(dir, "backups"), 0o755); err != nil {
		return nil, err
	}

	v := &Vault{path: filepath.Join(dir, "vault.tbx"), dir: dir}
	raw, err := os.ReadFile(v.path)
	if errors.Is(err, os.ErrNotExist) {
		if err := v.create(); err != nil {
			return nil, err
		}
		return v, nil
	}
	if err != nil {
		return nil, err
	}
	if err := json.Unmarshal(raw, &v.env); err != nil {
		return nil, fmt.Errorf("保险库文件损坏: %w", err)
	}
	if v.env.Version != version {
		return nil, fmt.Errorf("不支持的保险库版本: %d", v.env.Version)
	}
	if v.env.Mode == "dpapi" {
		dek, err := dpapi.Unprotect(v.env.WrappedKey)
		if err != nil {
			return nil, fmt.Errorf("DPAPI 解包失败: %w", err)
		}
		v.dek = dek
	}
	return v, nil
}

func (v *Vault) create() error {
	dek := randomBytes(keyLen)
	wrapped, err := dpapi.Protect(dek)
	if err != nil {
		return err
	}
	nonce := randomBytes(chacha20poly1305.NonceSizeX)
	aead, err := chacha20poly1305.NewX(dek)
	if err != nil {
		return err
	}
	empty := []byte(`{"groups":[],"records":[]}`)
	ct := aead.Seal(nil, nonce, empty, aadData)

	v.dek = dek
	v.env = Envelope{
		Version:    version,
		Mode:       "dpapi",
		WrappedKey: wrapped,
		Nonce:      nonce,
		Data:       ct,
	}
	return v.writeEnvelope()
}

// Path 返回 vault.tbx 的完整路径。
func (v *Vault) Path() string { return v.path }

// Unlocked 表示当前是否可以读取业务数据。
func (v *Vault) Unlocked() bool { return len(v.dek) == keyLen }

// NeedsPassword 表示需要用户输入启动密码。
func (v *Vault) NeedsPassword() bool { return v.env.Mode == "password" && !v.Unlocked() }

// HasPassword 表示是否启用了启动密码。
func (v *Vault) HasPassword() bool { return v.env.Mode == "password" }

// Unlock 用启动密码派生 KEK 并解开数据密钥。
func (v *Vault) Unlock(password string) error {
	if v.Unlocked() {
		return nil
	}
	if v.env.Mode != "password" {
		return ErrNoPassword
	}
	kek := deriveKey(password, v.env.Salt, v.env.ArgonTime, v.env.ArgonMemory, v.env.ArgonThreads)
	aead, err := chacha20poly1305.NewX(kek)
	if err != nil {
		return err
	}
	dek, err := aead.Open(nil, v.env.WrapNonce, v.env.WrappedKey, aadKey)
	zero(kek)
	if err != nil {
		return errors.New("密码错误")
	}
	if len(dek) != keyLen {
		return errors.New("数据密钥长度异常")
	}
	v.dek = dek
	return nil
}

// SetPassword 启用、修改或关闭启动密码。传空字符串表示关闭。
// 关闭后主密钥改用 DPAPI 包装，仍然不会明文落盘。
func (v *Vault) SetPassword(password string) error {
	if !v.Unlocked() {
		return ErrLocked
	}
	if password == "" {
		wrapped, err := dpapi.Protect(v.dek)
		if err != nil {
			return err
		}
		v.env.Mode = "dpapi"
		v.env.Salt = nil
		v.env.WrapNonce = nil
		v.env.WrappedKey = wrapped
		v.env.ArgonTime = 0
		v.env.ArgonMemory = 0
		v.env.ArgonThreads = 0
		return v.writeEnvelope()
	}

	salt := randomBytes(16)
	kek := deriveKey(password, salt, argonTime, argonMemory, argonThreads)
	aead, err := chacha20poly1305.NewX(kek)
	if err != nil {
		return err
	}
	nonce := randomBytes(chacha20poly1305.NonceSizeX)
	wrapped := aead.Seal(nil, nonce, v.dek, aadKey)
	zero(kek)

	v.env.Mode = "password"
	v.env.Salt = salt
	v.env.WrapNonce = nonce
	v.env.WrappedKey = wrapped
	v.env.ArgonTime = argonTime
	v.env.ArgonMemory = argonMemory
	v.env.ArgonThreads = argonThreads
	return v.writeEnvelope()
}

// Lock 清空内存中的数据密钥。
func (v *Vault) Lock() {
	zero(v.dek)
	v.dek = nil
}

// Load 解密并反序列化业务数据。
func (v *Vault) Load(dst any) error {
	if !v.Unlocked() {
		return ErrLocked
	}
	aead, err := chacha20poly1305.NewX(v.dek)
	if err != nil {
		return err
	}
	plain, err := aead.Open(nil, v.env.Nonce, v.env.Data, aadData)
	if err != nil {
		return errors.New("保险库校验失败，文件可能被修改")
	}
	return json.Unmarshal(plain, dst)
}

// Save 序列化、加密并原子写回业务数据。
func (v *Vault) Save(src any) error {
	if !v.Unlocked() {
		return ErrLocked
	}
	plain, err := json.Marshal(src)
	if err != nil {
		return err
	}
	nonce := randomBytes(chacha20poly1305.NonceSizeX)
	aead, err := chacha20poly1305.NewX(v.dek)
	if err != nil {
		return err
	}
	v.env.Nonce = nonce
	v.env.Data = aead.Seal(nil, nonce, plain, aadData)
	return v.writeEnvelope()
}

// SealAttachment 用数据密钥加密图片附件。
func (v *Vault) SealAttachment(id string, plain []byte) ([]byte, error) {
	if !v.Unlocked() {
		return nil, ErrLocked
	}
	aead, err := chacha20poly1305.NewX(v.dek)
	if err != nil {
		return nil, err
	}
	nonce := randomBytes(chacha20poly1305.NonceSizeX)
	out := make([]byte, 0, len(nonce)+len(plain)+chacha20poly1305.Overhead)
	out = append(out, nonce...)
	out = aead.Seal(out, nonce, plain, []byte("toolbox-att-v1:"+id))
	return out, nil
}

// OpenAttachment 解密图片附件。
func (v *Vault) OpenAttachment(id string, sealed []byte) ([]byte, error) {
	if !v.Unlocked() {
		return nil, ErrLocked
	}
	if len(sealed) < chacha20poly1305.NonceSizeX {
		return nil, errors.New("附件数据不完整")
	}
	aead, err := chacha20poly1305.NewX(v.dek)
	if err != nil {
		return nil, err
	}
	nonce := sealed[:chacha20poly1305.NonceSizeX]
	return aead.Open(nil, nonce, sealed[chacha20poly1305.NonceSizeX:], []byte("toolbox-att-v1:"+id))
}

func (v *Vault) writeEnvelope() error {
	if err := v.backup(); err != nil {
		return err
	}
	raw, err := json.MarshalIndent(v.env, "", "  ")
	if err != nil {
		return err
	}
	tmp := v.path + ".tmp"
	if err := os.WriteFile(tmp, raw, 0o600); err != nil {
		return err
	}
	if err := os.Rename(tmp, v.path); err != nil {
		_ = os.Remove(tmp)
		return err
	}
	return nil
}

func (v *Vault) backup() error {
	if _, err := os.Stat(v.path); err != nil {
		return nil
	}
	dir := filepath.Join(v.dir, "backups")
	name := "vault-" + time.Now().Format("20060102-150405") + ".tbx"
	raw, err := os.ReadFile(v.path)
	if err != nil {
		return err
	}
	if err := os.WriteFile(filepath.Join(dir, name), raw, 0o600); err != nil {
		return err
	}
	pruneBackups(dir, 7)
	return nil
}

func pruneBackups(dir string, keep int) {
	entries, err := os.ReadDir(dir)
	if err != nil {
		return
	}
	names := make([]string, 0, len(entries))
	for _, e := range entries {
		if !e.IsDir() && strings.HasSuffix(e.Name(), ".tbx") {
			names = append(names, e.Name())
		}
	}
	if len(names) <= keep {
		return
	}
	sort.Strings(names)
	for _, name := range names[:len(names)-keep] {
		_ = os.Remove(filepath.Join(dir, name))
	}
}

func deriveKey(password string, salt []byte, t uint32, m uint32, p uint8) []byte {
	if t == 0 {
		t = argonTime
	}
	if m == 0 {
		m = argonMemory
	}
	if p == 0 {
		p = argonThreads
	}
	return argon2.IDKey([]byte(password), salt, t, m, p, keyLen)
}

func randomBytes(n int) []byte {
	b := make([]byte, n)
	if _, err := rand.Read(b); err != nil {
		panic("crypto/rand 不可用: " + err.Error())
	}
	return b
}

func zero(b []byte) {
	for i := range b {
		b[i] = 0
	}
}
