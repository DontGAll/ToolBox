//go:build windows

// Package dpapi 使用 Windows DPAPI（CryptProtectData / CryptUnprotectData）
// 把随机主密钥包装成只有当前 Windows 用户才能解开的密文。
package dpapi

import (
	"errors"
	"runtime"
	"syscall"
	"unsafe"
)

type dataBlob struct {
	size uint32
	data *byte
}

var (
	crypt32       = syscall.NewLazyDLL("crypt32.dll")
	kernel32      = syscall.NewLazyDLL("kernel32.dll")
	procProtect   = crypt32.NewProc("CryptProtectData")
	procUnprotect = crypt32.NewProc("CryptUnprotectData")
	procLocalFree = kernel32.NewProc("LocalFree")
	entropy       = []byte("ToolBox.vault.v1")
	errProtect    = errors.New("DPAPI 加密失败")
	errUnprotect  = errors.New("DPAPI 解密失败")
)

const uiForbidden = uintptr(0x1) // CRYPTPROTECT_UI_FORBIDDEN

// Protect 用当前 Windows 用户凭据加密数据（同一台电脑、同一用户才能解开）。
func Protect(plain []byte) ([]byte, error) {
	in := toBlob(plain)
	ent := toBlob(entropy)
	var out dataBlob

	ok, _, callErr := procProtect.Call(
		uintptr(unsafe.Pointer(&in)),
		0,
		uintptr(unsafe.Pointer(&ent)),
		0,
		0,
		uiForbidden,
		uintptr(unsafe.Pointer(&out)),
	)
	runtime.KeepAlive(plain)
	if ok == 0 {
		if callErr != nil && callErr != syscall.Errno(0) {
			return nil, callErr
		}
		return nil, errProtect
	}
	defer procLocalFree.Call(uintptr(unsafe.Pointer(out.data)))
	return fromBlob(out), nil
}

// Unprotect 解密由 Protect 生成的数据。
func Unprotect(cipher []byte) ([]byte, error) {
	in := toBlob(cipher)
	ent := toBlob(entropy)
	var out dataBlob

	ok, _, callErr := procUnprotect.Call(
		uintptr(unsafe.Pointer(&in)),
		0,
		uintptr(unsafe.Pointer(&ent)),
		0,
		0,
		uiForbidden,
		uintptr(unsafe.Pointer(&out)),
	)
	runtime.KeepAlive(cipher)
	if ok == 0 {
		if callErr != nil && callErr != syscall.Errno(0) {
			return nil, callErr
		}
		return nil, errUnprotect
	}
	defer procLocalFree.Call(uintptr(unsafe.Pointer(out.data)))
	return fromBlob(out), nil
}

func toBlob(b []byte) dataBlob {
	if len(b) == 0 {
		return dataBlob{}
	}
	return dataBlob{size: uint32(len(b)), data: &b[0]}
}

func fromBlob(b dataBlob) []byte {
	if b.size == 0 || b.data == nil {
		return nil
	}
	src := unsafe.Slice(b.data, b.size)
	out := make([]byte, len(src))
	copy(out, src)
	return out
}
