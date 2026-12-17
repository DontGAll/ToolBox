
/* =====================================================================
   ToolBox 当前版本 · 仅界面与交互演示，不含任何真实计算 / 存储逻辑
   ===================================================================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escA = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const j = (...lines) => lines.join('\n');

/* ------------------------------ 通用工具 ------------------------------ */
function copyText(text, okMsg) {
  if (!text) { toast('没有可复制的内容'); return; }
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text)
      .then(() => toast(okMsg || '已复制'))
      .catch(() => fallbackCopy(text, okMsg));
  } else {
    fallbackCopy(text, okMsg);
  }
}

function fallbackCopy(text, okMsg) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    toast(okMsg || '已复制');
  } catch (e) {
    toast('复制失败，请手动选择文本');
  }
  ta.remove();
}

function debounce(fn, ms) {
  let t = null;
  return function (...args) {
    clearTimeout(t);
    t = setTimeout(() => fn.apply(this, args), ms || 200);
  };
}

function bytesToBase64(bytes) {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function base64ToBytes(str) {
  let s = String(str).replace(/-/g, '+').replace(/_/g, '/').replace(/\s+/g, '');
  if (!s) throw new Error('请输入 Base64 内容');
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(s)) throw new Error('输入不是有效的 Base64 内容');
  while (s.length % 4) s += '=';
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function hexEncode(text, upper = true, sep = ' ') {
  const bytes = new TextEncoder().encode(text);
  return Array.from(bytes, b => {
    const h = b.toString(16).padStart(2, '0');
    return upper ? h.toUpperCase() : h;
  }).join(sep);
}

function hexDecode(text) {
  const clean = String(text).replace(/0x/gi, '').replace(/[^0-9a-fA-F]/g, '');
  if (clean.length % 2) throw new Error('十六进制长度必须为偶数');
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.substr(i * 2, 2), 16);
  return new TextDecoder().decode(out);
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function unescapeHtml(text) {
  const ta = document.createElement('textarea');
  ta.innerHTML = String(text);
  return ta.value;
}

function unicodeEscape(text) {
  return String(text).replace(/[^\x00-\x7F]/g, ch => {
    const code = ch.charCodeAt(0).toString(16).padStart(4, '0');
    return '\\u' + code;
  });
}

function unicodeUnescape(text) {
  return String(text).replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
}

/* MD5（RFC 1321，纯 JS 实现，无第三方依赖） */
function md5(text) {
  const bytes = new TextEncoder().encode(text);
  const len = bytes.length;
  const total = (((len + 8) >> 6) + 1) * 64;
  const buf = new Uint8Array(total);
  buf.set(bytes);
  buf[len] = 0x80;
  const view = new DataView(buf.buffer);
  const bitLen = len * 8;
  view.setUint32(total - 8, bitLen >>> 0, true);
  view.setUint32(total - 4, Math.floor(bitLen / 0x100000000), true);

  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  const s = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21
  ];
  const K = new Uint32Array(64);
  for (let i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0;

  for (let off = 0; off < total; off += 64) {
    const M = new Uint32Array(16);
    for (let i = 0; i < 16; i++) M[i] = view.getUint32(off + i * 4, true);
    let A = a0, B = b0, C = c0, D = d0;
    for (let i = 0; i < 64; i++) {
      let F, g;
      if (i < 16) { F = (B & C) | (~B & D); g = i; }
      else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
      else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
      else { F = C ^ (B | ~D); g = (7 * i) % 16; }
      F = (F + A + K[i] + M[g]) >>> 0;
      A = D; D = C; C = B;
      B = (B + ((F << s[i]) | (F >>> (32 - s[i])))) >>> 0;
    }
    a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
  }

  const out = new Uint8Array(16);
  const ov = new DataView(out.buffer);
  ov.setUint32(0, a0, true);
  ov.setUint32(4, b0, true);
  ov.setUint32(8, c0, true);
  ov.setUint32(12, d0, true);
  return Array.from(out, b => b.toString(16).padStart(2, '0')).join('');
}

/* 本地后端（Wails）。直接用浏览器打开 index.html 时为 null，走演示数据。 */
function detectAPI() {
  return (typeof window !== 'undefined' && window.go && window.go.main && window.go.main.App)
    ? window.go.main.App : null;
}
let API = detectAPI();
let isDesktop = !!API;
let APP_STATUS = null;
let editingId = null;
let pendingImages = [];
let idleTimer = null;
let zoomLevel = 1;
let HOLDINGS = [];

/* ------------------------------ 图标 ------------------------------ */
const ICON = {
  braces: '<svg viewBox="0 0 24 24"><path d="M9.5 3.5H8A2.5 2.5 0 0 0 5.5 6v3.2c0 1.4-.9 2.3-2.3 2.8 1.4.5 2.3 1.4 2.3 2.8V18A2.5 2.5 0 0 0 8 20.5h1.5"/><path d="M14.5 3.5H16A2.5 2.5 0 0 1 18.5 6v3.2c0 1.4.9 2.3 2.3 2.8-1.4.5-2.3 1.4-2.3 2.8V18a2.5 2.5 0 0 1-2.5 2.5h-1.5"/></svg>',
  swap: '<svg viewBox="0 0 24 24"><path d="M4 8.5h13.5M14.5 5l3.5 3.5-3.5 3.5"/><path d="M20 15.5H6.5M9.5 12 6 15.5 9.5 19"/></svg>',
  hash: '<svg viewBox="0 0 24 24"><path d="M10 3.5 8.2 20.5M15.8 3.5 14 20.5M3.5 9h17M3 15h17"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.6V12l3.1 1.9"/></svg>',
  trend: '<svg viewBox="0 0 24 24"><path d="M3.5 16.5 9 11l3.5 3.5 7.5-7.5"/><path d="M15 7h5v5"/></svg>',
  shield: '<svg viewBox="0 0 24 24"><path d="M12 3.2 19 6v6.1c0 4.4-3 7.3-7 8.7-4-1.4-7-4.3-7-8.7V6z"/><path d="m9.3 12 1.9 1.9 3.6-3.8"/></svg>',
  regex: '<svg viewBox="0 0 24 24"><path d="M12 5.5v13M6.4 8.7l11.2 6.6M17.6 8.7 6.4 15.3"/></svg>',
  id: '<svg viewBox="0 0 24 24"><rect x="3.2" y="4.8" width="17.6" height="14.4" rx="3"/><circle cx="9" cy="11" r="2.1"/><path d="M6.1 16.3c.7-1.5 1.7-2.2 2.9-2.2s2.2.7 2.9 2.2M14.3 10.2h3.2M14.3 13.8h3.2"/></svg>',
  qr: '<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="6.2" height="6.2" rx="1.4"/><rect x="14.3" y="3.5" width="6.2" height="6.2" rx="1.4"/><rect x="3.5" y="14.3" width="6.2" height="6.2" rx="1.4"/><path d="M14.3 14.3h2.6v2.6h-2.6zM18.9 18.9h1.6v1.6h-1.6"/></svg>',
  file: '<svg viewBox="0 0 24 24"><path d="M14 3.5H7.6A2.1 2.1 0 0 0 5.5 5.6v12.8a2.1 2.1 0 0 0 2.1 2.1h8.8a2.1 2.1 0 0 0 2.1-2.1V8z"/><path d="M14 3.5V8h4.5"/><path d="M9.2 12.6h5.6M12 10.4l2.8 2.2-2.8 2.2"/></svg>',
  upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16.5v-9M8.2 11.3 12 7.5l3.8 3.8"/><path d="M4.5 15.5v2.2A2.3 2.3 0 0 0 6.8 20h10.4a2.3 2.3 0 0 0 2.3-2.3v-2.2"/></svg>',
  text: '<svg viewBox="0 0 24 24"><path d="M5 6.5V5.2h14V6.5M12 5.2v13.6M8.8 18.8h6.4"/></svg>',
  palette: '<svg viewBox="0 0 24 24"><path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.2 0 1.9-.8 1.9-1.7 0-.8-.5-1.3-.5-2 0-1 .8-1.8 1.9-1.8h1.5a3.8 3.8 0 0 0 3.8-3.8c0-4.3-3.9-7.7-8.6-7.7z"/><circle cx="8" cy="10" r=".9"/><circle cx="12" cy="7.6" r=".9"/><circle cx="15.8" cy="10" r=".9"/></svg>',
  key: '<svg viewBox="0 0 24 24"><circle cx="8.3" cy="12" r="3.6"/><path d="M11.9 12h8.2M17.2 12v3M19.6 12v2.2"/></svg>',
  link: '<svg viewBox="0 0 24 24"><path d="M10.4 13.6a3.6 3.6 0 0 0 5.1 0l2.6-2.6a3.6 3.6 0 0 0-5.1-5.1l-1.5 1.5"/><path d="M13.6 10.4a3.6 3.6 0 0 0-5.1 0l-2.6 2.6a3.6 3.6 0 0 0 5.1 5.1l1.5-1.5"/></svg>',
  ledger: '<svg viewBox="0 0 24 24"><path d="M5 4.8h11.2A2.8 2.8 0 0 1 19 7.6V20H7.4A2.4 2.4 0 0 1 5 17.6z"/><path d="M5 17.6A2.4 2.4 0 0 1 7.4 15.2H19"/><path d="M9 8.2h6M9 11.2h4"/></svg>',
  image: '<svg viewBox="0 0 24 24"><rect x="3.6" y="5" width="16.8" height="14" rx="2.4"/><circle cx="9" cy="10" r="1.4"/><path d="m5 17 4.5-4.5 3 3 2.5-2.5L19 17"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.2 4.2L19 7"/></svg>',
  arrowLeft: '<svg viewBox="0 0 24 24"><path d="M19 12H5.5M11 5.5 4.5 12 11 18.5"/></svg>',
  info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 10.8v5.4M12 7.9v.1"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="11" cy="11" r="6.4"/><path d="m15.8 15.8 4 4"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M4.5 7h15M9.5 7V5.2A1.2 1.2 0 0 1 10.7 4h2.6a1.2 1.2 0 0 1 1.2 1.2V7M6.5 7l.7 11.3A1.7 1.7 0 0 0 8.9 20h6.2a1.7 1.7 0 0 0 1.7-1.7L17.5 7"/><path d="M10.5 11v5M13.5 11v5"/></svg>',
  refresh: '<svg viewBox="0 0 24 24"><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.8 4.5v4.3h-4.3"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5.5v13M5.5 12h13"/></svg>'
};

/* ------------------------------ 示例数据 ------------------------------ */
const JSON_COMPACT = '{"tool":"ToolBox","version":"0.1.0","enabled":true,"features":["json","codec","timestamp","crypto"],"config":{"theme":"light-blue","locale":"zh-CN"},"stats":{"tools":9,"stars":128}}';
const JSON_PRETTY = j(
  '{',
  '  "tool": "ToolBox",',
  '  "version": "0.1.0",',
  '  "enabled": true,',
  '  "features": ["json", "codec", "timestamp", "crypto"],',
  '  "config": {',
  '    "theme": "light-blue",',
  '    "locale": "zh-CN"',
  '  },',
  '  "stats": {',
  '    "tools": 9,',
  '    "stars": 128',
  '  }',
  '}'
);
const JSON_VALID = j(
  '✓ JSON 语法正确',
  '',
  '根类型    Object',
  '键数量    6',
  '最大深度  3',
  '字符数    ' + JSON_PRETTY.length,
  '',
  '未发现重复键、尾逗号或未闭合的字符串。'
);

const CATS = ['数据处理', '文档与记录', '时间与计算', '安全加密', '开发辅助'];

const demoQueue = (ext, names) => [
  { name: names[0] + '.' + ext, size: '2.4 MB', st: 'done' },
  { name: names[1] + '.' + ext, size: '860 KB', st: 'run', pct: 62 },
  { name: names[2] + '.' + ext, size: '1.1 MB', st: 'wait' }
];

let LEDGER_GROUPS = [
  { name: '账号密码', fields: [{ name: '账号', type: 'text' }, { name: '密码', type: 'password' }], count: 2 },
  { name: '收入支出', fields: [{ name: '金额', type: 'number' }, { name: '类别', type: 'text' }, { name: '日期', type: 'date' }], count: 2 },
  { name: '投资笔记', fields: [{ name: '标的', type: 'text' }, { name: '仓位', type: 'text' }, { name: '策略', type: 'multiline' }], count: 2 }
];

let LEDGER_RECORDS = [
  {
    group: '账号密码', title: 'OpenAI 账号', time: '今天 09:12',
    fields: [['账号', 'renxd@mail.com'], ['密码', '••••••••']],
    note: '订阅 Plus，每月 20 号扣费；备用邮箱 renxd.backup@mail.com。', imgs: 0
  },
  {
    group: '账号密码', title: '公司 VPN', time: '昨天 18:40',
    fields: [['账号', 'renxd'], ['密码', '••••••••']],
    note: '仅办公网络可用，令牌每 90 天更换一次。', imgs: 0
  },
  {
    group: '收入支出', title: '设计外包尾款', time: '12-01 10:05',
    fields: [['金额', '+¥6,800.00', 'pos'], ['类别', '收入']],
    note: '项目「品牌官网改版」尾款，已开票。', imgs: 1
  },
  {
    group: '收入支出', title: '云服务器续费', time: '11-28 21:30',
    fields: [['金额', '-¥328.00', 'neg'], ['类别', '支出']],
    note: '两台轻量服务器年付，发票已归档到「财务 / 2026」。', imgs: 0
  },
  {
    group: '投资笔记', title: 'BTC 建仓计划', time: '11-27 14:22',
    fields: [['标的', 'BTC/USDT'], ['仓位', '15%']],
    note: '分批建仓，跌破 78,000 补仓；止损 72,000。', imgs: 2
  },
  {
    group: '投资笔记', title: '纳指 ETF 观察', time: '11-25 09:00',
    fields: [['标的', 'QQQ'], ['策略', '定投']],
    note: '每月 5 号定投 500 USDT，季度再平衡一次。', imgs: 0
  }
];

const LEDGER_ASSETS = [
  { src: '涨跌幅', sym: 'BTC/USDT', type: '数字货币', qty: '0.15', cost: '84,200', now: '89,150', pnl: '+742.50', pct: '+29.4%', share: '28%' },
  { src: '涨跌幅', sym: 'ETH/USDT', type: '数字货币', qty: '2.00', cost: '3,120', now: '3,046', pnl: '+148.00', pct: '+7.1%', share: '9%' },
  { src: '涨跌幅', sym: 'SOL/USDT', type: '数字货币', qty: '12.00', cost: '198.40', now: '191.20', pnl: '-86.40', pct: '-7.3%', share: '6%' },
  { src: '台账', sym: '宁德时代', type: '股票', qty: '200', cost: '182.40', now: '191.20', pnl: '+1,760.00', pct: '+4.8%', share: '32%' },
  { src: '台账', sym: '纳指 ETF', type: '基金', qty: '120', cost: '168.00', now: '175.40', pnl: '+888.00', pct: '+4.4%', share: '25%' }
];

const PASSWORDS = ['Xk9#mP2$vL7@qR4!nZ8', 'Tb6&yH3*wK8^cV2%jM5', 'Pq4!rN7@dF9#sG1$hB6'];

const FEATURES = [
  /* ---------------- 数据处理 ---------------- */
  {
    id: 'json', cat: '数据处理', name: 'JSON 工具', icon: 'braces',
    desc: '格式化、压缩、校验、转义都在同一页完成。',
    tags: 'json 格式化 美化 压缩 校验 转义 解析 工作台',
    cap: 5,
    chips: ['格式化', '压缩', '校验', '转义'],
    subs: [
      {
        id: 'workbench', name: 'JSON 工作台', kind: 'json', title: 'JSON 工作台',
        sub: '一个页面完成格式化、压缩、校验与转义，不用来回切换',
        left: JSON_COMPACT, right: JSON_PRETTY
      }
    ]
  },
  {
    id: 'codec', cat: '数据处理', name: '编码转换', icon: 'swap',
    desc: 'Base64、图片、URL、Unicode、Hex、HTML 与 MD5，一页切换。',
    tags: 'base64 url 编码 解码 unicode hex 十六进制 html 实体 md5 哈希 图片 图片base64',
    cap: 7,
    chips: ['Base64', '图片 Base64', 'URL', 'Unicode', 'Hex', 'HTML', 'MD5'],
    subs: [
      {
        id: 'workbench', name: '编码工作台', kind: 'codec', title: '编码 / 哈希工作台',
        sub: '选择编码方式，左侧输入右侧输出，无需跳转页面'
      }
    ]
  },
  {
    id: 'radix', cat: '数据处理', name: '数字进制转换', icon: 'hash',
    desc: '二进制、八进制、十进制、十六进制实时互转。',
    tags: '进制 二进制 八进制 十进制 十六进制 bin oct dec hex',
    subs: [
      { id: 'radix', name: '进制转换', kind: 'radix', title: '数字进制转换', sub: '输入任意进制的数值，同时查看四种常用表示' }
    ]
  },
  {
    id: 'text', cat: '数据处理', name: '文本处理', icon: 'text',
    desc: '大小写、去空行、去重、排序与文本统计。',
    tags: '文本 大小写 去重 排序 空行 统计 字数 工具',
    cap: 6,
    chips: ['大小写', '去空行', '去重', '排序'],
    subs: [
      { id: 'workbench', name: '文本工作台', kind: 'text', title: '文本处理工作台', sub: '一次粘贴，多个处理动作随手点，结果直接对照' }
    ]
  },

  /* ---------------- 文档与记录 ---------------- */
  {
    id: 'convert', cat: '文档与记录', name: '文件转换', icon: 'file',
    desc: 'PDF、Word、Markdown 与图片互转，支持批量处理。',
    tags: 'pdf word docx markdown md 图片 文件 转换 文档 批量',
    subs: [
      {
        id: 'pdf2word', name: 'PDF → Word', kind: 'file', title: 'PDF 转 Word',
        sub: '保留文字、表格与基础排版，输出可编辑的 Word 文档',
        ext: 'pdf', outExt: 'docx', names: ['产品需求文档', '接口说明', '会议纪要'],
        opts: [
          { label: '输出格式', options: ['Word (.docx)', 'Word 97-2003 (.doc)'] },
          { label: '页面范围', options: ['全部页面', '当前页', '自定义页码'] }
        ],
        toggles: ['保留原始排版', '识别表格与图片'],
        note: '扫描版 PDF 需要 OCR，当前版本仅展示转换流程。'
      },
      {
        id: 'word2pdf', name: 'Word → PDF', kind: 'file', title: 'Word 转 PDF',
        sub: '将 .doc / .docx 输出为排版稳定的 PDF',
        ext: 'docx', outExt: 'pdf', names: ['合同草案', '项目计划', '周报模板'],
        opts: [
          { label: '输出格式', options: ['PDF (.pdf)'] },
          { label: '页面设置', options: ['跟随文档', 'A4 竖版', 'A4 横版'] }
        ],
        toggles: ['嵌入字体', '保留超链接']
      },
      {
        id: 'md2word', name: 'Markdown → Word', kind: 'file', title: 'Markdown 转 Word',
        sub: '把 Markdown 写成可直接交付的 Word 文档',
        ext: 'md', outExt: 'docx', names: ['README', '开发指南', '接口文档'],
        opts: [
          { label: '输出格式', options: ['Word (.docx)'] },
          { label: '样式主题', options: ['默认主题', 'GitHub 风格', '简洁商务'] }
        ],
        toggles: ['渲染表格', '代码高亮']
      },
      {
        id: 'md2pdf', name: 'Markdown → PDF', kind: 'file', title: 'Markdown 转 PDF',
        sub: '适合输出文档、报告与分享版本',
        ext: 'md', outExt: 'pdf', names: ['README', '更新日志', '使用手册'],
        opts: [
          { label: '输出格式', options: ['PDF (.pdf)'] },
          { label: '纸张', options: ['A4', 'Letter', 'A5'] }
        ],
        toggles: ['生成目录', '页脚页码']
      },
      {
        id: 'img2pdf', name: '图片 → PDF', kind: 'file', title: '图片转 PDF',
        sub: '支持 JPG / PNG / WebP，多张图片可合并为一个 PDF',
        ext: 'png', outExt: 'pdf', names: ['封面', '架构图', '流程图'],
        opts: [
          { label: '输出格式', options: ['PDF (.pdf)'] },
          { label: '页面尺寸', options: ['A4 竖版', 'A4 横版', '按图片尺寸'] }
        ],
        toggles: ['多图合并为一个 PDF', '自动旋转方向'],
        note: '按文件名顺序合并，当前版本不会读取图片内容。'
      }
    ]
  },
  {
    id: 'ledger', cat: '文档与记录', name: '多功能台账', icon: 'ledger',
    desc: '自定义分组记录账号、收支与投资，支持长文本和图片。',
    tags: '台账 记录 账号 密码 收入 支出 投资 分组 图片 笔记 资产 股票 理财 查询',
    cap: 3,
    subs: [
      { id: 'records', name: '台账记录', kind: 'ledger', title: '台账记录', sub: '按分组查看记录，卡片里直接看到关键字段、备注与附图' },
      { id: 'groups', name: '分组管理', kind: 'ledgergroups', title: '分组管理', sub: '自定义分组与字段，适配账号、收支、投资等场景' },
      { id: 'assets', name: '持仓资产', kind: 'ledgerassets', title: '持仓资产', sub: '汇总「涨跌幅」的持仓，并与台账里的股票、理财合并查看' }
    ]
  },

  /* ---------------- 时间与计算 ---------------- */
  {
    id: 'timestamp', cat: '时间与计算', name: '时间戳转换', icon: 'clock',
    desc: '时间戳与日期时间双向查看，支持多时区换算。',
    tags: '时间戳 时间 日期 时区 unix timestamp 秒 毫秒 双向',
    cap: 3,
    chips: ['时间戳 → 时间', '时间 → 时间戳', '时区换算'],
    subs: [
      { id: 'workbench', name: '时间工作台', kind: 'timews', title: '时间转换工作台', sub: '时间戳与日期时间同页对照，切换时区即刻看到结果' }
    ]
  },
  {
    id: 'change', cat: '时间与计算', name: '涨跌幅计算', icon: 'trend',
    desc: '计算价格涨跌与杠杆收益，并管理持有记录。',
    tags: '涨跌幅 涨幅 跌幅 收益 杠杆 合约 持仓 盈亏 保证金',
    subs: [
      { id: 'pct', name: '涨跌幅', kind: 'change', mode: 'pct', title: '涨跌幅计算', sub: '输入现价与后续价格，计算涨跌幅、价差与区间' },
      { id: 'profit', name: '收益计算（杠杆）', kind: 'change', mode: 'profit', title: '杠杆收益计算', sub: '按开仓价、数量与杠杆倍数估算收益、保证金与强平价' },
      { id: 'holdings', name: '持仓记录', kind: 'holdings', title: '持有记录', sub: '保存建仓信息，打开时刷新收益，可新增与删除' }
    ]
  },

  /* ---------------- 安全加密 ---------------- */
  {
    id: 'crypto', cat: '安全加密', name: '加解密', icon: 'shield',
    desc: 'AES、DES / 3DES、RSA 与哈希，本地完成。',
    tags: 'aes des 3des rsa 加密 解密 哈希 md5 sha 安全',
    subs: [
      {
        id: 'aes', name: 'AES', kind: 'pipeline', title: 'AES 加解密',
        sub: '对称加密，支持 CBC / ECB / GCM 等常用模式',
        leftLabel: '明文', rightLabel: '密文',
        seg: { label: '操作', options: ['加密', '解密'], active: 0 },
        settings: [
          { label: '密钥 Key', value: '0123456789abcdef', mono: true, wide: true },
          { label: '初始向量 IV', value: 'abcdef9876543210', mono: true, wide: true },
          { label: '算法', options: ['AES-128-CBC', 'AES-192-CBC', 'AES-256-CBC', 'AES-128-GCM'], active: 0 },
          { label: '填充', options: ['PKCS7', 'ZeroPadding', 'None'], active: 0 },
          { label: '输出', options: ['Base64', 'Hex'], active: 0 }
        ],
        primary: '执行', actions: ['交换'],
        left: 'ToolBox 安全模块 · 演示明文',
        right: 'k3Jd9mQ2V0x8S1pR7yT4uW6nB5cA0eFh'
      },
      {
        id: 'des', name: 'DES / 3DES', kind: 'pipeline', title: 'DES / 3DES 加解密',
        sub: '兼容旧系统，建议优先使用 AES',
        leftLabel: '明文', rightLabel: '密文',
        seg: { label: '操作', options: ['加密', '解密'], active: 0 },
        settings: [
          { label: '密钥 Key', value: '0123456789abcdef01234567', mono: true, wide: true },
          { label: '初始向量 IV', value: 'abcdef98', mono: true },
          { label: '算法', options: ['DES-CBC', 'DES-ECB', '3DES-CBC', '3DES-ECB'], active: 2 },
          { label: '填充', options: ['PKCS7', 'ZeroPadding', 'None'], active: 0 }
        ],
        primary: '执行', actions: ['交换'],
        left: 'legacy-system-payload',
        right: 'U2FsdGVkX1+/8mQ2V0x8S1pR7yT4uA=='
      },
      {
        id: 'rsa', name: 'RSA', kind: 'pipeline', title: 'RSA 加解密',
        sub: '非对称加密，使用公钥加密、私钥解密',
        leftLabel: '明文', rightLabel: '密文',
        seg: { label: '操作', options: ['公钥加密', '私钥解密', '签名', '验签'], active: 0 },
        settings: [
          { label: '公钥 / 私钥（Base64）', value: 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8A...', mono: true, wide: true },
          { label: '填充', options: ['PKCS#1 v1.5', 'OAEP SHA-256'], active: 0 },
          { label: '输出', options: ['Base64', 'Hex'], active: 0 }
        ],
        primary: '执行', actions: ['生成密钥对'],
        left: 'ToolBox RSA demo',
        right: 'hT9kPq3sV0x8S1pR7yT4uW6nB5cA0eFhLm2Jd'
      },
      { id: 'hash', name: '哈希', kind: 'hash', title: '哈希计算', sub: '一次得到 MD5、SHA-1、SHA-256 摘要' }
    ]
  },
  {
    id: 'pass', cat: '安全加密', name: '密码生成', icon: 'key',
    desc: '按长度和字符集生成高强度随机密码。',
    tags: '密码 随机 生成 强度 安全 password',
    cap: 4,
    chips: ['长度', '字符集', '强度'],
    subs: [
      { id: 'workbench', name: '密码生成器', kind: 'pass', title: '随机密码生成', sub: '长度与字符集可调，一次生成多条备选' }
    ]
  },

  /* ---------------- 开发辅助 ---------------- */
  {
    id: 'regex', cat: '开发辅助', name: '正则测试', icon: 'regex',
    desc: '实时高亮匹配结果，查看捕获组与位置。',
    tags: '正则 表达式 regex 匹配 捕获组 测试',
    subs: [
      { id: 'regex', name: '正则测试', kind: 'regex', title: '正则测试', sub: '输入表达式与文本，查看匹配项和捕获组' }
    ]
  },
  {
    id: 'uuid', cat: '开发辅助', name: 'UUID 生成', icon: 'id',
    desc: '批量生成 UUID v4 与自定义随机字符串。',
    tags: 'uuid guid 随机 字符串 生成',
    subs: [
      { id: 'uuid', name: 'UUID / 随机字符串', kind: 'uuid', title: 'UUID / 随机字符串', sub: '选择版本、数量与格式后批量生成' }
    ]
  },
  {
    id: 'qrcode', cat: '开发辅助', name: '二维码生成', icon: 'qr',
    desc: '把链接或文本生成二维码，可调整尺寸与配色。',
    tags: '二维码 qr 生成 图片 链接',
    subs: [
      { id: 'qr', name: '二维码生成', kind: 'qr', title: '二维码生成', sub: '输入内容，调整尺寸与容错级别后导出图片' }
    ]
  },
  {
    id: 'color', cat: '开发辅助', name: '颜色转换', icon: 'palette',
    desc: 'HEX、RGB、HSL 互转，实时预览色块。',
    tags: '颜色 色值 hex rgb hsl 转换 调色 取色',
    cap: 3,
    chips: ['HEX', 'RGB', 'HSL'],
    subs: [
      { id: 'workbench', name: '颜色工作台', kind: 'color', title: '颜色转换', sub: '输入任意一种格式，另外两种同步展示' }
    ]
  },
  {
    id: 'urlparse', cat: '开发辅助', name: 'URL 解析', icon: 'link',
    desc: '拆解协议、域名、路径与查询参数。',
    tags: 'url 解析 参数 查询 域名 路径 query',
    cap: 2,
    chips: ['协议', '域名', '路径', '参数'],
    subs: [
      { id: 'workbench', name: 'URL 解析', kind: 'url', title: 'URL 解析', sub: '一眼看清链接的每一部分，参数可单独复制' }
    ]
  }
];

/* ------------------------------ 通用片段 ------------------------------ */
const segHTML = seg => '<div class="seg">' + seg.options.map((o, i) =>
  '<button type="button" class="' + (i === seg.active ? 'active' : '') + '" data-seg>' + o + '</button>'
).join('') + '</div>';

const toggleHTML = t =>
  '<button type="button" class="toggle ' + (t.on ? 'on' : '') + '" data-toggle><i></i>' + t.label + '</button>';

const field = (label, control, hint) =>
  '<div class="field"><label>' + label + (hint ? '<span class="hint">' + hint + '</span>' : '') + '</label>' + control + '</div>';

const inputHTML = (value, mono, id) =>
  '<input class="input ' + (mono ? 'mono' : '') + '"' + (id ? ' id="' + id + '"' : '') + ' value="' + escA(value) + '">';

const selectHTML = (opts, active) =>
  '<select class="input">' + opts.map((o, i) =>
    '<option' + (i === (active || 0) ? ' selected' : '') + '>' + o + '</option>'
  ).join('') + '</select>';

const row = (k, v) =>
  '<div class="row"><span class="k">' + k + '</span><span class="v">' + v + '</span>' +
  '<button class="mini-btn" data-copy-text="' + escA(String(v).replace(/<[^>]*>/g, '')) + '">复制</button></div>';

function panelShell(s, body, tools) {
  return '<section class="panel">' +
    '<div class="panel-head">' +
      '<div><div class="panel-title">' + s.title + '</div><div class="panel-sub">' + s.sub + '</div></div>' +
      '<div class="panel-tools">' + (tools || '') + '</div>' +
    '</div>' + body + '</section>';
}

function toolsHTML(s) {
  const parts = [];
  if (s.seg) parts.push('<span class="tool-label">' + s.seg.label + '</span>', segHTML(s.seg));
  if (s.toggle) parts.push(toggleHTML(s.toggle));
  (s.actions || []).forEach(a =>
    parts.push('<button class="btn ghost" data-toast="暂未启用：' + a + '">' + a + '</button>'));
  parts.push('<button class="btn primary" data-toast="暂未启用：执行「' + s.primary + '」">' + s.primary + '</button>');
  return parts.join('');
}

function settingsHTML(fields) {
  return '<div class="settings">' + fields.map(f => {
    const ctl = f.options
      ? '<select class="input">' + f.options.map((o, i) =>
          '<option' + (i === (f.active || 0) ? ' selected' : '') + '>' + o + '</option>').join('') + '</select>'
      : '<input class="input ' + (f.mono ? 'mono' : '') + '" value="' + escA(f.value) + '">';
    return '<div class="setting ' + (f.wide ? 'wide' : '') + '"><label>' + f.label + '</label>' + ctl + '</div>';
  }).join('') + '</div>';
}

/* ------------------------------ 首页 ------------------------------ */
function renderHome() {
  state.feature = null;
  state.sub = null;
  const groups = CATS.map(cat => ({ cat, items: FEATURES.filter(f => f.cat === cat) })).filter(g => g.items.length);
  const total = FEATURES.length;
  const subTotal = FEATURES.reduce((n, f) => n + (f.cap || f.subs.length), 0);

  $('#viewport').innerHTML =
    '<div class="home">' +
      '<header class="home-head">' +
        '<div><h1>工具箱</h1><p>' + total + ' 个常用工具 · ' + subTotal + ' 个功能点 · 本地运行，数据不上传</p></div>' +
        '<label class="search" for="search">' + ICON.search +
          '<input id="search" placeholder="搜索工具，如 JSON…" autocomplete="off">' +
          '<kbd>Ctrl K</kbd>' +
        '</label>' +
      '</header>' +
      '<div id="groups">' + groups.map(g =>
        '<section class="group">' +
          '<div class="group-head"><span class="dot"></span>' + g.cat +
            '<span class="count">' + g.items.length + '</span><span class="rule"></span></div>' +
          '<div class="grid">' + g.items.map(renderCard).join('') + '</div>' +
        '</section>'
      ).join('') + '</div>' +
      '<div class="home-foot">' +
        '<button class="disc" data-donate>喜欢这个工具？请作者喝杯咖啡</button>' +
        '<span style="margin-left:auto">作者 QQ 2535829040</span>' +
      '</div>' +
      '<div class="empty" id="empty" hidden><b>没有找到匹配的工具</b>换个关键词试试，例如「编码」「收益」「AES」</div>' +
    '</div>';

  setCrumb(['工作台']);

  const search = $('#search');
  search.addEventListener('input', () => filterHome(search.value));
}

function renderCard(f) {
  const tags = f.chips ? f.chips.join(' · ') : f.subs.slice(0, 3).map(s => s.name).join(' · ');
  const count = f.cap || f.subs.length;
  return '<article class="card" role="button" tabindex="0" data-feature="' + f.id + '" aria-label="' + escA(f.name + '：' + f.desc) + '">' +
    '<div class="tile">' + ICON[f.icon] + '</div>' +
    '<div class="card-main">' +
      '<div class="card-head">' +
        '<h3 class="card-name">' + f.name + '</h3>' +
        '<span class="count">' + count + ' 项</span>' +
        '<span class="go">打开 →</span>' +
      '</div>' +
      '<div class="card-body">' +
        '<p class="card-tags">' + tags + '</p>' +
        '<p class="card-desc">' + f.desc + '</p>' +
      '</div>' +
    '</div>' +
  '</article>';
}

function filterHome(q) {
  q = q.trim().toLowerCase();
  let visibleTotal = 0;
  $$('.group').forEach(g => {
    let visible = 0;
    $$('.card', g).forEach(c => {
      const f = FEATURES.find(x => x.id === c.dataset.feature);
      const hay = (f.name + ' ' + f.desc + ' ' + f.tags).toLowerCase();
      const ok = !q || hay.indexOf(q) > -1;
      c.style.display = ok ? '' : 'none';
      if (ok) visible++;
    });
    g.style.display = visible ? '' : 'none';
    visibleTotal += visible;
  });
  $('#empty').hidden = visibleTotal > 0;
}

/* ------------------------------ 功能页 ------------------------------ */
const state = { feature: null, sub: null };

function openFeature(id, subId) {
  const f = FEATURES.find(x => x.id === id);
  if (!f) return;
  state.feature = f;
  state.sub = f.subs.find(s => s.id === subId) || f.subs[0];
  renderFeature();
  $('#viewport').scrollTop = 0;
}

function renderFeature() {
  const f = state.feature;
  const s = state.sub;
  const solo = f.subs.length === 1;
  const count = f.cap || f.subs.length;
  $('#viewport').innerHTML =
    '<div class="page">' +
      '<div class="page-head">' +
        '<button class="back" data-back title="返回工具箱">' + ICON.arrowLeft + '</button>' +
        '<div><div class="page-title">' + f.name + '</div>' +
          '<div class="page-sub">' + f.desc + ' · 共 ' + count + ' 项功能</div></div>' +
        '<div class="page-meta"><span class="pill-soft">' + f.cat + '</span><span>本地处理 · 不上传</span></div>' +
      '</div>' +
      '<div class="workbench' + (solo ? ' solo' : '') + '">' +
        (solo ? '' :
          '<aside class="subnav">' +
            '<div class="subnav-label"><span>子功能</span><span>' + f.subs.length + '</span></div>' +
            f.subs.map(x =>
              '<button class="sub-item ' + (x.id === s.id ? 'active' : '') + '" data-sub="' + x.id + '">' +
                '<i class="sub-dot"></i><span>' + x.name + '</span></button>'
            ).join('') +
            '<div class="subnav-tip">' + ICON.info +
              '<span>数据保存在程序目录的 data 文件夹，台账与图片均已加密。</span></div>' +
          '</aside>'
        ) +
        '<div id="panel-slot">' + renderPanel(f, s) + '</div>' +
      '</div>' +
    '</div>';
  setCrumb(['工具箱', f.name, s.name]);
  afterRender();
}

function selectSub(id) {
  const f = state.feature;
  if (!f) return;
  const s = f.subs.find(x => x.id === id);
  if (!s) return;
  state.sub = s;
  $$('.sub-item').forEach(b => b.classList.toggle('active', b.dataset.sub === id));
  $('#panel-slot').innerHTML = renderPanel(f, s);
  setCrumb(['工具箱', f.name, s.name]);
  afterRender();
}

function setCrumb(parts) {
  const list = parts.filter((p, i) => p !== parts[i - 1]);
  $('#crumb').innerHTML = list.map((p, i) =>
    (i ? '<i>/</i>' : '') + '<b>' + p + '</b>').join('');
}

/* ------------------------------ 面板渲染 ------------------------------ */
function renderPanel(f, s) {
  if (f.id === 'crypto' && (s.id === 'aes' || s.id === 'des' || s.id === 'rsa')) {
    return cryptoPanel(s);
  }
  switch (s.kind) {
    case 'pipeline': return pipePanel(s);
    case 'json': return jsonPanel(s);
    case 'codec': return codecPanel(s);
    case 'timews': return timewsPanel(s);
    case 'time': return timePanel(s);
    case 'change': return changePanel(s);
    case 'holdings': return holdingsPanel(s);
    case 'radix': return radixPanel(s);
    case 'regex': return regexPanel(s);
    case 'uuid': return uuidPanel(s);
    case 'qr': return qrPanel(s);
    case 'file': return filePanel(s);
    case 'ledger': return ledgerPanel(s);
    case 'ledgergroups': return ledgerGroupsPanel(s);
    case 'ledgerassets': return ledgerAssetsPanel(s);
    case 'text': return textPanel(s);
    case 'color': return colorPanel(s);
    case 'pass': return passPanel(s);
    case 'url': return urlPanel(s);
    case 'hash': return hashPanel(s);
    default: return pipePanel(s);
  }
}

function pipelineHTML(s, opts) {
  opts = opts || {};
  const id = k => (opts[k] ? ' id="' + opts[k] + '"' : '');
  return '<div class="pipeline">' +
    '<div class="pane">' +
      '<div class="pane-head">' +
        '<span class="pane-label"' + id('leftLabelId') + '>' + (s.leftLabel || '输入') + '</span>' +
        '<span class="pane-meta"' + id('leftMetaId') + '>' + (s.left || '').length + ' 字符</span>' +
        '<div class="pane-actions">' +
          '<button class="mini-btn" data-paste>粘贴</button>' +
          '<button class="mini-btn" data-clear>清空</button>' +
        '</div>' +
      '</div>' +
      '<textarea class="editor" spellcheck="false"' + id('leftId') + '>' + esc(s.left) + '</textarea>' +
    '</div>' +
    '<div class="splitter"></div>' +
    '<div class="pane out">' +
      '<div class="pane-head">' +
        '<span class="pane-label"' + id('rightLabelId') + '>' + (s.rightLabel || '输出') + '</span>' +
        '<span class="pane-meta"' + id('rightMetaId') + '>' + (s.right || '').length + ' 字符</span>' +
        '<div class="pane-actions">' +
          '<button class="mini-btn" data-copy-pane>复制</button>' +
          '<button class="mini-btn" data-download>下载</button>' +
        '</div>' +
      '</div>' +
      '<textarea class="editor" spellcheck="false" readonly' + id('rightId') + '>' + esc(s.right) + '</textarea>' +
    '</div>' +
  '</div>';
}

function pipePanel(s) {
  return panelShell(s, (s.settings ? settingsHTML(s.settings) : '') + pipelineHTML(s), toolsHTML(s));
}

/* ---------- JSON 工作台 ---------- */
function jsonPanel(s) {
  const body =
    '<div class="op-bar">' +
      '<button class="btn primary" data-json="format">格式化</button>' +
      '<button class="btn" data-json="minify">压缩</button>' +
      '<button class="btn" data-json="validate">校验</button>' +
      '<span class="tool-label" style="margin-left:4px">转义</span>' +
      '<button class="btn" data-json="escape">转义</button>' +
      '<button class="btn" data-json="unescape">去转义</button>' +
      '<span class="spacer"></span>' +
      '<span class="tool-label">缩进</span>' +
      segHTML({ options: ['2 空格', '4 空格', 'Tab'], active: 0 }) +
      toggleHTML({ label: '按键名排序' }) +
      '<button class="btn ghost" data-json="copy">复制结果</button>' +
      '<button class="btn ghost" data-json="clear">清空</button>' +
    '</div>' +
    '<div class="status-strip" id="json-status">' + ICON.check +
      '<b>等待输入</b><span class="dim">粘贴 JSON 后自动校验</span></div>' +
    pipelineHTML(Object.assign({}, s, { leftLabel: '原始 JSON', rightLabel: '处理结果' }), {
      leftId: 'json-in', rightId: 'json-out',
      leftMetaId: 'json-in-meta', rightMetaId: 'json-out-meta'
    });
  return panelShell(s, body, '');
}

function jsonParseInput() {
  const el = document.getElementById('json-in');
  if (!el) return { ok: false, error: '未找到输入框' };
  const raw = el.value;
  if (!raw.trim()) return { ok: false, empty: true, error: '请输入 JSON' };
  try {
    return { ok: true, value: JSON.parse(raw), raw: raw };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

function jsonStats(v) {
  let keys = 0, depth = 0;
  const walk = (node, d) => {
    if (d > depth) depth = d;
    if (Array.isArray(node)) {
      node.forEach(x => walk(x, d + 1));
    } else if (node && typeof node === 'object') {
      const ks = Object.keys(node);
      if (d === 0) keys = ks.length;
      ks.forEach(k => walk(node[k], d + 1));
    }
  };
  walk(v, 0);
  return keys + ' 个键 · 最大深度 ' + depth + ' · 已校验';
}

function jsonSetStatus(res) {
  const el = document.getElementById('json-status');
  if (!el) return;
  if (res.ok) {
    el.className = 'status-strip';
    el.innerHTML = ICON.check + '<b>语法正确</b><span class="dim">' + jsonStats(res.value) + '</span>';
  } else if (res.empty) {
    el.className = 'status-strip';
    el.innerHTML = ICON.check + '<b>等待输入</b><span class="dim">粘贴 JSON 后自动校验</span>';
  } else {
    el.className = 'status-strip warn';
    el.innerHTML = ICON.info + '<b>校验失败</b><span class="dim">' + esc(res.error) + '</span>';
  }
}

function jsonIndent() {
  const active = document.querySelector('.op-bar .seg button.active');
  const label = active ? active.textContent : '2 空格';
  if (label.indexOf('4') > -1) return 4;
  if (label.toLowerCase().indexOf('tab') > -1) return '\t';
  return 2;
}

function jsonSortOn() {
  const t = document.querySelector('.op-bar .toggle');
  return !!(t && t.classList.contains('on'));
}

// The input has already passed JSON.parse for syntax checking. Keep each raw
// token for output so numbers (and string escapes) are never reserialized.
function jsonPrintRaw(raw, indent = '', sort = false) {
  const tokens = raw.match(/"(?:\\[\s\S]|[^"\\])*"|[{}\[\]:,]|[^ \t\r\n{}\[\]:,"]+/g);
  let cursor = 0;
  function read(depth) {
    const token = tokens[cursor++];
    if (token !== '{' && token !== '[') return token;
    const object = token === '{';
    const close = object ? '}' : ']';
    const parts = [];
    if (tokens[cursor] !== close) {
      do {
        if (object) {
          const key = tokens[cursor++];
          cursor++; // colon
          parts.push({ key: sort ? JSON.parse(key) : '', text: key + (indent ? ': ' : ':') + read(depth + 1) });
        } else {
          parts.push({ text: read(depth + 1) });
        }
      } while (tokens[cursor++] === ',');
    } else {
      cursor++;
    }
    // A stable sort keeps repeated names in input order, including escaped names.
    if (object && sort) parts.sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
    if (!parts.length) return token + close;
    const values = parts.map(part => part.text);
    if (!indent) return token + values.join(',') + close;
    const inner = '\n' + indent.repeat(depth + 1);
    return token + inner + values.join(',' + inner) + '\n' + indent.repeat(depth) + close;
  }
  return read(0);
}

function jsonUnescape(raw) {
  try {
    const v = JSON.parse(raw);
    if (typeof v === 'string') return v;
    return raw;
  } catch (e) {
    return raw
      .replace(/\\"/g, '"')
      .replace(/\\n/g, '\n')
      .replace(/\\t/g, '\t')
      .replace(/\\r/g, '\r')
      .replace(/\\\\/g, '\\');
  }
}

function jsonRun(action) {
  const res = jsonParseInput();
  const out = document.getElementById('json-out');
  if (!out) return;
  if (action === 'validate') {
    jsonSetStatus(res);
    toast(res.ok ? 'JSON 语法正确' : 'JSON 校验失败');
    return;
  }
  if (action === 'clear') {
    const input = document.getElementById('json-in');
    if (input) input.value = '';
    out.value = '';
    updatePaneMeta();
    jsonSetStatus({ ok: false, empty: true });
    return;
  }
  if (action === 'copy') {
    copyText(out.value, '结果已复制');
    return;
  }
  if (!res.ok) {
    jsonSetStatus(res);
    if (!res.empty) toast('JSON 有误：' + res.error);
    return;
  }
  let text = '';
  if (action === 'format') {
    const indent = jsonIndent();
    text = jsonPrintRaw(res.raw, typeof indent === 'number' ? ' '.repeat(indent) : indent, jsonSortOn());
  } else if (action === 'minify') {
    text = jsonPrintRaw(res.raw);
  } else if (action === 'escape') {
    text = JSON.stringify(res.raw);
  } else if (action === 'unescape') {
    text = jsonUnescape(res.raw);
  }
  out.value = text;
  updatePaneMeta();
  jsonSetStatus({ ok: true, value: res.value });
  toast({ format: '已格式化', minify: '已压缩', escape: '已转义', unescape: '已去转义' }[action] || '完成');
}

function updatePaneMeta() {
  const pairs = [
    ['json-in', 'json-in-meta'], ['json-out', 'json-out-meta'],
    ['codec-in', 'codec-left-meta'], ['codec-out', 'codec-right-meta'],
    ['text-in', 'text-in-meta'], ['text-out', 'text-out-meta'],
    ['crypto-in', 'crypto-left-meta'], ['crypto-out', 'crypto-right-meta'],
    ['rsa-in', 'rsa-left-meta'], ['rsa-out', 'rsa-right-meta']
  ];
  pairs.forEach(([a, b]) => {
    const input = document.getElementById(a);
    const meta = document.getElementById(b);
    if (input && meta) meta.textContent = input.value.length + ' 字符';
  });
}

/* ---------- 编码工作台 ---------- */
const CODEC_MODES = {
  base64: {
    name: 'Base64', left: '万能工具箱 ToolBox', right: '5LiH6IO95bel5YW3566xIFRvb2xCb3g=',
    leftLabel: '原始文本', rightLabel: 'Base64', note: '支持 UTF-8 文本；解码时自动识别 URL-safe 变体。'
  },
  image: {
    name: '图片 Base64', image: true,
    note: '图片转 Base64 默认输出 Data URI，可切换纯 Base64；解码支持两种格式，图片仅在本地处理。'
  },
  url: {
    name: 'URL', left: '搜索 关键词&type=json 工具',
    right: '%E6%90%9C%E7%B4%A2%20%E5%85%B3%E9%94%AE%E8%AF%8D%26type%3Djson%20%E5%B7%A5%E5%85%B7',
    leftLabel: '原始文本', rightLabel: 'URL 编码', note: '按 encodeURIComponent 规则处理，适合查询参数与路径片段。'
  },
  unicode: {
    name: 'Unicode', left: '你好 ToolBox', right: '\\u4f60\\u597d ToolBox',
    leftLabel: '原始文本', rightLabel: 'Unicode 转义', note: '把中文与符号转成 \\uXXXX，便于写入源码或配置。'
  },
  hex: {
    name: 'Hex', left: 'ToolBox', right: '54 6F 6F 6C 42 6F 78',
    leftLabel: '原始文本', rightLabel: '十六进制', note: '文本与字节流互转，默认大写并用空格分隔。'
  },
  html: {
    name: 'HTML', left: '<div class="card">A & B</div>',
    right: '&lt;div class=&quot;card&quot;&gt;A &amp; B&lt;/div&gt;',
    leftLabel: '原始 HTML', rightLabel: 'HTML 实体', note: '转义尖括号、引号与 &，避免标签被解析。'
  },
  md5: {
    name: 'MD5', left: 'ToolBox', right: '8c1f2b0a4e6d9c3f7a5b1e0d2c4a6f8b',
    leftLabel: '输入文本', rightLabel: 'MD5 摘要', hash: true,
    note: 'MD5 是单向哈希，只能生成 32 位摘要，不能反向解码。'
  }
};
const CODEC_ORDER = ['base64', 'image', 'url', 'unicode', 'hex', 'html', 'md5'];

/* 输入 / 输出标题会随编码方向即时变化，避免解码时仍显示「原始文本」 */
function codecLabelPair(mode, dir) {
  if (mode === 'md5') return ['输入文本', 'MD5 摘要'];
  if (mode === 'image') return dir === 'decode' ? ['Base64', '图片'] : ['图片', 'Base64'];
  if (mode === 'base64') return dir === 'decode' ? ['Base64', '解码结果'] : ['原始文本', 'Base64'];
  if (mode === 'url') return dir === 'decode' ? ['编码内容', '解码结果'] : ['原始文本', 'URL 编码'];
  if (mode === 'unicode') return dir === 'decode' ? ['Unicode 转义', '还原结果'] : ['原始文本', 'Unicode 转义'];
  if (mode === 'hex') return dir === 'decode' ? ['十六进制', '解码结果'] : ['原始文本', '十六进制'];
  if (mode === 'html') return dir === 'decode' ? ['HTML 实体', '还原结果'] : ['原始 HTML', 'HTML 实体'];
  return ['输入', '输出'];
}

function codecApplyLabels(mode, dir) {
  const pair = codecLabelPair(mode, dir);
  const left = document.getElementById('codec-left-label');
  const right = document.getElementById('codec-right-label');
  if (left) left.textContent = pair[0];
  if (right) right.textContent = pair[1];
}

let codecState = { input: null, output: null, mode: '', dir: '' };

function codecImageHTML() {
  return '<div class="codec-image-area hidden" id="codec-image-area">' +
    '<input type="file" id="codec-image-file" accept="image/png,image/jpeg,image/gif,image/webp,image/bmp,image/svg+xml,image/x-icon,.png,.jpg,.jpeg,.gif,.webp,.bmp,.svg,.ico" hidden>' +

    '<div class="pipeline" id="img-encode-view">' +
      '<div class="pane">' +
        '<div class="pane-head">' +
          '<span class="pane-label">图片</span>' +
          '<span class="pane-meta" id="img-filemeta">未选择</span>' +
          '<div class="pane-actions">' +
            '<button class="mini-btn" data-img-pick>选择</button>' +
            '<button class="mini-btn" data-img-paste>粘贴</button>' +
            '<button class="mini-btn hidden" id="img-remove" data-img-remove>移除</button>' +
          '</div>' +
        '</div>' +
        '<div class="img-stage" id="img-encode-stage" data-img-drop data-img-pick>' +
          '<div class="img-empty" id="img-encode-empty">' + ICON.image +
            '<b>拖拽图片到这里</b>' +
            '<span>或点击选择文件，也可以按 <kbd>Ctrl</kbd> + <kbd>V</kbd> 粘贴</span>' +
            '<em>PNG · JPG · GIF · WebP · BMP · SVG · ICO</em>' +
          '</div>' +
          '<div class="img-loaded hidden" id="img-encode-loaded"><img id="img-encode-preview" alt="图片预览"></div>' +
        '</div>' +
        '<div class="img-foot">图片只在本地读取，单张最大 20 MB</div>' +
      '</div>' +
      '<div class="splitter"></div>' +
      '<div class="pane out">' +
        '<div class="pane-head">' +
          '<span class="pane-label">Base64</span>' +
          '<span class="pane-meta" id="img-b64-meta">0 字符</span>' +
          '<div class="pane-actions">' +
            '<button class="mini-btn" data-img-copy-b64>复制</button>' +
            '<button class="mini-btn" data-img-download-b64>下载 .txt</button>' +
          '</div>' +
        '</div>' +
        '<div class="img-output-bar">' +
          '<span class="tool-label">输出格式</span>' +
          '<div class="seg" id="img-format">' +
            '<button class="active" data-img-format="dataurl">Data URI</button>' +
            '<button data-img-format="raw">纯 Base64</button>' +
          '</div>' +
        '</div>' +
        '<textarea class="editor" id="img-b64-out" readonly spellcheck="false" placeholder="选择图片后自动生成 Base64…"></textarea>' +
      '</div>' +
    '</div>' +

    '<div class="pipeline hidden" id="img-decode-view">' +
      '<div class="pane">' +
        '<div class="pane-head">' +
          '<span class="pane-label">Base64 / Data URI</span>' +
          '<span class="pane-meta" id="img-in-meta">0 字符</span>' +
          '<div class="pane-actions">' +
            '<button class="mini-btn" data-img-paste-b64>粘贴</button>' +
            '<button class="mini-btn" data-img-clear-in>清空</button>' +
          '</div>' +
        '</div>' +
        '<textarea class="editor" id="img-b64-in" spellcheck="false" placeholder="粘贴 data:image/png;base64,... 或纯 Base64…"></textarea>' +
      '</div>' +
      '<div class="splitter"></div>' +
      '<div class="pane out">' +
        '<div class="pane-head">' +
          '<span class="pane-label">图片预览</span>' +
          '<span class="pane-meta" id="img-decode-meta">等待输入</span>' +
          '<div class="pane-actions">' +
            '<button class="mini-btn" data-img-download>下载</button>' +
            '<button class="mini-btn" data-img-copy>复制图片</button>' +
          '</div>' +
        '</div>' +
        '<div class="img-stage" id="img-decode-stage">' +
          '<div class="img-empty" id="img-decode-empty">' + ICON.image +
            '<b>粘贴 Base64 后自动预览</b>' +
            '<span>支持带 data:image/... 前缀或纯 Base64</span>' +
          '</div>' +
          '<div class="img-loaded hidden" id="img-decode-loaded"><img id="img-decode-preview" alt="解码预览"></div>' +
        '</div>' +
        '<div class="img-foot" id="img-decode-hint">自动识别 PNG / JPG / GIF / WebP / BMP / SVG / ICO</div>' +
      '</div>' +
    '</div>' +
  '</div>';
}

function codecPanel(s) {
  const first = CODEC_MODES.base64;
  const view = Object.assign({}, s, {
    left: first.left, right: '',
    leftLabel: first.leftLabel, rightLabel: first.rightLabel
  });
  const body =
    '<div class="modes" id="codec-modes">' +
      CODEC_ORDER.map(k =>
        '<button class="mode' + (k === 'base64' ? ' active' : '') + '" data-codec="' + k + '">' +
          CODEC_MODES[k].name + '</button>').join('') +
    '</div>' +
    '<div class="op-bar">' +
      '<span id="codec-dir" style="display:inline-flex;align-items:center;gap:6px">' +
        '<span class="tool-label">方向</span>' +
        segHTML({ options: ['编码', '解码'], active: 0 }) +
      '</span>' +
      '<button class="btn" data-codec-swap>交换</button>' +
      '<span class="spacer"></span>' +
      '<button class="btn primary" data-codec-run id="codec-run-btn">转换</button>' +
      '<button class="btn ghost" data-codec-copy id="codec-copy-btn">复制</button>' +
      '<button class="btn ghost" data-codec-clear>清空</button>' +
    '</div>' +
    '<div class="codec-text-area" id="codec-text-area">' +
      pipelineHTML(view, {
        leftId: 'codec-in', rightId: 'codec-out',
        leftLabelId: 'codec-left-label', rightLabelId: 'codec-right-label',
        leftMetaId: 'codec-left-meta', rightMetaId: 'codec-right-meta'
      }) +
      '<div class="hint-bar" id="codec-hint">' + first.note + '</div>' +
    '</div>' +
    codecImageHTML();
  return panelShell(s, body, '');
}

function codecMode() {
  const b = document.querySelector('[data-codec].active');
  return b ? b.dataset.codec : 'base64';
}

function codecDir() {
  const b = document.querySelector('#codec-dir .seg button.active');
  return b && b.textContent === '解码' ? 'decode' : 'encode';
}

function runCodec(quiet) {
  const input = document.getElementById('codec-in');
  const out = document.getElementById('codec-out');
  if (!input || !out) return;
  const mode = codecMode();
  const dir = codecDir();
  const d = CODEC_MODES[mode];
  const text = input.value;
  codecApplyLabels(mode, dir);
  try {
    let res = '';
    if (mode === 'md5') {
      res = md5(text);
    } else if (mode === 'base64') {
      res = dir === 'encode'
        ? bytesToBase64(new TextEncoder().encode(text))
        : new TextDecoder().decode(base64ToBytes(text));
    } else if (mode === 'url') {
      res = dir === 'encode' ? encodeURIComponent(text) : decodeURIComponent(text);
    } else if (mode === 'unicode') {
      res = dir === 'encode' ? unicodeEscape(text) : unicodeUnescape(text);
    } else if (mode === 'hex') {
      res = dir === 'encode' ? hexEncode(text, true, ' ') : hexDecode(text);
    } else if (mode === 'html') {
      res = dir === 'encode' ? escapeHtml(text) : unescapeHtml(text);
    }
    out.value = res;
    codecState = { input: text, output: res, mode: mode, dir: dir };
    updatePaneMeta();
    const hint = document.getElementById('codec-hint');
    if (hint) hint.textContent = d.note;
    if (!quiet && dir === 'decode') toast('已解码');
  } catch (e) {
    out.value = '';
    updatePaneMeta();
    codecState = { input: null, output: null, mode: mode, dir: dir };
    let msg = e && e.message ? e.message : String(e);
    if (mode === 'base64') msg = '输入不是有效的 Base64 内容';
    else if (mode === 'url') msg = '输入不是有效的 URL 编码内容';
    else if (mode === 'hex') msg = '输入不是有效的十六进制内容';
    const hint = document.getElementById('codec-hint');
    if (hint) hint.textContent = '转换失败：' + msg;
    if (!quiet) toast('转换失败：' + msg);
  }
}

/* 切换编码 / 解码方向时，如果右侧结果正是当前输入生成的就自动对调，
   避免把明文直接当成 Base64 解码而报错。 */
function codecDirectionChanged() {
  const mode = codecMode();
  const dir = codecDir();
  codecApplyLabels(mode, dir);
  if (mode === 'image') {
    codecImageDirectionChanged(dir);
    return;
  }
  const a = document.getElementById('codec-in');
  const b = document.getElementById('codec-out');
  if (!a || !b) return;
  const canSwap = mode !== 'md5' && b.value !== '' &&
    codecState.mode === mode && codecState.input === a.value && codecState.output === b.value;
  if (canSwap) {
    a.value = b.value;
    b.value = '';
    updatePaneMeta();
    const hint = document.getElementById('codec-hint');
    if (hint) hint.textContent = (dir === 'decode' ? '已切换到解码' : '已切换到编码') + '，输入与输出已自动对调。';
    codecState = { input: null, output: null, mode: mode, dir: dir };
  }
  runCodec(true);
}

function codecSwap() {
  if (codecMode() === 'image') {
    codecImageDirectionChanged(codecDir());
    return;
  }
  const a = document.getElementById('codec-in');
  const b = document.getElementById('codec-out');
  if (!a || !b) return;
  const t = a.value;
  a.value = b.value;
  b.value = t;
  const seg = document.querySelector('#codec-dir .seg');
  if (seg) {
    const buttons = Array.from(seg.querySelectorAll('button'));
    const idx = buttons.findIndex(x => x.classList.contains('active'));
    if (idx > -1 && buttons.length === 2) {
      buttons[idx].classList.remove('active');
      buttons[1 - idx].classList.add('active');
    }
  }
  codecState = { input: null, output: null, mode: '', dir: '' };
  codecApplyLabels(codecMode(), codecDir());
  runCodec(true);
}

function codecClear() {
  const a = document.getElementById('codec-in');
  const b = document.getElementById('codec-out');
  if (a) a.value = '';
  if (b) b.value = '';
  updatePaneMeta();
}

function applyCodec(key) {
  const d = CODEC_MODES[key];
  if (!d) return;
  $$('[data-codec]').forEach(b => b.classList.toggle('active', b.dataset.codec === key));

  const isImage = !!d.image;
  const textArea = document.getElementById('codec-text-area');
  const imageArea = document.getElementById('codec-image-area');
  if (textArea) textArea.classList.toggle('hidden', isImage);
  if (imageArea) imageArea.classList.toggle('hidden', !isImage);

  const dir = $('#codec-dir');
  if (dir) dir.style.display = d.hash ? 'none' : 'inline-flex';
  const swap = document.querySelector('[data-codec-swap]');
  if (swap) swap.style.display = (d.hash || isImage) ? 'none' : '';
  const seg = document.querySelector('#codec-dir .seg');
  if (seg && !d.hash) {
    const buttons = Array.from(seg.querySelectorAll('button'));
    buttons.forEach((b, i) => b.classList.toggle('active', i === 0));
  }

  const runBtn = document.getElementById('codec-run-btn');
  const copyBtn = document.getElementById('codec-copy-btn');
  if (runBtn) runBtn.textContent = isImage ? '生成 Base64' : '转换';
  if (copyBtn) copyBtn.textContent = '复制';
  codecApplyLabels(key, 'encode');

  if (isImage) {
    const enc = document.getElementById('img-encode-view');
    const dec = document.getElementById('img-decode-view');
    if (enc) enc.classList.remove('hidden');
    if (dec) dec.classList.add('hidden');
    const hint = document.getElementById('codec-hint');
    if (hint) hint.textContent = d.note;
    codecImageSyncEncode();
    return;
  }

  const left = document.getElementById('codec-in');
  const right = document.getElementById('codec-out');
  if (!left || !right) return;
  left.value = d.left;
  right.value = '';
  codecState = { input: null, output: null, mode: '', dir: '' };
  $('#codec-hint').textContent = d.note;
  runCodec(true);
}

/* ---------- 图片 Base64 ---------- */
const IMAGE_LIMIT = 20 * 1024 * 1024;
const IMAGE_MIME_BY_EXT = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', jpe: 'image/jpeg',
  gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp',
  svg: 'image/svg+xml', ico: 'image/x-icon'
};
const IMAGE_FORMAT_LABEL = {
  'image/png': 'PNG', 'image/jpeg': 'JPG', 'image/gif': 'GIF', 'image/webp': 'WebP',
  'image/bmp': 'BMP', 'image/svg+xml': 'SVG', 'image/x-icon': 'ICO'
};

let codecImage = {
  dataUrl: '', base64: '', mime: '', name: '',
  bytes: 0, width: 0, height: 0,
  outputFormat: 'dataurl', decodeDirty: false
};
let codecImageToken = 0;
let codecImageDecodeToken = 0;

function imgFmtBytes(n) {
  if (!n) return '0 B';
  if (n < 1024) return n + ' B';
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
  return (n / 1024 / 1024).toFixed(2) + ' MB';
}

function imageMimeForFile(file) {
  let mime = String(file && file.type || '').toLowerCase();
  if (mime === 'image/vnd.microsoft.icon') mime = 'image/x-icon';
  if (!Object.values(IMAGE_MIME_BY_EXT).includes(mime)) {
    const ext = String(file && file.name || '').split('.').pop().toLowerCase();
    mime = IMAGE_MIME_BY_EXT[ext] || '';
  }
  return mime;
}

function imageExtForMime(mime) {
  if (mime === 'image/jpeg') return 'jpg';
  if (mime === 'image/svg+xml') return 'svg';
  if (mime === 'image/x-icon') return 'ico';
  return (mime || 'image/png').split('/')[1] || 'png';
}

function imageFormatLabel(mime) {
  return IMAGE_FORMAT_LABEL[mime] || (mime || '图片').split('/')[1].toUpperCase();
}

function readImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error('读取文件失败'));
    reader.readAsDataURL(file);
  });
}

function imageNaturalSize(dataUrl) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth || 0, h: img.naturalHeight || 0 });
    img.onerror = () => resolve({ w: 0, h: 0 });
    img.src = dataUrl;
  });
}

function detectImageMime(bytes) {
  const b = bytes;
  if (!b || !b.length) return '';
  if (b.length >= 4 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length >= 6) {
    const six = String.fromCharCode(b[0], b[1], b[2], b[3], b[4], b[5]);
    if (six === 'GIF87a' || six === 'GIF89a') return 'image/gif';
    if (six.slice(0, 2) === 'BM') return 'image/bmp';
  }
  if (b.length >= 12) {
    const riff = String.fromCharCode(b[0], b[1], b[2], b[3]);
    const webp = String.fromCharCode(b[8], b[9], b[10], b[11]);
    if (riff === 'RIFF' && webp === 'WEBP') return 'image/webp';
  }
  if (b.length >= 4 && b[0] === 0 && b[1] === 0 && b[2] === 1 && b[3] === 0) return 'image/x-icon';
  const text = new TextDecoder().decode(b.subarray(0, Math.min(b.length, 4096)))
    .replace(/^\uFEFF/, '')
    .trimStart();
  if (/^(<\?xml|<svg|<!DOCTYPE)/i.test(text) && /<svg[\s>]/i.test(text)) return 'image/svg+xml';
  return '';
}

function codecImageParse(text) {
  const source = String(text).trim();
  if (!source) throw new Error('请输入 Base64 内容');
  let mime = '';
  let b64 = '';

  if (/^data:/i.test(source)) {
    const comma = source.indexOf(',');
    if (comma < 0) throw new Error('Data URI 格式不完整');
    const header = source.slice(5, comma);
    if (!/;base64(;|$)/i.test(header)) throw new Error('目前仅支持 Base64 格式的 Data URI');
    mime = (header.split(';')[0] || '').trim().toLowerCase();
    b64 = source.slice(comma + 1).replace(/\s+/g, '');
  } else {
    b64 = source.replace(/\s+/g, '');
  }

  if (!b64) throw new Error('请输入 Base64 内容');
  if (b64.length > Math.ceil(IMAGE_LIMIT * 4 / 3) + 16) throw new Error('图片超过 20 MB 限制');
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(b64)) throw new Error('Base64 内容包含无效字符');

  let bytes;
  try {
    bytes = base64ToBytes(b64);
  } catch (e) {
    throw new Error('输入不是有效的 Base64 内容');
  }
  if (bytes.length > IMAGE_LIMIT) throw new Error('图片超过 20 MB 限制');

  const detected = detectImageMime(bytes);
  if (!detected) throw new Error('无法识别图片格式，请使用 data:image/... 前缀');
  if (!mime || !mime.startsWith('image/') || mime === 'image/*' || mime !== detected) mime = detected;

  return {
    dataUrl: 'data:' + mime + ';base64,' + b64,
    base64: b64,
    mime: mime,
    bytes: bytes.length
  };
}

function codecImageSyncEncode() {
  const empty = document.getElementById('img-encode-empty');
  if (!empty) return;
  const s = codecImage;
  const has = !!s.dataUrl;
  const loaded = document.getElementById('img-encode-loaded');
  const stage = document.getElementById('img-encode-stage');
  const preview = document.getElementById('img-encode-preview');
  const remove = document.getElementById('img-remove');
  const meta = document.getElementById('img-filemeta');

  empty.classList.toggle('hidden', has);
  if (loaded) loaded.classList.toggle('hidden', !has);
  if (stage) stage.classList.toggle('has-image', has);
  if (preview && has) preview.src = s.dataUrl;
  if (remove) remove.classList.toggle('hidden', !has);

  if (meta) {
    meta.textContent = has
      ? [s.name || ('image.' + imageExtForMime(s.mime)), imageFormatLabel(s.mime), imgFmtBytes(s.bytes)]
          .concat(s.width ? [s.width + '×' + s.height] : []).join(' · ')
      : '未选择';
  }

  const out = document.getElementById('img-b64-out');
  if (out) out.value = has ? (s.outputFormat === 'raw' ? s.base64 : s.dataUrl) : '';
  const outMeta = document.getElementById('img-b64-meta');
  if (outMeta) outMeta.textContent = (out ? out.value.length : 0) + ' 字符';

  $$('#img-format [data-img-format]').forEach(b =>
    b.classList.toggle('active', b.dataset.imgFormat === s.outputFormat));
}

function codecImageResetDecodeView(message, isError) {
  const empty = document.getElementById('img-decode-empty');
  if (!empty) return;
  const loaded = document.getElementById('img-decode-loaded');
  const stage = document.getElementById('img-decode-stage');
  const meta = document.getElementById('img-decode-meta');
  const hint = document.getElementById('img-decode-hint');
  if (loaded) loaded.classList.add('hidden');
  empty.classList.remove('hidden');
  empty.classList.toggle('err', !!isError);
  empty.innerHTML = ICON.image +
    '<b>' + (isError ? '无法生成预览' : '粘贴 Base64 后自动预览') + '</b>' +
    '<span>' + esc(message || '支持带 data:image/... 前缀或纯 Base64') + '</span>';
  if (stage) stage.classList.remove('has-image');
  if (meta) meta.textContent = isError ? '无法预览' : '等待输入';
  if (hint) hint.textContent = '自动识别 PNG / JPG / GIF / WebP / BMP / SVG / ICO';
}

async function codecImageLoad(file) {
  if (!file) return;
  const mime = imageMimeForFile(file);
  if (!mime) {
    toast('不支持的图片格式，请选择 PNG / JPG / GIF / WebP / BMP / SVG / ICO');
    return;
  }
  if (file.size > IMAGE_LIMIT) {
    toast('图片超过 20 MB 限制');
    return;
  }
  if (!file.size) {
    toast('图片文件为空');
    return;
  }

  const token = ++codecImageToken;
  try {
    const raw = await readImageFile(file);
    if (token !== codecImageToken) return;
    const comma = raw.indexOf(',');
    const base64 = comma >= 0 ? raw.slice(comma + 1) : '';
    if (!base64) throw new Error('读取图片失败');
    const dataUrl = 'data:' + mime + ';base64,' + base64;
    const size = await imageNaturalSize(dataUrl);
    if (token !== codecImageToken) return;

    codecImage = {
      dataUrl: dataUrl,
      base64: base64,
      mime: mime,
      name: file.name || ('image.' + imageExtForMime(mime)),
      bytes: file.size,
      width: size.w,
      height: size.h,
      outputFormat: codecImage.outputFormat === 'raw' ? 'raw' : 'dataurl',
      decodeDirty: false
    };
    codecImageSyncEncode();
    toast('已生成 Base64');
  } catch (e) {
    if (token !== codecImageToken) return;
    toast('读取图片失败：' + (e && e.message ? e.message : e));
  }
}

async function codecImageDecode(quiet) {
  const input = document.getElementById('img-b64-in');
  if (!input) return;
  const raw = input.value;
  const inMeta = document.getElementById('img-in-meta');
  if (inMeta) inMeta.textContent = raw.length + ' 字符';

  const token = ++codecImageDecodeToken;
  if (!raw.trim()) {
    codecImageResetDecodeView('', false);
    return;
  }

  try {
    const parsed = codecImageParse(raw);
    const size = await imageNaturalSize(parsed.dataUrl);
    if (token !== codecImageDecodeToken) return;

    const format = codecImage.outputFormat;
    codecImage = {
      dataUrl: parsed.dataUrl,
      base64: parsed.base64,
      mime: parsed.mime,
      name: 'image.' + imageExtForMime(parsed.mime),
      bytes: parsed.bytes,
      width: size.w,
      height: size.h,
      outputFormat: format,
      decodeDirty: true
    };

    const empty = document.getElementById('img-decode-empty');
    const loaded = document.getElementById('img-decode-loaded');
    const stage = document.getElementById('img-decode-stage');
    const preview = document.getElementById('img-decode-preview');
    const meta = document.getElementById('img-decode-meta');
    const hint = document.getElementById('img-decode-hint');
    if (empty) empty.classList.add('hidden');
    if (loaded) loaded.classList.remove('hidden');
    if (preview) preview.src = parsed.dataUrl;
    if (stage) stage.classList.add('has-image');
    if (meta) {
      meta.textContent = imageFormatLabel(parsed.mime) +
        (size.w ? ' · ' + size.w + '×' + size.h : '') +
        ' · ' + imgFmtBytes(parsed.bytes);
    }
    if (hint) hint.textContent = '已识别为 ' + imageFormatLabel(parsed.mime) + ' · ' +
      imgFmtBytes(parsed.bytes) + '；可下载或复制图片。';
    if (!quiet) toast('已生成图片');
  } catch (e) {
    if (token !== codecImageDecodeToken) return;
    const msg = e && e.message ? e.message : String(e);
    codecImageResetDecodeView(msg, true);
    const hint = document.getElementById('img-decode-hint');
    if (hint) hint.textContent = '转换失败：' + msg;
    if (!quiet) toast('转换失败：' + msg);
  }
}

function codecImageDirectionChanged(dir) {
  const enc = document.getElementById('img-encode-view');
  const dec = document.getElementById('img-decode-view');
  if (!enc || !dec) return;
  const runBtn = document.getElementById('codec-run-btn');
  const copyBtn = document.getElementById('codec-copy-btn');

  if (dir === 'decode') {
    enc.classList.add('hidden');
    dec.classList.remove('hidden');
    if (runBtn) runBtn.textContent = '生成图片';
    if (copyBtn) copyBtn.textContent = '复制图片';
    const input = document.getElementById('img-b64-in');
    if (input && codecImage.dataUrl) {
      const payload = codecImage.outputFormat === 'raw' ? codecImage.base64 : codecImage.dataUrl;
      const stale = input.value === codecImage.base64 || input.value === codecImage.dataUrl;
      if (!codecImage.decodeDirty || !input.value.trim() || stale) {
        input.value = payload;
        codecImage.decodeDirty = false;
        const inMeta = document.getElementById('img-in-meta');
        if (inMeta) inMeta.textContent = input.value.length + ' 字符';
      }
    }
    if (input && input.value.trim()) codecImageDecode(true);
    else codecImageResetDecodeView('', false);
  } else {
    dec.classList.add('hidden');
    enc.classList.remove('hidden');
    if (runBtn) runBtn.textContent = '生成 Base64';
    if (copyBtn) copyBtn.textContent = '复制';
    codecImageSyncEncode();
  }
}

function codecImageSetFormat(fmt) {
  codecImage.outputFormat = fmt === 'raw' ? 'raw' : 'dataurl';
  codecImageSyncEncode();
}

function codecImagePick() {
  const input = document.getElementById('codec-image-file');
  if (input) input.click();
}

async function codecImagePaste() {
  if (!navigator.clipboard || !navigator.clipboard.read) {
    toast('请按 Ctrl+V 粘贴图片');
    return;
  }
  try {
    const items = await navigator.clipboard.read();
    for (const item of items) {
      const type = item.types.find(t => t.indexOf('image/') === 0);
      if (type) {
        const blob = await item.getType(type);
        await codecImageLoad(new File([blob], 'clipboard.' + imageExtForMime(type), { type: type }));
        return;
      }
    }
    toast('剪贴板里没有图片');
  } catch (e) {
    toast('无法读取剪贴板，请按 Ctrl+V 粘贴');
  }
}

async function codecImagePasteB64() {
  if (!navigator.clipboard || !navigator.clipboard.readText) {
    toast('当前环境不支持读取剪贴板');
    return;
  }
  try {
    const text = await navigator.clipboard.readText();
    const input = document.getElementById('img-b64-in');
    if (input) {
      input.value = text;
      codecImage.decodeDirty = true;
      codecImageDecode(false);
    }
  } catch (e) {
    toast('读取剪贴板被拒绝');
  }
}

function codecImageCopyB64() {
  const out = document.getElementById('img-b64-out');
  if (!out || !out.value) {
    toast('请先选择图片');
    return;
  }
  copyText(out.value, 'Base64 已复制');
}

function codecImageDownloadB64() {
  const out = document.getElementById('img-b64-out');
  if (!out || !out.value) {
    toast('请先选择图片');
    return;
  }
  const blob = new Blob([out.value], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'image-base64.txt';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function imageToPngBlob(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 300;
        canvas.height = img.naturalHeight || 300;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('无法生成图片')), 'image/png');
      } catch (e) {
        reject(e);
      }
    };
    img.onerror = () => reject(new Error('图片解析失败'));
    img.src = dataUrl;
  });
}

async function codecImageCopy() {
  if (!codecImage.dataUrl) {
    toast('请先生成图片');
    return;
  }
  if (!navigator.clipboard || !window.ClipboardItem) {
    toast('当前环境不支持复制图片，请使用下载');
    return;
  }
  try {
    const blob = await imageToPngBlob(codecImage.dataUrl);
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    toast('图片已复制为 PNG');
  } catch (e) {
    toast('复制图片失败，请使用下载');
  }
}

function codecImageDownload() {
  if (!codecImage.dataUrl) {
    toast('请先生成图片');
    return;
  }
  const a = document.createElement('a');
  a.href = codecImage.dataUrl;
  a.download = codecImage.name || ('image.' + imageExtForMime(codecImage.mime));
  a.click();
  toast('图片已开始下载');
}

function codecImageRun() {
  if (codecDir() === 'decode') {
    codecImageDecode(false);
    return;
  }
  if (!codecImage.dataUrl) {
    toast('请先选择、拖拽或粘贴图片');
    return;
  }
  codecImageSyncEncode();
  toast('Base64 已生成');
}

function codecImageRemove() {
  const format = codecImage.outputFormat;
  codecImage = {
    dataUrl: '', base64: '', mime: '', name: '',
    bytes: 0, width: 0, height: 0,
    outputFormat: format, decodeDirty: false
  };
  const input = document.getElementById('img-b64-in');
  if (input) input.value = '';
  codecImageSyncEncode();
  codecImageResetDecodeView('', false);
  toast('已移除图片');
}

function codecImageClearDecode() {
  const input = document.getElementById('img-b64-in');
  if (input) input.value = '';
  const inMeta = document.getElementById('img-in-meta');
  if (inMeta) inMeta.textContent = '0 字符';
  codecImage.decodeDirty = false;
  codecImageResetDecodeView('', false);
  toast('已清空');
}

function codecImageClear() {
  const format = codecImage.outputFormat;
  codecImage = {
    dataUrl: '', base64: '', mime: '', name: '',
    bytes: 0, width: 0, height: 0,
    outputFormat: format, decodeDirty: false
  };
  const input = document.getElementById('img-b64-in');
  if (input) input.value = '';
  const inMeta = document.getElementById('img-in-meta');
  if (inMeta) inMeta.textContent = '0 字符';
  codecImageSyncEncode();
  codecImageResetDecodeView('', false);
  toast('已清空');
}

/* ---------- 时间工作台 ---------- */
function timewsPanel(s) {
  const zones = [
    ['Asia/Shanghai', '(UTC+8) Asia/Shanghai'],
    ['UTC', '(UTC+0) UTC'],
    ['America/New_York', '(UTC-5) America/New_York'],
    ['Asia/Tokyo', '(UTC+9) Asia/Tokyo'],
    ['Europe/London', '(UTC+0/+1) Europe/London']
  ];
  const options = zones.map(p => '<option value="' + p[0] + '">' + p[1] + '</option>').join('');
  const body =
    '<div class="form-wrap">' +
      '<div class="form-side">' +
        field('时间戳', '<input class="input mono" id="ts-value" value="1767225600">', '秒 / 毫秒自动识别') +
        '<div data-ts-unit>' + field('单位', segHTML({ options: ['秒', '毫秒'], active: 0 })) + '</div>' +
        field('日期时间', '<input class="input mono" id="ts-datetime" value="2026-01-01 08:00:00">') +
        field('时区', '<select class="input" id="ts-zone">' + options + '</select>') +
        field('快捷', '<div class="chips">' +
          '<button class="chip-btn" data-ts-quick="now">当前时间</button>' +
          '<button class="chip-btn" data-ts-quick="hour">1 小时前</button>' +
          '<button class="chip-btn" data-ts-quick="today">今天 00:00</button></div>') +
        '<div class="form-actions">' +
          '<button class="btn primary" data-ts-convert>转换</button>' +
          '<button class="btn ghost" data-ts-now>当前时间</button>' +
        '</div>' +
        '<div class="note">时间戳与日期时间双向对照；切换时区会重新显示同一时刻。</div>' +
      '</div>' +
      '<div class="result-side">' +
        '<div class="hero">' +
          '<div class="k" id="ts-hero-zone"></div>' +
          '<div class="v" id="ts-hero-value"></div>' +
          '<div class="m" id="ts-hero-meta"></div>' +
        '</div>' +
        '<div class="rows" id="ts-rows"></div>' +
      '</div>' +
    '</div>';
  return panelShell(s, body, '<button class="btn ghost" data-ts-copy>复制全部结果</button>');
}

/* ---------- 时间转换实现 ---------- */
function pad2(n) { return String(n).padStart(2, '0'); }

function tzParts(date, zone) {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: zone, hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  });
  const parts = fmt.formatToParts(date);
  const get = t => Number(parts.find(p => p.type === t).value);
  return { year: get('year'), month: get('month'), day: get('day'), hour: get('hour'), minute: get('minute'), second: get('second') };
}

function tzOffsetName(date, zone) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'shortOffset' }).formatToParts(date);
    const p = parts.find(x => x.type === 'timeZoneName');
    return p ? p.value.replace('GMT', 'UTC') : '';
  } catch (e) {
    return '';
  }
}

function formatInZone(date, zone) {
  const p = tzParts(date, zone);
  return p.year + '-' + pad2(p.month) + '-' + pad2(p.day) + ' ' +
    pad2(p.hour) + ':' + pad2(p.minute) + ':' + pad2(p.second);
}

function zonedToDate(str, zone) {
  const m = String(str).trim().match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!m) return null;
  let utc = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0));
  for (let i = 0; i < 3; i++) {
    const p = tzParts(new Date(utc), zone);
    const asUTC = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    const diff = asUTC - utc;
    if (!diff) break;
    utc -= diff;
  }
  return new Date(utc);
}

function isoWeek(date) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return { year: d.getUTCFullYear(), week: week };
}

function tsRender(date, zone) {
  const heroZone = document.getElementById('ts-hero-zone');
  if (!heroZone) return;
  heroZone.textContent = zone + ' · ' + tzOffsetName(date, zone);
  document.getElementById('ts-hero-value').textContent = formatInZone(date, zone);
  const wd = new Intl.DateTimeFormat('zh-CN', { timeZone: zone, weekday: 'long' }).format(date);
  const iw = isoWeek(date);
  document.getElementById('ts-hero-meta').textContent = wd + ' · ' + iw.year + ' 年第 ' + iw.week + ' 周';
  const rows = document.getElementById('ts-rows');
  if (!rows) return;
  rows.innerHTML =
    row('秒级时间戳', String(Math.floor(date.getTime() / 1000))) +
    row('毫秒时间戳', String(date.getTime())) +
    row('ISO 8601', date.toISOString()) +
    row('UTC 时间', formatInZone(date, 'UTC')) +
    row('纽约时间', formatInZone(date, 'America/New_York')) +
    row('星期', wd + '（' + new Intl.DateTimeFormat('en-US', { timeZone: zone, weekday: 'long' }).format(date) + '）');
}

function tsUnit() {
  const b = document.querySelector('[data-ts-unit] .seg button.active');
  return b && b.textContent === '毫秒' ? 'ms' : 's';
}

function tsSetDate(date) {
  const zone = (document.getElementById('ts-zone') || {}).value || 'Asia/Shanghai';
  const stampEl = document.getElementById('ts-value');
  const dtEl = document.getElementById('ts-datetime');
  if (!stampEl || !dtEl) return;
  stampEl.value = tsUnit() === 'ms' ? String(date.getTime()) : String(Math.floor(date.getTime() / 1000));
  dtEl.value = formatInZone(date, zone);
  tsRender(date, zone);
}

function tsRefresh(from) {
  const zoneEl = document.getElementById('ts-zone');
  const stampEl = document.getElementById('ts-value');
  const dtEl = document.getElementById('ts-datetime');
  if (!zoneEl || !stampEl || !dtEl) return;
  const zone = zoneEl.value;
  const unit = tsUnit();
  if (from === 'datetime') {
    const date = zonedToDate(dtEl.value, zone);
    if (!date) return;
    stampEl.value = unit === 'ms' ? String(date.getTime()) : String(Math.floor(date.getTime() / 1000));
    tsRender(date, zone);
    return;
  }
  const raw = stampEl.value.trim();
  if (!/^-?\d+$/.test(raw)) return;
  const date = new Date(unit === 'ms' ? Number(raw) : Number(raw) * 1000);
  if (isNaN(date.getTime())) return;
  dtEl.value = formatInZone(date, zone);
  tsRender(date, zone);
}

function tsQuick(kind) {
  const zoneEl = document.getElementById('ts-zone');
  const zone = zoneEl ? zoneEl.value : 'Asia/Shanghai';
  if (kind === 'now') { tsSetDate(new Date()); return; }
  if (kind === 'hour') { tsSetDate(new Date(Date.now() - 3600 * 1000)); return; }
  if (kind === 'today') {
    const p = tzParts(new Date(), zone);
    const d = zonedToDate(p.year + '-' + pad2(p.month) + '-' + pad2(p.day) + ' 00:00:00', zone);
    if (d) tsSetDate(d);
  }
}

function tsCopyAll() {
  const hero = document.getElementById('ts-hero-value');
  if (!hero) return;
  const lines = [hero.textContent];
  $$('#ts-rows .row').forEach(r => {
    const k = r.querySelector('.k');
    const v = r.querySelector('.v');
    if (k && v) lines.push(k.textContent + ': ' + v.textContent);
  });
  copyText(lines.join('\n'), '结果已复制');
}

/* ---------- 时间戳 ---------- */
function timePanel(s) {
  if (s.mode === 'toStamp') return timeToStamp(s);
  if (s.mode === 'tz') return tzConvert(s);
  return timeToDate(s);
}

function timeToDate(s) {
  const body =
    '<div class="form-wrap">' +
      '<div class="form-side">' +
        field('时间戳', inputHTML('1767225600', true), '10 位为秒，13 位为毫秒') +
        field('单位', segHTML({ options: ['秒', '毫秒'], active: 0 })) +
        field('时区', selectHTML(['(UTC+8) Asia/Shanghai', '(UTC+0) UTC', '(UTC-5) America/New_York', '(UTC+9) Asia/Tokyo'], 0)) +
        field('快捷填入', '<div class="chips">' +
          '<button class="chip-btn" data-toast="暂未启用：已填入当前时间">当前时间</button>' +
          '<button class="chip-btn" data-toast="暂未启用：已填入 1 小时前">1 小时前</button>' +
          '<button class="chip-btn" data-toast="暂未启用：已填入今天 00:00">今天 00:00</button></div>') +
        '<div class="form-actions">' +
          '<button class="btn primary" data-toast="暂未启用：时间戳转换">转换</button>' +
          '<button class="btn ghost" data-toast="暂未启用：已重置">重置</button>' +
        '</div>' +
      '</div>' +
      '<div class="result-side">' +
        '<div class="hero">' +
          '<div class="k">Asia/Shanghai · UTC+8</div>' +
          '<div class="v">2026-01-01 08:00:00</div>' +
          '<div class="m">星期四 · 2026 年第 1 周</div>' +
        '</div>' +
        '<div class="rows">' +
          row('ISO 8601', '2026-01-01T00:00:00.000Z') +
          row('UTC 时间', '2026-01-01 00:00:00') +
          row('毫秒时间戳', '1767225600000') +
          row('星期', '星期四（Thursday）') +
          row('时区', '中国标准时间 (CST)') +
        '</div>' +
      '</div>' +
    '</div>';
  return panelShell(s, body, '<button class="btn ghost" data-toast="暂未启用：复制完整结果">复制结果</button>');
}

function timeToStamp(s) {
  const body =
    '<div class="form-wrap">' +
      '<div class="form-side">' +
        field('日期', '<input class="input" type="date" value="2026-01-01">') +
        field('时间', '<input class="input mono" type="time" step="1" value="08:00:00">') +
        field('时区', selectHTML(['(UTC+8) Asia/Shanghai', '(UTC+0) UTC', '(UTC-5) America/New_York'], 0)) +
        field('输出单位', segHTML({ options: ['秒', '毫秒'], active: 0 })) +
        '<div class="form-actions">' +
          '<button class="btn primary" data-toast="暂未启用：生成时间戳">生成时间戳</button>' +
          '<button class="btn ghost" data-toast="暂未启用：使用当前时间">当前时间</button>' +
        '</div>' +
      '</div>' +
      '<div class="result-side">' +
        '<div class="hero">' +
          '<div class="k">秒级时间戳 · 10 位</div>' +
          '<div class="v">1767225600</div>' +
          '<div class="m">2026-01-01 08:00:00 · UTC+8</div>' +
        '</div>' +
        '<div class="rows">' +
          row('毫秒时间戳', '1767225600000') +
          row('ISO 8601', '2026-01-01T00:00:00.000Z') +
          row('UTC 时间', '2026-01-01 00:00:00') +
          row('星期', '星期四') +
          row('距今天', '今天（示例）') +
        '</div>' +
      '</div>' +
    '</div>';
  return panelShell(s, body, '<button class="btn ghost" data-toast="暂未启用：复制时间戳">复制</button>');
}

function tzConvert(s) {
  const body =
    '<div class="form-wrap">' +
      '<div class="form-side">' +
        field('日期时间', inputHTML('2026-01-01 08:00:00', true)) +
        field('源时区', selectHTML(['(UTC+8) Asia/Shanghai', '(UTC+0) UTC', '(UTC-5) America/New_York', '(UTC+9) Asia/Tokyo'], 0)) +
        field('目标时区', selectHTML(['(UTC+8) Asia/Shanghai', '(UTC+0) UTC', '(UTC-5) America/New_York', '(UTC+9) Asia/Tokyo'], 2)) +
        '<div class="form-actions">' +
          '<button class="btn primary" data-toast="暂未启用：时区转换">转换</button>' +
          '<button class="btn ghost" data-toast="暂未启用：交换时区">交换时区</button>' +
        '</div>' +
      '</div>' +
      '<div class="result-side">' +
        '<div class="hero">' +
          '<div class="k">America/New_York · UTC-5</div>' +
          '<div class="v">2025-12-31 19:00:00</div>' +
          '<div class="m">与源时区相差 -13 小时</div>' +
        '</div>' +
        '<div class="rows">' +
          row('源时区', '2026-01-01 08:00:00') +
          row('UTC', '2026-01-01 00:00:00') +
          row('ISO 8601', '2025-12-31T19:00:00-05:00') +
          row('目标时区', 'EST (UTC-5)') +
        '</div>' +
      '</div>' +
    '</div>';
  return panelShell(s, body, '');
}

/* ---------- 涨跌幅 / 收益 ---------- */
function changePanel(s) {
  const isProfit = s.mode === 'profit';
  const body =
    '<div class="form-wrap">' +
      '<div class="form-side">' +
        field(isProfit ? '开仓价（USDT）' : '现价（USDT）', '<input class="input mono" id="chg-open" value="2.4500">') +
        field(isProfit ? '平仓价（USDT）' : '后续价（USDT）', '<input class="input mono" id="chg-now" value="3.1200">') +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
          field('数量', '<input class="input mono" id="chg-qty" value="1000">') +
          field('杠杆倍数', '<input class="input mono" id="chg-lev" value="5">') +
        '</div>' +
        field('方向', '<div id="chg-dir">' + segHTML({ options: ['做多', '做空'], active: 0 }) + '</div>') +
        '<div class="form-actions">' +
          '<button class="btn primary" data-chg-run>' + (isProfit ? '计算收益' : '计算涨跌幅') + '</button>' +
          '<button class="btn ghost" data-chg-save>保存到持仓</button>' +
        '</div>' +
        '<div class="note">输入变化会实时计算；杠杆只影响保证金与收益率，不改变同等数量下的盈亏金额。</div>' +
      '</div>' +
      '<div class="result-side">' +
        '<div class="hero">' +
          '<div class="k" id="chg-hero-k">' + (isProfit ? '毛收益（未扣手续费）' : '价格涨跌幅') + '</div>' +
          '<div class="v pos" id="chg-hero-v">+27.35%</div>' +
          '<div class="m" id="chg-hero-m">价差 +0.6700 · 方向：做多</div>' +
        '</div>' +
        '<div class="stat-grid">' +
          '<div class="stat"><div class="k">收益率（对保证金）</div><div class="v pos" id="chg-return">+136.73%</div></div>' +
          '<div class="stat"><div class="k">占用保证金</div><div class="v" id="chg-margin">490.00</div></div>' +
          '<div class="stat"><div class="k">仓位价值</div><div class="v" id="chg-value">2,450.00</div></div>' +
          '<div class="stat"><div class="k">预估强平价</div><div class="v" id="chg-liq">1.9600</div></div>' +
        '</div>' +
        '<div class="rows" id="chg-rows"></div>' +
        '<div class="note">结果为估算值，未计手续费、资金费率与滑点。</div>' +
      '</div>' +
    '</div>';
  return panelShell(s, body, '<button class="btn ghost" data-chg-copy>复制结果</button>');
}

function fmtNum(n, d = 2) {
  if (!isFinite(n)) return '—';
  return n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
}

function signed(n, d = 2) {
  return (n > 0 ? '+' : '') + fmtNum(n, d);
}

function changeDirection() {
  const b = document.querySelector('#chg-dir .seg button.active');
  return b && b.textContent === '做空' ? 'short' : 'long';
}

function changeCalc() {
  const openEl = document.getElementById('chg-open');
  const nowEl = document.getElementById('chg-now');
  const qtyEl = document.getElementById('chg-qty');
  const levEl = document.getElementById('chg-lev');
  if (!openEl || !nowEl) return null;

  const open = parseFloat(openEl.value) || 0;
  const now = parseFloat(nowEl.value) || 0;
  const qty = Math.max(1, parseFloat(qtyEl.value) || 1);
  const lev = Math.max(1, parseFloat(levEl.value) || 1);
  const dir = changeDirection();
  const sign = dir === 'short' ? -1 : 1;

  const diff = now - open;
  const pct = open ? (diff / open) * 100 : 0;
  const pnl = diff * qty * sign;
  const margin = (open * qty) / lev;
  const value = open * qty;
  const ret = margin ? (pnl / margin) * 100 : 0;
  const liq = dir === 'short' ? open * (1 + 1 / lev) : open * (1 - 1 / lev);
  const dirText = dir === 'short' ? '做空' : '做多';

  const heroK = document.getElementById('chg-hero-k');
  const heroV = document.getElementById('chg-hero-v');
  const heroM = document.getElementById('chg-hero-m');
  if (heroK) heroK.textContent = '价格涨跌幅';
  if (heroV) {
    heroV.textContent = signed(pct, 2) + '%';
    heroV.className = 'v ' + (pct >= 0 ? 'pos' : 'neg');
  }
  if (heroM) heroM.textContent = '价差 ' + signed(diff, 4) + ' · 方向：' + dirText + ' · ' + lev + 'x';

  const set = (id, text, cls) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = text;
    if (cls !== undefined) el.className = 'v ' + cls;
  };
  set('chg-return', signed(ret, 2) + '%', ret >= 0 ? 'pos' : 'neg');
  set('chg-margin', fmtNum(margin, 2));
  set('chg-value', fmtNum(value, 2));
  set('chg-liq', fmtNum(liq, 4));

  const rows = document.getElementById('chg-rows');
  if (rows) {
    rows.innerHTML =
      row('毛收益', signed(pnl, 2)) +
      row('每单位收益', signed(diff * sign, 4)) +
      row('数量 × 杠杆', fmtNum(qty, 2) + ' × ' + lev + 'x') +
      row('更新时间', new Date().toLocaleTimeString('zh-CN', { hour12: false }));
  }
  return { open, now, qty, lev, direction: dir, pnl, margin, value, pct, ret };
}

function changeCopy() {
  const v = changeCalc();
  if (!v) return;
  const lines = [
    '涨跌幅: ' + signed(v.pct, 2) + '%',
    '毛收益: ' + signed(v.pnl, 2),
    '占用保证金: ' + fmtNum(v.margin, 2),
    '收益率: ' + signed(v.ret, 2) + '%',
    '仓位价值: ' + fmtNum(v.value, 2)
  ];
  copyText(lines.join('\n'), '计算结果已复制');
}

function changeSave() {
  const v = changeCalc();
  if (!v) return;
  openHoldingModal({
    symbol: '',
    type: '数字货币',
    direction: v.direction,
    open: v.open,
    now: v.now,
    qty: v.qty,
    leverage: v.lev
  });
  toast('补充标的后保存到持仓');
}


function calcHolding(h) {
  const sign = h.direction === 'short' ? -1 : 1;
  const diff = (h.now || 0) - (h.open || 0);
  const pnl = diff * (h.qty || 0) * sign;
  const margin = ((h.open || 0) * (h.qty || 0)) / Math.max(1, h.leverage || 1);
  const value = (h.now || 0) * (h.qty || 0);
  const pct = margin ? (pnl / margin) * 100 : 0;
  return { pnl: pnl, margin: margin, value: value, pct: pct };
}

function holdingsSummary() {
  let pnl = 0, margin = 0, value = 0;
  HOLDINGS.forEach(h => {
    const c = calcHolding(h);
    pnl += c.pnl;
    margin += c.margin;
    value += c.value;
  });
  return { pnl: pnl, margin: margin, value: value, ret: margin ? (pnl / margin) * 100 : 0 };
}

function formatTs(ts) {
  if (!ts) return '—';
  const d = new Date(ts * 1000);
  return (d.getMonth() + 1).toString().padStart(2, '0') + '-' +
    d.getDate().toString().padStart(2, '0') + ' ' +
    d.getHours().toString().padStart(2, '0') + ':' +
    d.getMinutes().toString().padStart(2, '0');
}

function holdingRow(h) {
  const c = calcHolding(h);
  return '<tr data-hold data-id="' + escA(h.id) + '">' +
    '<td><span class="sym">' + esc(h.symbol) + '<small>' + esc(h.type || '数字货币') + '</small></span></td>' +
    '<td><span class="pill ' + (h.direction === 'short' ? 'short' : 'long') + '">' +
      (h.direction === 'short' ? '做空' : '做多') + '</span></td>' +
    '<td>' + fmtNum(h.open, 2) + '</td>' +
    '<td>' + fmtNum(h.now, 2) + '</td>' +
    '<td>' + fmtNum(h.qty, 2) + '</td>' +
    '<td>' + (h.leverage || 1) + 'x</td>' +
    '<td><span class="pnl ' + (c.pnl < 0 ? 'neg' : '') + '"><b>' + signed(c.pnl, 2) +
      '</b><span>' + signed(c.pct, 1) + '%</span></span></td>' +
    '<td>' + formatTs(h.updatedAt) + '</td>' +
    '<td><button class="icon-btn" data-hold-del title="删除记录">' + ICON.trash + '</button></td>' +
  '</tr>';
}

function holdingsPanel(s) {
  const sum = holdingsSummary();
  const rows = HOLDINGS.length
    ? HOLDINGS.map(holdingRow).join('')
    : '<tr><td colspan="9"><div class="hold-empty">还没有持仓，点击右上角「新增记录」添加，或在涨跌幅页计算后保存。</div></td></tr>';
  const body =
    '<div class="panel-body">' +
      '<div class="hold-summary">' +
        '<div class="hsum"><div class="k">持仓数量</div><div class="v" id="hold-count">' + HOLDINGS.length + '</div></div>' +
        '<div class="hsum"><div class="k">总盈亏</div><div class="v ' + (sum.pnl >= 0 ? 'pos' : 'neg') + '">' + signed(sum.pnl, 2) + '</div></div>' +
        '<div class="hsum"><div class="k">占用保证金</div><div class="v">' + fmtNum(sum.margin, 2) + '</div></div>' +
        '<div class="hsum"><div class="k">总收益率</div><div class="v ' + (sum.ret >= 0 ? 'pos' : 'neg') + '">' + signed(sum.ret, 2) + '%</div></div>' +
      '</div>' +
      '<div class="table-wrap"><table class="table">' +
        '<thead><tr><th>标的</th><th>方向</th><th>开仓价</th><th>现价</th><th>数量</th><th>杠杆</th><th>盈亏</th><th>更新时间</th><th></th></tr></thead>' +
        '<tbody id="hold-body">' + rows + '</tbody>' +
      '</table></div>' +
      '<div class="hold-empty">持仓保存在本地加密保险库，与台账共用同一份 vault.tbx。</div>' +
    '</div>' +
    '<div class="hold-foot">' +
      '<span>离线模式：按已保存价格估算 · 最近刷新 <b id="refresh-time">' +
        new Date().toLocaleTimeString('zh-CN', { hour12: false }) + '</b></span>' +
      '<span>打开页面时自动刷新</span>' +
    '</div>';
  const tools = '<button class="btn ghost" data-hold-refresh><span id="refresh-ico" style="display:inline-flex">' +
    ICON.refresh + '</span>刷新</button>' +
    '<button class="btn primary" data-add>新增记录</button>';
  return panelShell(s, body, tools);
}

function openHoldingModal(p) {
  p = p || {};
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  set('m-sym', p.symbol || '');
  const typeEl = document.getElementById('m-type');
  if (typeEl) typeEl.value = p.type || '数字货币';
  const dirEl = document.getElementById('m-dir');
  if (dirEl) dirEl.value = p.direction === 'short' ? '做空' : '做多';
  set('m-open', p.open !== undefined ? p.open : '');
  set('m-now', p.now !== undefined ? p.now : '');
  set('m-qty', p.qty !== undefined ? p.qty : '');
  set('m-lev', p.leverage !== undefined ? p.leverage : 5);
  set('m-note', p.note || '');
  $('#modal').classList.add('show');
  setTimeout(() => { const el = document.getElementById('m-sym'); if (el) el.focus(); }, 60);
}

async function saveHolding() {
  const symbol = ($('#m-sym').value || '').trim();
  if (!symbol) { toast('请填写标的名称'); return; }
  const h = {
    id: '',
    symbol: symbol,
    type: $('#m-type').value,
    direction: $('#m-dir').value === '做空' ? 'short' : 'long',
    open: parseFloat($('#m-open').value) || 0,
    now: parseFloat($('#m-now').value) || 0,
    qty: parseFloat($('#m-qty').value) || 0,
    leverage: parseFloat($('#m-lev').value) || 1,
    note: $('#m-note').value || ''
  };
  if (h.qty <= 0) { toast('数量必须大于 0'); return; }

  if (API) {
    try {
      await API.SaveHolding(h);
      await reloadLedgerData();
      closeModal();
      openFeature('change', 'holdings');
      toast('已保存到持仓');
    } catch (e) {
      toast('保存失败：' + e);
    }
    return;
  }
  h.id = 'demo-' + Date.now();
  HOLDINGS.unshift(h);
  closeModal();
  openFeature('change', 'holdings');
  toast('已保存到持仓（演示）');
}

async function deleteHolding(id) {
  if (!id) return;
  if (API) {
    try {
      await API.DeleteHolding(id);
      await reloadLedgerData();
    } catch (e) {
      toast('删除失败：' + e);
      return;
    }
  } else {
    HOLDINGS = HOLDINGS.filter(h => h.id !== id);
  }
  openFeature('change', 'holdings');
  toast('已删除持仓记录');
}

function holdingsRefresh() {
  const t = document.getElementById('refresh-time');
  if (t) t.textContent = new Date().toLocaleTimeString('zh-CN', { hour12: false });
  const ico = document.getElementById('refresh-ico');
  if (ico) {
    ico.style.transition = 'transform .6s ease';
    ico.style.transform = 'rotate(360deg)';
    setTimeout(() => { ico.style.transition = ''; ico.style.transform = ''; }, 620);
  }
  openFeature('change', 'holdings');
  toast('已按保存价格重新计算收益');
}


/* ---------- 进制 ---------- */
function radixPanel(s) {
  const body =
    '<div class="radix-pad">' +
      '<div class="radix-input">' +
        '<div class="field"><label>输入数值 <span class="hint">支持 0x / 0b / 0o 前缀</span></label>' +
          '<input class="input mono" id="radix-in" value="255"></div>' +
        '<div class="field"><label>输入进制</label>' +
          '<select class="input" id="radix-base">' +
            '<option value="10">十进制 (10)</option>' +
            '<option value="2">二进制 (2)</option>' +
            '<option value="8">八进制 (8)</option>' +
            '<option value="16">十六进制 (16)</option>' +
          '</select></div>' +
        '<button class="btn primary" data-radix-run>转换</button>' +
      '</div>' +
      '<div id="radix-rows" style="display:flex;flex-direction:column;gap:8px"></div>' +
      '<div class="note" id="radix-note">支持负数与 0x / 0b / 0o 前缀，按任意精度整数处理。</div>' +
    '</div>';
  return panelShell(s, body, '<button class="btn ghost" data-radix-clear>清空</button>');
}

function radixRow(label, value) {
  return '<div class="radix-row"><span class="base">' + label + '</span>' +
    '<span class="val">' + value + '</span>' +
    '<button class="mini-btn" data-copy-text="' + escA(value) + '">复制</button></div>';
}

function radixRun() {
  const input = document.getElementById('radix-in');
  const baseSel = document.getElementById('radix-base');
  const rows = document.getElementById('radix-rows');
  const note = document.getElementById('radix-note');
  if (!input || !baseSel || !rows) return;
  const raw = input.value.trim();
  if (!raw) {
    rows.innerHTML = '';
    if (note) note.textContent = '输入数值后实时转换。';
    return;
  }

  let sign = 1n;
  let s = raw;
  if (s[0] === '-') { sign = -1n; s = s.slice(1); }
  else if (s[0] === '+') { s = s.slice(1); }

  let base = Number(baseSel.value);
  const pf = /^0([box])/i.exec(s);
  if (pf) {
    base = { b: 2, o: 8, x: 16 }[pf[1].toLowerCase()];
    s = s.slice(2);
  }
  s = s.replace(/[\s_]/g, '');
  const re = { 2: /^[01]+$/, 8: /^[0-7]+$/, 10: /^\d+$/, 16: /^[0-9a-f]+$/i }[base];
  if (!s || !re.test(s)) {
    rows.innerHTML = '';
    if (note) note.textContent = '输入内容与所选进制不匹配。';
    return;
  }

  let value;
  if (base === 10) value = BigInt(s);
  else if (base === 2) value = BigInt('0b' + s);
  else if (base === 8) value = BigInt('0o' + s);
  else value = BigInt('0x' + s);
  value *= sign;

  const bin = value.toString(2);
  const oct = value.toString(8);
  const dec = value.toString(10);
  const hex = value.toString(16).toUpperCase();
  rows.innerHTML =
    radixRow('BIN', bin) +
    radixRow('OCT', oct) +
    radixRow('DEC', dec) +
    radixRow('HEX', hex);
  if (note) note.textContent = '按任意精度整数处理；负数保留符号位。';
}

/* ---------- 正则 ---------- */
function regexPanel(s) {
  const sample = 'team@toolbox.com\nhello@example.cn\nsupport@toolbox.com\nnot-an-email\nadmin@demo.com';
  const body =
    '<div class="regex-bar">' +
      '<span class="slash">/</span>' +
      '<input class="input mono" id="re-pattern" value="([\\w.]+)@([\\w]+)\\.(com|cn)">' +
      '<span class="slash">/</span>' +
      '<input class="input mono flags" id="re-flags" value="g">' +
      '<button class="btn primary" data-re-run>测试</button>' +
      '<span class="note" id="re-note" style="margin-left:auto"></span>' +
    '</div>' +
    '<div class="pipeline">' +
      '<div class="pane">' +
        '<div class="pane-head"><span class="pane-label">测试文本</span><span class="pane-meta" id="re-text-meta"></span>' +
          '<div class="pane-actions"><button class="mini-btn" data-re-sample>示例</button><button class="mini-btn" data-clear>清空</button></div>' +
        '</div>' +
        '<textarea class="editor" id="re-text" spellcheck="false">' + esc(sample) + '</textarea>' +
      '</div>' +
      '<div class="splitter"></div>' +
      '<div class="pane out">' +
        '<div class="pane-head"><span class="pane-label">匹配结果</span><span class="pane-meta" id="re-count"></span></div>' +
        '<div class="match-list" id="re-matches"></div>' +
      '</div>' +
    '</div>';
  return panelShell(s, body, '');
}

function runRegex() {
  const pat = document.getElementById('re-pattern');
  const flagsEl = document.getElementById('re-flags');
  const textEl = document.getElementById('re-text');
  const list = document.getElementById('re-matches');
  const note = document.getElementById('re-note');
  const count = document.getElementById('re-count');
  const meta = document.getElementById('re-text-meta');
  if (!pat || !textEl || !list) return;

  if (meta) meta.textContent = textEl.value.length + ' 字符';
  if (!pat.value) {
    list.innerHTML = '';
    if (count) count.textContent = '0 处';
    if (note) note.textContent = '';
    return;
  }

  let re;
  try {
    const flags = flagsEl.value.indexOf('g') > -1 ? flagsEl.value : flagsEl.value + 'g';
    re = new RegExp(pat.value, flags);
  } catch (e) {
    list.innerHTML = '<div class="note">正则错误：' + esc(e.message) + '</div>';
    if (count) count.textContent = '0 处';
    if (note) note.textContent = '表达式错误';
    return;
  }

  const src = textEl.value;
  const found = [];
  let m;
  let guard = 0;
  while ((m = re.exec(src)) && guard++ < 500) {
    const before = src.slice(0, m.index).split('\n');
    found.push({
      value: m[0],
      line: before.length,
      col: before[before.length - 1].length + 1,
      groups: m.slice(1)
    });
    if (m[0] === '') re.lastIndex++;
  }

  if (count) count.textContent = found.length + ' 处';
  if (note) note.textContent = found.length ? '匹配 ' + found.length + ' 处' : '没有匹配';
  if (!found.length) {
    list.innerHTML = '<div class="note">没有匹配到内容。</div>';
    return;
  }

  list.innerHTML = found.map(f =>
    '<div class="match">' +
      '<div class="match-top"><span class="mval">' + esc(f.value) + '</span>' +
        '<span class="pos">第 ' + f.line + ' 行 · 位置 ' + f.col + '</span></div>' +
      (f.groups.length ? '<div class="groups">' + f.groups.map((g, i) =>
        '<span>' + (i + 1) + ': ' + esc(g === undefined ? '（未匹配）' : g) + '</span>').join('') + '</div>' : '') +
    '</div>').join('');
}

function regexSample() {
  const pat = document.getElementById('re-pattern');
  const flagsEl = document.getElementById('re-flags');
  const textEl = document.getElementById('re-text');
  if (!pat || !textEl) return;
  pat.value = '([\\w.]+)@([\\w]+)\\.(com|cn)';
  if (flagsEl) flagsEl.value = 'g';
  textEl.value = 'team@toolbox.com\nhello@example.cn\nsupport@toolbox.com\nnot-an-email\nadmin@demo.com';
  runRegex();
}


/* ---------- UUID ---------- */
function uuidPanel(s) {
  const body =
    '<div class="form-wrap">' +
      '<div class="form-side">' +
        field('生成数量', '<input class="input mono" id="uuid-count" value="3">', '1 – 50') +
        field('版本', '<div id="uuid-version">' + segHTML({ options: ['v4 随机', 'v7 时间序'], active: 0 }) + '</div>') +
        field('格式', '<div id="uuid-format">' + segHTML({ options: ['小写', '大写', '无连字符'], active: 0 }) + '</div>') +
        field('前缀（可选）', '<input class="input mono" id="uuid-prefix" value="" placeholder="例如 usr_">') +
        '<div class="form-actions">' +
          '<button class="btn primary" data-uuid-run>生成</button>' +
          '<button class="btn ghost" data-uuid-copy>复制全部</button>' +
        '</div>' +
        '<div class="note">使用系统加密随机源生成；v7 带毫秒时间戳，便于排序。</div>' +
      '</div>' +
      '<div class="result-side" style="gap:8px">' +
        '<div class="uuid-list" id="uuid-list" style="padding:0"></div>' +
      '</div>' +
    '</div>';
  return panelShell(s, body, '');
}

let lastUuids = [];

function uuidv4() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  return uuidBytesToHex(b);
}

function uuidv7() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  const ts = BigInt(Date.now());
  b[0] = Number((ts >> 40n) & 0xffn);
  b[1] = Number((ts >> 32n) & 0xffn);
  b[2] = Number((ts >> 24n) & 0xffn);
  b[3] = Number((ts >> 16n) & 0xffn);
  b[4] = Number((ts >> 8n) & 0xffn);
  b[5] = Number(ts & 0xffn);
  b[6] = (b[6] & 0x0f) | 0x70;
  b[8] = (b[8] & 0x3f) | 0x80;
  return uuidBytesToHex(b);
}

function uuidBytesToHex(b) {
  let s = '';
  for (let i = 0; i < 16; i++) s += b[i].toString(16).padStart(2, '0');
  return s.slice(0, 8) + '-' + s.slice(8, 12) + '-' + s.slice(12, 16) + '-' + s.slice(16, 20) + '-' + s.slice(20);
}

function uuidRun() {
  const countEl = document.getElementById('uuid-count');
  const version = document.querySelector('#uuid-version .seg button.active');
  const format = document.querySelector('#uuid-format .seg button.active');
  const prefixEl = document.getElementById('uuid-prefix');
  const list = document.getElementById('uuid-list');
  if (!list) return;
  const count = Math.min(50, Math.max(1, parseInt(countEl.value, 10) || 1));
  const isV7 = version && version.textContent.indexOf('v7') > -1;
  const fmt = format ? format.textContent : '小写';
  const prefix = prefixEl ? prefixEl.value : '';
  lastUuids = [];
  const rows = [];
  for (let i = 0; i < count; i++) {
    let u = isV7 ? uuidv7() : uuidv4();
    if (fmt === '大写') u = u.toUpperCase();
    if (fmt === '无连字符') u = u.replace(/-/g, '');
    u = prefix + u;
    lastUuids.push(u);
    rows.push(
      '<div class="uuid-item"><span class="tag">' + (isV7 ? 'v7' : 'v4') + '</span>' + esc(u) +
      '<button class="mini-btn" data-copy-text="' + escA(u) + '">复制</button></div>'
    );
  }
  list.innerHTML = rows.join('');
}

function uuidCopyAll() {
  if (!lastUuids.length) uuidRun();
  copyText(lastUuids.join('\n'), '已复制 ' + lastUuids.length + ' 个 UUID');
}


/* ---------- 二维码 ---------- */
function qrPanel(s) {
  const body =
    '<div class="form-wrap">' +
      '<div class="form-side">' +
        field('内容', '<textarea class="input" id="qr-text" rows="3">https://toolbox.local</textarea>') +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
          field('尺寸', '<select class="input" id="qr-size">' +
            '<option value="240">240 × 240</option>' +
            '<option value="320">320 × 320</option>' +
            '<option value="480">480 × 480</option></select>') +
          field('容错级别', '<select class="input" id="qr-level">' +
            '<option value="L">L（7%）</option>' +
            '<option value="M" selected>M（15%）</option>' +
            '<option value="Q">Q（25%）</option>' +
            '<option value="H">H（30%）</option></select>') +
        '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
          field('前景色', '<input class="input" type="color" id="qr-fg" value="#1e2b3c" style="padding:4px 6px">') +
          field('背景色', '<input class="input" type="color" id="qr-bg" value="#ffffff" style="padding:4px 6px">') +
        '</div>' +
        '<div class="form-actions">' +
          '<button class="btn primary" data-qr-run>生成二维码</button>' +
          '<button class="btn ghost" data-qr-reset>重置</button>' +
        '</div>' +
        '<div class="note">由开源库 qrcode-generator（MIT）在本地生成，支持中文与长链接。</div>' +
      '</div>' +
      '<div class="result-side center">' +
        '<div class="qr-art" id="qr-art"></div>' +
        '<div class="qr-caption" id="qr-caption"></div>' +
        '<div class="qr-actions">' +
          '<button class="btn" data-qr-download>下载 PNG</button>' +
          '<button class="btn ghost" data-qr-copy>复制图片</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  return panelShell(s, body, '');
}

function qrRender() {
  const text = document.getElementById('qr-text');
  const art = document.getElementById('qr-art');
  const caption = document.getElementById('qr-caption');
  if (!text || !art) return;
  const content = text.value;
  if (!content.trim()) {
    art.innerHTML = '';
    if (caption) caption.textContent = '请输入需要生成二维码的内容';
    return;
  }
  if (typeof qrcode === 'undefined') {
    toast('二维码库未加载');
    return;
  }

  qrcode.stringToBytes = function (str) {
    return Array.from(new TextEncoder().encode(str));
  };

  const sizeEl = document.getElementById('qr-size');
  const levelEl = document.getElementById('qr-level');
  const fgEl = document.getElementById('qr-fg');
  const bgEl = document.getElementById('qr-bg');
  const size = parseInt(sizeEl ? sizeEl.value : '240', 10) || 240;
  const level = levelEl ? levelEl.value : 'M';

  try {
    const qr = qrcode(0, level);
    qr.addData(content);
    qr.make();
    const count = qr.getModuleCount();
    const quiet = 4;
    const scale = Math.max(1, Math.floor(size / (count + quiet * 2)));
    const px = scale * (count + quiet * 2);
    const canvas = document.createElement('canvas');
    canvas.width = px;
    canvas.height = px;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = bgEl ? bgEl.value : '#ffffff';
    ctx.fillRect(0, 0, px, px);
    ctx.fillStyle = fgEl ? fgEl.value : '#1e2b3c';
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.isDark(r, c)) ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
      }
    }
    art.innerHTML = '';
    art.appendChild(canvas);
    if (caption) caption.textContent = '预览 · ' + size + ' × ' + size + ' · 容错 ' + level;
  } catch (e) {
    art.innerHTML = '';
    if (caption) caption.textContent = '生成失败：' + e.message;
    toast('生成失败：' + e.message);
  }
}

function qrDownload() {
  const canvas = document.querySelector('#qr-art canvas');
  if (!canvas) { toast('请先生成二维码'); return; }
  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = 'qrcode.png';
  a.click();
}

function qrCopy() {
  const canvas = document.querySelector('#qr-art canvas');
  if (!canvas) { toast('请先生成二维码'); return; }
  if (!navigator.clipboard || !window.ClipboardItem) { toast('当前环境不支持复制图片'); return; }
  canvas.toBlob(async blob => {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      toast('二维码图片已复制');
    } catch (e) {
      toast('复制图片失败');
    }
  });
}

function qrReset() {
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  set('qr-text', 'https://toolbox.local');
  set('qr-size', '240');
  set('qr-level', 'M');
  set('qr-fg', '#1e2b3c');
  set('qr-bg', '#ffffff');
  qrRender();
}


/* ---------- 文本工作台 ---------- */
function textPanel(s) {
  textOp = 'none';
  const sample = 'ToolBox 工具箱\n\n支持 JSON、编码、时间戳\n支持 JSON、编码、时间戳\n  Hello World  \n';
  const body =
    '<div class="op-bar">' +
      '<span class="tool-label">大小写</span>' +
      '<div id="text-case">' + segHTML({ options: ['原样', '大写', '小写', '标题'], active: 0 }) + '</div>' +
      '<span class="spacer"></span>' +
      '<button class="btn" data-text-op="blank">去空行</button>' +
      '<button class="btn" data-text-op="uniq">去重</button>' +
      '<button class="btn" data-text-op="sort">排序</button>' +
      '<button class="btn" data-text-op="trim">去空格</button>' +
      '<button class="btn ghost" data-text-copy>复制</button>' +
      '<button class="btn ghost" data-text-clear>清空</button>' +
    '</div>' +
    pipelineHTML(Object.assign({}, s, {
      leftLabel: '输入文本', rightLabel: '处理结果',
      left: sample, right: sample
    }), {
      leftId: 'text-in', rightId: 'text-out',
      leftMetaId: 'text-in-meta', rightMetaId: 'text-out-meta'
    }) +
    '<div class="text-stats" id="text-stats"></div>';
  return panelShell(s, body, '');
}

let textOp = 'none';

function textRun() {
  const input = document.getElementById('text-in');
  const out = document.getElementById('text-out');
  const stats = document.getElementById('text-stats');
  if (!input || !out) return;

  let s = input.value;
  if (textOp === 'blank') s = s.split('\n').filter(l => l.trim() !== '').join('\n');
  else if (textOp === 'uniq') s = Array.from(new Set(s.split('\n'))).join('\n');
  else if (textOp === 'sort') s = s.split('\n').sort((a, b) => a.localeCompare(b, 'zh-CN')).join('\n');
  else if (textOp === 'trim') s = s.split('\n').map(l => l.trim()).join('\n');

  const caseBtn = document.querySelector('#text-case .seg button.active');
  const c = caseBtn ? caseBtn.textContent : '原样';
  if (c === '大写') s = s.toUpperCase();
  else if (c === '小写') s = s.toLowerCase();
  else if (c === '标题') s = s.replace(/(^|\s)([a-z])/g, (_, p, ch) => p + ch.toUpperCase());

  out.value = s;
  updatePaneMeta();

  if (stats) {
    const lines = s.split('\n');
    const nonEmpty = lines.filter(l => l.trim()).length;
    const words = s.trim() ? s.trim().split(/\s+/).length : 0;
    stats.innerHTML =
      '字符 <b>' + s.length + '</b>' +
      '<span>行数 <b>' + lines.length + '</b></span>' +
      '<span>非空行 <b>' + nonEmpty + '</b></span>' +
      '<span>词数 <b>' + words + '</b></span>' +
      '<span style="margin-left:auto">UTF-8</span>';
  }
}

function textClear() {
  const input = document.getElementById('text-in');
  const out = document.getElementById('text-out');
  if (input) input.value = '';
  if (out) out.value = '';
  textOp = 'none';
  $$('[data-text-op]').forEach(b => b.classList.remove('active'));
  updatePaneMeta();
  const stats = document.getElementById('text-stats');
  if (stats) stats.innerHTML = '字符 <b>0</b><span>行数 <b>1</b></span><span>非空行 <b>0</b></span><span>词数 <b>0</b></span><span style="margin-left:auto">UTF-8</span>';
}


/* ---------- 颜色转换 ---------- */
function colorPanel(s) {
  const body =
    '<div class="form-wrap">' +
      '<div class="form-side">' +
        field('HEX', '<input class="input mono" id="color-hex" value="#3F7FE8">') +
        '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px">' +
          field('R', '<input class="input mono" id="color-r" value="63">') +
          field('G', '<input class="input mono" id="color-g" value="127">') +
          field('B', '<input class="input mono" id="color-b" value="232">') +
        '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px">' +
          field('H', '<input class="input mono" id="color-h" value="215">') +
          field('S', '<input class="input mono" id="color-s" value="79%">') +
          field('L', '<input class="input mono" id="color-l" value="58%">') +
        '</div>' +
        '<div class="form-actions">' +
          '<button class="btn primary" data-color-apply>应用</button>' +
          '<button class="btn ghost" data-color-pick>从屏幕取色</button>' +
        '</div>' +
      '</div>' +
      '<div class="result-side">' +
        '<div class="swatch" id="color-preview" style="height:86px;background:#3f7fe8"></div>' +
        '<div class="color-hero"><div class="hex" id="color-hex-label">#3F7FE8</div>' +
          '<div class="note" id="color-meta"></div></div>' +
        '<div class="rows" id="color-rows"></div>' +
        '<div class="note">HEX、RGB、HSL 实时互转；取色调用系统 EyeDropper（不可用时改为手动输入）。</div>' +
      '</div>' +
    '</div>';
  return panelShell(s, body, '');
}

function hexToRgb(hex) {
  let h = String(hex).trim().replace(/^#/, '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
}

function rgbToHex(r, g, b) {
  const f = n => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return '#' + f(r) + f(g) + f(b);
}

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360 / 360;
  s = Math.max(0, Math.min(100, s)) / 100;
  l = Math.max(0, Math.min(100, l)) / 100;
  if (s === 0) {
    const v = Math.round(l * 255);
    return { r: v, g: v, b: v };
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue = t => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return {
    r: Math.round(hue(h + 1 / 3) * 255),
    g: Math.round(hue(h) * 255),
    b: Math.round(hue(h - 1 / 3) * 255)
  };
}

function colorSet(rgb, source) {
  const r = Math.max(0, Math.min(255, Math.round(rgb.r)));
  const g = Math.max(0, Math.min(255, Math.round(rgb.g)));
  const b = Math.max(0, Math.min(255, Math.round(rgb.b)));
  const hex = rgbToHex(r, g, b);
  const hsl = rgbToHsl(r, g, b);

  if (source !== 'hex') {
    const el = document.getElementById('color-hex');
    if (el) el.value = hex.toUpperCase();
  }
  if (source !== 'rgb') {
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
    set('color-r', r); set('color-g', g); set('color-b', b);
  }
  if (source !== 'hsl') {
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
    set('color-h', hsl.h); set('color-s', hsl.s + '%'); set('color-l', hsl.l + '%');
  }

  const preview = document.getElementById('color-preview');
  if (preview) preview.style.background = hex;
  const label = document.getElementById('color-hex-label');
  if (label) label.textContent = hex.toUpperCase();
  const meta = document.getElementById('color-meta');
  if (meta) meta.textContent = 'rgb(' + r + ', ' + g + ', ' + b + ') · hsl(' + hsl.h + ', ' + hsl.s + '%, ' + hsl.l + '%)';

  const rows = document.getElementById('color-rows');
  if (rows) {
    rows.innerHTML =
      row('HEX', hex.toUpperCase()) +
      row('RGB', 'rgb(' + r + ', ' + g + ', ' + b + ')') +
      row('HSL', 'hsl(' + hsl.h + ', ' + hsl.s + '%, ' + hsl.l + '%)');
  }
}

function colorFromHex() {
  const el = document.getElementById('color-hex');
  if (!el) return;
  const rgb = hexToRgb(el.value);
  if (rgb) colorSet(rgb, 'hex');
}

function colorFromRgb() {
  const get = id => parseFloat((document.getElementById(id) || {}).value) || 0;
  colorSet({ r: get('color-r'), g: get('color-g'), b: get('color-b') }, 'rgb');
}

function colorFromHsl() {
  const get = id => parseFloat(String((document.getElementById(id) || {}).value).replace('%', '')) || 0;
  const rgb = hslToRgb(get('color-h'), get('color-s'), get('color-l'));
  colorSet(rgb, 'hsl');
}

async function colorPick() {
  if (!window.EyeDropper) {
    toast('当前环境不支持屏幕取色');
    return;
  }
  try {
    const result = await new EyeDropper().open();
    const el = document.getElementById('color-hex');
    if (el) el.value = result.sRGBHex;
    colorFromHex();
    toast('已取色 ' + result.sRGBHex);
  } catch (e) {
    /* 用户取消 */
  }
}


/* ---------- 密码生成 ---------- */
let generatedPasswords = [];

function passPanel(s) {
  const toggle = (key, label) =>
    '<button type="button" class="toggle on" data-charset="' + key + '"><i></i>' + label + '</button>';
  const body =
    '<div class="form-wrap">' +
      '<div class="form-side">' +
        field('长度', '<input class="input mono" id="pw-len" value="20">', '8 – 64 位') +
        field('字符集', '<div class="check-row" id="pw-sets">' +
          toggle('upper', '大写字母') + toggle('lower', '小写字母') +
          toggle('digit', '数字') + toggle('symbol', '符号') + '</div>') +
        field('排除', '<div class="check-row" id="pw-exclude">' +
          '<button type="button" class="toggle on" data-pw-exclude><i></i>易混淆字符（0/O/l/1）</button></div>') +
        field('生成数量', '<div id="pw-count">' + segHTML({ options: ['1', '3', '5'], active: 1 }) + '</div>') +
        '<div class="form-actions">' +
          '<button class="btn primary" data-pw-run>重新生成</button>' +
          '<button class="btn ghost" data-pw-copy>复制全部</button>' +
        '</div>' +
        '<div class="note">密码只在本地生成，不会上传或保存；建议配合台账加密保存。</div>' +
      '</div>' +
      '<div class="result-side">' +
        '<div id="pw-list" style="display:flex;flex-direction:column;gap:8px"></div>' +
        '<div class="note" id="pw-strength"></div>' +
        '<div class="meter"><i id="pw-meter" style="width:0%"></i></div>' +
      '</div>' +
    '</div>';
  return panelShell(s, body, '');
}

function cryptoRandInt(max) {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] % max;
}

function shuffleSecure(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = cryptoRandInt(i + 1);
    const t = arr[i];
    arr[i] = arr[j];
    arr[j] = t;
  }
  return arr;
}

function pwGenerate() {
  const lenEl = document.getElementById('pw-len');
  const list = document.getElementById('pw-list');
  if (!lenEl || !list) return;

  const len = Math.min(64, Math.max(8, parseInt(lenEl.value, 10) || 20));
  const excludeOn = document.querySelector('[data-pw-exclude]') && document.querySelector('[data-pw-exclude]').classList.contains('on');
  const exclude = excludeOn ? '0O1lI' : '';
  const sets = {
    upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    lower: 'abcdefghijklmnopqrstuvwxyz',
    digit: '0123456789',
    symbol: '!@#$%^&*()-_=+[]{};:,.?/'
  };

  const selected = Array.from(document.querySelectorAll('#pw-sets [data-charset]'))
    .filter(b => b.classList.contains('on'))
    .map(b => b.dataset.charset);
  if (!selected.length) selected.push('lower');

  const pools = selected.map(k => sets[k].split('').filter(ch => exclude.indexOf(ch) === -1));
  const poolAll = pools.reduce((a, p) => a.concat(p), []);
  if (!poolAll.length) { list.innerHTML = ''; return; }

  const countBtn = document.querySelector('#pw-count .seg button.active');
  const count = countBtn ? parseInt(countBtn.textContent, 10) || 1 : 3;

  const rows = [];
  generatedPasswords = [];
  for (let n = 0; n < count; n++) {
    const chars = pools.map(p => p[cryptoRandInt(p.length)]);
    while (chars.length < len) chars.push(poolAll[cryptoRandInt(poolAll.length)]);
    shuffleSecure(chars);
    const pw = chars.slice(0, len).join('');
    generatedPasswords.push(pw);
    rows.push(
      '<div class="pass-row"><span class="pw">' + esc(pw) + '</span>' +
        '<button class="mini-btn" data-copy-text="' + escA(pw) + '">复制</button>' +
        '<button class="mini-btn" data-sync-pw="' + n + '">同步</button></div>'
    );
  }
  list.innerHTML = rows.join('');

  const bits = Math.round(len * Math.log2(poolAll.length || 2));
  let label = '弱';
  if (bits >= 50) label = '中';
  if (bits >= 80) label = '强';
  if (bits >= 110) label = '极强';
  const strength = document.getElementById('pw-strength');
  if (strength) strength.textContent = '强度：' + label + ' · ' + len + ' 位 · ' + selected.length + ' 类字符 · 约 ' + bits + ' bit 熵';
  const meter = document.getElementById('pw-meter');
  if (meter) meter.style.width = Math.min(100, Math.round(bits / 1.2)) + '%';
}

function pwCopyAll() {
  if (!generatedPasswords.length) pwGenerate();
  copyText(generatedPasswords.join('\n'), '已复制 ' + generatedPasswords.length + ' 条密码');
}


/* ---------- URL 解析 ---------- */
function urlPanel(s) {
  const sample = 'https://toolbox.local:8443/tools/json?mode=format&indent=2&lang=zh#result';
  const body =
    '<div class="url-bar">' +
      '<div class="field"><label>URL</label>' +
        '<input class="input mono" id="url-in" value="' + escA(sample) + '">' +
      '</div>' +
      '<button class="btn primary" data-url-run>解析</button>' +
    '</div>' +
    '<div class="url-parts" id="url-parts"></div>' +
    '<div style="display:flex;align-items:center;gap:6px;padding:0 14px 6px">' +
      '<span class="tool-label">查询参数</span><span class="note" id="url-count"></span>' +
      '<button class="mini-btn" style="margin-left:auto" data-url-copy>复制参数</button>' +
    '</div>' +
    '<div class="url-params" id="url-params"></div>' +
    '<div class="hint-bar" id="url-hint"></div>';
  return panelShell(s, body, '');
}

function urlPart(k, v) {
  return '<div class="url-part"><span class="k">' + k + '</span>' +
    '<span class="v">' + esc(v) + '</span>' +
    '<button class="mini-btn" data-copy-text="' + escA(v) + '">复制</button></div>';
}

function runUrl() {
  const input = document.getElementById('url-in');
  const parts = document.getElementById('url-parts');
  const paramsEl = document.getElementById('url-params');
  const count = document.getElementById('url-count');
  const hint = document.getElementById('url-hint');
  if (!input || !parts) return;

  let u;
  try {
    u = new URL(input.value.trim());
  } catch (e) {
    parts.innerHTML = '';
    if (paramsEl) paramsEl.innerHTML = '';
    if (count) count.textContent = '';
    if (hint) hint.textContent = 'URL 格式不正确，请检查协议与主机名。';
    return;
  }

  parts.innerHTML =
    urlPart('协议', u.protocol.replace(':', '')) +
    urlPart('主机', u.hostname) +
    urlPart('端口', u.port || '默认') +
    urlPart('路径', u.pathname || '/') +
    urlPart('锚点', u.hash || '—') +
    urlPart('查询', u.search || '—');

  const entries = Array.from(u.searchParams.entries());
  if (count) count.textContent = entries.length + ' 个';
  if (paramsEl) {
    paramsEl.innerHTML = entries.length
      ? entries.map(([k, v]) =>
          '<button class="param" data-copy-text="' + escA(k + '=' + v) + '">' +
            esc(k) + ' <b>' + esc(v) + '</b></button>').join('')
      : '<span class="note">没有查询参数</span>';
  }
  if (hint) hint.textContent = entries.length ? '参数值已自动解码，点击可复制单个参数。' : '这个 URL 没有查询参数。';
}

function urlCopyParams() {
  const input = document.getElementById('url-in');
  if (!input) return;
  try {
    const u = new URL(input.value.trim());
    const entries = Array.from(u.searchParams.entries());
    if (!entries.length) { toast('没有查询参数'); return; }
    copyText(entries.map(([k, v]) => k + '=' + v).join('\n'), '参数已复制');
  } catch (e) {
    toast('URL 格式不正确');
  }
}


/* ---------- 台账 ---------- */
function inferFieldType(name) {
  const n = String(name || '');
  if (n.indexOf('密码') > -1) return 'password';
  if (n.indexOf('图片') > -1 || n.indexOf('截图') > -1 || n.indexOf('附件') > -1) return 'image';
  if (n.indexOf('日期') > -1 || n.indexOf('时间') > -1) return 'date';
  if (n.indexOf('金额') > -1 || n.indexOf('价格') > -1 || n.indexOf('数量') > -1 || n.indexOf('余额') > -1) return 'number';
  if (n.indexOf('备注') > -1 || n.indexOf('说明') > -1 || n.indexOf('策略') > -1 || n.indexOf('内容') > -1) return 'multiline';
  return 'text';
}

function normalizeFields(fields) {
  return (fields || []).map(f => {
    if (Array.isArray(f)) {
      return [f[0] || '', f[1] || '', f[2] || '', f[3] || inferFieldType(f[0])];
    }
    return [f.label || '', f.value || '', f.class || '', f.type || inferFieldType(f.label)];
  });
}

async function loadThumbs(root) {
  if (!API || !root) return;
  for (const el of $$('[data-img]', root)) {
    try {
      const url = await API.GetImage(el.dataset.img);
      el.innerHTML = '<img alt="" src="' + url + '">';
    } catch (e) {
      el.innerHTML = ICON.image;
    }
  }
}

function afterRender() {
  const slot = document.getElementById('panel-slot');
  if (slot) loadThumbs(slot);
  if (document.getElementById('json-in')) {
    jsonSetStatus(jsonParseInput());
    updatePaneMeta();
  }
  if (document.getElementById('codec-in')) {
    updatePaneMeta();
    runCodec(true);
  }
  if (document.getElementById('ts-value')) {
    tsRefresh('stamp');
  }
  if (document.getElementById('radix-in')) radixRun();
  if (document.getElementById('re-pattern')) runRegex();
  if (document.getElementById('uuid-list')) uuidRun();
  if (document.getElementById('text-in')) textRun();
  if (document.getElementById('color-hex')) colorFromHex();
  if (document.getElementById('url-in')) runUrl();
  if (document.getElementById('pw-len')) pwGenerate();
  if (document.getElementById('hash-in')) runHash();
  if (document.getElementById('crypto-in')) cryptoLabels();
  if (document.getElementById('rsa-in')) cryptoLabels();
  if (document.getElementById('chg-open')) changeCalc();
  if (document.getElementById('qr-text')) qrRender();
}

function ledgerCard(r) {
  const fields = normalizeFields(r.fields);
  const images = r.images || [];
  const search = (r.title + ' ' + r.note + ' ' + r.group + ' ' +
    fields.filter(f => f[3] !== 'password').map(f => f[1]).join(' ')).toLowerCase();
  const thumbs = images.length
    ? '<div class="lc-imgs">' + images.map(id => '<div class="lc-thumb" data-img="' + escA(id) + '"></div>').join('') + '</div>'
    : (r.imgs ? '<div class="lc-imgs">' +
      Array.from({ length: r.imgs }).map(() => '<div class="lc-thumb">' + ICON.image + '</div>').join('') +
      '</div>' : '');
  return '<article class="ledger-card" data-id="' + (r.id || '') + '" data-lg="' + escA(r.group) + '" data-search="' + escA(search) + '">' +
    '<div class="lc-top"><span class="lc-tag">' + esc(r.group) + '</span><span class="lc-time">' + esc(r.time || '') + '</span></div>' +
    '<h4>' + esc(r.title) + '</h4>' +
    '<div class="lc-fields">' + fields.map(f => {
      const masked = f[3] === 'password' || String(f[0]).indexOf('密码') > -1;
      const val = masked ? (f[1] ? '••••••' : '—') : f[1];
      return '<span>' + esc(f[0]) + '<b class="' + (f[2] || '') + '">' + esc(val) + '</b></span>';
    }).join('') + '</div>' +
    '<p class="lc-note">' + esc(r.note) + '</p>' +
    thumbs +
    '<div class="lc-foot">' +
      '<button class="mini-btn" data-lg-edit>编辑</button>' +
      '<button class="mini-btn" data-lg-del>删除</button>' +
    '</div>' +
  '</article>';
}

function ledgerPanel(s) {
  const tabs = ['全部'].concat(LEDGER_GROUPS.map(g => g.name));
  const grid = LEDGER_RECORDS.length
    ? LEDGER_RECORDS.map(ledgerCard).join('')
    : '<div class="ledger-empty">还没有记录，点击右上角「新增记录」开始。</div>';
  const body =
    '<div class="ledger-bar">' +
      '<div class="chips">' + tabs.map((g, i) =>
        '<button class="chip-tab' + (i === 0 ? ' active' : '') + '" data-lg-group="' + g + '">' + g + '</button>').join('') +
      '</div>' +
      '<label class="ledger-search">' + ICON.search +
        '<input id="ledger-search" placeholder="搜索记录…" autocomplete="off"></label>' +
    '</div>' +
    '<div class="ledger-grid" id="ledger-grid">' + grid + '</div>';
  return panelShell(s, body,
    '<button class="btn ghost" data-toast="暂未启用：从文件导入">导入</button>' +
    '<button class="btn primary" data-lg-add>新增记录</button>');
}

function filterLedger() {
  const active = $('[data-lg-group].active');
  const group = active ? active.dataset.lgGroup : '全部';
  const input = document.getElementById('ledger-search');
  const q = input ? input.value.trim().toLowerCase() : '';
  $$('#ledger-grid .ledger-card').forEach(c => {
    const okGroup = group === '全部' || c.dataset.lg === group;
    const okText = !q || c.dataset.search.indexOf(q) > -1;
    c.style.display = okGroup && okText ? '' : 'none';
  });
}

function groupTypeLabel(t) {
  return { text: '文本', password: '密码', number: '数字', date: '日期', multiline: '多行', image: '图片' }[t] || '文本';
}

function ledgerGroupsPanel(s) {
  const rows = LEDGER_GROUPS.map(g => {
    const fields = (g.fields || []).map(f => {
      const name = Array.isArray(f) ? f[0] : f.name;
      const type = Array.isArray(f) ? f[1] : f.type;
      return '<span title="类型：' + groupTypeLabel(type) + '">' + esc(name) +
        (type && type !== 'text' ? ' <i>' + groupTypeLabel(type) + '</i>' : '') + '</span>';
    }).join('');
    return '<tr data-gid="' + escA(g.id || g.name) + '" data-gname="' + escA(g.name) + '">' +
      '<td><span class="sym">' + esc(g.name) + '</span></td>' +
      '<td><span class="field-tags">' + (fields || '<span class="note">无字段</span>') + '</span></td>' +
      '<td>' + (g.count || 0) + ' 条</td>' +
      '<td><button class="mini-btn" data-group-edit>编辑</button>' +
        '<button class="mini-btn" data-group-del>删除</button></td>' +
    '</tr>';
  }).join('');
  const body =
    '<div class="table-wrap group-table"><table class="table">' +
      '<thead><tr><th>分组名称</th><th>字段定义</th><th>记录数</th><th></th></tr></thead>' +
      '<tbody>' + (rows || '<tr><td colspan="4"><div class="hold-empty">还没有分组，点击右上角「新增分组」创建。</div></td></tr>') + '</tbody>' +
    '</table></div>' +
    '<div class="hold-foot"><span>字段类型支持：文本 / 密码 / 数字 / 日期 / 多行文本</span>' +
      '<span>图片统一使用记录下方的附件区</span></div>';
  return panelShell(s, body, '<button class="btn primary" data-group-add>新增分组</button>');
}

let groupEditingId = null;

function groupFieldRow(f) {
  const name = f ? (f.name || f[0] || '') : '';
  const type = f ? (f.type || f[1] || 'text') : 'text';
  const options = ['text', 'password', 'number', 'date', 'multiline']
    .map(t => '<option value="' + t + '"' + (t === type ? ' selected' : '') + '>' + groupTypeLabel(t) + '</option>')
    .join('');
  return '<div class="g-field" data-g-field>' +
    '<input class="input" data-g-name placeholder="字段名，例如 密码" value="' + escA(name) + '">' +
    '<select class="input" data-g-type>' + options + '</select>' +
    '<button class="icon-btn" data-g-del title="删除字段">' + ICON.trash + '</button>' +
  '</div>';
}

function openGroupModal(g) {
  groupEditingId = g ? (g.id || g.name) : null;
  const title = document.getElementById('g-title');
  if (title) title.textContent = g ? '编辑分组' : '新增分组';
  const name = document.getElementById('g-name');
  if (name) name.value = g ? g.name : '';
  const box = document.getElementById('g-fields');
  if (box) {
    const fields = g && g.fields && g.fields.length ? g.fields : [{ name: '', type: 'text' }];
    box.innerHTML = fields.map(groupFieldRow).join('');
  }
  const modal = document.getElementById('gmodal');
  if (modal) modal.classList.add('show');
  setTimeout(() => { const el = document.getElementById('g-name'); if (el) el.focus(); }, 60);
}

function closeGroupModal() {
  const modal = document.getElementById('gmodal');
  if (modal) modal.classList.remove('show');
  groupEditingId = null;
}

function addGroupField() {
  const box = document.getElementById('g-fields');
  if (!box) return;
  box.insertAdjacentHTML('beforeend', groupFieldRow(null));
  const rows = box.querySelectorAll('[data-g-field]');
  const last = rows[rows.length - 1];
  if (last) {
    const inp = last.querySelector('[data-g-name]');
    if (inp) inp.focus();
  }
}

async function saveGroup() {
  const nameEl = document.getElementById('g-name');
  const name = (nameEl ? nameEl.value : '').trim();
  if (!name) { toast('请填写分组名称'); return; }
  const fields = $$('#g-fields [data-g-field]').map(row => ({
    name: (row.querySelector('[data-g-name]').value || '').trim(),
    type: row.querySelector('[data-g-type]').value
  })).filter(f => f.name);

  const g = { id: groupEditingId || '', name: name, fields: fields };

  if (API) {
    try {
      await API.SaveGroup(g);
      await reloadLedgerData();
      closeGroupModal();
      openFeature('ledger', 'groups');
      toast('分组已保存');
    } catch (e) {
      toast('保存失败：' + e);
    }
    return;
  }

  if (groupEditingId) {
    const i = LEDGER_GROUPS.findIndex(x => (x.id || x.name) === groupEditingId);
    if (i >= 0) LEDGER_GROUPS[i] = Object.assign({}, LEDGER_GROUPS[i], g, { id: groupEditingId });
  } else {
    g.id = 'demo-' + Date.now();
    LEDGER_GROUPS.push(g);
  }
  closeGroupModal();
  openFeature('ledger', 'groups');
  toast('分组已保存（演示）');
}

async function deleteGroupById(id, name) {
  if (!id) return;
  if (API) {
    try {
      await API.DeleteGroup(id);
      await reloadLedgerData();
    } catch (e) {
      toast('删除失败：' + e);
      return;
    }
  } else {
    LEDGER_GROUPS = LEDGER_GROUPS.filter(x => (x.id || x.name) !== id);
  }
  openFeature('ledger', 'groups');
  toast('分组已删除');
}

function ledgerAssetsPanel(s) {
  const sum = holdingsSummary();
  const rows = HOLDINGS.map(h => {
    const c = calcHolding(h);
    const share = sum.value ? (c.value / sum.value) * 100 : 0;
    return '<tr>' +
      '<td><span class="lc-tag">持仓</span></td>' +
      '<td><span class="sym">' + esc(h.symbol) + '<small>' + esc(h.type || '数字货币') + '</small></span></td>' +
      '<td>' + (h.direction === 'short' ? '做空' : '做多') + '</td>' +
      '<td>' + fmtNum(h.qty, 2) + '</td>' +
      '<td>' + fmtNum(h.open, 2) + '</td>' +
      '<td>' + fmtNum(h.now, 2) + '</td>' +
      '<td><span class="pnl ' + (c.pnl < 0 ? 'neg' : '') + '"><b>' + signed(c.pnl, 2) +
        '</b><span>' + signed(c.pct, 1) + '%</span></span></td>' +
      '<td>' + fmtNum(share, 1) + '%</td>' +
    '</tr>';
  }).join('');
  const body =
    '<div class="hold-summary">' +
      '<div class="hsum"><div class="k">总估值</div><div class="v">' + fmtNum(sum.value, 2) + '</div></div>' +
      '<div class="hsum"><div class="k">持仓数量</div><div class="v">' + HOLDINGS.length + '</div></div>' +
      '<div class="hsum"><div class="k">占用保证金</div><div class="v">' + fmtNum(sum.margin, 2) + '</div></div>' +
      '<div class="hsum"><div class="k">合计盈亏</div><div class="v ' + (sum.pnl >= 0 ? 'pos' : 'neg') + '">' + signed(sum.pnl, 2) + '</div></div>' +
    '</div>' +
    '<div class="table-wrap"><table class="table">' +
      '<thead><tr><th>来源</th><th>名称</th><th>方向</th><th>持仓</th><th>成本</th><th>现价</th><th>盈亏</th><th>占比</th></tr></thead>' +
      '<tbody>' + (rows || '<tr><td colspan="8"><div class="hold-empty">暂无持仓，去「涨跌幅计算 → 持仓记录」添加。</div></td></tr>') + '</tbody>' +
    '</table></div>' +
    '<div class="hold-foot"><span>数据来自「涨跌幅 · 持仓记录」，与台账共用本地加密保险库</span><span>离线估算</span></div>';
  return panelShell(s, body,
    '<button class="btn" data-goto="change/holdings">打开涨跌幅持仓</button>' +
    '<button class="btn primary" data-toast="离线版本按已保存价格估算，不联网拉取行情">同步行情</button>');
}
/* ---------- 文件转换 ---------- */
function filePanel(s) {
  const cls = ext => ext === 'pdf' ? 'pdf' : (ext === 'docx' || ext === 'doc') ? 'doc' : ext === 'md' ? 'md' : 'img';
  const items = demoQueue(s.ext, s.names);

  const list = items.map(f => {
    const outName = f.name.replace('.' + s.ext, '.' + s.outExt);
    const status = f.st === 'done' ? '<span class="st done">已完成</span>'
      : f.st === 'run' ? '<span class="st run">转换中 ' + f.pct + '%</span>'
      : '<span class="st wait">等待中</span>';
    const action = f.st === 'done'
      ? '<button class="mini-btn" data-toast="暂未启用：下载 ' + escA(outName) + '">下载</button>'
      : f.st === 'run'
        ? '<button class="mini-btn" data-toast="暂未启用：取消转换">取消</button>'
        : '<button class="mini-btn" data-toast="暂未启用：从队列移除">移除</button>';
    return '<div class="file-item">' +
      '<div class="file-top">' +
        '<span class="file-ext ' + cls(s.ext) + '">' + s.ext.toUpperCase() + '</span>' +
        '<div class="file-meta">' +
          '<div class="file-name">' + f.name + '</div>' +
          '<div class="file-size">' + f.size + (f.st === 'done' ? ' · 已输出 .' + s.outExt : '') + '</div>' +
        '</div>' +
        status +
        '<div class="file-actions">' + action + '</div>' +
      '</div>' +
      (f.st === 'run' ? '<div class="progress"><i style="width:' + f.pct + '%"></i></div>' : '') +
    '</div>';
  }).join('');

  const opts = s.opts.map(o => field(o.label, selectHTML(o.options, o.active))).join('');
  const toggles = s.toggles.map(t => toggleHTML({ label: t, on: true })).join('');

  const body =
    '<div class="form-wrap">' +
      '<div class="form-side">' +
        '<div class="dropzone" data-drop data-toast="暂未启用：打开文件选择器">' +
          '<div class="dz-ico">' + ICON.upload + '</div>' +
          '<b>拖拽文件到这里</b>' +
          '<span>或点击选择文件 · 支持 .' + s.ext + '</span>' +
          '<em>单文件最大 50 MB · 本地处理</em>' +
        '</div>' +
        opts +
        '<div class="check-row">' + toggles + '</div>' +
        '<div class="form-actions">' +
          '<button class="btn primary" data-toast="暂未启用：开始转换">开始转换</button>' +
          '<button class="btn ghost" data-toast="暂未启用：已加入转换队列">加入队列</button>' +
        '</div>' +
        '<div class="note">' + (s.note || '转换在本地完成，当前版本不会真正读取或写入文件。') + '</div>' +
      '</div>' +
      '<div class="result-side" style="padding:14px;gap:8px">' +
        '<div class="file-head"><span>任务列表</span><span class="count">' + items.length + '</span>' +
          '<span style="margin-left:auto;font-size:10.4px">示例数据</span></div>' +
        '<div class="file-list">' + list + '</div>' +
      '</div>' +
    '</div>';

  const tools = '<button class="btn ghost" data-toast="暂未启用：清空任务队列">清空</button>' +
    '<button class="btn primary" data-toast="暂未启用：批量转换">批量转换</button>';
  return panelShell(s, body, tools);
}

/* ---------- 哈希 ---------- */
function hashPanel(s) {
  const body =
    '<div class="form-wrap">' +
      '<div class="form-side">' +
        field('输入文本', '<textarea class="input" id="hash-in" rows="7">ToolBox</textarea>') +
        '<div class="form-actions">' +
          '<button class="btn primary" data-hash-run>计算哈希</button>' +
          '<button class="btn ghost" data-hash-clear>清空</button>' +
        '</div>' +
        '<div class="note">MD5 为 128 位摘要，SHA-1 / SHA-256 由系统 WebCrypto 计算；哈希不可逆。</div>' +
      '</div>' +
      '<div class="result-side">' +
        '<div class="rows" id="hash-rows"></div>' +
        '<div class="note">用于完整性校验或密码加盐存储；不要单独使用 MD5 保存密码。</div>' +
      '</div>' +
    '</div>';
  return panelShell(s, body, '');
}

function bufToHex(buf) {
  return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
}

async function shaDigest(algo, text) {
  if (!crypto.subtle) throw new Error('当前环境不支持 WebCrypto');
  const data = new TextEncoder().encode(text);
  const buf = await crypto.subtle.digest(algo, data);
  return bufToHex(buf);
}

async function runHash() {
  const input = document.getElementById('hash-in');
  const rows = document.getElementById('hash-rows');
  if (!input || !rows) return;
  const text = input.value;
  try {
    const results = await Promise.all([shaDigest('SHA-1', text), shaDigest('SHA-256', text)]);
    rows.innerHTML = row('MD5', md5(text)) + row('SHA-1', results[0]) + row('SHA-256', results[1]);
  } catch (e) {
    rows.innerHTML = '<div class="note">计算失败：' + esc(e.message) + '</div>';
  }
}


function cryptoPanel(s) {
  if (s.id === 'rsa') return rsaPanel(s);
  const isDES = s.id === 'des';
  const keyDefault = isDES ? '0123456789abcdef01234567' : '0123456789abcdef';
  const ivDefault = isDES ? 'abcdef98' : 'abcdef9876543210';
  const modeOpts = isDES ? ['CBC'] : ['CBC', 'GCM', 'CTR'];
  const view = Object.assign({}, s, { leftLabel: '明文', rightLabel: '密文', left: s.left || '', right: '' });
  const settings =
    '<div class="settings" style="align-items:flex-end">' +
      '<div class="setting wide"><label>密钥 Key</label><input class="input mono" id="crypto-key" value="' + escA(keyDefault) + '"></div>' +
      '<div class="setting"><label>初始向量 IV</label><input class="input mono" id="crypto-iv" value="' + escA(ivDefault) + '"></div>' +
      (isDES ? '<div class="setting"><label>算法</label><select class="input" id="crypto-alg"><option>3DES</option><option>DES</option></select></div>' : '') +
      '<div class="setting"><label>模式</label><select class="input" id="crypto-mode">' +
        modeOpts.map(m => '<option>' + m + '</option>').join('') + '</select></div>' +
      '<div class="setting"><label>输出</label><select class="input" id="crypto-outfmt"><option>Base64</option><option>Hex</option></select></div>' +
    '</div>';
  const body = settings +
    '<div class="op-bar">' +
      '<span class="tool-label">操作</span>' +
      '<div id="crypto-op">' + segHTML({ options: ['加密', '解密'], active: 0 }) + '</div>' +
      '<button class="btn primary" data-crypto-run>执行</button>' +
      '<button class="btn ghost" data-crypto-copy>复制结果</button>' +
      '<span class="spacer"></span>' +
      '<span class="note">' + (isDES ? 'DES / 3DES 由 crypto-js（MIT）实现' : 'AES 由系统 WebCrypto 实现，密钥经 SHA-256 派生') + '</span>' +
    '</div>' +
    pipelineHTML(view, {
      leftId: 'crypto-in', rightId: 'crypto-out',
      leftLabelId: 'crypto-left-label', rightLabelId: 'crypto-right-label',
      leftMetaId: 'crypto-left-meta', rightMetaId: 'crypto-right-meta'
    }) +
    '<div class="hint-bar" id="crypto-hint">' +
      (isDES ? 'CBC 模式，PKCS7 填充；IV 不足自动补零。' : 'CBC / GCM / CTR；加密结果包含 IV，解密时自动读取。') +
    '</div>';
  return panelShell(s, body, '');
}

function cryptoLabels() {
  const op = document.querySelector('#crypto-op .seg button.active') || document.querySelector('#rsa-op .seg button.active');
  const decrypt = op && op.textContent.indexOf('解密') > -1;
  const left = document.getElementById('crypto-left-label') || document.getElementById('rsa-left-label');
  const right = document.getElementById('crypto-right-label') || document.getElementById('rsa-right-label');
  if (left) left.textContent = decrypt ? '密文' : '明文';
  if (right) right.textContent = decrypt ? '明文' : '密文';
}

function padTo(bytes, len) {
  const out = new Uint8Array(len);
  out.set(bytes.slice(0, len));
  return out;
}

function deriveIV(text, len) {
  const b = new TextEncoder().encode(text || '');
  if (!b.length) return crypto.getRandomValues(new Uint8Array(len));
  return padTo(b, len);
}

function pkcs7Pad(bytes) {
  const pad = 16 - (bytes.length % 16);
  const out = new Uint8Array(bytes.length + pad);
  out.set(bytes);
  out.fill(pad, bytes.length);
  return out;
}

function pkcs7Unpad(bytes) {
  if (!bytes.length) return bytes;
  const pad = bytes[bytes.length - 1];
  if (pad < 1 || pad > 16) return bytes;
  return bytes.slice(0, bytes.length - pad);
}

function concatBytes(a, b) {
  const out = new Uint8Array(a.length + b.length);
  out.set(a);
  out.set(b, a.length);
  return out;
}

function encodeBytes(bytes, fmt) {
  return fmt === 'Hex' ? hexEncode(String.fromCharCode.apply(null, bytes), true, '') : bytesToBase64(bytes);
}

function decodeBytes(text, fmt) {
  if (fmt === 'Hex') {
    const clean = String(text).replace(/[^0-9a-fA-F]/g, '');
    if (clean.length % 2) throw new Error('十六进制长度必须为偶数');
    const out = new Uint8Array(clean.length / 2);
    for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.substr(i * 2, 2), 16);
    return out;
  }
  return base64ToBytes(text);
}

async function aesRun(decrypt, keyText, ivText, mode, input, outfmt) {
  if (!crypto.subtle) throw new Error('当前环境不支持 WebCrypto');
  const enc = new TextEncoder();
  const keyHash = await crypto.subtle.digest('SHA-256', enc.encode(keyText));
  const algo = 'AES-' + mode;
  const key = await crypto.subtle.importKey('raw', keyHash, { name: algo }, false, [decrypt ? 'decrypt' : 'encrypt']);
  const ivLen = mode === 'GCM' ? 12 : 16;

  let iv, data;
  if (decrypt) {
    const raw = decodeBytes(input, outfmt);
    if (raw.length <= ivLen) throw new Error('密文数据不完整');
    iv = raw.slice(0, ivLen);
    data = raw.slice(ivLen);
  } else {
    iv = deriveIV(ivText, ivLen);
    const bytes = enc.encode(input);
    data = mode === 'CBC' ? pkcs7Pad(bytes) : bytes;
  }

  const params = mode === 'GCM' ? { name: 'AES-GCM', iv: iv, tagLength: 128 } : { name: algo, iv: iv };
  if (decrypt) {
    let out = new Uint8Array(await crypto.subtle.decrypt(params, key, data));
    if (mode === 'CBC') out = pkcs7Unpad(out);
    return new TextDecoder().decode(out);
  }
  const ct = new Uint8Array(await crypto.subtle.encrypt(params, key, data));
  return encodeBytes(concatBytes(iv, ct), outfmt);
}

function desRun(decrypt, keyText, ivText, alg, input, outfmt) {
  const C = window.CryptoJS;
  if (!C) throw new Error('crypto-js 未加载');
  const isDES = alg === 'DES';
  const keyLen = isDES ? 8 : 24;
  const key = C.lib.WordArray.create(padTo(new TextEncoder().encode(keyText), keyLen));
  const iv = C.lib.WordArray.create(padTo(new TextEncoder().encode(ivText), 8));
  const opts = { iv: iv, mode: C.mode.CBC, padding: C.pad.Pkcs7 };
  const codec = isDES ? C.DES : C.TripleDES;

  if (!decrypt) {
    const ct = codec.encrypt(input, key, opts).ciphertext;
    return encodeBytes(wordToBytes(ct), outfmt);
  }
  const wa = C.lib.WordArray.create(decodeBytes(input, outfmt));
  const pt = codec.decrypt({ ciphertext: wa }, key, opts);
  return pt.toString(C.enc.Utf8);
}

function wordToBytes(wa) {
  const out = new Uint8Array(wa.sigBytes);
  for (let i = 0; i < wa.sigBytes; i++) {
    out[i] = (wa.words[i >>> 2] >>> (24 - (i % 4) * 8)) & 0xff;
  }
  return out;
}

async function cryptoRun() {
  const keyEl = document.getElementById('crypto-key');
  const ivEl = document.getElementById('crypto-iv');
  const inEl = document.getElementById('crypto-in');
  const outEl = document.getElementById('crypto-out');
  if (!keyEl || !inEl || !outEl) return;
  const op = document.querySelector('#crypto-op .seg button.active');
  const decrypt = op && op.textContent === '解密';
  const modeEl = document.getElementById('crypto-mode');
  const fmtEl = document.getElementById('crypto-outfmt');
  const algEl = document.getElementById('crypto-alg');
  const mode = modeEl ? modeEl.value : 'CBC';
  const fmt = fmtEl ? fmtEl.value : 'Base64';
  const hint = document.getElementById('crypto-hint');
  cryptoLabels();
  try {
    const result = algEl
      ? desRun(decrypt, keyEl.value, ivEl ? ivEl.value : '', algEl.value, inEl.value, fmt)
      : await aesRun(decrypt, keyEl.value, ivEl ? ivEl.value : '', mode, inEl.value, fmt);
    outEl.value = result;
    updatePaneMeta();
    if (hint) hint.textContent = (decrypt ? '解密完成' : '加密完成') + ' · ' + mode;
    toast(decrypt ? '已解密' : '已加密');
  } catch (e) {
    outEl.value = '';
    if (hint) hint.textContent = '执行失败：' + e.message;
    toast('执行失败：' + e.message);
  }
}

function rsaPanel(s) {
  const view = Object.assign({}, s, { leftLabel: '明文', rightLabel: '密文', left: s.left || '', right: '' });
  const body =
    '<div class="settings" style="flex-direction:column;align-items:stretch">' +
      '<div class="setting wide"><label>公钥 / 私钥（PEM）</label>' +
        '<textarea class="input mono" id="rsa-key" rows="4" style="height:auto;padding:7px 9px" placeholder="粘贴 -----BEGIN PUBLIC KEY----- 或 -----BEGIN PRIVATE KEY-----"></textarea>' +
      '</div>' +
    '</div>' +
    '<div class="op-bar">' +
      '<span class="tool-label">操作</span>' +
      '<div id="rsa-op">' + segHTML({ options: ['公钥加密', '私钥解密'], active: 0 }) + '</div>' +
      '<button class="btn primary" data-rsa-run>执行</button>' +
      '<button class="btn ghost" data-rsa-gen>生成密钥对</button>' +
      '<button class="btn ghost" data-rsa-copy>复制结果</button>' +
      '<span class="spacer"></span>' +
      '<span class="note">RSA-OAEP · SHA-256 · 2048 位</span>' +
    '</div>' +
    pipelineHTML(view, {
      leftId: 'rsa-in', rightId: 'rsa-out',
      leftLabelId: 'rsa-left-label', rightLabelId: 'rsa-right-label',
      leftMetaId: 'rsa-left-meta', rightMetaId: 'rsa-right-meta'
    }) +
    '<div class="hint-bar" id="rsa-hint">公钥加密、私钥解密；RSA 只能加密短文本，长内容请先用 AES 加密。</div>';
  return panelShell(s, body, '');
}

function pemToBuf(pem) {
  const b64 = String(pem)
    .replace(/-----BEGIN [^-]+-----/g, '')
    .replace(/-----END [^-]+-----/g, '')
    .replace(/\s+/g, '');
  if (!b64) throw new Error('请粘贴公钥或私钥 PEM');
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}

function bufToPem(buf, type) {
  const b64 = bytesToBase64(new Uint8Array(buf));
  const lines = b64.match(/.{1,64}/g).join('\n');
  return '-----BEGIN ' + type + '-----\n' + lines + '\n-----END ' + type + '-----';
}

async function rsaRun() {
  const keyEl = document.getElementById('rsa-key');
  const inEl = document.getElementById('rsa-in');
  const outEl = document.getElementById('rsa-out');
  const hint = document.getElementById('rsa-hint');
  if (!keyEl || !inEl || !outEl) return;
  const op = document.querySelector('#rsa-op .seg button.active');
  const decrypt = op && op.textContent.indexOf('解密') > -1;
  cryptoLabels();
  try {
    const algo = { name: 'RSA-OAEP', hash: 'SHA-256' };
    if (!decrypt) {
      const key = await crypto.subtle.importKey('spki', pemToBuf(keyEl.value), algo, false, ['encrypt']);
      const ct = await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, key, new TextEncoder().encode(inEl.value));
      outEl.value = bytesToBase64(new Uint8Array(ct));
    } else {
      const key = await crypto.subtle.importKey('pkcs8', pemToBuf(keyEl.value), algo, false, ['decrypt']);
      const pt = await crypto.subtle.decrypt({ name: 'RSA-OAEP' }, key, base64ToBytes(inEl.value));
      outEl.value = new TextDecoder().decode(pt);
    }
    updatePaneMeta();
    if (hint) hint.textContent = decrypt ? '解密完成' : '加密完成（Base64）';
    toast(decrypt ? '已解密' : '已加密');
  } catch (e) {
    outEl.value = '';
    if (hint) hint.textContent = '执行失败：' + e.message;
    toast('RSA 失败：' + e.message);
  }
}

async function rsaGen() {
  try {
    const pair = await crypto.subtle.generateKey({
      name: 'RSA-OAEP',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256'
    }, true, ['encrypt', 'decrypt']);
    const spki = await crypto.subtle.exportKey('spki', pair.publicKey);
    const pkcs8 = await crypto.subtle.exportKey('pkcs8', pair.privateKey);
    const pub = bufToPem(spki, 'PUBLIC KEY');
    const priv = bufToPem(pkcs8, 'PRIVATE KEY');
    const op = document.querySelector('#rsa-op .seg button.active');
    const decrypt = op && op.textContent.indexOf('解密') > -1;
    const ta = document.getElementById('rsa-key');
    if (ta) ta.value = decrypt ? priv : pub;
    copyText(decrypt ? pub : priv, (decrypt ? '公钥' : '私钥') + '已复制到剪贴板');
    toast('已生成 2048 位密钥对，并填入' + (decrypt ? '私钥' : '公钥'));
  } catch (e) {
    toast('生成失败：' + e.message);
  }
}


/* ------------------------------ 交互 ------------------------------ */
let toastTimer = null;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 1900);
}

function goHome() {
  renderHome();
  $('#viewport').scrollTop = 0;
}

function openModal() {
  $('#modal').classList.add('show');
}
function closeModal() {
  $('#modal').classList.remove('show');
}

function addLedgerRecord(rec) {
  LEDGER_RECORDS.unshift(rec);
  const g = LEDGER_GROUPS.find(x => x.name === rec.group);
  if (g) g.count++;
  const grid = $('#ledger-grid');
  if (grid) {
    grid.insertAdjacentHTML('afterbegin', ledgerCard(rec));
    filterLedger();
    afterRender();
  }
}

async function reloadLedgerData() {
  if (!API) return;
  const snap = await API.LoadLedger();
  LEDGER_GROUPS = snap.groups || [];
  LEDGER_RECORDS = snap.records || [];
  HOLDINGS = snap.holdings || [];
}

function fillGroupOptions(selected) {
  const sel = $('#l-group');
  if (!sel) return;
  const names = LEDGER_GROUPS.map(g => g.name);
  if (selected && names.indexOf(selected) === -1) names.push(selected);
  if (!names.length) names.push('账号密码');
  sel.innerHTML = names.map(n =>
    '<option' + (n === selected ? ' selected' : '') + '>' + n + '</option>').join('');
}

function renderPendingImages() {
  const box = $('#l-images');
  if (!box) return;
  box.innerHTML = pendingImages.map((id, i) =>
    '<div class="lc-thumb" data-pimg="' + i + '">' + ICON.image +
      '<button class="thumb-x" data-pimg-del="' + i + '" title="移除">×</button></div>').join('') +
    '<div class="thumb-add" data-lg-img>+ 添加图片</div>';
  pendingImages.forEach(async (id, i) => {
    if (!API) return;
    try {
      const url = await API.GetImage(id);
      const el = box.querySelector('[data-pimg="' + i + '"]');
      if (el) el.innerHTML = '<img alt="" src="' + url + '"><button class="thumb-x" data-pimg-del="' + i + '" title="移除">×</button>';
    } catch (e) { /* ignore broken thumb */ }
  });
}

function renderLedgerFields(groupName, values) {
  const box = document.getElementById('l-fields');
  if (!box) return;
  const g = LEDGER_GROUPS.find(x => x.name === groupName);
  const defs = (g && g.fields ? g.fields : [])
    .map(f => Array.isArray(f) ? { name: f[0], type: f[1] } : f)
    .filter(f => f && f.name && f.type !== 'image');
  if (!defs.length) {
    box.innerHTML = '<div class="note">该分组没有额外字段，可直接填写备注。</div>';
    return;
  }
  const vals = values || {};
  box.innerHTML = defs.map(f => {
    const v = vals[f.name] !== undefined ? vals[f.name] : '';
    let control = '';
    if (f.type === 'multiline') {
      control = '<textarea class="input" data-lf="' + escA(f.name) + '" data-ltype="multiline" rows="2" placeholder="' + escA(f.name) + '">' + esc(v) + '</textarea>';
    } else if (f.type === 'number') {
      control = '<input class="input mono" type="number" step="any" data-lf="' + escA(f.name) + '" data-ltype="number" value="' + escA(v) + '">';
    } else if (f.type === 'date') {
      control = '<input class="input" type="date" data-lf="' + escA(f.name) + '" data-ltype="date" value="' + escA(v) + '">';
    } else if (f.type === 'password') {
      control = '<input class="input mono" type="password" data-lf="' + escA(f.name) + '" data-ltype="password" value="' + escA(v) + '" autocomplete="new-password" placeholder="••••••">';
    } else {
      control = '<input class="input" data-lf="' + escA(f.name) + '" data-ltype="text" value="' + escA(v) + '" placeholder="' + escA(f.name) + '">';
    }
    return '<div class="field"><label>' + esc(f.name) +
      (f.type === 'password' ? ' <span class="hint">加密保存</span>' : '') +
      '</label>' + control + '</div>';
  }).join('');
}

function collectLedgerFields() {
  return $$('#l-fields [data-lf]').map(el => ({
    label: el.dataset.lf,
    value: el.value,
    type: el.dataset.ltype
  })).filter(f => f.value !== '');
}

function openLedgerAdd() {
  editingId = null;
  pendingImages = [];
  fillGroupOptions(LEDGER_GROUPS[0] ? LEDGER_GROUPS[0].name : '账号密码');
  $('#l-title').value = '';
  $('#l-note').value = '';
  const sel = $('#l-group');
  renderLedgerFields(sel ? sel.value : '账号密码', {});
  const h = $('#l-hint');
  if (h) h.style.display = 'none';
  renderPendingImages();
  $('#lmodal').classList.add('show');
  setTimeout(() => { const t = $('#l-title'); if (t) t.focus(); }, 60);
}

function openLedgerEdit(id) {
  const rec = LEDGER_RECORDS.find(r => r.id === id);
  if (!rec) return;
  editingId = rec.id;
  pendingImages = (rec.images || []).slice();
  fillGroupOptions(rec.group);
  const sel = $('#l-group');
  if (sel) sel.value = rec.group;
  $('#l-title').value = rec.title || '';
  const vals = {};
  normalizeFields(rec.fields).forEach(f => { vals[f[0]] = f[1]; });
  renderLedgerFields(rec.group, vals);
  $('#l-note').value = rec.note || '';
  const h = $('#l-hint');
  if (h) h.style.display = 'none';
  renderPendingImages();
  $('#lmodal').classList.add('show');
}

function closeLedgerModal() {
  const m = $('#lmodal');
  if (m) m.classList.remove('show');
  const h = $('#l-hint');
  if (h) h.style.display = 'none';
  editingId = null;
  pendingImages = [];
}

function syncPassword(pw) {
  if (!pw) return;
  const group = $('#l-group');
  if (!group) return;
  editingId = null;
  pendingImages = [];
  fillGroupOptions('账号密码');
  group.value = '账号密码';
  $('#l-title').value = '';
  $('#l-note').value = '';
  renderLedgerFields('账号密码', { '密码': pw });
  renderPendingImages();
  const hint = $('#l-hint');
  if (hint) hint.style.display = '';
  $('#lmodal').classList.add('show');
  toast('密码已填入，补充标题与账号后保存');
  setTimeout(() => {
    const t = $('#l-title');
    if (t) t.focus();
  }, 80);
}

async function saveLedger() {
  const group = $('#l-group').value;
  const title = ($('#l-title').value || '').trim() || '未命名记录';
  const note = ($('#l-note').value || '').trim();
  const fields = collectLedgerFields();

  if (API) {
    const rec = {
      id: editingId || '',
      group: group,
      title: title,
      note: note,
      fields: fields,
      images: pendingImages.slice()
    };
    try {
      await API.SaveRecord(rec);
      await reloadLedgerData();
      const onLedger = !!$('#ledger-grid');
      closeLedgerModal();
      if (onLedger) openFeature('ledger', 'records');
      toast('已保存到「' + group + '」');
    } catch (e) {
      toast('保存失败：' + e);
    }
    return;
  }

  const rec = {
    id: editingId || 'demo-' + Date.now(),
    group: group,
    title: title,
    time: '刚刚',
    fields: fields,
    note: note,
    imgs: pendingImages.length,
    images: []
  };
  if (editingId) {
    const i = LEDGER_RECORDS.findIndex(r => r.id === editingId);
    if (i >= 0) LEDGER_RECORDS[i] = rec;
    if ($('#ledger-grid')) openFeature('ledger', 'records');
  } else {
    addLedgerRecord(rec);
  }
  closeLedgerModal();
  toast('已保存到「' + group + '」（演示数据）');
}

document.addEventListener('click', async e => {
  if (e.target.closest('#theme-toggle')) { toggleTheme(); return; }

  const card = e.target.closest('[data-feature]');
  if (card) { openFeature(card.dataset.feature); return; }

  const sub = e.target.closest('[data-sub]');
  if (sub) { selectSub(sub.dataset.sub); return; }

  if (e.target.closest('[data-back]')) { goHome(); return; }

  const codec = e.target.closest('[data-codec]');
  if (codec) { applyCodec(codec.dataset.codec); return; }

  const jsonBtn = e.target.closest('[data-json]');
  if (jsonBtn) { jsonRun(jsonBtn.dataset.json); return; }
  if (e.target.closest('[data-codec-run]')) {
    if (codecMode() === 'image') codecImageRun();
    else runCodec();
    return;
  }
  if (e.target.closest('[data-codec-swap]')) { codecSwap(); return; }
  if (e.target.closest('[data-codec-copy]')) {
    if (codecMode() === 'image') {
      if (codecDir() === 'decode') codecImageCopy();
      else codecImageCopyB64();
      return;
    }
    const o = document.getElementById('codec-out');
    if (o) copyText(o.value, '结果已复制');
    return;
  }
  if (e.target.closest('[data-codec-clear]')) {
    if (codecMode() === 'image') codecImageClear();
    else codecClear();
    return;
  }

  const imgFormat = e.target.closest('[data-img-format]');
  if (imgFormat) { codecImageSetFormat(imgFormat.dataset.imgFormat); return; }
  if (e.target.closest('[data-img-pick]')) { codecImagePick(); return; }
  if (e.target.closest('[data-img-paste]')) { codecImagePaste(); return; }
  if (e.target.closest('[data-img-remove]')) { codecImageRemove(); return; }
  if (e.target.closest('[data-img-copy-b64]')) { codecImageCopyB64(); return; }
  if (e.target.closest('[data-img-download-b64]')) { codecImageDownloadB64(); return; }
  if (e.target.closest('[data-img-paste-b64]')) { codecImagePasteB64(); return; }
  if (e.target.closest('[data-img-clear-in]')) { codecImageClearDecode(); return; }
  if (e.target.closest('[data-img-download]')) { codecImageDownload(); return; }
  if (e.target.closest('[data-img-copy]')) { codecImageCopy(); return; }
  if (e.target.closest('[data-ts-convert]')) { tsRefresh('stamp'); return; }
  if (e.target.closest('[data-ts-now]')) { tsQuick('now'); return; }
  const tq = e.target.closest('[data-ts-quick]');
  if (tq) { tsQuick(tq.dataset.tsQuick); return; }
  if (e.target.closest('[data-ts-copy]')) { tsCopyAll(); return; }
  const ctv = e.target.closest('[data-copy-text]');
  if (ctv) { copyText(ctv.dataset.copyText); return; }

  const pasteBtn = e.target.closest('[data-paste]');
  if (pasteBtn) {
    const ta = pasteBtn.closest('.pane') && pasteBtn.closest('.pane').querySelector('textarea');
    if (!ta) return;
    if (!navigator.clipboard || !navigator.clipboard.readText) { toast('当前环境不支持读取剪贴板'); return; }
    try {
      ta.value = await navigator.clipboard.readText();
      updatePaneMeta();
      toast('已粘贴');
    } catch (err) {
      toast('读取剪贴板被拒绝');
    }
    return;
  }
  const copyPane = e.target.closest('[data-copy-pane]');
  if (copyPane) {
    const pane = copyPane.closest('.pane');
    const ta = pane && pane.querySelector('textarea');
    if (ta) copyText(ta.value);
    return;
  }
  const downloadBtn = e.target.closest('[data-download]');
  if (downloadBtn) {
    const pane = downloadBtn.closest('.pane');
    const ta = pane && pane.querySelector('textarea');
    if (!ta) return;
    const blob = new Blob([ta.value], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'toolbox.txt';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    return;
  }

  if (e.target.closest('[data-radix-run]')) { radixRun(); return; }
  if (e.target.closest('[data-radix-clear]')) {
    const i = document.getElementById('radix-in');
    if (i) i.value = '';
    radixRun();
    return;
  }
  if (e.target.closest('[data-re-run]')) { runRegex(); return; }
  if (e.target.closest('[data-re-sample]')) { regexSample(); return; }
  if (e.target.closest('[data-uuid-run]')) { uuidRun(); return; }
  if (e.target.closest('[data-uuid-copy]')) { uuidCopyAll(); return; }

  const textBtn = e.target.closest('[data-text-op]');
  if (textBtn) {
    textOp = textBtn.dataset.textOp;
    $$('[data-text-op]').forEach(b => b.classList.toggle('active', b === textBtn));
    textRun();
    return;
  }
  if (e.target.closest('[data-text-copy]')) {
    const o = document.getElementById('text-out');
    if (o) copyText(o.value, '结果已复制');
    return;
  }
  if (e.target.closest('[data-text-clear]')) { textClear(); return; }
  if (e.target.closest('[data-color-apply]')) { colorFromHex(); return; }
  if (e.target.closest('[data-color-pick]')) { colorPick(); return; }
  if (e.target.closest('[data-url-run]')) { runUrl(); return; }
  if (e.target.closest('[data-url-copy]')) { urlCopyParams(); return; }
  if (e.target.closest('[data-pw-run]')) { pwGenerate(); return; }
  if (e.target.closest('[data-pw-copy]')) { pwCopyAll(); return; }
  if (e.target.closest('[data-hash-run]')) { runHash(); return; }
  if (e.target.closest('[data-hash-clear]')) {
    const i = document.getElementById('hash-in');
    if (i) i.value = '';
    runHash();
    return;
  }
  if (e.target.closest('[data-crypto-run]')) { cryptoRun(); return; }
  if (e.target.closest('[data-crypto-copy]')) {
    const o = document.getElementById('crypto-out');
    if (o) copyText(o.value, '结果已复制');
    return;
  }
  if (e.target.closest('[data-rsa-run]')) { rsaRun(); return; }
  if (e.target.closest('[data-rsa-gen]')) { rsaGen(); return; }
  if (e.target.closest('[data-rsa-copy]')) {
    const o = document.getElementById('rsa-out');
    if (o) copyText(o.value, '结果已复制');
    return;
  }
  if (e.target.closest('[data-qr-run]')) { qrRender(); return; }
  if (e.target.closest('[data-qr-reset]')) { qrReset(); return; }
  if (e.target.closest('[data-qr-download]')) { qrDownload(); return; }
  if (e.target.closest('[data-qr-copy]')) { qrCopy(); return; }

  const cs = e.target.closest('[data-charset],[data-pw-exclude]');
  if (cs) { cs.classList.toggle('on'); pwGenerate(); return; }

  const lgGroup = e.target.closest('[data-lg-group]');
  if (lgGroup) {
    $$('[data-lg-group]').forEach(b => b.classList.toggle('active', b === lgGroup));
    filterLedger();
    return;
  }

  const goto = e.target.closest('[data-goto]');
  if (goto) {
    const p = goto.dataset.goto.split('/');
    openFeature(p[0], p[1]);
    return;
  }

  if (e.target.closest('[data-lg-add]')) { openLedgerAdd(); return; }
  if (e.target.closest('[data-lclose]')) { closeLedgerModal(); return; }
  if (e.target.closest('[data-lsave]')) { saveLedger(); return; }

  if (e.target.closest('[data-group-add]')) { openGroupModal(null); return; }
  const groupEdit = e.target.closest('[data-group-edit]');
  if (groupEdit) {
    const tr = groupEdit.closest('tr');
    const g = LEDGER_GROUPS.find(x => (x.id || x.name) === tr.dataset.gid) ||
      LEDGER_GROUPS.find(x => x.name === tr.dataset.gname);
    if (g) openGroupModal(g);
    return;
  }
  const groupDel = e.target.closest('[data-group-del]');
  if (groupDel) {
    const tr = groupDel.closest('tr');
    deleteGroupById(tr.dataset.gid, tr.dataset.gname);
    return;
  }
  if (e.target.closest('[data-gclose]')) { closeGroupModal(); return; }
  if (e.target.closest('[data-g-add-field]')) { addGroupField(); return; }
  const gDelField = e.target.closest('[data-g-del]');
  if (gDelField) {
    const row = gDelField.closest('[data-g-field]');
    if (row) row.remove();
    return;
  }
  if (e.target.closest('[data-g-save]')) { saveGroup(); return; }

  const syncPw = e.target.closest('[data-sync-pw]');
  if (syncPw) { syncPassword(generatedPasswords[Number(syncPw.dataset.syncPw)]); return; }

  const lgEdit = e.target.closest('[data-lg-edit]');
  if (lgEdit) {
    const card = lgEdit.closest('.ledger-card');
    openLedgerEdit(card.dataset.id);
    return;
  }

  const imgDel = e.target.closest('[data-pimg-del]');
  if (imgDel) {
    pendingImages.splice(Number(imgDel.dataset.pimgDel), 1);
    renderPendingImages();
    return;
  }

  const imgAdd = e.target.closest('[data-lg-img]');
  if (imgAdd) {
    if (!API) { toast('浏览器预览模式不支持选择图片'); return; }
    try {
      const att = await API.ImportImage();
      if (att && att.id) {
        pendingImages.push(att.id);
        renderPendingImages();
      }
    } catch (err) {
      const msg = String(err);
      if (msg.indexOf('已取消') === -1) toast('导入失败：' + msg);
    }
    return;
  }

  const lgDel = e.target.closest('[data-lg-del]');
  if (lgDel) {
    const c = lgDel.closest('.ledger-card');
    const id = c.dataset.id;
    if (API && id) {
      try {
        await API.DeleteRecord(id);
        await reloadLedgerData();
      } catch (err) {
        toast('删除失败：' + err);
        return;
      }
    }
    c.style.opacity = '0';
    c.style.transform = 'translateY(4px)';
    setTimeout(() => c.remove(), 160);
    toast('已删除该条记录');
    return;
  }

  const seg = e.target.closest('[data-seg]');
  if (seg) {
    seg.parentElement.querySelectorAll('[data-seg]').forEach(b => b.classList.toggle('active', b === seg));
    if (seg.closest('[data-ts-unit]')) tsRefresh('stamp');
    if (seg.closest('#codec-dir')) codecDirectionChanged();
    if (seg.closest('#text-case')) textRun();
    if (seg.closest('#pw-count')) pwGenerate();
    if (seg.closest('#uuid-version') || seg.closest('#uuid-format')) uuidRun();
    if (seg.closest('#crypto-op') || seg.closest('#rsa-op')) cryptoLabels();
    if (seg.closest('#chg-dir')) changeCalc();
    return;
  }

  const tg = e.target.closest('[data-toggle]');
  if (tg) { tg.classList.toggle('on'); return; }

  const clr = e.target.closest('[data-clear]');
  if (clr) {
    const scope = clr.closest('.pane, .form-side');
    const ta = scope && scope.querySelector('textarea');
    if (ta) {
      ta.value = '';
      const meta = clr.closest('.pane') && clr.closest('.pane').querySelector('.pane-meta');
      if (meta) meta.textContent = '0 字符';
      toast('已清空');
    }
    return;
  }

  const del = e.target.closest('[data-del]');
  if (del) {
    const tr = del.closest('tr');
    tr.classList.add('removing');
    setTimeout(() => {
      tr.remove();
      const countEl = $('#hold-count');
      if (countEl) countEl.textContent = $$('#hold-body tr').length;
    }, 160);
    toast('已删除该条持有记录（示意）');
    return;
  }

  if (e.target.closest('[data-chg-run]')) { changeCalc(); return; }
  if (e.target.closest('[data-chg-save]')) { changeSave(); return; }
  if (e.target.closest('[data-chg-copy]')) { changeCopy(); return; }
  const hdel = e.target.closest('[data-hold-del]');
  if (hdel) {
    const tr = hdel.closest('tr');
    await deleteHolding(tr ? tr.dataset.id : '');
    return;
  }
  if (e.target.closest('[data-hold-refresh]')) { holdingsRefresh(); return; }

  if (e.target.closest('[data-add]')) { openHoldingModal(); return; }
  if (e.target.closest('[data-modal-close]')) { closeModal(); return; }
  if (e.target.closest('[data-save]')) { saveHolding(); return; }

  if (e.target.closest('[data-refresh]')) {
    const ico = $('#refresh-ico');
    if (ico) {
      ico.style.transition = 'transform .6s ease';
      ico.style.transform = 'rotate(360deg)';
      setTimeout(() => { ico.style.transition = ''; ico.style.transform = ''; }, 620);
    }
    const t = $('#refresh-time');
    if (t) t.textContent = '刚刚';
    toast('已刷新行情与收益（示意）');
    return;
  }

  const t = e.target.closest('[data-toast]');
  if (t) { toast(t.dataset.toast); return; }

  if (e.target.closest('[data-zoom-in]')) { applyZoom(zoomLevel + 0.05); return; }
  if (e.target.closest('[data-zoom-out]')) { applyZoom(zoomLevel - 0.05); return; }
  if (e.target.closest('[data-zoom-reset]')) { applyZoom(1); return; }
  if (e.target.closest('[data-donate]')) { openDonate(); return; }
  if (e.target.closest('[data-disc]')) { openDisclaimer(); return; }
});

['dragenter', 'dragover'].forEach(ev => document.addEventListener(ev, e => {
  const iz = e.target.closest('[data-img-drop]');
  if (iz) {
    e.preventDefault();
    iz.classList.add('drag');
    return;
  }
  const z = e.target.closest('[data-drop]');
  if (!z) return;
  e.preventDefault();
  z.classList.add('drag');
}));

document.addEventListener('dragleave', e => {
  const iz = e.target.closest('[data-img-drop]');
  if (iz) iz.classList.remove('drag');
  const z = e.target.closest('[data-drop]');
  if (z) z.classList.remove('drag');
});

document.addEventListener('drop', e => {
  const iz = e.target.closest('[data-img-drop]');
  if (iz) {
    e.preventDefault();
    iz.classList.remove('drag');
    const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) codecImageLoad(f);
    return;
  }
  const z = e.target.closest('[data-drop]');
  if (!z) return;
  e.preventDefault();
  z.classList.remove('drag');
  const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  toast(f ? '示意：已接收「' + f.name + '」' : '示意：已接收文件');
});

document.addEventListener('change', e => {
  if (!e.target || e.target.id !== 'codec-image-file') return;
  const file = e.target.files && e.target.files[0];
  e.target.value = '';
  if (file) codecImageLoad(file);
});

document.addEventListener('paste', e => {
  if (codecMode() !== 'image' || codecDir() !== 'encode') return;
  const items = e.clipboardData && e.clipboardData.items;
  if (!items) return;
  for (const item of items) {
    if (item.kind === 'file' && /^image\//.test(item.type)) {
      const file = item.getAsFile();
      if (file) {
        e.preventDefault();
        codecImageLoad(file);
        return;
      }
    }
  }
});

$('#modal').addEventListener('click', e => {
  if (e.target === $('#modal')) closeModal();
});

$('#lmodal').addEventListener('click', e => {
  if (e.target === $('#lmodal')) closeLedgerModal();
});

const gmodalEl = document.getElementById('gmodal');
if (gmodalEl) {
  gmodalEl.addEventListener('click', e => {
    if (e.target === gmodalEl) closeGroupModal();
  });
}

const jsonStatusDebounced = debounce(() => jsonSetStatus(jsonParseInput()), 200);
const codecDebounced = debounce(() => runCodec(true), 200);
const tsStampDebounced = debounce(() => tsRefresh('stamp'), 250);
const tsDateDebounced = debounce(() => tsRefresh('datetime'), 250);
const radixDebounced = debounce(radixRun, 150);
const reDebounced = debounce(runRegex, 200);
const textDebounced = debounce(textRun, 150);
const urlDebounced = debounce(runUrl, 200);
const pwDebounced = debounce(pwGenerate, 200);
const hashDebounced = debounce(runHash, 250);
const uuidDebounced = debounce(uuidRun, 200);
const chgDebounced = debounce(changeCalc, 120);
const qrDebounced = debounce(qrRender, 200);
const codecImageDebounced = debounce(() => codecImageDecode(true), 250);

document.addEventListener('input', e => {
  if (e.target.id === 'ledger-search') filterLedger();
  if (e.target.id === 'json-in') jsonStatusDebounced();
  if (e.target.id === 'codec-in') codecDebounced();
  if (e.target.id === 'ts-value') tsStampDebounced();
  if (e.target.id === 'ts-datetime') tsDateDebounced();
  if (e.target.id === 'ts-zone') tsRefresh('stamp');
  if (e.target.id === 'radix-in') radixDebounced();
  if (e.target.id === 're-pattern' || e.target.id === 're-flags' || e.target.id === 're-text') reDebounced();
  if (e.target.id === 'text-in') textDebounced();
  if (e.target.id === 'color-hex') colorFromHex();
  if (e.target.id === 'color-r' || e.target.id === 'color-g' || e.target.id === 'color-b') colorFromRgb();
  if (e.target.id === 'color-h' || e.target.id === 'color-s' || e.target.id === 'color-l') colorFromHsl();
  if (e.target.id === 'url-in') urlDebounced();
  if (e.target.id === 'pw-len') pwDebounced();
  if (e.target.id === 'hash-in') hashDebounced();
  if (e.target.id === 'uuid-count' || e.target.id === 'uuid-prefix') uuidDebounced();
  if (e.target.id === 'chg-open' || e.target.id === 'chg-now' || e.target.id === 'chg-qty' || e.target.id === 'chg-lev') chgDebounced();
  if (e.target.id === 'qr-text' || e.target.id === 'qr-size' || e.target.id === 'qr-level' || e.target.id === 'qr-fg' || e.target.id === 'qr-bg') qrDebounced();
  if (e.target.id === 'img-b64-in') {
    codecImage.decodeDirty = true;
    codecImageDebounced();
  }
  if (e.target.id === 'l-group') renderLedgerFields(e.target.value, {});
});

document.addEventListener('keydown', e => {
  const active = document.activeElement;
  const typing = active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName);

  if (e.ctrlKey && (e.key === '=' || e.key === '+')) {
    e.preventDefault(); applyZoom(zoomLevel + 0.05); return;
  }
  if (e.ctrlKey && e.key === '-') {
    e.preventDefault(); applyZoom(zoomLevel - 0.05); return;
  }
  if (e.ctrlKey && e.key === '0') {
    e.preventDefault(); applyZoom(1); return;
  }

  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    const s = $('#search');
    if (s) { s.focus(); s.select(); }
    return;
  }
  if (e.key === 'Escape') {
    if ($('#modal').classList.contains('show')) { closeModal(); return; }
    if ($('#lmodal').classList.contains('show')) { closeLedgerModal(); return; }
    if ($('#gmodal') && $('#gmodal').classList.contains('show')) { closeGroupModal(); return; }
    if (typing) { active.blur(); return; }
    if (state.feature) { goHome(); return; }
  }
  if (e.key === ' ' && active && active.classList.contains('card')) {
    e.preventDefault(); openFeature(active.dataset.feature);
  }
});

$('#win-min').addEventListener('click', () => {
  if (window.runtime) window.runtime.WindowMinimise();
  else toast('浏览器预览：最小化不可用');
});
$('#win-max').addEventListener('click', () => {
  if (window.runtime) window.runtime.WindowToggleMaximise();
  else toast('浏览器预览：最大化不可用');
});
$('#win-close').addEventListener('click', () => {
  if (window.runtime) window.runtime.Quit();
  else toast('浏览器预览：关闭不可用');
});

/* 双击标题栏最大化 / 还原，符合 macOS 窗口习惯 */
const titlebarEl = document.getElementById('titlebar');
if (titlebarEl) {
  titlebarEl.addEventListener('dblclick', e => {
    if (e.target.closest('button')) return;
    if (window.runtime) window.runtime.WindowToggleMaximise();
  });
}

/* ------------------------------ 桌面端启动 ------------------------------ */
let idleBound = false;

async function boot() {
  for (let i = 0; i < 40 && !API; i++) {
    await new Promise(r => setTimeout(r, 50));
    API = detectAPI();
  }
  isDesktop = !!API;
  initTheme();
  renderHome();
  try { zoomLevel = parseFloat(localStorage.getItem('toolbox.zoom')) || 1; } catch (e) { zoomLevel = 1; }
  applyZoom(zoomLevel);
  bindZoom();
  addTitlebarButtons();
  if (!API) {
    const left = document.querySelector('.statusbar span:nth-child(2)');
    if (left) left.textContent = '浏览器预览 · 数据不落盘';
    return;
  }
  document.body.classList.add('desktop');
  bindIdle();
  try {
    APP_STATUS = await API.GetStatus();
    applyStatus();
    if (APP_STATUS.locked) showUnlock();
    else await reloadLedgerData();
  } catch (e) {
    console.error(e);
    toast('后端初始化失败：' + e);
  }
}

function applyStatus() {
  if (!APP_STATUS) return;
  const left = document.querySelector('.statusbar span:nth-child(2)');
  if (left) {
    left.textContent = APP_STATUS.portable ? '本地加密 · 便携模式' : '本地加密 · 用户目录';
    left.title = APP_STATUS.dataDir || '';
  }
  const right = document.querySelector('.statusbar .right');
  if (right) {
    const ver = APP_STATUS.version || '0.1.0';
    right.querySelectorAll('span').forEach(el => {
      if (/^ToolBox v/.test(el.textContent)) el.textContent = 'ToolBox v' + ver;
    });
  }
  const wc = document.querySelector('.toolbar-actions');
  if (wc) addTitlebarButtons();
}

function applyZoom(z) {
  zoomLevel = Math.min(1.35, Math.max(0.8, Math.round(z * 100) / 100));
  document.body.style.zoom = String(zoomLevel);
  const label = document.getElementById('zoom-label');
  if (label) label.textContent = Math.round(zoomLevel * 100) + '%';
  try { localStorage.setItem('toolbox.zoom', String(zoomLevel)); } catch (e) { /* ignore */ }
}

function bindZoom() {
  document.addEventListener('wheel', e => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    applyZoom(zoomLevel + (e.deltaY > 0 ? -0.05 : 0.05));
  }, { passive: false });
}

function addTitlebarButtons() {
  const wc = document.querySelector('.toolbar-actions');
  if (!wc) return;
  if (!document.getElementById('donate-btn')) {
    const d = document.createElement('button');
    d.className = 'tb-btn';
    d.id = 'donate-btn';
    d.title = '支持作者';
    d.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 19.6s-6.7-4.2-6.7-9A4.2 4.2 0 0 1 12 7.9a4.2 4.2 0 0 1 6.7 2.7c0 4.8-6.7 9-6.7 9z"/></svg>';
    d.addEventListener('click', openDonate);
    wc.appendChild(d);
  }
  if (API && !document.getElementById('lock-btn')) {
    const b = document.createElement('button');
    b.className = 'tb-btn';
    b.id = 'lock-btn';
    b.title = '保险库与密码';
    b.innerHTML = '<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"/></svg>';
    b.addEventListener('click', openSecurity);
    wc.appendChild(b);
  }
}

/* ------------------------------ 外观（浅色 / 深色） ------------------------------ */
const THEME_KEY = 'toolbox.theme';

function activeTheme() {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

function applyTheme(theme, persist) {
  const next = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = next;
  if (persist) {
    try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* ignore */ }
  }
  const btn = document.getElementById('theme-toggle');
  if (btn) btn.title = next === 'dark' ? '切换到浅色外观' : '切换到深色外观';
}

function toggleTheme() {
  const next = activeTheme() === 'dark' ? 'light' : 'dark';
  applyTheme(next, true);
  toast(next === 'dark' ? '已切换到深色外观' : '已切换到浅色外观');
}

function initTheme() {
  let saved = null;
  try { saved = localStorage.getItem(THEME_KEY); } catch (e) { /* ignore */ }
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  applyTheme(saved === 'dark' || saved === 'light' ? saved : (prefersDark ? 'dark' : 'light'), false);
  if (window.matchMedia) {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      let explicit = null;
      try { explicit = localStorage.getItem(THEME_KEY); } catch (e) { /* ignore */ }
      if (explicit !== 'dark' && explicit !== 'light') {
        applyTheme(mq.matches ? 'dark' : 'light', false);
      }
    };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);
  }
}

function openSimpleModal(title, html, width) {
  const old = document.getElementById('infomodal');
  if (old) old.remove();
  const wrap = document.createElement('div');
  wrap.className = 'modal show';
  wrap.id = 'infomodal';
  wrap.innerHTML =
    '<div class="modal-card" style="width:' + (width || 520) + 'px">' +
      '<div class="modal-head"><h3>' + title + '</h3><button class="win-btn" data-info-close>×</button></div>' +
      '<div class="ledger-form" style="max-height:56vh;overflow:auto">' + html + '</div>' +
      '<div class="modal-foot"><button class="btn ghost" data-info-close>关闭</button></div>' +
    '</div>';
  document.body.appendChild(wrap);
  wrap.addEventListener('click', e => {
    if (e.target === wrap || e.target.closest('[data-info-close]')) wrap.remove();
  });
}

function openDonate() {
  const old = document.getElementById('donatemodal');
  if (old) old.remove();
  const wrap = document.createElement('div');
  wrap.className = 'modal show';
  wrap.id = 'donatemodal';
  wrap.innerHTML =
    '<div class="modal-card donate-card">' +
      '<div class="modal-head"><h3>支持作者</h3><button class="win-btn" data-donate-close>×</button></div>' +
      '<div class="donate-body">' +
        '<p class="note" style="font-size:10.8px">ToolBox 完全免费、离线运行。如果它帮到了你，欢迎请作者喝杯咖啡。</p>' +
        '<img class="donate-img" src="assets/donate.png" alt="支付宝 / 微信收款码" ' +
          'onerror="this.style.display=\'none\';var m=document.getElementById(\'donate-missing\');if(m)m.style.display=\'block\'">' +
        '<div class="donate-missing" id="donate-missing" style="display:none">收款码图片未就绪：请将图片保存为 assets/donate.png 后重新打包。</div>' +
        '<div class="qq-row"><span>作者 QQ</span><b>2535829040</b><button class="mini-btn" data-copy-qq>复制</button></div>' +
        '<p class="note">打赏完全自愿，不影响任何功能；支付前请核对收款人信息。</p>' +
      '</div>' +
      '<div class="modal-foot">' +
        '<button class="btn ghost" data-license>开源许可</button>' +
        '<button class="btn ghost" data-donate-close>关闭</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(wrap);
  wrap.addEventListener('click', async e => {
    if (e.target === wrap || e.target.closest('[data-donate-close]')) { wrap.remove(); return; }
    if (e.target.closest('[data-license]')) { openLicense(); return; }
    if (e.target.closest('[data-copy-qq]')) {
      try {
        await navigator.clipboard.writeText('2535829040');
        toast('QQ 已复制');
      } catch (err) {
        toast('请手动复制：2535829040');
      }
    }
  });
}

function openDisclaimer() {
  openSimpleModal('免责声明',
    '<p class="note">本软件按“现状”提供，作者不对软件的可用性、计算结果与数据准确性作任何保证。</p>' +
    '<p class="note">所有数据保存在本机 data 目录，请自行做好备份；因系统故障、误删、磁盘损坏等造成的损失由使用者自行承担。</p>' +
    '<p class="note">请勿将本软件用于任何违法违规用途；由此产生的一切责任由使用者自行承担。</p>' +
    '<p class="note">软件打赏完全自愿，不影响任何功能，也不构成服务承诺。</p>', 520);
}

function openLicense() {
  openSimpleModal('开源许可',
    '<p class="note">本软件基于 Go、Wails 等开源项目构建，相关组件分别遵循 MIT / BSD-3-Clause 许可。</p>' +
    '<p class="note">界面、图标与样式为原创；收款码图片由作者提供。第三方许可文本随软件保留。</p>', 480);
}

function bindIdle() {
  if (!API || idleBound) return;
  idleBound = true;
  const reset = () => {
    clearTimeout(idleTimer);
    if (!APP_STATUS || APP_STATUS.locked || !APP_STATUS.hasPassword) return;
    idleTimer = setTimeout(async () => {
      try { await API.Lock(); } catch (e) { /* ignore */ }
      APP_STATUS.locked = true;
      showUnlock('已因空闲自动锁定');
    }, 5 * 60 * 1000);
  };
  ['mousemove', 'keydown', 'click', 'wheel'].forEach(ev =>
    document.addEventListener(ev, reset, { passive: true }));
  reset();
}

function showUnlock(reason) {
  if (document.getElementById('unlock')) return;
  const wrap = document.createElement('div');
  wrap.className = 'modal show';
  wrap.id = 'unlock';
  wrap.innerHTML =
    '<div class="modal-card" style="width:420px">' +
      '<div class="modal-head"><h3>解锁 ToolBox</h3></div>' +
      '<div class="ledger-form">' +
        '<div class="note">' + (reason || '保险库已启用启动密码，请输入密码继续。') + '</div>' +
        '<div class="field"><label>密码</label><input class="input" type="password" id="unlock-pw" autocomplete="current-password"></div>' +
        '<div class="note" id="unlock-err" style="color:#d9534f;min-height:16px"></div>' +
      '</div>' +
      '<div class="modal-foot"><button class="btn primary" id="unlock-go">解锁</button></div>' +
    '</div>';
  document.body.appendChild(wrap);
  const input = document.getElementById('unlock-pw');
  const go = async () => {
    const err = document.getElementById('unlock-err');
    err.textContent = '';
    try {
      await API.Unlock(input.value);
      wrap.remove();
      APP_STATUS.locked = false;
      await reloadLedgerData();
      if (state.feature && state.feature.id === 'ledger') {
        openFeature('ledger', state.sub ? state.sub.id : 'records');
      }
      toast('已解锁');
    } catch (e) {
      const msg = String(e);
      err.textContent = msg.indexOf('密码错误') > -1 ? '密码错误，请重试' : '解锁失败：' + msg;
      input.select();
    }
  };
  input.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  document.getElementById('unlock-go').addEventListener('click', go);
  setTimeout(() => input.focus(), 60);
}

function openSecurity() {
  if (!API) { toast('浏览器预览模式没有保险库'); return; }
  if (!APP_STATUS || APP_STATUS.locked) { toast('请先解锁保险库'); return; }
  const old = document.getElementById('secmodal');
  if (old) old.remove();

  const wrap = document.createElement('div');
  wrap.className = 'modal show';
  wrap.id = 'secmodal';
  wrap.innerHTML =
    '<div class="modal-card" style="width:480px">' +
      '<div class="modal-head"><h3>保险库与密码</h3><button class="win-btn" data-sec-close>×</button></div>' +
      '<div class="ledger-form">' +
        '<div class="note" id="sec-state"></div>' +
        '<div class="field"><label>新密码 <span class="hint">至少 4 位；留空保存则关闭密码</span></label>' +
          '<input class="input" type="password" id="sec-pw" autocomplete="new-password"></div>' +
        '<div class="field"><label>确认密码</label><input class="input" type="password" id="sec-pw2" autocomplete="new-password"></div>' +
        '<div class="note" id="sec-msg" style="color:#d9534f;min-height:16px"></div>' +
        '<div class="note">数据目录：<span id="sec-dir" style="font-family:var(--mono);word-break:break-all"></span></div>' +
      '</div>' +
      '<div class="modal-foot">' +
        '<button class="btn ghost" data-sec-open>打开目录</button>' +
        '<button class="btn ghost" data-sec-lock>立即锁定</button>' +
        '<button class="btn primary" data-sec-save>保存密码</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(wrap);

  const st = document.getElementById('sec-state');
  st.textContent = APP_STATUS.hasPassword
    ? '已启用启动密码（DPAPI + 密码双重保护）。'
    : '当前为无感模式：主密钥由 Windows DPAPI 保护。';
  document.getElementById('sec-dir').textContent = APP_STATUS.dataDir || '';
  const msg = document.getElementById('sec-msg');

  wrap.addEventListener('click', async e => {
    if (e.target === wrap || e.target.closest('[data-sec-close]')) { wrap.remove(); return; }
    if (e.target.closest('[data-sec-open]')) {
      try { await API.OpenDataDir(); } catch (err) { toast('打开目录失败'); }
      return;
    }
    if (e.target.closest('[data-sec-lock]')) {
      if (!APP_STATUS.hasPassword) { toast('未启用启动密码，无需锁定'); return; }
      try { await API.Lock(); } catch (err) { /* ignore */ }
      APP_STATUS.locked = true;
      wrap.remove();
      showUnlock('已手动锁定');
      return;
    }
    if (e.target.closest('[data-sec-save]')) {
      const pw = document.getElementById('sec-pw').value;
      const pw2 = document.getElementById('sec-pw2').value;
      msg.style.color = '#d9534f';
      if (pw && pw.length < 4) { msg.textContent = '密码至少 4 位'; return; }
      if (pw !== pw2) { msg.textContent = '两次输入不一致'; return; }
      try {
        await API.SetPassword(pw);
        APP_STATUS = await API.GetStatus();
        st.textContent = APP_STATUS.hasPassword
          ? '已启用启动密码（DPAPI + 密码双重保护）。'
          : '当前为无感模式：主密钥由 Windows DPAPI 保护。';
        msg.style.color = '#17936f';
        msg.textContent = pw ? '已启用启动密码' : '已关闭启动密码，改回 DPAPI 无感模式';
        document.getElementById('sec-pw').value = '';
        document.getElementById('sec-pw2').value = '';
        toast(pw ? '启动密码已启用' : '启动密码已关闭');
      } catch (err) {
        msg.textContent = '保存失败：' + err;
      }
    }
  });
}

/* ------------------------------ 启动 ------------------------------ */
boot();
