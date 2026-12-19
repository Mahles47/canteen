/* الكانتين — فواتير وأرباح */
(function () {
'use strict';

var RAW = 'مكون خام (لا يُجمع)';
var T_DIRECT = 'بيع مباشر';
var T_COMP = 'منتج مركب';
var TYPES = [T_DIRECT, T_COMP, RAW];
var WASTE = 'توالف وهالك';
var CATS = ['ضيافة', 'أدوات مكتبية', 'أدوات نظافة', 'نثريات', 'نقل ومواصلات', 'صيانة ومرافق', 'عجز / خصومات', WASTE, 'أخرى'];
var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
var UNDATED = 'غير مؤرخ';
var KEY = 'canteen.db.v1';

var ICON = {
  trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M9.5 7V5h5v2M6.5 7l.8 13h9.4l.8-13"/><path d="M10.5 11v5M13.5 11v5"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  dl: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 20h14"/></svg>',
  up: '<svg viewBox="0 0 24 24"><path d="M12 20V9M7.5 13L12 8.5 16.5 13M5 4h14"/></svg>',
  print: '<svg viewBox="0 0 24 24"><path d="M7 9V4h10v5M7 18H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><path d="M7 14h10v6H7z"/></svg>',
  cart: '<svg viewBox="0 0 24 24"><path d="M3 4h2.2l2.3 11h10.6l2-8H6"/><circle cx="9.5" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/></svg>',
  empty: '<svg viewBox="0 0 24 24"><path d="M5 3.5h14v17l-2.3-1.6L14.4 20 12 18.4 9.6 20l-2.3-1.5L5 20.5z"/><path d="M9 9h6M9 13h4"/></svg>'
};

var db, screen = 'dash', draft = null, rep = { preset: 'month', from: '', to: '', undated: false };

/* ---------- utils ---------- */
function num(v) {
  if (v === null || v === undefined || v === '') return 0;
  var n = parseFloat(String(v).replace(/[^\d.\-]/g, ''));
  return isNaN(n) ? 0 : n;
}
function money(n) {
  var v = Math.round((n + Number.EPSILON) * 100) / 100;
  return v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function int(n) { return Math.round(n).toLocaleString('en-US'); }
function pct(n) { return (n * 100).toFixed(2) + '%'; }
function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function pad2(n) { return String(n).padStart(2, '0'); }
function isoOf(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function todayISO() { return isoOf(new Date()); }
function fmtDate(iso) {
  if (!iso) return UNDATED;
  var d = new Date(iso + 'T00:00:00');
  if (isNaN(d.getTime())) return UNDATED;
  return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
}
function monthKey(iso) { return iso ? String(iso).slice(0, 7) : UNDATED; }
function monthLabel(k) {
  if (k === UNDATED) return UNDATED;
  var p = String(k).split('-');
  var mi = parseInt(p[1], 10) - 1;
  return (MONTHS[mi] || k) + ' ' + p[0];
}
function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function toast(msg) {
  var t = $('#toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toast._t);
  toast._t = setTimeout(function () { t.classList.remove('on'); }, 2200);
}

/* ---------- storage ---------- */
function clone(o) { return JSON.parse(JSON.stringify(o)); }
function loadDb() {
  try {
    var raw = localStorage.getItem(KEY);
    if (raw) {
      var d = JSON.parse(raw);
      if (d && Array.isArray(d.invoices) && Array.isArray(d.expenses)) return d;
    }
  } catch (e) {}
  var seed = clone(window.SEED || { invoices: [], expenses: [] });
  try { localStorage.setItem(KEY, JSON.stringify(seed)); } catch (e) {}
  return seed;
}
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); }
  catch (e) { toast('مساحة التخزين على الجهاز اتملّت'); }
}

/* ---------- calculations ---------- */
function calcLine(l) {
  var raw = l.type === RAW;
  var q = num(l.qty), c = num(l.cost), p = num(l.price);
  var unit = (raw || !q) ? 0 : c / q;
  var sale = raw ? 0 : q * p;
  var profit = raw ? 0 : sale - c;
  return { unit: unit, sale: sale, profit: profit, margin: sale ? profit / sale : 0 };
}
function agg(lines) {
  var sales = 0, purch = 0, pieces = 0, gross = 0;
  for (var i = 0; i < lines.length; i++) {
    var l = lines[i], k = calcLine(l);
    sales += k.sale; gross += k.profit;
    if (l.type !== RAW) { purch += num(l.cost); pieces += num(l.qty); }
  }
  return { sales: sales, purch: purch, pieces: pieces, gross: gross };
}
function invPurch(inv) {
  var s = 0;
  for (var i = 0; i < inv.lines.length; i++) if (inv.lines[i].type !== RAW) s += num(inv.lines[i].cost);
  return s;
}
function expAmt(e) { var q = num(e.qty); return q ? q * num(e.amount) : num(e.amount); }
function allLines() {
  var out = [];
  for (var i = 0; i < db.invoices.length; i++) {
    for (var j = 0; j < db.invoices[i].lines.length; j++) out.push(db.invoices[i].lines[j]);
  }
  return out;
}
function totals() {
  var a = agg(allLines());
  var expenses = 0, waste = 0;
  for (var i = 0; i < db.expenses.length; i++) {
    var v = expAmt(db.expenses[i]);
    expenses += v;
    if (db.expenses[i].cat === WASTE) waste += v;
  }
  var invCount = 0;
  for (var j = 0; j < db.invoices.length; j++) if (invPurch(db.invoices[j]) > 0) invCount++;
  var net = a.gross - expenses;
  return {
    sales: a.sales, purch: a.purch, pieces: a.pieces, gross: a.gross,
    expenses: expenses, waste: waste, otherExp: expenses - waste, invCount: invCount, net: net,
    gm: a.sales ? a.gross / a.sales : 0, nm: a.sales ? net / a.sales : 0
  };
}
function monthly() {
  var m = new Map();
  function get(k) {
    if (!m.has(k)) m.set(k, { key: k, count: 0, sales: 0, gross: 0, exp: 0 });
    return m.get(k);
  }
  for (var i = 0; i < db.invoices.length; i++) {
    var inv = db.invoices[i], r = get(monthKey(inv.date)), a = agg(inv.lines);
    if (invPurch(inv) > 0) r.count++;
    r.sales += a.sales; r.gross += a.gross;
  }
  for (var j = 0; j < db.expenses.length; j++) get(monthKey(db.expenses[j].date)).exp += expAmt(db.expenses[j]);
  var arr = Array.from(m.values());
  for (var k = 0; k < arr.length; k++) arr[k].net = arr[k].gross - arr[k].exp;
  arr.sort(function (a, b) {
    if (a.key === UNDATED) return 1;
    if (b.key === UNDATED) return -1;
    return a.key < b.key ? -1 : 1;
  });
  return arr;
}
function itemStats(lines) {
  var m = new Map();
  for (var i = 0; i < lines.length; i++) {
    var l = lines[i], name = (l.item || '').trim();
    if (!name) continue;
    var k = calcLine(l);
    if (!m.has(name)) m.set(name, { name: name, pieces: 0, cost: 0, sales: 0, profit: 0 });
    var r = m.get(name);
    if (l.type !== RAW) { r.pieces += num(l.qty); r.cost += num(l.cost); }
    r.sales += k.sale; r.profit += k.profit;
  }
  var arr = Array.from(m.values());
  for (var j = 0; j < arr.length; j++) arr[j].margin = arr[j].sales ? arr[j].profit / arr[j].sales : 0;
  arr.sort(function (a, b) { return b.profit - a.profit; });
  return arr;
}
function catalog() {
  var m = new Map();
  for (var i = 0; i < db.invoices.length; i++) {
    var inv = db.invoices[i];
    for (var j = 0; j < inv.lines.length; j++) {
      var l = inv.lines[j], name = (l.item || '').trim();
      if (!name) continue;
      var q = num(l.qty), c = num(l.cost);
      m.set(name, { name: name, type: l.type, price: num(l.price), unit: (q && l.type !== RAW) ? c / q : null });
    }
  }
  return m;
}
function freqItems(limit) {
  var c = new Map();
  for (var i = 0; i < db.invoices.length; i++) {
    var ls = db.invoices[i].lines;
    for (var j = 0; j < ls.length; j++) {
      var n = (ls[j].item || '').trim();
      if (n) c.set(n, (c.get(n) || 0) + 1);
    }
  }
  var arr = Array.from(c.entries()).sort(function (a, b) { return b[1] - a[1]; });
  return arr.slice(0, limit || 8).map(function (x) { return x[0]; });
}
function nextInvoiceNo() {
  var max = 0;
  for (var i = 0; i < db.invoices.length; i++) {
    var m = /^فاتورة-(\d+)$/.exec(db.invoices[i].id);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return 'فاتورة-' + pad2(max + 1);
}
function nextExpNo() {
  var max = 0;
  for (var i = 0; i < db.expenses.length; i++) {
    var m = /^م-(\d+)$/.exec(db.expenses[i].id);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return 'م-' + pad2(max + 1);
}

/* ---------- shared bits ---------- */
function emptyLine() { return { item: '', type: T_DIRECT, cost: '', qty: '', price: '', note: '' }; }
function newDraft() { return { id: nextInvoiceNo(), date: todayISO(), note: '', lines: [emptyLine()], existing: null }; }
function sortedInvoices() {
  return db.invoices.map(function (inv, i) { return { inv: inv, i: i }; }).sort(function (a, b) {
    var da = a.inv.date || '0000-00-00', dbb = b.inv.date || '0000-00-00';
    if (da === dbb) return b.i - a.i;
    return da < dbb ? 1 : -1;
  }).map(function (x) { return x.inv; });
}
function sparkline(vals) {
  if (vals.length < 3) return '';
  var w = 140, h = 52, max = Math.max.apply(null, vals.concat([1]));
  var step = w / (vals.length - 1);
  var pts = vals.map(function (v, i) {
    return (i * step).toFixed(1) + ',' + (h - (v / max) * (h - 8) - 4).toFixed(1);
  });
  var area = 'M0,' + h + ' L' + pts.join(' L') + ' L' + w + ',' + h + ' Z';
  return '<svg viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none">' +
    '<path d="' + area + '" fill="rgba(255,255,255,.10)"/>' +
    '<polyline points="' + pts.join(' ') + '" fill="none" stroke="rgba(255,255,255,.42)" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/></svg>';
}

/* ---------- dashboard ---------- */
function renderDash() {
  var t = totals(), ms = monthly(), items = itemStats(allLines()).slice(0, 10);
  var dated = ms.filter(function (m) { return m.key !== UNDATED; });
  var h = '';

  h += '<div class="hero">' +
    '<div class="spark">' + sparkline(dated.map(function (m) { return m.sales; })) + '</div>' +
    '<div class="lbl">صافي الربح</div>' +
    '<div class="big"><span class="num">' + money(t.net) + '</span><small>ج.م</small></div>' +
    '<div class="foot"><span class="badge">هامش <span class="num">' + pct(t.nm) + '</span></span><span>بعد خصم <span class="num">' + money(t.expenses) + '</span> مصاريف</span></div>' +
    '</div>';

  h += '<div class="grid2">' +
    kpi('المبيعات', money(t.sales), 'accent') +
    kpi('المشتريات', money(t.purch), '') +
    kpi('ربح البضاعة', money(t.gross), 'accent') +
    kpi('المصاريف والتوالف', money(t.expenses), 'warn') +
    '</div>';

  h += '<div class="strip">' +
    it('عدد الفواتير', '<span class="num">' + int(t.invCount) + '</span>') +
    it('القطع المباعة', '<span class="num">' + int(t.pieces) + '</span>') +
    it('هامش البضاعة', '<span class="num">' + pct(t.gm) + '</span>') +
    it('التوالف والهالك', '<span class="num">' + money(t.waste) + '</span>') +
    '</div>';

  if (ms.length) {
    var maxS = Math.max.apply(null, ms.map(function (m) { return m.sales; }).concat([1]));
    h += '<div class="sec"><h2>الأداء الشهري</h2></div><div class="card">';
    ms.forEach(function (m) {
      h += '<div class="mrow">' +
        '<div class="top"><div class="m">' + monthLabel(m.key) + '<span class="n">' + m.count + ' فاتورة</span></div>' +
        '<div class="net ' + (m.net >= 0 ? 'pos' : 'neg') + '"><span class="num">' + money(m.net) + '</span></div></div>' +
        '<div class="track"><div class="fill" style="width:' + Math.max(2, (m.sales / maxS) * 100).toFixed(1) + '%"></div></div>' +
        '<div class="meta"><span>مبيعات <b class="num">' + money(m.sales) + '</b></span><span>ربح <b class="num">' + money(m.gross) + '</b></span><span>مصاريف <b class="num">' + money(m.exp) + '</b></span></div>' +
        '</div>';
    });
    h += '</div>';
  }

  if (items.length) {
    var maxP = Math.max.apply(null, items.map(function (x) { return x.profit; }).concat([1]));
    h += '<div class="sec"><h2>أعلى الأصناف ربحًا</h2></div><div class="card">';
    items.forEach(function (x, i) {
      h += '<div class="rank"><div class="idx">' + (i + 1) + '</div><div class="body">' +
        '<div class="name"><span>' + esc(x.name) + '</span><span class="num">' + money(x.profit) + '</span></div>' +
        '<div class="track"><div class="fill" style="width:' + Math.max(3, (x.profit / maxP) * 100).toFixed(1) + '%"></div></div>' +
        '<div class="sub"><span><span class="num">' + int(x.pieces) + '</span> قطعة</span><span>هامش <span class="num">' + pct(x.margin) + '</span></span></div>' +
        '</div></div>';
    });
    h += '</div>';
  }

  var recent = sortedInvoices().slice(0, 4);
  if (recent.length) {
    h += '<div class="sec"><h2>آخر الفواتير</h2><button class="link" data-act="go" data-screen="reports">التقارير</button></div><div class="card tight">';
    recent.forEach(function (inv) {
      var a = agg(inv.lines);
      h += '<div class="li"><div class="ico">' + ICON.cart + '</div><div class="b">' +
        '<div class="t">' + esc(inv.id) + (inv.date ? '' : ' <span class="tag u">غير مؤرخ</span>') + '</div>' +
        '<div class="s">' + fmtDate(inv.date) + ' · <span class="num">' + int(a.pieces) + '</span> قطعة</div></div>' +
        '<div class="amt"><span class="num">' + money(a.sales) + '</span></div></div>';
    });
    h += '</div>';
  }

  $('#screen-dash').innerHTML = h;
}
function kpi(l, v, cls) {
  return '<div class="kpi ' + cls + '"><div class="l">' + l + '</div><div class="v"><span class="num">' + v + '</span><small>ج.م</small></div></div>';
}
function it(l, v) { return '<div class="it"><span class="l">' + l + '</span><span class="v">' + v + '</span></div>'; }

/* ---------- invoice screen ---------- */
function renderInvoice() {
  var d = draft;
  var h = '';
  h += '<div class="card">' +
    '<div class="card-h"><h3>بيانات الفاتورة</h3>' + (d.existing ? '<span class="tag">تعديل ' + esc(d.existing) + '</span>' : '') + '</div>' +
    '<div class="invhead">' +
      '<div class="field"><label>رقم الفاتورة</label><input class="inp" data-bind="id" value="' + esc(d.id) + '"></div>' +
      '<div class="field"><label>التاريخ</label><input class="inp" type="date" data-bind="date" value="' + (d.date || '') + '"></div>' +
    '</div>' +
    (d.date ? '<button class="chip" data-act="clearDate">بدون تاريخ</button>' : '<span class="tag u">غير مؤرخ</span> <button class="chip" data-act="todayDate">حدد تاريخ</button>') +
    '</div>';

  var freq = freqItems(8);
  if (freq.length) {
    h += '<div class="chips">' + freq.map(function (n) {
      return '<button class="chip" data-act="quick" data-name="' + esc(n) + '">' + esc(n) + '</button>';
    }).join('') + '</div>';
  }

  h += '<div id="lines">';
  d.lines.forEach(function (l, i) { h += lineHTML(l, i); });
  h += '</div>';

  h += '<button class="addline" data-act="addLine">' + ICON.plus + ' إضافة صنف</button>';

  var a = agg(d.lines.filter(function (l) { return (l.item || '').trim(); }));
  h += '<div class="stickybar"><div class="nums">' +
    '<div>البيع <b class="num" id="sum-sale">' + money(a.sales) + '</b></div>' +
    '<div>الشراء <b class="num" id="sum-purch">' + money(a.purch) + '</b></div>' +
    '<div class="p">الربح <b class="num" id="sum-profit">' + money(a.gross) + '</b></div>' +
    '</div><button class="btn pri" data-act="saveInvoice">' + ICON.check + ' حفظ</button></div>';

  $('#screen-invoice').innerHTML = h;
}
function lineHTML(l, i) {
  var k = calcLine(l), raw = l.type === RAW;
  return '<div class="line' + (raw ? ' raw' : '') + '" data-line="' + i + '">' +
    '<div class="line-h"><div class="no">' + (i + 1) + '</div>' +
    '<button class="del" data-act="delLine" data-i="' + i + '" aria-label="حذف">' + ICON.trash + '</button></div>' +
    '<div class="field"><input class="inp" data-bind="item" data-i="' + i + '" value="' + esc(l.item) + '" placeholder="الصنف" list="itemsList" autocomplete="off"></div>' +
    '<div class="field" style="margin-top:8px"><select class="inp" data-bind="type" data-i="' + i + '">' +
      TYPES.map(function (t) { return '<option' + (t === l.type ? ' selected' : '') + '>' + t + '</option>'; }).join('') +
    '</select></div>' +
    '<div class="g3" style="margin-top:8px">' +
      '<div class="field"><label>التكلفة</label><input class="inp num" inputmode="decimal" data-bind="cost" data-i="' + i + '" value="' + esc(l.cost) + '" placeholder="0"></div>' +
      '<div class="field"><label>العدد</label><input class="inp num" inputmode="decimal" data-bind="qty" data-i="' + i + '" value="' + esc(l.qty) + '" placeholder="0"></div>' +
      '<div class="field"><label>سعر البيع</label><input class="inp num" inputmode="decimal" data-bind="price" data-i="' + i + '" value="' + esc(l.price) + '" placeholder="0"></div>' +
    '</div>' +
    '<div class="calc">' +
      '<div><i>تكلفة القطعة</i><b class="num" id="c-unit-' + i + '">' + money(k.unit) + '</b></div>' +
      '<div><i>إجمالي البيع</i><b class="num" id="c-sale-' + i + '">' + money(k.sale) + '</b></div>' +
      '<div class="p"><i>الربح</i><b class="num" id="c-profit-' + i + '">' + money(k.profit) + '</b></div>' +
      '<div><i>الهامش</i><b class="num" id="c-margin-' + i + '">' + pct(k.margin) + '</b></div>' +
    '</div>' +
    '<div class="rawhint">مكوّن خام: مش بيتحسب في المشتريات ولا في البيع — تكلفته محسوبة جوه المنتج المركب.</div>' +
    '</div>';
}
function syncLine(i) {
  var l = draft.lines[i];
  if (!l) return;
  var k = calcLine(l), card = $('.line[data-line="' + i + '"]');
  if (card) card.classList.toggle('raw', l.type === RAW);
  var u = $('#c-unit-' + i); if (u) u.textContent = money(k.unit);
  var s = $('#c-sale-' + i); if (s) s.textContent = money(k.sale);
  var p = $('#c-profit-' + i); if (p) p.textContent = money(k.profit);
  var m = $('#c-margin-' + i); if (m) m.textContent = pct(k.margin);
  syncSummary();
}
function syncSummary() {
  var a = agg(draft.lines.filter(function (l) { return (l.item || '').trim(); }));
  var s = $('#sum-sale'), p = $('#sum-purch'), r = $('#sum-profit');
  if (s) s.textContent = money(a.sales);
  if (p) p.textContent = money(a.purch);
  if (r) r.textContent = money(a.gross);
}
function saveInvoice() {
  var d = draft;
  var lines = d.lines.filter(function (l) { return (l.item || '').trim(); });
  if (!lines.length) { toast('ضيف صنف الأول'); return; }
  var id = (d.id || '').trim();
  if (!id) { toast('اكتب رقم الفاتورة'); return; }
  var dup = db.invoices.some(function (inv) { return inv.id === id && inv.id !== d.existing; });
  if (dup) { toast('رقم الفاتورة ده مستخدم'); return; }
  var rec = {
    id: id,
    date: d.date || null,
    note: (d.note || '').trim(),
    lines: lines.map(function (l) {
      return {
        item: l.item.trim(), type: l.type,
        cost: num(l.cost),
        qty: l.qty === '' ? null : num(l.qty),
        price: l.price === '' ? null : num(l.price),
        note: l.note || ''
      };
    })
  };
  var wasEdit = !!d.existing;
  if (wasEdit) {
    var idx = -1;
    for (var i = 0; i < db.invoices.length; i++) if (db.invoices[i].id === d.existing) idx = i;
    if (idx >= 0) db.invoices[idx] = rec; else db.invoices.push(rec);
  } else {
    db.invoices.push(rec);
  }
  persist();
  draft = newDraft();
  renderInvoice();
  refreshCatalogList();
  toast(wasEdit ? 'تم تعديل الفاتورة' : 'تم حفظ الفاتورة');
}
function refreshCatalogList() {
  var dl = $('#itemsList');
  if (!dl) return;
  var names = Array.from(catalog().keys()).sort();
  dl.innerHTML = names.map(function (n) { return '<option value="' + esc(n) + '">'; }).join('');
}

/* ---------- expenses ---------- */
function renderExpenses() {
  var t = totals();
  var list = db.expenses.slice().sort(function (a, b) {
    var da = a.date || '0000-00-00', dbb = b.date || '0000-00-00';
    return da < dbb ? 1 : da > dbb ? -1 : 0;
  });
  var byCat = new Map();
  db.expenses.forEach(function (e) {
    var r = byCat.get(e.cat) || { cat: e.cat, n: 0, total: 0 };
    r.n++; r.total += expAmt(e);
    byCat.set(e.cat, r);
  });
  var cats = Array.from(byCat.values()).sort(function (a, b) { return b.total - a.total; });

  var h = '<div class="hero"><div class="lbl">إجمالي المصاريف والتوالف</div>' +
    '<div class="big"><span class="num">' + money(t.expenses) + '</span><small>ج.م</small></div>' +
    '<div class="foot"><span class="badge">توالف <span class="num">' + money(t.waste) + '</span></span><span>نثريات <span class="num">' + money(t.otherExp) + '</span></span></div></div>';

  h += '<button class="btn pri block" data-act="addExpense" style="margin-bottom:14px">' + ICON.plus + ' إضافة مصروف</button>';

  if (cats.length) {
    h += '<div class="sec"><h2>حسب التصنيف</h2></div><div class="card"><div class="tblwrap"><table><thead><tr><th>التصنيف</th><th>بنود</th><th>الإجمالي</th><th>النسبة</th></tr></thead><tbody>';
    cats.forEach(function (c) {
      h += '<tr><td class="nm">' + esc(c.cat) + '</td><td class="num">' + c.n + '</td><td class="num">' + money(c.total) + '</td><td class="num">' + (t.expenses ? pct(c.total / t.expenses) : '0.00%') + '</td></tr>';
    });
    h += '</tbody></table></div></div>';
  }

  h += '<div class="sec"><h2>البنود</h2></div><div class="card tight">';
  if (!list.length) {
    h += '<div class="empty">' + ICON.empty + '<div>مفيش مصاريف مسجلة</div></div>';
  } else {
    list.forEach(function (e) {
      h += '<div class="li"><div class="ico">' + ICON.cart + '</div><div class="b">' +
        '<div class="t">' + esc(e.desc) + ' <span class="tag' + (e.cat === WASTE ? ' w' : '') + '">' + esc(e.cat) + '</span></div>' +
        '<div class="s">' + fmtDate(e.date) + (num(e.qty) ? ' · <span class="num">' + num(e.qty) + '</span> × <span class="num">' + money(num(e.amount)) + '</span>' : '') + '</div></div>' +
        '<div class="amt"><span class="num">' + money(expAmt(e)) + '</span></div>' +
        '<button class="delbtn" data-act="delExpense" data-id="' + esc(e.id) + '" aria-label="حذف">' + ICON.trash + '</button></div>';
    });
  }
  h += '</div>';
  $('#screen-expenses').innerHTML = h;
}

function openExpenseSheet() {
  var opts = CATS.map(function (c) { return '<option>' + c + '</option>'; }).join('');
  openSheet(
    '<div class="sheet-h"><h3>مصروف جديد</h3><button class="close" data-act="closeSheet">' + ICON.close + '</button></div>' +
    '<div class="field"><label>التصنيف</label><select class="inp" id="e-cat">' + opts + '</select></div>' +
    '<div class="field"><label>البيان</label><input class="inp" id="e-desc" placeholder="مثال: كشاكيل"></div>' +
    '<div class="field"><label>التاريخ</label><input class="inp" type="date" id="e-date" value="' + todayISO() + '"></div>' +
    '<div class="g3">' +
      '<div class="field"><label>الكمية</label><input class="inp num" inputmode="decimal" id="e-qty" placeholder="اختياري"></div>' +
      '<div class="field"><label>المبلغ</label><input class="inp num" inputmode="decimal" id="e-amt" placeholder="0"></div>' +
      '<div class="field"><label>الإجمالي</label><div class="inp num" id="e-total" style="background:var(--paper)">0.00</div></div>' +
    '</div>' +
    '<div class="note">للتوالف: اكتب عدد القطع وتكلفة القطعة، أو سيب الكمية فاضية واكتب المبلغ على طول.</div>' +
    '<button class="btn pri block" data-act="saveExpense">حفظ المصروف</button>'
  );
}
function updateExpTotal() {
  var q = num($('#e-qty') && $('#e-qty').value), a = num($('#e-amt') && $('#e-amt').value);
  var tot = q ? q * a : a;
  var el = $('#e-total');
  if (el) el.textContent = money(tot);
}
function saveExpense() {
  var cat = $('#e-cat').value, desc = ($('#e-desc').value || '').trim();
  var date = $('#e-date').value || null, qty = $('#e-qty').value, amt = $('#e-amt').value;
  if (!desc) { toast('اكتب البيان'); return; }
  if (!num(amt)) { toast('اكتب المبلغ'); return; }
  db.expenses.push({ id: nextExpNo(), date: date, cat: cat, desc: desc, qty: qty === '' ? null : num(qty), amount: num(amt), note: '' });
  persist(); closeSheet(); renderExpenses(); toast('تم حفظ المصروف');
}

/* ---------- reports ---------- */
function period() {
  var now = new Date(), y = now.getFullYear(), m = now.getMonth();
  if (rep.preset === 'month') {
    var last = new Date(y, m + 1, 0);
    return { from: y + '-' + pad2(m + 1) + '-01', to: y + '-' + pad2(m + 1) + '-' + pad2(last.getDate()), label: MONTHS[m] + ' ' + y };
  }
  if (rep.preset === 'prev') {
    var d = new Date(y, m - 1, 1), e = new Date(y, m, 0);
    return { from: isoOf(d), to: isoOf(e), label: MONTHS[d.getMonth()] + ' ' + d.getFullYear() };
  }
  if (rep.preset === 'd30') {
    var s = new Date(now.getTime() - 29 * 86400000);
    return { from: isoOf(s), to: isoOf(now), label: 'آخر 30 يوم' };
  }
  if (rep.preset === 'all') return { from: null, to: null, label: 'كل الفترة' };
  return { from: rep.from || null, to: rep.to || null, label: 'فترة مخصصة' };
}
function inPeriod(inv) {
  var p = period();
  if (!p.from && !p.to) return true;
  if (!inv.date) return !!rep.undated;
  return (!p.from || inv.date >= p.from) && (!p.to || inv.date <= p.to);
}
function periodInvoices() {
  return sortedInvoices().filter(inPeriod);
}
function periodExpenses() {
  var p = period();
  return db.expenses.filter(function (e) {
    if (!p.from && !p.to) return true;
    if (!e.date) return !!rep.undated;
    return (!p.from || e.date >= p.from) && (!p.to || e.date <= p.to);
  }).sort(function (a, b) { return (a.date || '') < (b.date || '') ? 1 : -1; });
}
function renderReports() {
  var p = period(), invs = periodInvoices(), exps = periodExpenses();
  var lines = [];
  invs.forEach(function (inv) { inv.lines.forEach(function (l) { lines.push(l); }); });
  var a = agg(lines);
  var exp = exps.reduce(function (s, e) { return s + expAmt(e); }, 0);
  var net = a.gross - exp;
  var items = itemStats(lines);

  var h = '<div class="print-only" style="margin-bottom:12px"><div style="font-size:18px;font-weight:600">تقرير ' + esc(p.label) + '</div><div style="font-size:12px;color:#666">' + (p.from || 'البداية') + ' — ' + (p.to || 'النهاية') + ' · طُبع في ' + fmtDate(todayISO()) + '</div></div>';

  h += '<div class="seg no-print">' +
    segBtn('month', 'هذا الشهر') + segBtn('prev', 'الشهر اللي فات') + segBtn('d30', 'آخر 30 يوم') + segBtn('all', 'كل الفترة') + segBtn('custom', 'مخصص') +
    '</div>';

  if (rep.preset === 'custom') {
    h += '<div class="card"><div class="invhead">' +
      '<div class="field"><label>من</label><input class="inp" type="date" data-rep="from" value="' + (rep.from || '') + '"></div>' +
      '<div class="field"><label>إلى</label><input class="inp" type="date" data-rep="to" value="' + (rep.to || '') + '"></div>' +
      '</div></div>';
  }

  h += '<div class="hero"><div class="lbl">صافي الربح — ' + esc(p.label) + '</div>' +
    '<div class="big"><span class="num">' + money(net) + '</span><small>ج.م</small></div>' +
    '<div class="foot"><span class="badge"><span class="num">' + invs.length + '</span> فاتورة</span><span>هامش <span class="num">' + (a.sales ? pct(net / a.sales) : '0.00%') + '</span></span></div></div>';

  h += '<div class="grid2">' +
    kpi('المبيعات', money(a.sales), 'accent') +
    kpi('المشتريات', money(a.purch), '') +
    kpi('ربح البضاعة', money(a.gross), 'accent') +
    kpi('المصاريف', money(exp), 'warn') +
    '</div>';

  h += '<div class="strip">' +
    it('عدد الفواتير', '<span class="num">' + invs.length + '</span>') +
    it('القطع', '<span class="num">' + int(a.pieces) + '</span>') +
    it('هامش البضاعة', '<span class="num">' + (a.sales ? pct(a.gross / a.sales) : '0.00%') + '</span>') +
    it('متوسط الفاتورة', '<span class="num">' + money(invs.length ? a.sales / invs.length : 0) + '</span>') +
    '</div>';

  h += '<div class="btnrow no-print"><button class="btn sec" data-act="exportCsv">' + ICON.dl + ' تصدير CSV</button><button class="btn sec" data-act="print">' + ICON.print + ' طباعة</button></div>';

  h += '<div class="sec"><h2>الفواتير</h2></div><div class="card tight">';
  if (!invs.length) h += '<div class="empty">' + ICON.empty + '<div>مفيش فواتير في الفترة دي</div></div>';
  else invs.forEach(function (inv) {
    var x = agg(inv.lines);
    h += '<div class="li" data-act="openInvoice" data-id="' + esc(inv.id) + '" style="cursor:pointer"><div class="ico">' + ICON.cart + '</div><div class="b">' +
      '<div class="t">' + esc(inv.id) + (inv.date ? '' : ' <span class="tag u">غير مؤرخ</span>') + '</div>' +
      '<div class="s">' + fmtDate(inv.date) + ' · ربح <span class="num">' + money(x.gross) + '</span></div></div>' +
      '<div class="amt"><span class="num">' + money(x.sales) + '</span></div></div>';
  });
  h += '</div>';

  if (items.length) {
    h += '<div class="sec"><h2>الأصناف</h2></div><div class="card"><div class="tblwrap"><table><thead><tr><th>الصنف</th><th>قطع</th><th>بيع</th><th>ربح</th><th>هامش</th></tr></thead><tbody>';
    items.forEach(function (x) {
      h += '<tr><td class="nm">' + esc(x.name) + '</td><td class="num">' + int(x.pieces) + '</td><td class="num">' + money(x.sales) + '</td><td class="num">' + money(x.profit) + '</td><td class="num">' + pct(x.margin) + '</td></tr>';
    });
    h += '<tr class="sum"><td>الإجمالي</td><td class="num">' + int(a.pieces) + '</td><td class="num">' + money(a.sales) + '</td><td class="num">' + money(a.gross) + '</td><td class="num">' + (a.sales ? pct(a.gross / a.sales) : '0.00%') + '</td></tr>';
    h += '</tbody></table></div></div>';
  }

  h += '<div class="sec"><h2>المصاريف</h2><span class="sub">' + money(exp) + ' ج.م</span></div><div class="card tight">';
  if (!exps.length) h += '<div class="empty">' + ICON.empty + '<div>مفيش مصاريف في الفترة دي</div></div>';
  else exps.forEach(function (e) {
    h += '<div class="li"><div class="ico">' + ICON.cart + '</div><div class="b">' +
      '<div class="t">' + esc(e.desc) + ' <span class="tag' + (e.cat === WASTE ? ' w' : '') + '">' + esc(e.cat) + '</span></div>' +
      '<div class="s">' + fmtDate(e.date) + '</div></div><div class="amt"><span class="num">' + money(expAmt(e)) + '</span></div></div>';
  });
  h += '</div>';

  $('#screen-reports').innerHTML = h;
}
function segBtn(k, label) { return '<button data-act="preset" data-preset="' + k + '" class="' + (rep.preset === k ? 'on' : '') + '">' + label + '</button>'; }

function download(name, content, mime) {
  var b = new Blob([content], { type: mime + ';charset=utf-8' });
  var u = URL.createObjectURL(b);
  var a = document.createElement('a');
  a.href = u; a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(u); if (a.parentNode) a.parentNode.removeChild(a); }, 1200);
}
function exportCsv() {
  var invs = periodInvoices();
  var rows = [['رقم الفاتورة', 'التاريخ', 'الشهر', 'الصنف', 'نوع الصنف', 'التكلفة', 'العدد', 'تكلفة القطعة', 'سعر البيع', 'إجمالي البيع', 'الربح', 'الهامش']];
  invs.forEach(function (inv) {
    inv.lines.forEach(function (l) {
      var k = calcLine(l);
      rows.push([inv.id, inv.date || 'غير مؤرخ', monthKey(inv.date), l.item, l.type, num(l.cost),
        l.qty === null || l.qty === '' ? '' : num(l.qty), k.unit.toFixed(2), num(l.price),
        k.sale.toFixed(2), k.profit.toFixed(2), (k.margin * 100).toFixed(2) + '%']);
    });
  });
  var csv = rows.map(function (r) {
    return r.map(function (c) { return '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"'; }).join(',');
  }).join('\r\n');
  download('canteen-report-' + todayISO() + '.csv', '\ufeff' + csv, 'text/csv');
  toast('تم تصدير الملف');
}
function backup() {
  download('canteen-backup-' + todayISO() + '.json', JSON.stringify(db, null, 1), 'application/json');
  toast('تم تنزيل النسخة');
}

/* ---------- sheets ---------- */
function openSheet(html) {
  var m = $('#modal');
  m.innerHTML = '<div class="sheet"><div class="grab"></div>' + html + '</div>';
  m.classList.remove('hidden');
  m.onclick = function (e) { if (e.target === m) closeSheet(); };
}
function closeSheet() { var m = $('#modal'); m.classList.add('hidden'); m.innerHTML = ''; }

function openInvoice(id) {
  var inv = null;
  for (var i = 0; i < db.invoices.length; i++) if (db.invoices[i].id === id) inv = db.invoices[i];
  if (!inv) return;
  var a = agg(inv.lines);
  var h = '<div class="sheet-h"><h3>' + esc(inv.id) + '</h3><button class="close" data-act="closeSheet">' + ICON.close + '</button></div>';
  h += '<div class="card tight" style="margin-bottom:10px">';
  inv.lines.forEach(function (l) {
    var k = calcLine(l);
    h += '<div class="li"><div class="b"><div class="t">' + esc(l.item) +
      (l.type === RAW ? ' <span class="tag w">مكوّن خام</span>' : l.type === T_COMP ? ' <span class="tag">مركب</span>' : '') + '</div>' +
      '<div class="s"><span class="num">' + (num(l.qty) || 0) + '</span> × <span class="num">' + money(num(l.price)) + '</span>' +
      (num(l.cost) ? ' · شراء <span class="num">' + money(num(l.cost)) + '</span>' : '') + '</div>' +
      (l.note ? '<div class="s" style="color:#a08a5e">' + esc(l.note) + '</div>' : '') + '</div>' +
      '<div class="amt"><span class="num">' + money(k.sale) + '</span></div></div>';
  });
  h += '</div>';
  h += '<div class="card" style="margin-bottom:12px">' +
    '<div class="kv"><span class="k">التاريخ</span><span class="v">' + fmtDate(inv.date) + '</span></div>' +
    '<div class="kv"><span class="k">إجمالي البيع</span><span class="v num">' + money(a.sales) + '</span></div>' +
    '<div class="kv"><span class="k">إجمالي الشراء</span><span class="v num">' + money(a.purch) + '</span></div>' +
    '<div class="kv"><span class="k">الربح</span><span class="v num pos">' + money(a.gross) + '</span></div>' +
    '<div class="kv"><span class="k">الهامش</span><span class="v num">' + (a.sales ? pct(a.gross / a.sales) : '0.00%') + '</span></div>' +
    '</div>';
  h += '<div class="btnrow"><button class="btn sec" data-act="editInvoice" data-id="' + esc(inv.id) + '">تعديل</button>' +
    '<button class="btn dan" data-act="askDeleteInvoice" data-id="' + esc(inv.id) + '">حذف</button></div>';
  openSheet(h);
}
function askDeleteInvoice(id) {
  openSheet('<div class="sheet-h"><h3>حذف ' + esc(id) + '؟</h3><button class="close" data-act="closeSheet">' + ICON.close + '</button></div>' +
    '<div class="note">الفاتورة وكل أصنافها هتتشال من الحساب نهائي.</div>' +
    '<div class="btnrow"><button class="btn sec" data-act="closeSheet">إلغاء</button><button class="btn dan" data-act="delInvoice" data-id="' + esc(id) + '">حذف</button></div>');
}
function openSettings() {
  var t = totals();
  openSheet('<div class="sheet-h"><h3>الإعدادات</h3><button class="close" data-act="closeSheet">' + ICON.close + '</button></div>' +
    '<div class="card" style="margin-bottom:12px">' +
      '<div class="kv"><span class="k">الفواتير</span><span class="v num">' + db.invoices.length + '</span></div>' +
      '<div class="kv"><span class="k">البنود والمصاريف</span><span class="v num">' + (allLines().length + db.expenses.length) + '</span></div>' +
      '<div class="kv"><span class="k">صافي الربح</span><span class="v num">' + money(t.net) + '</span></div>' +
    '</div>' +
    '<div class="btnrow"><button class="btn sec" data-act="backup">' + ICON.dl + ' نسخة احتياطية</button>' +
    '<button class="btn sec" data-act="pickImport">' + ICON.up + ' استيراد</button></div>' +
    '<input type="file" id="importFile" accept="application/json,.json" class="hidden">' +
    '<div class="note">البيانات محفوظة على الجهاز ده لوحده. نزّل نسخة احتياطية كل فترة، لأن مسح بيانات المتصفح بيمسحها.</div>' +
    '<div class="sec" style="margin:16px 4px 8px"><h2>عن التطبيق</h2></div>' +
    '<div class="card" style="font-size:13px;color:var(--muted);line-height:1.7">' +
      'الحساب زي ملف الإكسل بالحرف: <b style="color:var(--ink-2)">المكوّن الخام</b> مش بيتحسب في المشتريات ولا في البيع، لأن تكلفته محسوبة جوه المنتج المركب. صافي الربح = ربح البضاعة − المصاريف والتوالف.' +
      '<div style="margin-top:8px">الإصدار 1.0</div>' +
    '</div>' +
    '<button class="btn dan block" data-act="askReset" style="margin-top:4px">رجوع لبيانات الملف الأصلي</button>');
}

/* ---------- actions ---------- */
function go(s) {
  screen = s;
  $$('.screen').forEach(function (el) { el.classList.toggle('on', el.id === 'screen-' + s); });
  $$('.tab').forEach(function (b) { b.classList.toggle('on', b.dataset.screen === s); });
  if (s === 'invoice' && !draft) draft = newDraft();
  if (location.hash !== '#' + s) { try { history.replaceState(null, '', '#' + s); } catch (e) {} }
  render();
  window.scrollTo(0, 0);
}
function render() {
  if (screen === 'dash') renderDash();
  else if (screen === 'invoice') renderInvoice();
  else if (screen === 'expenses') renderExpenses();
  else if (screen === 'reports') renderReports();
}

document.addEventListener('click', function (e) {
  var b = e.target.closest ? e.target.closest('[data-act]') : null;
  if (!b) return;
  var act = b.dataset.act;
  if (act === 'go') { go(b.dataset.screen); return; }
  if (act === 'addLine') {
    draft.lines.push(emptyLine()); renderInvoice();
    var ls = $$('#lines .line');
    if (ls.length) { var inp = ls[ls.length - 1].querySelector('[data-bind="item"]'); if (inp) inp.focus(); }
    return;
  }
  if (act === 'delLine') { var i = +b.dataset.i; draft.lines.splice(i, 1); if (!draft.lines.length) draft.lines.push(emptyLine()); renderInvoice(); return; }
  if (act === 'quick') {
    var name = b.dataset.name, cat = catalog().get(name) || { type: T_DIRECT, price: 0 };
    var last = draft.lines[draft.lines.length - 1];
    if (last && (last.item || '').trim()) { draft.lines.push(emptyLine()); last = draft.lines[draft.lines.length - 1]; }
    last.item = name; last.type = cat.type; if (!last.price) last.price = cat.price || '';
    renderInvoice(); syncSummary();
    return;
  }
  if (act === 'clearDate') { draft.date = null; renderInvoice(); return; }
  if (act === 'todayDate') { draft.date = todayISO(); renderInvoice(); return; }
  if (act === 'saveInvoice') { saveInvoice(); return; }
  if (act === 'addExpense') { openExpenseSheet(); return; }
  if (act === 'saveExpense') { saveExpense(); return; }
  if (act === 'delExpense') {
    var id = b.dataset.id;
    db.expenses = db.expenses.filter(function (x) { return x.id !== id; });
    persist(); renderExpenses(); toast('تم الحذف'); return;
  }
  if (act === 'openInvoice') { openInvoice(b.dataset.id); return; }
  if (act === 'editInvoice') {
    var inv = null;
    for (var k = 0; k < db.invoices.length; k++) if (db.invoices[k].id === b.dataset.id) inv = db.invoices[k];
    if (inv) {
      draft = {
        id: inv.id, date: inv.date || null, note: inv.note || '', existing: inv.id,
        lines: inv.lines.map(function (l) { return { item: l.item, type: l.type, cost: l.cost === null ? '' : l.cost, qty: l.qty === null ? '' : l.qty, price: l.price === null ? '' : l.price, note: l.note || '' }; })
      };
      closeSheet(); go('invoice');
    }
    return;
  }
  if (act === 'askDeleteInvoice') { askDeleteInvoice(b.dataset.id); return; }
  if (act === 'delInvoice') {
    var did = b.dataset.id;
    db.invoices = db.invoices.filter(function (x) { return x.id !== did; });
    persist(); closeSheet(); render(); toast('تم حذف الفاتورة'); return;
  }
  if (act === 'preset') { rep.preset = b.dataset.preset; renderReports(); return; }
  if (act === 'exportCsv') { exportCsv(); return; }
  if (act === 'print') { window.print(); return; }
  if (act === 'backup') { backup(); return; }
  if (act === 'pickImport') { var f = $('#importFile'); if (f) f.click(); return; }
  if (act === 'askReset') {
    openSheet('<div class="sheet-h"><h3>رجوع لبيانات الملف الأصلي؟</h3><button class="close" data-act="closeSheet">' + ICON.close + '</button></div>' +
      '<div class="note">أي فاتورة أو مصروف ضفته بعد كده هيتشال. نزّل نسخة احتياطية الأول لو محتاجها.</div>' +
      '<div class="btnrow"><button class="btn sec" data-act="closeSheet">إلغاء</button><button class="btn dan" data-act="reset">تأكيد</button></div>');
    return;
  }
  if (act === 'reset') {
    db = clone(window.SEED); persist(); draft = newDraft(); closeSheet(); render(); refreshCatalogList(); toast('رجعنا لبيانات الملف'); return;
  }
  if (act === 'settings') { openSettings(); return; }
  if (act === 'closeSheet') { closeSheet(); return; }
});

document.addEventListener('input', function (e) {
  var el = e.target;
  if (el.id === 'e-qty' || el.id === 'e-amt') { updateExpTotal(); return; }
  if (el.hasAttribute && el.hasAttribute('data-bind')) {
    var f = el.dataset.bind, i = el.dataset.i;
    if (i !== undefined && i !== '') { draft.lines[+i][f] = el.value; syncLine(+i); }
    else if (f === 'id' || f === 'note') { draft[f] = el.value; }
  }
});

document.addEventListener('change', function (e) {
  var el = e.target;
  if (el.id === 'importFile') {
    var file = el.files && el.files[0];
    if (!file) return;
    var r = new FileReader();
    r.onload = function () {
      try {
        var d = JSON.parse(String(r.result));
        if (!d || !Array.isArray(d.invoices) || !Array.isArray(d.expenses)) throw 0;
        db = d; persist(); closeSheet(); draft = newDraft(); refreshCatalogList(); render(); toast('تم استيراد النسخة');
      } catch (err) { toast('الملف مش نسخة صالحة'); }
    };
    r.readAsText(file);
    return;
  }
  if (el.hasAttribute && el.hasAttribute('data-bind')) {
    var f = el.dataset.bind, i = el.dataset.i;
    if (i !== undefined && i !== '') {
      var line = draft.lines[+i];
      line[f] = el.value;
      if (f === 'item') {
        var cat = catalog().get(el.value.trim());
        if (cat) {
          if (!num(line.price) && cat.price) {
            line.price = cat.price;
            var pi = document.querySelector('.line[data-line="' + i + '"] [data-bind="price"]');
            if (pi) pi.value = cat.price;
          }
          if (!num(line.cost) && !num(line.qty)) {
            line.type = cat.type;
            var ti = document.querySelector('.line[data-line="' + i + '"] [data-bind="type"]');
            if (ti) ti.value = cat.type;
          }
        }
      }
      syncLine(+i);
    } else if (f === 'date') { draft.date = el.value || null; renderInvoice(); }
    return;
  }
  if (el.hasAttribute && el.hasAttribute('data-rep')) {
    rep[el.dataset.rep] = el.value || '';
    renderReports();
  }
});

window.addEventListener('hashchange', function () {
  var h = (location.hash || '').replace('#', '');
  if (['dash', 'invoice', 'expenses', 'reports'].indexOf(h) >= 0 && h !== screen) go(h);
});

/* ---------- init ---------- */
db = loadDb();
draft = newDraft();
refreshCatalogList();
var startHash = (location.hash || '').replace('#', '');
go(['dash', 'invoice', 'expenses', 'reports'].indexOf(startHash) >= 0 ? startHash : 'dash');
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  });
}
})();
