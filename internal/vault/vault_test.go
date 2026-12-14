package vault

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

type sampleData struct {
	Groups  []string `json:"groups"`
	Records []string `json:"records"`
}

func TestVaultRoundTripAndPassword(t *testing.T) {
	dir := t.TempDir()
	v, err := Open(dir)
	if err != nil {
		t.Fatalf("Open: %v", err)
	}
	if !v.Unlocked() {
		t.Fatal("DPAPI 模式应当自动解锁")
	}

	data := sampleData{Groups: []string{"账号密码"}, Records: []string{"secret-token-123"}}
	if err := v.Save(data); err != nil {
		t.Fatalf("Save: %v", err)
	}

	raw, err := os.ReadFile(filepath.Join(dir, "vault.tbx"))
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(string(raw), "secret-token-123") || strings.Contains(string(raw), "账号密码") {
		t.Fatal("保险库中出现了明文")
	}

	var got sampleData
	if err := v.Load(&got); err != nil {
		t.Fatalf("Load: %v", err)
	}
	if len(got.Records) != 1 || got.Records[0] != "secret-token-123" {
		t.Fatalf("数据不一致: %+v", got)
	}

	if err := v.SetPassword("pass1234"); err != nil {
		t.Fatalf("SetPassword: %v", err)
	}
	v.Lock()
	if v.Unlocked() {
		t.Fatal("Lock 后仍处于解锁状态")
	}
	if err := v.Unlock("wrong-pass"); err == nil {
		t.Fatal("错误密码不应解锁")
	}
	if err := v.Unlock("pass1234"); err != nil {
		t.Fatalf("正确密码解锁失败: %v", err)
	}
	if err := v.Load(&got); err != nil {
		t.Fatalf("解锁后 Load: %v", err)
	}

	if err := v.SetPassword(""); err != nil {
		t.Fatalf("关闭密码失败: %v", err)
	}
	v.Lock()
	v2, err := Open(dir)
	if err != nil {
		t.Fatalf("重新打开: %v", err)
	}
	if !v2.Unlocked() {
		t.Fatal("关闭密码后应回到 DPAPI 自动解锁")
	}
	if err := v2.Load(&got); err != nil {
		t.Fatalf("重新打开后 Load: %v", err)
	}
}

func TestAttachmentRoundTrip(t *testing.T) {
	dir := t.TempDir()
	v, err := Open(dir)
	if err != nil {
		t.Fatal(err)
	}
	plain := []byte("fake-png-bytes-截图")
	sealed, err := v.SealAttachment("abc12345", plain)
	if err != nil {
		t.Fatalf("SealAttachment: %v", err)
	}
	if strings.Contains(string(sealed), "fake-png-bytes") {
		t.Fatal("附件出现明文")
	}
	got, err := v.OpenAttachment("abc12345", sealed)
	if err != nil || string(got) != string(plain) {
		t.Fatalf("附件解密不一致: %v", err)
	}
	// 篡改一个字节应当校验失败
	sealed[len(sealed)-1] ^= 0xff
	if _, err := v.OpenAttachment("abc12345", sealed); err == nil {
		t.Fatal("被篡改的附件不应通过校验")
	}
}
