package store

import (
	"encoding/json"
	"testing"

	"toolbox/internal/vault"
)

func TestGroupLegacyFields(t *testing.T) {
	var g Group
	if err := json.Unmarshal([]byte(`{"name":"账号密码","fields":["账号","密码","备注","图片"]}`), &g); err != nil {
		t.Fatal(err)
	}
	if len(g.Fields) != 4 {
		t.Fatalf("旧字段应迁移为 4 个，实际 %d", len(g.Fields))
	}
	if g.Fields[1].Name != "密码" || g.Fields[1].Type != "password" {
		t.Fatalf("密码字段类型推断错误: %+v", g.Fields[1])
	}
	if g.Fields[3].Type != "image" {
		t.Fatalf("图片字段类型推断错误: %+v", g.Fields[3])
	}
}

func TestStoreCRUDAndCounts(t *testing.T) {
	v, err := vault.Open(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	snap, err := Load(v)
	if err != nil {
		t.Fatal(err)
	}
	if len(snap.Groups) != 3 {
		t.Fatalf("默认分组数量应为 3，实际 %d", len(snap.Groups))
	}

	rec, err := Upsert(v, Record{
		Group: "账号密码",
		Title: "GitHub 账号",
		Note:  "密码：secret",
		Fields: []Field{
			{Label: "账号", Value: "renxd@mail.com"},
		},
	})
	if err != nil {
		t.Fatalf("Upsert: %v", err)
	}
	if rec.ID == "" || rec.Time == "" {
		t.Fatal("新增记录缺少 ID 或时间")
	}

	snap, err = Load(v)
	if err != nil {
		t.Fatal(err)
	}
	if len(snap.Records) != 1 {
		t.Fatalf("记录数应为 1，实际 %d", len(snap.Records))
	}
	if snap.Groups[0].Count != 1 {
		t.Fatalf("账号密码分组计数应为 1，实际 %d", snap.Groups[0].Count)
	}

	rec.Note = "更新后的备注"
	if _, err := Upsert(v, rec); err != nil {
		t.Fatalf("更新: %v", err)
	}
	snap, _ = Load(v)
	if len(snap.Records) != 1 || snap.Records[0].Note != "更新后的备注" {
		t.Fatal("更新记录失败")
	}

	if err := Delete(v, rec.ID); err != nil {
		t.Fatal(err)
	}
	snap, _ = Load(v)
	if len(snap.Records) != 0 {
		t.Fatal("删除后仍有记录")
	}
}

func TestHoldingCRUD(t *testing.T) {
	v, err := vault.Open(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	h, err := UpsertHolding(v, Holding{
		Symbol: "BTC/USDT", Type: "数字货币", Direction: "long",
		Open: 84200, Now: 89150, Qty: 0.15, Leverage: 5,
	})
	if err != nil {
		t.Fatalf("UpsertHolding: %v", err)
	}
	if h.ID == "" || h.UpdatedAt == 0 {
		t.Fatal("持仓缺少 ID 或更新时间")
	}
	snap, _ := Load(v)
	if len(snap.Holdings) != 1 {
		t.Fatalf("持仓数应为 1，实际 %d", len(snap.Holdings))
	}
	h.Now = 90000
	if _, err := UpsertHolding(v, h); err != nil {
		t.Fatal(err)
	}
	snap, _ = Load(v)
	if snap.Holdings[0].Now != 90000 {
		t.Fatal("持仓更新失败")
	}
	if err := DeleteHolding(v, h.ID); err != nil {
		t.Fatal(err)
	}
	snap, _ = Load(v)
	if len(snap.Holdings) != 0 {
		t.Fatal("持仓删除失败")
	}
}

func TestHoldingValidation(t *testing.T) {
	v, _ := vault.Open(t.TempDir())
	if _, err := UpsertHolding(v, Holding{Symbol: "", Qty: 1}); err == nil {
		t.Fatal("空标的应报错")
	}
	if _, err := UpsertHolding(v, Holding{Symbol: "X", Qty: 0}); err == nil {
		t.Fatal("数量为 0 应报错")
	}
}

func TestGroupUpsert(t *testing.T) {
	v, err := vault.Open(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	g, err := UpsertGroup(v, Group{Name: "订阅服务", Fields: []FieldDef{
		{Name: "账号", Type: "text"},
		{Name: "价格", Type: "number"},
		{Name: "续费日", Type: "date"},
	}})
	if err != nil {
		t.Fatal(err)
	}
	if g.ID == "" {
		t.Fatal("新分组应有 ID")
	}
	snap, _ := Load(v)
	if len(snap.Groups) != 4 {
		t.Fatalf("分组数应为 4，实际 %d", len(snap.Groups))
	}
	if err := DeleteGroup(v, g.ID); err != nil {
		t.Fatal(err)
	}
	snap, _ = Load(v)
	if len(snap.Groups) != 3 {
		t.Fatal("删除分组失败")
	}
}
