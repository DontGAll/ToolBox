// Package store 定义台账的业务数据结构，并负责从保险库读写。
package store

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"strings"
	"time"

	"toolbox/internal/vault"
)

// Snapshot 是保险库里保存的全部业务数据。
type Snapshot struct {
	Groups    []Group   `json:"groups"`
	Records   []Record  `json:"records"`
	Holdings  []Holding `json:"holdings"`
	UpdatedAt int64     `json:"updatedAt"`
}

// Holding 是一条持仓记录（数字货币 / 股票 / 基金 / 理财）。
type Holding struct {
	ID        string  `json:"id"`
	Symbol    string  `json:"symbol"`
	Type      string  `json:"type"`
	Direction string  `json:"direction"` // long | short
	Open      float64 `json:"open"`
	Now       float64 `json:"now"`
	Qty       float64 `json:"qty"`
	Leverage  float64 `json:"leverage"`
	Note      string  `json:"note"`
	UpdatedAt int64   `json:"updatedAt"`
}

// FieldDef 是分组里的一个字段定义。
type FieldDef struct {
	Name string `json:"name"`
	Type string `json:"type"` // text | password | number | date | multiline | image
}

// Group 是一个台账分组。
type Group struct {
	ID     string     `json:"id"`
	Name   string     `json:"name"`
	Fields []FieldDef `json:"fields"`
	Count  int        `json:"count"`
}

// UnmarshalJSON 兼容旧版本的字符串字段格式（["账号","密码"]）。
func (g *Group) UnmarshalJSON(data []byte) error {
	var aux struct {
		ID     string            `json:"id"`
		Name   string            `json:"name"`
		Count  int               `json:"count"`
		Fields []json.RawMessage `json:"fields"`
	}
	if err := json.Unmarshal(data, &aux); err != nil {
		return err
	}
	g.ID = aux.ID
	g.Name = aux.Name
	g.Count = aux.Count
	g.Fields = nil
	for _, raw := range aux.Fields {
		if len(raw) > 0 && raw[0] == '"' {
			var name string
			if err := json.Unmarshal(raw, &name); err == nil {
				g.Fields = append(g.Fields, FieldDef{Name: name, Type: inferFieldType(name)})
			}
			continue
		}
		var f FieldDef
		if err := json.Unmarshal(raw, &f); err == nil {
			f.Name = strings.TrimSpace(f.Name)
			if f.Name == "" {
				continue
			}
			if f.Type == "" {
				f.Type = inferFieldType(f.Name)
			}
			g.Fields = append(g.Fields, f)
		}
	}
	return nil
}

func inferFieldType(name string) string {
	switch {
	case strings.Contains(name, "密码"):
		return "password"
	case strings.Contains(name, "图片") || strings.Contains(name, "截图") || strings.Contains(name, "附件"):
		return "image"
	case strings.Contains(name, "日期") || strings.Contains(name, "时间"):
		return "date"
	case strings.Contains(name, "金额") || strings.Contains(name, "价格") || strings.Contains(name, "数量") || strings.Contains(name, "余额"):
		return "number"
	case strings.Contains(name, "备注") || strings.Contains(name, "说明") || strings.Contains(name, "策略") || strings.Contains(name, "内容"):
		return "multiline"
	default:
		return "text"
	}
}

// Field 是记录里展示的一个键值对。
type Field struct {
	Label string `json:"label"`
	Value string `json:"value"`
	Class string `json:"class,omitempty"`
	Type  string `json:"type,omitempty"`
}

// Record 是一条台账记录。
type Record struct {
	ID        string   `json:"id"`
	Group     string   `json:"group"`
	Title     string   `json:"title"`
	Time      string   `json:"time"`
	Fields    []Field  `json:"fields"`
	Note      string   `json:"note"`
	Images    []string `json:"images,omitempty"`
	CreatedAt int64    `json:"createdAt"`
	UpdatedAt int64    `json:"updatedAt"`
}

// Load 从保险库读取快照，首次使用时写入默认分组。
func Load(v *vault.Vault) (*Snapshot, error) {
	var snap Snapshot
	if err := v.Load(&snap); err != nil {
		return nil, err
	}
	if len(snap.Groups) == 0 {
		snap.Groups = DefaultGroups()
	}
	snap.normalize()
	return &snap, nil
}

// Save 写回保险库。
func Save(v *vault.Vault, snap *Snapshot) error {
	snap.UpdatedAt = time.Now().Unix()
	snap.normalize()
	return v.Save(snap)
}

// DefaultGroups 是首次启动时的三个内置分组。
func DefaultGroups() []Group {
	return []Group{
		{ID: "acct", Name: "账号密码", Fields: []FieldDef{
			{Name: "账号", Type: "text"},
			{Name: "密码", Type: "password"},
		}},
		{ID: "money", Name: "收入支出", Fields: []FieldDef{
			{Name: "金额", Type: "number"},
			{Name: "类别", Type: "text"},
			{Name: "日期", Type: "date"},
		}},
		{ID: "invest", Name: "投资笔记", Fields: []FieldDef{
			{Name: "标的", Type: "text"},
			{Name: "仓位", Type: "text"},
			{Name: "策略", Type: "multiline"},
		}},
	}
}

func (s *Snapshot) normalize() {
	for i := range s.Groups {
		g := &s.Groups[i]
		if g.ID == "" {
			g.ID = NewID(8)
		}
		clean := make([]FieldDef, 0, len(g.Fields))
		seen := map[string]bool{}
		for _, f := range g.Fields {
			f.Name = strings.TrimSpace(f.Name)
			if f.Name == "" || f.Name == "备注" || f.Name == "图片" {
				continue
			}
			if seen[f.Name] {
				continue
			}
			seen[f.Name] = true
			if f.Type == "" {
				f.Type = inferFieldType(f.Name)
			}
			clean = append(clean, f)
		}
		if clean == nil {
			clean = []FieldDef{}
		}
		g.Fields = clean
		g.Count = 0
	}
	counts := map[string]int{}
	for i := range s.Records {
		r := &s.Records[i]
		if r.ID == "" {
			r.ID = NewID(12)
		}
		if r.Title == "" {
			r.Title = "未命名记录"
		}
		if r.CreatedAt == 0 {
			r.CreatedAt = time.Now().Unix()
		}
		if r.UpdatedAt == 0 {
			r.UpdatedAt = r.CreatedAt
		}
		if r.Fields == nil {
			r.Fields = []Field{}
		}
		for j := range r.Fields {
			if r.Fields[j].Type == "" {
				r.Fields[j].Type = inferFieldType(r.Fields[j].Label)
			}
		}
		if r.Images == nil {
			r.Images = []string{}
		}
		counts[r.Group]++
	}
	for i := range s.Groups {
		s.Groups[i].Count = counts[s.Groups[i].Name]
	}
	for i := range s.Holdings {
		h := &s.Holdings[i]
		if h.ID == "" {
			h.ID = NewID(12)
		}
		if h.Type == "" {
			h.Type = "数字货币"
		}
		if h.Direction == "" {
			h.Direction = "long"
		}
		if h.Leverage < 1 {
			h.Leverage = 1
		}
		if h.UpdatedAt == 0 {
			h.UpdatedAt = time.Now().Unix()
		}
	}
	if s.Holdings == nil {
		s.Holdings = []Holding{}
	}
	if s.UpdatedAt == 0 {
		s.UpdatedAt = time.Now().Unix()
	}
}

// Upsert 新增或更新记录，返回保存后的记录。
func Upsert(v *vault.Vault, rec Record) (Record, error) {
	snap, err := Load(v)
	if err != nil {
		return Record{}, err
	}
	now := time.Now()
	if rec.ID == "" {
		rec.ID = NewID(12)
		rec.CreatedAt = now.Unix()
		rec.Time = now.Format("01-02 15:04")
	}
	rec.UpdatedAt = now.Unix()
	rec.Title = strings.TrimSpace(rec.Title)
	if rec.Title == "" {
		return Record{}, errors.New("标题不能为空")
	}
	if len(rec.Images) > 12 {
		rec.Images = rec.Images[:12]
	}

	found := false
	for i := range snap.Records {
		if snap.Records[i].ID == rec.ID {
			if rec.CreatedAt == 0 {
				rec.CreatedAt = snap.Records[i].CreatedAt
			}
			snap.Records[i] = rec
			found = true
			break
		}
	}
	if !found {
		snap.Records = append([]Record{rec}, snap.Records...)
	}
	if err := Save(v, snap); err != nil {
		return Record{}, err
	}
	return rec, nil
}

// Delete 删除一条记录。
func Delete(v *vault.Vault, id string) error {
	snap, err := Load(v)
	if err != nil {
		return err
	}
	out := snap.Records[:0]
	for _, r := range snap.Records {
		if r.ID != id {
			out = append(out, r)
		}
	}
	snap.Records = out
	return Save(v, snap)
}

// UpsertGroup 新增或更新分组。
func UpsertGroup(v *vault.Vault, g Group) (Group, error) {
	snap, err := Load(v)
	if err != nil {
		return Group{}, err
	}
	g.Name = strings.TrimSpace(g.Name)
	if g.Name == "" {
		return Group{}, errors.New("分组名称不能为空")
	}
	if g.ID == "" {
		g.ID = NewID(8)
	}
	clean := make([]FieldDef, 0, len(g.Fields))
	seen := map[string]bool{}
	for _, f := range g.Fields {
		f.Name = strings.TrimSpace(f.Name)
		if f.Name == "" || seen[f.Name] {
			continue
		}
		seen[f.Name] = true
		if f.Type == "" {
			f.Type = inferFieldType(f.Name)
		}
		clean = append(clean, f)
	}
	g.Fields = clean
	found := false
	for i := range snap.Groups {
		if snap.Groups[i].ID == g.ID {
			snap.Groups[i] = g
			found = true
			break
		}
	}
	if !found {
		snap.Groups = append(snap.Groups, g)
	}
	return g, Save(v, snap)
}

// DeleteGroup 删除分组（该分组下的记录会保留）。
func DeleteGroup(v *vault.Vault, id string) error {
	snap, err := Load(v)
	if err != nil {
		return err
	}
	out := snap.Groups[:0]
	for _, g := range snap.Groups {
		if g.ID != id {
			out = append(out, g)
		}
	}
	snap.Groups = out
	return Save(v, snap)
}

// UpsertHolding 新增或更新一条持仓记录。
func UpsertHolding(v *vault.Vault, h Holding) (Holding, error) {
	snap, err := Load(v)
	if err != nil {
		return Holding{}, err
	}
	h.Symbol = strings.TrimSpace(h.Symbol)
	if h.Symbol == "" {
		return Holding{}, errors.New("标的不能为空")
	}
	if h.Qty <= 0 {
		return Holding{}, errors.New("数量必须大于 0")
	}
	if h.Open < 0 || h.Now < 0 {
		return Holding{}, errors.New("价格不能为负数")
	}
	if h.Leverage < 1 {
		h.Leverage = 1
	}
	if h.Direction != "short" {
		h.Direction = "long"
	}
	if h.Type == "" {
		h.Type = "数字货币"
	}
	if h.ID == "" {
		h.ID = NewID(12)
	}
	h.UpdatedAt = time.Now().Unix()

	found := false
	for i := range snap.Holdings {
		if snap.Holdings[i].ID == h.ID {
			snap.Holdings[i] = h
			found = true
			break
		}
	}
	if !found {
		snap.Holdings = append([]Holding{h}, snap.Holdings...)
	}
	if err := Save(v, snap); err != nil {
		return Holding{}, err
	}
	return h, nil
}

// DeleteHolding 删除一条持仓记录。
func DeleteHolding(v *vault.Vault, id string) error {
	snap, err := Load(v)
	if err != nil {
		return err
	}
	out := snap.Holdings[:0]
	for _, h := range snap.Holdings {
		if h.ID != id {
			out = append(out, h)
		}
	}
	snap.Holdings = out
	return Save(v, snap)
}

// NewID 生成随机十六进制 ID。
func NewID(n int) string {
	if n <= 0 {
		n = 8
	}
	b := make([]byte, (n+1)/2)
	if _, err := rand.Read(b); err != nil {
		panic(err)
	}
	return hex.EncodeToString(b)[:n]
}
