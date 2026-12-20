/* الكانتين — فواتير وأرباح · الإصدار 2 */
(function () {
'use strict';

var RAW = 'مكون خام (لا يُجمع)';
var T_DIRECT = 'بيع مباشر';
var T_COMP = 'منتج مركب';
var WASTE = 'توالف وهالك';
var CATS = ['ضيافة', 'أدوات مكتبية', 'أدوات نظافة', 'نثريات', 'نقل ومواصلات', 'صيانة ومرافق', 'عجز / خصومات', WASTE, 'أخرى'];
var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
var UNDATED = 'غير مؤرخ';
var KEY = 'canteen.db.v2';
var KEY_V1 = 'canteen.db.v1';
var DEF_START = 18;
var RANGE_START = '2026-11-08', RANGE_END = '2026-12-18';
var BUILD = 'v15';

var SOURCES = {
  grocery: { k: 'grocery', label: 'الفواتير', sub: 'البقالة', add: 'إضافة فاتورة', prefix: 'فاتورة' },
  buffet: { k: 'buffet', label: 'بوفيه', sub: 'المشاريب', add: 'إضافة خامات', prefix: 'بوفيه' },
  made: { k: 'made', label: 'مصنعات', sub: 'السندوتشات', add: 'إضافة خامات', prefix: 'مصنعات' }
};
var SRC_ORDER = ['grocery', 'buffet', 'made'];

var ICON = {
  trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M9.5 7V5h5v2M6.5 7l.8 13h9.4l.8-13"/><path d="M10.5 11v5M13.5 11v5"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  dl: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 20h14"/></svg>',
  up: '<svg viewBox="0 0 24 24"><path d="M12 20V9M7.5 13L12 8.5 16.5 13M5 4h14"/></svg>',
  print: '<svg viewBox="0 0 24 24"><path d="M7 9V4h10v5M7 18H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><path d="M7 14h10v6H7z"/></svg>',
  cart: '<svg viewBox="0 0 24 24"><path d="M3 4h2.2l2.3 11h10.6l2-8H6"/><circle cx="9.5" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/></svg>',
  cup: '<svg viewBox="0 0 24 24"><path d="M5 7h11v7a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z"/><path d="M16 9h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M4 21h13"/></svg>',
  sand: '<svg viewBox="0 0 24 24"><path d="M3 15h18a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z"/><path d="M6 15c1-4 3-6 6-6s5 2 6 6"/><path d="M3 19.5h18"/></svg>',
  empty: '<svg viewBox="0 0 24 24"><path d="M5 3.5h14v17l-2.3-1.6L14.4 20 12 18.4 9.6 20l-2.3-1.5L5 20.5z"/><path d="M9 9h6M9 13h4"/></svg>',
  scale: '<svg viewBox="0 0 24 24"><path d="M12 4v16M6 20h12"/><path d="M4 8h6l-3 6a3 3 0 0 0 6 0L10 8"/><path d="M14 8h6l-3 6a3 3 0 0 0 6 0l-3-6"/></svg>',
  left: '<svg viewBox="0 0 24 24"><path d="M14 6l-6 6 6 6"/></svg>',
  cal: '<svg viewBox="0 0 24 24"><path d="M4 6.5h16v13H4z"/><path d="M4 10.5h16M8 4.5v3.5M16 4.5v3.5"/></svg>',
  right: '<svg viewBox="0 0 24 24"><path d="M10 6l6 6-6 6"/></svg>'
};
var SRC_ICON = { grocery: ICON.cart, buffet: ICON.cup, made: ICON.sand };

var db, screen = 'dash', draft = null, view = { key: null, all: false };

/* ---------- utils ---------- */
function num(v) {
  if (v === null || v === undefined || v === '') return 0;
  var n = parseFloat(String(v).replace(/[^\d.\-]/g, ''));
  return isNaN(n) ? 0 : n;
}
function round2(n) { return Math.round((n + Number.EPSILON) * 100) / 100; }
function money(n) { return round2(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function int(n) { return Math.round(n).toLocaleString('en-US'); }
function numStr(n) {
  var v = round2(n);
  return (Math.abs(v - Math.round(v)) < 0.005 ? String(Math.round(v)) : v.toFixed(2));
}
function pct(n) { return (n * 100).toFixed(2) + '%'; }
function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function pad2(n) { return String(n).padStart(2, '0'); }
function isoOf(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function todayISO() { return isoOf(new Date()); }
function dmy(iso, withYear) {
  var d = new Date(iso + 'T00:00:00');
  if (isNaN(d.getTime())) return UNDATED;
  return d.getDate() + ' ' + MONTHS[d.getMonth()] + (withYear ? ' ' + d.getFullYear() : '');
}
function fmtDate(iso) { return iso ? dmy(iso, true) : UNDATED; }
function invLabel(n) {
  if (!n) return 'لا فواتير';
  if (n === 1) return 'فاتورة واحدة';
  if (n === 2) return 'فاتورتان';
  if (n <= 10) return int(n) + ' فواتير';
  return int(n) + ' فاتورة';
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

/* ---------- periods (18 → 18) ---------- */
function startDay() {
  var d = parseInt(db && db.settings && db.settings.startDay, 10);
  return (d >= 1 && d <= 28) ? d : DEF_START;
}
function periodByKey(key) {
  var s = new Date(key + 'T00:00:00');
  var n = new Date(s.getFullYear(), s.getMonth() + 1, startDay());
  var e = new Date(n.getTime() - 86400000);
  return { key: isoOf(s), start: isoOf(s), end: isoOf(e) };
}
function periodOfDate(iso) {
  var d = new Date(String(iso) + 'T00:00:00');
  if (isNaN(d.getTime())) return null;
  var sd = startDay(), y = d.getFullYear(), m = d.getMonth();
  var s = new Date(y, m, sd);
  if (d.getTime() < s.getTime()) s = new Date(y, m - 1, sd);
  return periodByKey(isoOf(s));
}
function currentPeriod() { return periodOfDate(todayISO()); }
function prevKey(key) { var d = new Date(key + 'T00:00:00'); return isoOf(new Date(d.getFullYear(), d.getMonth() - 1, startDay())); }
function nextKey(key) { var d = new Date(key + 'T00:00:00'); return isoOf(new Date(d.getFullYear(), d.getMonth() + 1, startDay())); }
function addDays(iso, n) { var d = new Date(String(iso) + 'T00:00:00'); d.setDate(d.getDate() + n); return isoOf(d); }
function isDate(v) { return /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')); }
function customRange() {
  var r = db && db.settings && db.settings.range;
  if (!r || !isDate(r.start) || !isDate(r.end)) return null;
  return r.start <= r.end ? { start: r.start, end: r.end } : { start: r.end, end: r.start };
}
function rangeKey(r) { return 'range:' + r.start + '_' + r.end; }
function closeKeyOf(p) {
  if (!p || p.all) return null;
  if (!p.custom) return p.key;
  var std = periodOfDate(p.start);
  return (std && std.key === p.start) ? p.start : rangeKey(p);
}
function undNoteHTML(c) {
  var ui = c.undatedInv ? undatedInvoices() : [];
  var ue = c.undatedExp ? undatedExpenses() : [];
  if (!ui.length && !ue.length) return '';
  var parts = [];
  if (ui.length) {
    var us = agg(allLines(ui));
    parts.push(int(ui.length) + ' فاتورة غير مؤرخة (مبيعات <b class="num">' + money(us.sales) + '</b> — شراء <b class="num">' + money(us.purch) + '</b>)');
  }
  if (ue.length) parts.push(int(ue.length) + ' نثريات غير مؤرخة (<b class="num">' + money(ue.reduce(function (s, e) { return s + expAmt(e); }, 0)) + '</b>)');
  return '<div class="note">الأرقام دي ضامّة ' + parts.join(' و') + '، عشان الإجمالي يطابق ملفه. <b>مفيش أي تاريخ اتغيّر.</b></div>';
}
function periodShort(p) {
  var y1 = p.start.slice(0, 4), y2 = p.end.slice(0, 4);
  return dmy(p.start, y1 !== y2) + ' — ' + dmy(p.end, true);
}
function periodLong(p) { return dmy(p.start, true) + ' — ' + dmy(p.end, true); }
function viewPeriod() {
  if (view.all) return { key: 'all', start: null, end: null, all: true };
  var cr = customRange();
  if (cr) return { key: rangeKey(cr), start: cr.start, end: cr.end, custom: true };
  return periodByKey(view.key || currentPeriod().key);
}
function periodKeysWithData() {
  var keys = {};
  function add(iso) { var p = iso ? periodOfDate(iso) : null; if (p) keys[p.key] = 1; }
  db.invoices.forEach(function (i) { add(i.date); });
  db.expenses.forEach(function (e) { add(e.date); });
  Object.keys(db.closings || {}).forEach(function (k) { if (isDate(k)) keys[k] = 1; });
  var cp = currentPeriod();
  if (cp) keys[cp.key] = 1;
  return Object.keys(keys).sort().reverse();
}

/* ---------- storage ---------- */
function clone(o) { return JSON.parse(JSON.stringify(o)); }
function blankDb() { return { v: 2, settings: { startDay: DEF_START, range: null, rangeMigrated: false }, invoices: [], expenses: [], closings: {} }; }
function migrate(d) {
  var out = blankDb();
  if (!d || typeof d !== 'object') return out;
  out.settings.startDay = (d.settings && d.settings.startDay) || DEF_START;
  var rr = d.settings && d.settings.range;
  if (rr && isDate(rr.start) && isDate(rr.end)) out.settings.range = { start: rr.start, end: rr.end };
  else if (!(d.settings && d.settings.rangeMigrated)) out.settings.range = { start: RANGE_START, end: RANGE_END };
  out.settings.rangeMigrated = true;
  out.invoices = (Array.isArray(d.invoices) ? d.invoices : []).map(function (inv) {
    return {
      id: inv.id, date: inv.date || null, source: SOURCES[inv.source] ? inv.source : 'grocery',
      note: inv.note || '',
      lines: (Array.isArray(inv.lines) ? inv.lines : []).map(function (l) {
        return { item: l.item || '', type: l.type || T_DIRECT, cost: l.cost === undefined ? '' : l.cost, qty: l.qty === undefined ? '' : l.qty, price: l.price === undefined ? '' : l.price, note: l.note || '' };
      })
    };
  });
  out.expenses = (Array.isArray(d.expenses) ? d.expenses : []).map(function (e) {
    return { id: e.id, date: e.date || null, cat: e.cat || 'نثريات', desc: e.desc || '', qty: e.qty === undefined ? null : e.qty, amount: e.amount, note: e.note || '' };
  });
  out.closings = (d.closings && typeof d.closings === 'object') ? d.closings : {};
  Object.keys(out.closings).forEach(function (k) {
    var c = out.closings[k] || {};
    out.closings[k] = { cash: c.cash === undefined ? '' : c.cash, credit: c.credit === undefined ? '' : c.credit, carried: Array.isArray(c.carried) ? c.carried : [], undated: !!c.undated, undatedInv: !!c.undatedInv };
  });
  return out;
}
function loadDb() {
  try {
    var raw = localStorage.getItem(KEY);
    if (raw) return migrate(JSON.parse(raw));
  } catch (e) {}
  try {
    var old = localStorage.getItem(KEY_V1);
    if (old) {
      var m = migrate(JSON.parse(old));
      try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e2) {}
      return m;
    }
  } catch (e) {}
  var seed = clone(window.SEED || { invoices: [], expenses: [] });
  return migrate(seed);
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
function allLines(invs) {
  var out = [], list = invs || db.invoices;
  for (var i = 0; i < list.length; i++) for (var j = 0; j < list[i].lines.length; j++) out.push(list[i].lines[j]);
  return out;
}
function srcStats(invs) {
  var o = {};
  SRC_ORDER.forEach(function (k) { o[k] = { sales: 0, profit: 0, cost: 0, pieces: 0, count: 0 }; });
  (invs || []).forEach(function (inv) {
    var s = o[inv.source] || o.grocery, a = agg(inv.lines);
    s.sales += a.sales; s.profit += a.gross; s.cost += a.purch; s.pieces += a.pieces;
    if (a.purch > 0) s.count++;
  });
  return o;
}

/* ---------- closing / balance ---------- */
function closingOf(key) {
  var c = (db.closings || {})[key];
  var isRange = String(key).indexOf('range:') === 0;
  if (!c) c = db.closings[key] = { cash: '', credit: '', carried: [], undated: isRange, undatedInv: isRange };
  if (!Array.isArray(c.carried)) c.carried = [];
  if (c.undatedInv === undefined) c.undatedInv = false;
  return c;
}
function carriedValue(items) {
  return (items || []).reduce(function (s, x) { return s + num(x.qty) * num(x.price); }, 0);
}
function openingOf(p) {
  if (!p || p.all || !p.start) return 0;
  var prev = periodOfDate(addDays(p.start, -1));
  var c = prev ? (db.closings || {})[prev.key] : null;
  return c ? carriedValue(c.carried) : 0;
}
function invIn(p) {
  if (!p || p.all) return db.invoices.slice();
  return db.invoices.filter(function (i) { return i.date && i.date >= p.start && i.date <= p.end; });
}
function expIn(p) {
  if (!p || p.all) return db.expenses.slice();
  return db.expenses.filter(function (e) { return e.date && e.date >= p.start && e.date <= p.end; });
}
function undatedInvoices() { return db.invoices.filter(function (i) { return !i.date; }); }
function undatedExpenses() { return db.expenses.filter(function (e) { return !e.date; }); }

function periodCalc(p) {
  var invs = invIn(p), exps = expIn(p);
  var closing = (p && !p.all) ? closingOf(closeKeyOf(p)) : { cash: '', credit: '', carried: [], undated: false, undatedInv: false };
  if (!p.all && closing.undatedInv) invs = invs.concat(undatedInvoices());
  var st = srcStats(invs);
  var expList = exps.slice();
  var und = undatedExpenses();
  if (closing.undated) expList = expList.concat(und);
  var expTotal = 0, waste = 0;
  expList.forEach(function (e) { var v = expAmt(e); expTotal += v; if (e.cat === WASTE) waste += v; });
  var nath = expTotal - waste;
  var opening = openingOf(p);
  var closeStock = carriedValue(closing.carried);
  var sales = st.grocery.sales + st.buffet.sales + st.made.sales;
  var profit = st.grocery.profit + st.buffet.profit + st.made.profit;
  var cash = num(closing.cash), credit = num(closing.credit);
  var worked = opening + sales;
  var received = cash + credit + nath + waste + closeStock;
  return {
    p: p, st: st, invs: invs, exps: exps, expTotal: expTotal, nath: nath, waste: waste,
    expList: expList, undatedExp: !!closing.undated, undatedInv: !!closing.undatedInv,
    opening: opening, closeStock: closeStock, sales: sales, profit: profit,
    cash: cash, credit: credit, worked: worked, received: received, diff: received - worked,
    net: profit - expTotal - closeStock, invCount: invs.length,
    pieces: st.grocery.pieces + st.buffet.pieces + st.made.pieces,
    gm: sales ? profit / sales : 0
  };
}
function totalsAll() {
  var c = periodCalc({ key: 'all', all: true, start: null, end: null });
  c.net = c.profit - c.expTotal;
  c.worked = c.sales; c.received = c.sales;
  return c;
}

/* ---------- catalog / helpers ---------- */
function catalog() {
  var m = new Map();
  for (var i = 0; i < db.invoices.length; i++) {
    var inv = db.invoices[i];
    for (var j = 0; j < inv.lines.length; j++) {
      var l = inv.lines[j], name = (l.item || '').trim();
      if (!name || l.type === RAW) continue;
      var q = num(l.qty), c = num(l.cost);
      m.set(name, { name: name, qty: q, cost: c, price: num(l.price), unit: q ? c / q : null });
    }
  }
  return m;
}
function freqItems(limit, source) {
  var c = new Map();
  for (var i = 0; i < db.invoices.length; i++) {
    var inv = db.invoices[i];
    if (source && inv.source !== source) continue;
    for (var j = 0; j < inv.lines.length; j++) {
      var n = (inv.lines[j].item || '').trim();
      if (n && inv.lines[j].type !== RAW) c.set(n, (c.get(n) || 0) + 1);
    }
  }
  return Array.from(c.entries()).sort(function (a, b) { return b[1] - a[1]; }).slice(0, limit || 8).map(function (x) { return x[0]; });
}
function nextNo(source) {
  var pre = (SOURCES[source] || SOURCES.grocery).prefix, max = 0;
  db.invoices.forEach(function (inv) {
    if ((inv.source || 'grocery') !== source) return;
    var m = new RegExp('^' + pre + '-(\\d+)$').exec(inv.id || '');
    if (m) max = Math.max(max, parseInt(m[1], 10));
  });
  return pre + '-' + pad2(max + 1);
}
function nextExpNo() {
  var max = 0;
  db.expenses.forEach(function (e) {
    var m = /^م-(\d+)$/.exec(e.id || '');
    if (m) max = Math.max(max, parseInt(m[1], 10));
  });
  return 'م-' + pad2(max + 1);
}
function emptyLine() { return { item: '', type: T_DIRECT, cost: '', qty: '', price: '', note: '' }; }
function newDraft(source) {
  return { id: nextNo(source || 'grocery'), date: todayISO(), source: source || 'grocery', note: '', lines: [emptyLine()], existing: null };
}
function lineComplete(l) { return !!(l.item || '').trim() && num(l.qty) > 0 && num(l.cost) > 0 && num(l.price) > 0; }
function sortedInvoices(list) {
  return (list || db.invoices).map(function (inv, i) { return { inv: inv, i: i }; }).sort(function (a, b) {
    var da = a.inv.date || '0000-00-00', dbb = b.inv.date || '0000-00-00';
    if (da === dbb) return b.i - a.i;
    return da < dbb ? 1 : -1;
  }).map(function (x) { return x.inv; });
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
function pnHTML(p) {
  var cu = !p.all && p.custom;
  return '<div class="pn' + (cu ? ' custom' : '') + '">' +
    (cu
      ? '<button class="pnb" data-act="clearRange" aria-label="إلغاء الفترة المخصصة">' + ICON.close + '</button>'
      : '<button class="pnb" data-act="periodPrev" aria-label="الفترة السابقة">' + ICON.right + '</button>') +
    '<button class="pnc" data-act="rangeSheet">' +
    '<b>' + (p.all ? 'كل الفترات' : periodShort(p)) + '</b>' +
    (p.all ? '<span>من أول قيد لحد النهاردة</span>'
      : cu ? '<span class="rtag">عرض تجريبي</span>'
      : '<span>' + (p.key === currentPeriod().key ? 'الفترة الحالية' : 'عرض فترة سابقة') + '</span>') +
    '</button>' +
    (cu
      ? '<button class="pnb" data-act="rangeSheet" aria-label="تغيير الفترة">' + ICON.cal + '</button>'
      : '<button class="pnb" data-act="periodNext" aria-label="الفترة التالية">' + ICON.left + '</button>') +
    '</div>';
}

/* ---------- dashboard ---------- */
function renderDash() {
  var p = viewPeriod(), c = periodCalc(p);
  var items = itemStats(allLines(c.invs)).slice(0, 5);
  var h = '';

  h += pnHTML(p);

  h += '<div class="hero">' +
    '<div class="spark">' + sparkline(periodKeysWithData().slice(0, 6).reverse().map(function (k) { return periodCalc(periodByKey(k)).sales; })) + '</div>' +
    '<div class="lbl">صافي الربح</div>' +
    '<div class="big"><span class="num">' + money(c.net) + '</span><small>ج.م</small></div>' +
    '<div class="foot"><span class="badge">هامش <span class="num">' + pct(c.sales ? c.net / c.sales : 0) + '</span></span>' +
    '<span>بعد خصم <span class="num">' + money(c.expTotal) + '</span> نثريات' + (c.closeStock ? ' و<span class="num">' + money(c.closeStock) + '</span> بضاعة' : '') + '</span></div>' +
    '</div>';

  h += '<div class="card nlist">' +
    nrow('المبيعات', money(c.sales)) +
    nrow('المشتريات', money(c.st.grocery.cost + c.st.buffet.cost + c.st.made.cost)) +
    nrow('ربح البضاعة', money(c.profit), 'pos') +
    nrow('النثريات والتوالف', money(c.expTotal)) +
    '<div class="nfoot">' +
      '<div><i>فواتير</i><b class="num">' + int(c.invCount) + '</b></div>' +
      '<div><i>قطع</i><b class="num">' + int(c.pieces) + '</b></div>' +
      '<div><i>هامش البضاعة</i><b class="num">' + pct(c.gm) + '</b></div>' +
    '</div>' +
    '</div>';

  h += undNoteHTML(c);

  h += '<div class="sec"><h2>المصادر</h2><span class="sub">مبيعات وربح</span></div><div class="card srcs">';
  SRC_ORDER.forEach(function (k) {
    var s = c.st[k], def = SOURCES[k];
    h += '<div class="srcrow"><div class="ico">' + SRC_ICON[k] + '</div>' +
      '<div class="b"><div class="t">' + def.label + ' <span class="u">' + def.sub + '</span></div>' +
      '<div class="s">مبيعات <span class="num">' + money(s.sales) + '</span>' + (s.count ? ' · ' + int(s.count) + ' فاتورة' : '') + '</div></div>' +
      '<div class="amt"><span class="num">' + money(s.profit) + '</span><i>ربح</i></div></div>';
  });
  h += '</div>';

  var keys = p.custom ? [] : periodKeysWithData();
  if (keys.length) {
    var rows = keys.slice(0, 5).map(function (k) { return periodCalc(periodByKey(k)); });
    var maxS = Math.max.apply(null, rows.map(function (r) { return r.sales; }).concat([1]));
    h += '<div class="sec"><h2>الفترات</h2></div><div class="card">';
    rows.forEach(function (r) {
      h += '<div class="mrow">' +
        '<div class="top"><div class="ml"><div class="m">' + periodShort(r.p) + '</div>' +
        '<div class="mc">' + invLabel(r.invCount) + '</div></div>' +
        '<div class="net ' + (r.net >= 0 ? 'pos' : 'neg') + '"><span class="num">' + money(r.net) + '</span></div></div>' +
        '<div class="track"><div class="fill" style="width:' + Math.max(2, (r.sales / maxS) * 100).toFixed(1) + '%"></div></div>' +
        '<div class="meta"><span>مبيعات <b class="num">' + money(r.sales) + '</b></span><span>نثريات <b class="num">' + money(r.expTotal) + '</b></span></div>' +
        '</div>';
    });
    var ud = undatedInvoices();
    if (ud.length) {
      var ua = agg(allLines(ud));
      h += '<div class="mrow"><div class="top"><div class="ml"><div class="m">' + UNDATED + '</div>' +
        '<div class="mc">' + invLabel(ud.length) + '</div></div>' +
        '<div class="net pos"><span class="num">' + money(ua.gross) + '</span></div></div>' +
        '<div class="meta"><span>مبيعات <b class="num">' + money(ua.sales) + '</b></span><span>' + (c.undatedInv ? 'مضمومة للفترة' : 'برّه الفترات') + '</span></div></div>';
    }
    h += '</div>';
  }

  if (items.length) {
    var maxP = Math.max.apply(null, items.map(function (x) { return x.profit; }).concat([1]));
    h += '<div class="sec"><h2>أعلى الأصناف ربحًا</h2></div><div class="card">';
    items.forEach(function (x, i) {
      h += '<div class="rank"><div class="idx">' + (i + 1) + '</div><div class="body">' +
        '<div class="name"><span>' + esc(x.name) + '</span><span class="num">' + money(x.profit) + '</span></div>' +
        '<div class="track"><div class="fill" style="width:' + Math.max(3, (x.profit / maxP) * 100).toFixed(1) + '%"></div></div>' +
        '</div></div>';
    });
    h += '</div>';
  }

  $('#screen-dash').innerHTML = h;
}
function nrow(k, v, cls) {
  return '<div class="nrow"><span class="k">' + k + '</span><span class="v num ' + (cls || '') + '">' + v + '</span></div>';
}

/* ---------- invoices list ---------- */
function renderInvoices() {
  var p = viewPeriod(), src = view.src || 'grocery';
  var all = sortedInvoices().filter(function (inv) { return (inv.source || 'grocery') === src; });
  var inP = all.filter(function (inv) { return inv.date && (p.all || (inv.date >= p.start && inv.date <= p.end)); });
  var und = all.filter(function (inv) { return !inv.date; });
  var incUnd = !p.all && closingOf(closeKeyOf(p)).undatedInv;
  if (incUnd) inP = inP.concat(und);
  var a = agg(allLines(inP)), st = srcStats(inP)[src];
  var def = SOURCES[src];
  var h = '';

  h += pnHTML(p);
  h += '<div class="seg">' + SRC_ORDER.map(function (k) {
    return '<button data-act="src" data-src="' + k + '" class="' + (k === src ? 'on' : '') + '">' + SOURCES[k].label + '</button>';
  }).join('') + '</div>';

  h += '<div class="hero slim"><div class="lbl">مبيعات ' + def.label + ' — ' + def.sub + '</div>' +
    '<div class="big"><span class="num">' + money(st.sales) + '</span><small>ج.م</small></div>' +
    '<div class="foot"><span class="badge">ربح <span class="num">' + money(st.profit) + '</span></span>' +
    '<span><span class="num">' + int(st.count) + '</span> فاتورة · <span class="num">' + int(st.pieces) + '</span> قطعة</span></div></div>';

  h += '<button class="btn pri block" data-act="newEntry" data-src="' + src + '" style="margin-bottom:14px">' + ICON.plus + ' ' + def.add + '</button>';

  h += '<div class="sec"><h2>' + (p.all ? 'كل الفواتير' : 'فواتير الفترة') + '</h2><span class="sub">' + money(a.sales) + ' ج.م</span></div>';
  h += '<div class="card tight">';
  if (!inP.length) h += '<div class="empty">' + ICON.empty + '<div>مفيش ' + def.label.toLowerCase() + ' في الفترة دي</div></div>';
  else sortedInvoices(inP).forEach(function (inv) {
    var x = agg(inv.lines);
    h += '<div class="li" data-act="openInvoice" data-id="' + esc(inv.id) + '" style="cursor:pointer"><div class="ico">' + SRC_ICON[src] + '</div><div class="b">' +
      '<div class="t">' + esc(inv.id) + '</div>' +
      '<div class="s">' + fmtDate(inv.date) + ' · ربح <span class="num">' + money(x.gross) + '</span></div></div>' +
      '<div class="amt"><span class="num">' + money(x.sales) + '</span></div></div>';
  });
  h += '</div>';

  if (und.length && !p.all && !incUnd) {
    h += '<div class="sec"><h2>غير مؤرخ</h2><span class="sub">برّه الفترات</span></div><div class="card tight">';
    sortedInvoices(und).forEach(function (inv) {
      var x = agg(inv.lines);
      h += '<div class="li" data-act="openInvoice" data-id="' + esc(inv.id) + '" style="cursor:pointer"><div class="ico">' + SRC_ICON[src] + '</div><div class="b">' +
        '<div class="t">' + esc(inv.id) + ' <span class="tag u">غير مؤرخ</span></div>' +
        '<div class="s">ربح <span class="num">' + money(x.gross) + '</span></div></div>' +
        '<div class="amt"><span class="num">' + money(x.sales) + '</span></div></div>';
    });
    h += '</div>';
  }

  $('#screen-invoices').innerHTML = h;
}

/* ---------- entry (invoice / خامات) ---------- */
function renderEntry() {
  var d = draft, def = SOURCES[d.source] || SOURCES.grocery;
  var h = '';
  h += '<div class="entryhead"><button class="back" data-act="go" data-screen="invoices">' + ICON.right + '</button>' +
    '<div><b>' + def.add + '</b><span>' + def.label + ' — ' + def.sub + '</span></div></div>';

  h += '<div class="card">' +
    '<div class="card-h"><h3>بيانات ' + (d.source === 'grocery' ? 'الفاتورة' : 'الإذن') + '</h3>' + (d.existing ? '<span class="tag">تعديل ' + esc(d.existing) + '</span>' : '') + '</div>' +
    '<div class="invhead">' +
      '<div class="field"><label>الرقم</label><input class="inp" data-bind="id" value="' + esc(d.id) + '"></div>' +
      '<div class="field"><label>التاريخ</label><input class="inp" type="date" data-bind="date" value="' + (d.date || '') + '"></div>' +
    '</div>' +
    (d.date ? '<button class="chip" data-act="clearDate">بدون تاريخ</button>' : '<span class="tag u">غير مؤرخ</span> <button class="chip" data-act="todayDate">حدد تاريخ</button>') +
    (function () {
      var cr = customRange();
      if (!cr || !d.date || (d.date >= cr.start && d.date <= cr.end)) return '';
      return '<div class="note" style="margin:10px 0 0">تاريخ الفاتورة (' + fmtDate(d.date) + ') برّه الفترة المختارة ' + periodShort(cr) + '، فمش هتتحسب في أرقام الفترة دي.</div>';
    })() +
    '</div>';

  var freq = freqItems(8, d.source);
  if (freq.length) {
    h += '<div class="chips">' + freq.map(function (n) {
      return '<button class="chip" data-act="quick" data-name="' + esc(n) + '">' + esc(n) + '</button>';
    }).join('') + '</div>';
  }

  h += '<div id="lines">';
  d.lines.forEach(function (l, i) { h += lineHTML(l, i); });
  h += '</div>';

  h += '<button class="addline" data-act="addLine">' + ICON.plus + ' إضافة سطر</button>';

  var a = agg(d.lines.filter(function (l) { return (l.item || '').trim(); }));
  h += '<div class="stickybar"><div class="nums">' +
    '<div>الشراء <b class="num" id="sum-purch">' + money(a.purch) + '</b></div>' +
    '<div>البيع <b class="num" id="sum-sale">' + money(a.sales) + '</b></div>' +
    '<div class="p">الربح <b class="num" id="sum-profit">' + money(a.gross) + '</b></div>' +
    '</div><button class="btn pri" data-act="saveInvoice">' + ICON.check + ' حفظ</button></div>';

  $('#screen-entry').innerHTML = h;
}
function lineHTML(l, i) {
  var k = calcLine(l), raw = l.type === RAW;
  var total = num(l.qty) * num(l.price);
  return '<div class="line' + (raw ? ' raw' : '') + '" data-line="' + i + '">' +
    '<div class="line-h"><div class="no">' + (i + 1) + '</div>' +
    '<button class="mini' + (raw ? ' on' : '') + '" data-act="toggleRaw" data-i="' + i + '">' + (raw ? 'مكوّن خام ✓' : 'مكوّن خام') + '</button>' +
    '<button class="del" data-act="delLine" data-i="' + i + '" aria-label="حذف">' + ICON.trash + '</button></div>' +
    '<div class="field"><input class="inp" data-bind="item" data-i="' + i + '" value="' + esc(l.item) + '" placeholder="الصنف" list="itemsList" autocomplete="off"></div>' +
    '<div class="g2" style="margin-top:8px">' +
      '<div class="field"><label>عدد القطع</label><input class="inp num" inputmode="decimal" data-bind="qty" data-i="' + i + '" value="' + esc(l.qty) + '" placeholder="0"></div>' +
      '<div class="field"><label>سعر شراء الصنف</label><input class="inp num" inputmode="decimal" data-bind="cost" data-i="' + i + '" value="' + esc(l.cost) + '" placeholder="0"></div>' +
    '</div>' +
    '<div class="g2" style="margin-top:8px">' +
      '<div class="field"><label>سعر بيع القطعة</label><input class="inp num" inputmode="decimal" data-bind="price" data-i="' + i + '" value="' + esc(l.price) + '" placeholder="0"></div>' +
      '<div class="field"><label>سعر بيع الصنف</label><input class="inp num soft" inputmode="decimal" data-bind="total" data-i="' + i + '" value="' + (total ? numStr(total) : '') + '" placeholder="بيتحسب"></div>' +
    '</div>' +
    '<div class="calc">' +
      '<div><i>شراء القطعة</i><b class="num" id="c-unit-' + i + '">' + money(k.unit) + '</b></div>' +
      '<div class="p"><i>الربح</i><b class="num" id="c-profit-' + i + '">' + money(k.profit) + '</b></div>' +
      '<div><i>الهامش</i><b class="num" id="c-margin-' + i + '">' + pct(k.margin) + '</b></div>' +
    '</div>' +
    '<div class="linewarn' + (isLoss(l) ? ' on' : '') + '" id="warn-' + i + '">سعر البيع أقل من سعر الشراء</div>' +
    '<div class="rawhint">مكوّن خام: مش بيتحسب في المشتريات ولا في البيع — تكلفته محسوبة جوه الصنف المركب.</div>' +
    '</div>';
}
function isLoss(l) {
  if (l.type === RAW) return false;
  var q = num(l.qty), c = num(l.cost), p = num(l.price);
  return q > 0 && c > 0 && p > 0 && p * q < c;
}
function syncLine(i, src) {
  var l = draft.lines[i];
  if (!l) return;
  var k = calcLine(l), card = $('.line[data-line="' + i + '"]');
  if (card) card.classList.toggle('raw', l.type === RAW);
  var u = $('#c-unit-' + i); if (u) u.textContent = money(k.unit);
  var pr = $('#c-profit-' + i); if (pr) pr.textContent = money(k.profit);
  var mg = $('#c-margin-' + i); if (mg) mg.textContent = pct(k.margin);
  var w = $('#warn-' + i); if (w) w.classList.toggle('on', isLoss(l));
  if (card) {
    var tot = $('[data-bind="total"]', card), pIn = $('[data-bind="price"]', card);
    if (src !== 'total' && tot) {
      var v = num(l.qty) * num(l.price);
      tot.value = v ? numStr(v) : '';
    }
    if (src === 'total' && pIn) pIn.value = num(l.price) ? numStr(l.price) : '';
  }
  syncSummary();
  ensureTrailingLine();
}
function syncSummary() {
  var a = agg(draft.lines.filter(function (l) { return (l.item || '').trim(); }));
  var s = $('#sum-sale'), p = $('#sum-purch'), r = $('#sum-profit');
  if (s) s.textContent = money(a.sales);
  if (p) p.textContent = money(a.purch);
  if (r) r.textContent = money(a.gross);
}
function ensureTrailingLine() {
  var last = draft.lines[draft.lines.length - 1];
  if (!last || !lineComplete(last)) return;
  draft.lines.push(emptyLine());
  var wrap = $('#lines');
  if (!wrap) return;
  var tmp = document.createElement('div');
  tmp.innerHTML = lineHTML(emptyLine(), draft.lines.length - 1);
  wrap.appendChild(tmp.firstChild);
  syncSummary();
}
function saveInvoice() {
  var d = draft;
  var lines = d.lines.filter(function (l) { return (l.item || '').trim(); });
  if (!lines.length) { toast('ضيف صنف الأول'); return; }
  var id = (d.id || '').trim();
  if (!id) { toast('اكتب الرقم'); return; }
  var dup = db.invoices.some(function (inv) { return inv.id === id && (inv.source || 'grocery') === d.source && inv.id !== d.existing; });
  if (dup) { toast('الرقم ده مستخدم قبل كده'); return; }
  var rec = {
    id: id, date: d.date || null, source: d.source, note: (d.note || '').trim(),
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
    for (var i = 0; i < db.invoices.length; i++) if (db.invoices[i].id === d.existing && (db.invoices[i].source || 'grocery') === d.source) idx = i;
    if (idx >= 0) db.invoices[idx] = rec; else db.invoices.push(rec);
  } else {
    db.invoices.push(rec);
  }
  persist();
  var src = d.source;
  draft = newDraft(src);
  refreshCatalogList();
  toast(wasEdit ? 'تم التعديل' : 'تم الحفظ');
  go('invoices');
}
function refreshCatalogList() {
  var dl = $('#itemsList');
  if (!dl) return;
  dl.innerHTML = Array.from(catalog().keys()).sort().map(function (n) { return '<option value="' + esc(n) + '">'; }).join('');
}

/* ---------- expenses ---------- */
function renderExpenses() {
  var p = viewPeriod(), exps = expIn(p), und = undatedExpenses();
  var list = sortedExpenses(p.all ? exps : exps.concat(und));
  var total = list.reduce(function (s, e) { return s + expAmt(e); }, 0);
  var waste = list.filter(function (e) { return e.cat === WASTE; }).reduce(function (s, e) { return s + expAmt(e); }, 0);
  var byCat = new Map();
  list.forEach(function (e) {
    var r = byCat.get(e.cat) || { cat: e.cat, n: 0, total: 0 };
    r.n++; r.total += expAmt(e);
    byCat.set(e.cat, r);
  });
  var cats = Array.from(byCat.values()).sort(function (a, b) { return b.total - a.total; });

  var h = pnHTML(p);
  h += '<div class="hero slim"><div class="lbl">النثريات والتوالف</div>' +
    '<div class="big"><span class="num">' + money(total) + '</span><small>ج.م</small></div>' +
    '<div class="foot"><span class="badge">توالف <span class="num">' + money(waste) + '</span></span><span>نثريات <span class="num">' + money(total - waste) + '</span></span></div></div>';

  h += '<button class="btn pri block" data-act="addExpense" style="margin-bottom:14px">' + ICON.plus + ' إضافة نثريات</button>';

  h += '<div class="sec"><h2>البنود</h2><span class="sub">' + list.length + ' بند</span></div><div class="card tight">';
  if (!list.length) h += '<div class="empty">' + ICON.empty + '<div>مفيش نثريات مسجلة</div></div>';
  else list.forEach(function (e) {
    h += '<div class="li"><div class="ico">' + ICON.cart + '</div><div class="b">' +
      '<div class="t">' + esc(e.desc) + (e.cat !== e.desc ? ' <span class="tag' + (e.cat === WASTE ? ' w' : '') + '">' + esc(e.cat) + '</span>' : '') + '</div>' +
      '<div class="s">' + fmtDate(e.date) + (num(e.qty) ? ' · <span class="num">' + num(e.qty) + '</span> × <span class="num">' + money(num(e.amount)) + '</span>' : '') + '</div></div>' +
      '<div class="amt"><span class="num">' + money(expAmt(e)) + '</span></div>' +
      '<button class="delbtn" data-act="delExpense" data-id="' + esc(e.id) + '" aria-label="حذف">' + ICON.trash + '</button></div>';
  });
  h += '</div>';

  if (cats.length) {
    h += '<div class="sec"><h2>حسب التصنيف</h2></div><div class="card"><div class="tblwrap"><table>' +
      '<colgroup><col style="width:40%"><col style="width:13%"><col style="width:27%"><col style="width:20%"></colgroup>' +
      '<thead><tr><th>التصنيف</th><th class="num">بنود</th><th class="num">الإجمالي</th><th class="num">النسبة</th></tr></thead><tbody>';
    cats.forEach(function (c) {
      h += '<tr><td class="nm">' + esc(c.cat) + '</td><td class="num">' + c.n + '</td><td class="num">' + money(c.total) + '</td><td class="num">' + (total ? pct(c.total / total) : '0.00%') + '</td></tr>';
    });
    h += '</tbody></table></div></div>';
  }
  $('#screen-expenses').innerHTML = h;
}
function sortedExpenses(list) {
  return list.slice().sort(function (a, b) {
    var da = a.date || '9999-99-99', dbb = b.date || '9999-99-99';
    return da < dbb ? 1 : da > dbb ? -1 : 0;
  });
}

/* ---------- closing screen ---------- */
function renderClosing() {
  var p = viewPeriod(), c = periodCalc(p);
  var closing = p.all ? null : closingOf(closeKeyOf(p));
  var undInv = undatedInvoices();
  var undInvPurch = undInv.reduce(function (s, i) { return s + invPurch(i); }, 0);
  var und = undatedExpenses();
  var undTotal = und.reduce(function (s, e) { return s + expAmt(e); }, 0);
  var h = pnHTML(p);

  if (p.all) {
    h += '<div class="card"><div class="empty">' + ICON.scale + '<div>اختار فترة معينة عشان تشوف التقفيل</div></div></div>';
    $('#screen-closing').innerHTML = h;
    return;
  }

  if (p.custom) {
    h += '<div class="note">عرض تجريبي بيجمع كل الأرقام مع بعض. الفترة المحاسبية الحقيقية هي <b>' + startDay() + ' ← ' + (startDay() - 1) + '</b> من الشهر اللي بعده، والتقفيل هنا بيتسجل على المدى ده لوحده.</div>';
  }
  var diffCls = Math.abs(c.diff) < 0.005 ? 'ok' : (c.diff < 0 ? 'short' : 'over');
  var diffTxt = Math.abs(c.diff) < 0.005 ? 'مطابق' : (c.diff < 0 ? 'عجز ' + money(-c.diff) : 'زيادة ' + money(c.diff));

  h += '<div class="hero"><div class="lbl">صافي الربح · ' + periodShort(p) + '</div>' +
    '<div class="big"><span class="num" id="hero-net">' + money(c.net) + '</span><small>ج.م</small></div>' +
    '<div class="foot"><span class="badge ' + diffCls + '" id="herodiff">' + diffTxt + '</span>' +
    '<span>ربح البضاعة <span class="num">' + money(c.profit) + '</span></span></div></div>';

  h += '<div class="sec"><h2>الميزان</h2><span class="sub">اللي اشتغل = اللي هتستلمه</span></div>';
  h += '<div class="card bal"><div class="cols">' +
    '<div class="col"><div class="ch">اللي اشتغل</div>' +
      brow('بضاعة أول المدة', c.opening) +
      brow('فواتير', c.st.grocery.sales) +
      brow('بوفيه', c.st.buffet.sales) +
      brow('مصنعات', c.st.made.sales) +
      '<div class="ctot"><span>الإجمالي</span><b class="num" id="bal-worked">' + money(c.worked) + '</b></div>' +
    '</div>' +
    '<div class="col"><div class="ch">اللي هتستلمه</div>' +
      brow('نقدي', c.cash) +
      brow('آجل', c.credit) +
      brow('نثريات', c.nath) +
      brow('توالف', c.waste) +
      '<div class="brow"><span class="k">بضاعة آخر المدة</span><b class="num" id="bal-close">' + money(c.closeStock) + '</b></div>' +
      '<div class="ctot"><span>الإجمالي</span><b class="num" id="bal-recv">' + money(c.received) + '</b></div>' +
    '</div>' +
    '</div>' +
    '<div class="diff ' + diffCls + '" id="diffline"><span id="difflabel">' + (diffCls === 'ok' ? 'الحساب مقفول' : (diffCls === 'short' ? 'ناقص في الدرج' : 'زيادة في الدرج')) + '</span><b class="num" id="diffval">' + (diffCls === 'ok' ? '0.00' : money(Math.abs(c.diff))) + '</b></div>' +
    '</div>';

  h += '<div class="sec"><h2>معادلة الربح</h2></div><div class="card eq">' +
    erow('ربح الفواتير', c.st.grocery.profit, '+') +
    erow('ربح بوفيه', c.st.buffet.profit, '+') +
    erow('ربح مصنعات', c.st.made.profit, '+') +
    erow('النثريات', c.nath, '-') +
    erow('التوالف', c.waste, '-') +
    erowId('بضاعة آخر المدة', c.closeStock, '-', 'eq-close') +
    '<div class="etot"><span>صافي الربح</span><b class="num" id="eq-net">' + money(c.net) + '</b></div>' +
    '</div>';

  h += '<div class="sec"><h2>اللي في الدرج</h2></div><div class="card">' +
    '<div class="invhead">' +
      '<div class="field"><label>نقدي</label><input class="inp num" inputmode="decimal" data-cls="cash" value="' + esc(closing.cash) + '" placeholder="0"></div>' +
      '<div class="field"><label>آجل (لسه هيتلم)</label><input class="inp num" inputmode="decimal" data-cls="credit" value="' + esc(closing.credit) + '" placeholder="0"></div>' +
    '</div>' +
    (und.length ? '<label class="switch"><input type="checkbox" data-cls="undated"' + (closing.undated ? ' checked' : '') + '><span>ضم النثريات غير المؤرخة (<b class="num">' + money(undTotal) + '</b>) للفترة دي</span></label>' : '') +
    (undInv.length ? '<label class="switch"><input type="checkbox" data-cls="undatedInv"' + (closing.undatedInv ? ' checked' : '') + '><span>ضم الفواتير غير المؤرخة (<b class="num">' + int(undInv.length) + '</b> فاتورة — <b class="num">' + money(undInvPurch) + '</b>) للفترة دي</span></label>' : '') +
    '<div class="note" style="margin:10px 0 0">النثريات (<b class="num">' + money(c.nath) + '</b>) والتوالف (<b class="num">' + money(c.waste) + '</b>) بتتجاب لوحدها من صفحة النثريات.</div>' +
    '</div>';

  h += '<div class="sec"><h2>بضاعة آخر المدة</h2><span class="sub">بسعر البيع</span></div><div class="card">';
  var items = closing.carried;
  if (!items.length) h += '<div class="carried-empty">مفيش بضاعة مرحّلة للفترة الجاية</div>';
  items.forEach(function (x, i) {
    h += '<div class="crow" data-carried="' + i + '">' +
      '<div class="field"><input class="inp" list="itemsList" data-cb="name" data-i="' + i + '" value="' + esc(x.name) + '" placeholder="الصنف" autocomplete="off"></div>' +
      '<div class="g2" style="margin-top:7px">' +
        '<div class="field"><label>عدد القطع</label><input class="inp num" inputmode="decimal" data-cb="qty" data-i="' + i + '" value="' + esc(x.qty) + '" placeholder="0"></div>' +
        '<div class="field"><label>سعر البيع للقطعة</label><input class="inp num" inputmode="decimal" data-cb="price" data-i="' + i + '" value="' + esc(x.price) + '" placeholder="0"></div>' +
      '</div>' +
      '<div class="crowfoot"><span class="num" id="cfoot-' + i + '">' + money(num(x.qty) * num(x.price)) + '</span>' +
      '<button class="delbtn" data-act="delCarried" data-i="' + i + '" aria-label="حذف">' + ICON.trash + '</button></div>' +
      '</div>';
  });
  h += '<button class="addline" data-act="addCarried" style="margin-top:8px">' + ICON.plus + ' إضافة بضاعة مرحّلة</button>';
  h += '<div class="kv" style="margin-top:6px"><span class="k">إجمالي البضاعة المرحّلة</span><span class="v num" id="cstock">' + money(c.closeStock) + '</span></div>';
  h += '</div>';

  h += '<div class="note">' + (p.custom && closeKeyOf(p) !== p.start ? 'دي فترة مخصصة، فالبضاعة المرحّلة بتتحسب في الميزان بس مش بتتنقل لوحدها للفترة اللي بعدها. ' : '') +
    'بضاعة آخر المدة بتتحول لوحدها لبضاعة أول المدة في الفترة اللي بعدها بسعر بيعها، مش هتكتبها تاني. وبضاعة أول المدة بتتحسب في الميزان بس، لأن ربحها اتحسب في الفترة اللي فاتت.</div>';

  $('#screen-closing').innerHTML = h;
}
function erowId(k, v, sign, id) {
  return '<div class="erow"><span class="sgn">' + sign + '</span><span class="k">' + k + '</span><b class="num" id="' + id + '">' + money(v) + '</b></div>';
}
function brow(k, v) { return '<div class="brow"><span class="k">' + k + '</span><b class="num">' + money(v) + '</b></div>'; }
function erow(k, v, sign) {
  return '<div class="erow"><span class="sgn">' + sign + '</span><span class="k">' + k + '</span><b class="num">' + money(v) + '</b></div>';
}

/* ---------- reports ---------- */
function renderReports() {
  var p = viewPeriod(), c = periodCalc(p);
  var invs = sortedInvoices(c.invs), exps = sortedExpenses(c.expList);
  var lines = allLines(c.invs);
  var items = itemStats(lines);
  var h = pnHTML(p);

  h += '<div class="seg"><button data-act="allPeriods" class="' + (p.all ? 'on' : '') + '">كل الفترات</button></div>';

  h += '<div class="hero slim"><div class="lbl">صافي الربح · ' + (p.all ? 'كل الفترات' : periodShort(p)) + '</div>' +
    '<div class="big"><span class="num">' + money(c.net) + '</span><small>ج.م</small></div>' +
    '<div class="foot"><span class="badge"><span class="num">' + int(c.invCount) + '</span> فاتورة</span>' +
    '<span>هامش <span class="num">' + pct(c.sales ? c.net / c.sales : 0) + '</span></span></div></div>';

  h += '<div class="grid2">' +
    kpi('المبيعات', money(c.sales), 'accent') +
    kpi('المشتريات', money(c.st.grocery.cost + c.st.buffet.cost + c.st.made.cost), '') +
    kpi('ربح البضاعة', money(c.profit), 'accent') +
    kpi('النثريات', money(c.expTotal), 'warn') +
    '</div>';

  h += '<div class="strip">' +
    it('عدد الفواتير', '<span class="num">' + int(c.invCount) + '</span>') +
    it('القطع', '<span class="num">' + int(c.pieces) + '</span>') +
    it('هامش البضاعة', '<span class="num">' + pct(c.gm) + '</span>') +
    it('متوسط الفاتورة', '<span class="num">' + money(c.invCount ? c.sales / c.invCount : 0) + '</span>') +
    '</div>';

  h += undNoteHTML(c);

  h += '<div class="btnrow no-print"><button class="btn sec" data-act="exportCsv">' + ICON.dl + ' تصدير CSV</button><button class="btn sec" data-act="print">' + ICON.print + ' طباعة</button></div>';

  h += '<div class="sec"><h2>الفواتير</h2></div><div class="card tight">';
  if (!invs.length) h += '<div class="empty">' + ICON.empty + '<div>مفيش فواتير في الفترة دي</div></div>';
  else invs.forEach(function (inv) {
    var x = agg(inv.lines), def = SOURCES[inv.source] || SOURCES.grocery;
    h += '<div class="li" data-act="openInvoice" data-id="' + esc(inv.id) + '" style="cursor:pointer"><div class="ico">' + SRC_ICON[inv.source || 'grocery'] + '</div><div class="b">' +
      '<div class="t">' + esc(inv.id) + (inv.date ? '' : ' <span class="tag u">غير مؤرخ</span>') + (inv.source === 'grocery' ? '' : ' <span class="tag">' + def.label + '</span>') + '</div>' +
      '<div class="s">' + fmtDate(inv.date) + ' · ربح <span class="num">' + money(x.gross) + '</span></div></div>' +
      '<div class="amt"><span class="num">' + money(x.sales) + '</span></div></div>';
  });
  h += '</div>';

  if (exps.length || !undatedExpenses().length) {
  h += '<div class="sec"><h2>النثريات</h2><span class="sub">' + money(c.expTotal) + ' ج.م</span></div><div class="card tight">';
  if (!exps.length) h += '<div class="empty">' + ICON.empty + '<div>مفيش نثريات في الفترة دي</div></div>';
  else exps.forEach(function (e) {
    h += '<div class="li"><div class="ico">' + ICON.cart + '</div><div class="b">' +
      '<div class="t">' + esc(e.desc) + ' <span class="tag' + (e.cat === WASTE ? ' w' : '') + '">' + esc(e.cat) + '</span></div>' +
      '<div class="s">' + fmtDate(e.date) + '</div></div><div class="amt"><span class="num">' + money(expAmt(e)) + '</span></div></div>';
  });
  h += '</div>';
  }
  var undE = undatedExpenses();
  if (undE.length && !p.all && !c.undatedExp) {
    var undT = undE.reduce(function (s, e) { return s + expAmt(e); }, 0);
    h += '<div class="sec"><h2>نثريات غير مؤرخة</h2><span class="sub">' + money(undT) + ' ج.م</span></div><div class="card tight">';
    undE.forEach(function (e) {
      h += '<div class="li"><div class="ico">' + ICON.cart + '</div><div class="b">' +
        '<div class="t">' + esc(e.desc) + ' <span class="tag' + (e.cat === WASTE ? ' w' : '') + '">' + esc(e.cat) + '</span></div>' +
        '<div class="s">غير مؤرخ · برّه الفترات</div></div><div class="amt"><span class="num">' + money(expAmt(e)) + '</span></div></div>';
    });
    h += '</div>';
  }

  if (items.length) {
    h += '<div class="sec"><h2>الأصناف</h2></div><div class="card"><div class="ilist">' +
      '<div class="ihead"><span>الصنف</span><span>الربح</span></div>';
    items.forEach(function (x) {
      h += '<div class="irow"><div class="b"><div class="t">' + esc(x.name) + '</div>' +
        '<div class="s">قطع <span class="num">' + int(x.pieces) + '</span> · بيع <span class="num">' + money(x.sales) + '</span> · هامش <span class="num">' + pct(x.margin) + '</span></div>' +
        '</div><div class="amt"><span class="num">' + money(x.profit) + '</span></div></div>';
    });
    h += '<div class="irow total"><div class="b"><div class="t">الإجمالي</div>' +
      '<div class="s">قطع <span class="num">' + int(c.pieces) + '</span> · بيع <span class="num">' + money(c.sales) + '</span> · هامش <span class="num">' + pct(c.gm) + '</span></div>' +
      '</div><div class="amt"><span class="num">' + money(c.profit) + '</span></div></div>';
    h += '</div></div>';
  }
  $('#screen-reports').innerHTML = h;
}
function kpi(l, v, cls) {
  return '<div class="kpi ' + cls + '"><div class="l">' + l + '</div><div class="v"><span class="num">' + v + '</span><small>ج.م</small></div></div>';
}
function it(l, v) { return '<div class="it"><span class="l">' + l + '</span><span class="v">' + v + '</span></div>'; }

/* ---------- live closing patch ---------- */
function refreshClosing() {
  var p = viewPeriod();
  if (p.all) return;
  var c = periodCalc(p);
  var diffCls = Math.abs(c.diff) < 0.005 ? 'ok' : (c.diff < 0 ? 'short' : 'over');
  function set(id, v) { var el = document.getElementById(id); if (el) el.textContent = v; }
  set('hero-net', money(c.net));
  set('bal-worked', money(c.worked));
  set('bal-recv', money(c.received));
  set('bal-close', money(c.closeStock));
  set('eq-close', money(c.closeStock));
  set('eq-net', money(c.net));
  set('cstock', money(c.closeStock));
  set('diffval', diffCls === 'ok' ? '0.00' : money(Math.abs(c.diff)));
  set('difflabel', diffCls === 'ok' ? 'الحساب مقفول' : (diffCls === 'short' ? 'ناقص في الدرج' : 'زيادة في الدرج'));
  var dl = document.getElementById('diffline');
  if (dl) dl.className = 'diff ' + diffCls;
  var hb = document.getElementById('herodiff');
  if (hb) { hb.className = 'badge ' + diffCls; hb.textContent = diffCls === 'ok' ? 'مطابق' : (diffCls === 'short' ? 'عجز ' + money(-c.diff) : 'زيادة ' + money(c.diff)); }
  var cl = closingOf(closeKeyOf(p));
  (cl.carried || []).forEach(function (x, i) { set('cfoot-' + i, money(num(x.qty) * num(x.price))); });
}

/* ---------- sheets ---------- */
function openSheet(html) {
  var m = $('#modal');
  m.innerHTML = '<div class="sheet"><div class="grab"></div>' + html + '</div>';
  m.classList.remove('hidden');
  m.onclick = function (e) { if (e.target === m) closeSheet(); };
}
function closeSheet() { var m = $('#modal'); m.classList.add('hidden'); m.innerHTML = ''; }

function openInvoice(id, source) {
  var inv = null;
  db.invoices.forEach(function (x) { if (x.id === id && (x.source || 'grocery') === (source || x.source || 'grocery')) inv = x; });
  if (!inv) db.invoices.forEach(function (x) { if (x.id === id) inv = x; });
  if (!inv) return;
  var a = agg(inv.lines), def = SOURCES[inv.source] || SOURCES.grocery;
  var h = '<div class="sheet-h"><h3>' + esc(inv.id) + ' <span class="tag">' + def.label + '</span></h3><button class="close" data-act="closeSheet">' + ICON.close + '</button></div>';
  h += '<div class="card tight" style="margin-bottom:10px">';
  inv.lines.forEach(function (l) {
    var k = calcLine(l);
    h += '<div class="li"><div class="b"><div class="t">' + esc(l.item) + (l.type === RAW ? ' <span class="tag w">مكوّن خام</span>' : '') + '</div>' +
      '<div class="s"><span class="num">' + (num(l.qty) || 0) + '</span> × <span class="num">' + money(num(l.price)) + '</span>' +
      (num(l.cost) ? ' · شراء <span class="num">' + money(num(l.cost)) + '</span>' : '') + '</div></div>' +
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
  h += '<div class="btnrow"><button class="btn sec" data-act="editInvoice" data-id="' + esc(inv.id) + '" data-src="' + (inv.source || 'grocery') + '">تعديل</button>' +
    '<button class="btn dan" data-act="askDeleteInvoice" data-id="' + esc(inv.id) + '" data-src="' + (inv.source || 'grocery') + '">حذف</button></div>';
  openSheet(h);
}
function askDeleteInvoice(id, source) {
  openSheet('<div class="sheet-h"><h3>حذف ' + esc(id) + '؟</h3><button class="close" data-act="closeSheet">' + ICON.close + '</button></div>' +
    '<div class="note">الفاتورة وكل أصنافها هتتشال من الحساب نهائي.</div>' +
    '<div class="btnrow"><button class="btn sec" data-act="closeSheet">إلغاء</button><button class="btn dan" data-act="delInvoice" data-id="' + esc(id) + '" data-src="' + esc(source || 'grocery') + '">حذف</button></div>');
}
function openExpenseSheet() {
  var opts = CATS.map(function (c) { return '<option>' + c + '</option>'; }).join('');
  openSheet(
    '<div class="sheet-h"><h3>نثريات جديدة</h3><button class="close" data-act="closeSheet">' + ICON.close + '</button></div>' +
    '<div class="field"><label>التصنيف</label><select class="inp" id="e-cat">' + opts + '</select></div>' +
    '<div class="field"><label>البيان</label><input class="inp" id="e-desc" placeholder="مثال: كشاكيل"></div>' +
    '<div class="field"><label>التاريخ</label><input class="inp" type="date" id="e-date" value="' + todayISO() + '"></div>' +
    '<div class="g3">' +
      '<div class="field"><label>الكمية</label><input class="inp num" inputmode="decimal" id="e-qty" placeholder="اختياري"></div>' +
      '<div class="field"><label>المبلغ</label><input class="inp num" inputmode="decimal" id="e-amt" placeholder="0"></div>' +
      '<div class="field"><label>الإجمالي</label><div class="inp num" id="e-total" style="background:var(--paper)">0.00</div></div>' +
    '</div>' +
    '<div class="note">للتوالف: اكتب عدد القطع وتكلفة القطعة، أو سيب الكمية فاضية واكتب المبلغ على طول.</div>' +
    '<button class="btn pri block" data-act="saveExpense">حفظ</button>'
  );
}
function updateExpTotal() {
  var q = num($('#e-qty') && $('#e-qty').value), a = num($('#e-amt') && $('#e-amt').value);
  var el = $('#e-total');
  if (el) el.textContent = money(q ? q * a : a);
}
function saveExpense() {
  var cat = $('#e-cat').value, desc = ($('#e-desc').value || '').trim();
  var date = $('#e-date').value || null, qty = $('#e-qty').value, amt = $('#e-amt').value;
  if (!desc) { toast('اكتب البيان'); return; }
  if (!num(amt)) { toast('اكتب المبلغ'); return; }
  db.expenses.push({ id: nextExpNo(), date: date, cat: cat, desc: desc, qty: qty === '' ? null : num(qty), amount: num(amt), note: '' });
  persist(); closeSheet(); render(); toast('تم حفظ القيد');
}
function rangePreview(start, end) {
  if (!isDate(start) || !isDate(end)) return 'اختار التاريخين';
  if (start > end) return '<span class="bad">تاريخ البداية بعد النهاية</span>';
  var invs = db.invoices.filter(function (i) { return i.date && i.date >= start && i.date <= end; });
  var outN = db.invoices.filter(function (i) { return i.date && (i.date < start || i.date > end); }).length;
  var a = agg(allLines(invs));
  return 'جوه المدى <b class="num">' + int(invs.length) + '</b> فاتورة — مبيعات <b class="num">' + money(a.sales) + '</b>' +
    (outN ? '<br><b class="num">' + int(outN) + '</b> فاتورة برّه المدى' : '') +
    (undatedInvoices().length ? '<br><b class="num">' + int(undatedInvoices().length) + '</b> فاتورة غير مؤرخة هتتضم' : '') +
    (undatedExpenses().length ? '<br><b class="num">' + int(undatedExpenses().length) + '</b> نثريات غير مؤرخة هتتضم' : '');
}
function openRangeSheet() {
  var cr = customRange(), cur = viewPeriod();
  var start = cr ? cr.start : (cur.all ? currentPeriod().start : cur.start);
  var end = cr ? cr.end : (cur.all ? todayISO() : cur.end);
  var h = '<div class="sheet-h"><h3>الفترة</h3><button class="close" data-act="closeSheet">' + ICON.close + '</button></div>';
  h += '<div class="card" style="margin-bottom:12px">' +
    '<div class="card-h"><h3>فترة مخصصة — عرض تجريبي</h3>' + (cr ? '<span class="tag">شغالة</span>' : '<span class="tag u">مش مفعّلة</span>') + '</div>' +
    '<div class="g2">' +
      '<div class="field"><label>من</label><input class="inp" type="date" id="r-start" value="' + start + '"></div>' +
      '<div class="field"><label>لـ</label><input class="inp" type="date" id="r-end" value="' + end + '"></div>' +
    '</div>' +
    '<div class="rprev" id="r-prev">' + rangePreview(start, end) + '</div>' +
    '<div class="btnrow" style="margin-top:12px"><button class="btn pri" data-act="applyRange">تطبيق الفترة</button>' +
      (cr ? '<button class="btn sec" data-act="clearRange">رجوع للفترات 18 ← 18</button>' : '') + '</div>' +
    '<div class="note" style="margin:12px 0 0">دي فترة عرض مؤقتة عشان تشوف كل الأرقام مع بعض. <b>الفترة المحاسبية الحقيقية هي ' + startDay() + ' ← ' + (startDay() - 1) + '</b>، والمدى ده مش بيغيّرها ومش بيغيّر أي تاريخ فاتورة. التاريخين داخلين في الحساب.</div>' +
    '</div>';
  h += '<div class="card"><div class="kv"><span class="k">بتشوف دلوقتي</span><span class="v">' + (cur.all ? 'كل الفترات' : periodLong(cur)) + '</span></div>' +
    '<div class="kv"><span class="k">الفترة الافتراضية</span><span class="v">' + periodLong(currentPeriod()) + '</span></div></div>';
  openSheet(h);
}
function applyRange(start, end) {
  if (!isDate(start) || !isDate(end)) { toast('اختار التاريخين'); return; }
  if (start > end) { toast('تاريخ البداية بعد النهاية'); return; }
  db.settings.range = { start: start, end: end };
  db.settings.rangeMigrated = true;
  persist(); view.all = false; view.key = currentPeriod().key; closeSheet(); render();
  window.scrollTo(0, 0);
  toast('الفترة: ' + dmy(start, true) + ' — ' + dmy(end, true));
}
function clearCustomRange() {
  db.settings.range = null; db.settings.rangeMigrated = true;
  persist(); view.all = false; view.key = currentPeriod().key; closeSheet(); render();
  window.scrollTo(0, 0);
  toast('رجعت للفترات 18 ← 18');
}
function forceUpdate() {
  toast('بيحدّث التطبيق…');
  var go = function () { location.replace(location.pathname + '?u=' + Date.now()); };
  try {
    if (!('serviceWorker' in navigator)) { go(); return; }
    navigator.serviceWorker.getRegistrations().then(function (rs) {
      return Promise.all(rs.map(function (r) { return r.unregister(); }));
    }).then(function () {
      if (!(window.caches && caches.keys)) { go(); return null; }
      return caches.keys().then(function (ks) {
        return Promise.all(ks.filter(function (k) { return k.indexOf('canteen') === 0; }).map(function (k) { return caches.delete(k); }));
      });
    }).then(go).catch(go);
  } catch (e) { go(); }
}
function showUpdateBar(latest) {
  if ($('#upbar')) return;
  var d = document.createElement('div');
  d.id = 'upbar';
  d.className = 'upbar';
  d.innerHTML = '<span>فيه نسخة جديدة من التطبيق' + (latest ? ' (' + esc(latest) + ')' : '') + '</span>' +
    '<button class="btn pri" data-act="forceUpdate" style="height:34px;padding:0 14px;font-size:12.5px">تحديث</button>';
  document.body.appendChild(d);
}
function checkBuild() {
  if (!window.fetch) return;
  fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    if (j && j.build && j.build !== BUILD) showUpdateBar(j.build);
  }).catch(function () {});
}

function renderRangeBar() {
  var wm = $('#wordmark'), s = $('#wms');
  if (!wm || !s) return;
  var p = viewPeriod();
  if (p.all) { wm.classList.add('rng'); s.textContent = 'كل الفترات'; return; }
  wm.classList.toggle('rng', !!p.custom);
  s.textContent = periodShort(p);
}

function openSettings() {
  openSheet('<div class="sheet-h"><h3>الإعدادات</h3><button class="close" data-act="closeSheet">' + ICON.close + '</button></div>' +
    '<div class="card" style="margin-bottom:12px">' +
      '<div class="field"><label>يوم بداية الفترة</label><input class="inp num" inputmode="numeric" id="s-start" value="' + startDay() + '"></div>' +
      '<div class="note" style="margin:10px 0 0">الفترة بتبدأ يوم <b>' + startDay() + '</b> من الشهر وتخلص يوم <b>' + (startDay() - 1) + '</b> من الشهر اللي بعده.</div>' +
    '</div>' +
    '<div class="card" style="margin-bottom:12px">' +
      '<div class="card-h"><h3>الفترة</h3>' + (customRange() ? '<span class="tag">مخصصة</span>' : '<span class="tag u">18 ← 18</span>') + '</div>' +
      '<div class="kv"><span class="k">المدى</span><span class="v">' + (customRange() ? periodLong(customRange()) : 'الفترات الافتراضية') + '</span></div>' +
      '<button class="btn sec block" data-act="rangeSheet" style="margin-top:10px">تحديد فترة مخصصة</button>' +
    '</div>' +
    '<div class="card" style="margin-bottom:12px">' +
      '<div class="kv"><span class="k">الفواتير</span><span class="v num">' + db.invoices.length + '</span></div>' +
      '<div class="kv"><span class="k">بنود النثريات</span><span class="v num">' + db.expenses.length + '</span></div>' +
      '<div class="kv"><span class="k">كل الفترات — صافي</span><span class="v num">' + money(totalsAll().net) + '</span></div>' +
    '</div>' +
    '<div class="btnrow"><button class="btn sec" data-act="backup">' + ICON.dl + ' نسخة احتياطية</button>' +
    '<button class="btn sec" data-act="pickImport">' + ICON.up + ' استيراد</button></div>' +
    '<input type="file" id="importFile" accept="application/json,.json" class="hidden">' +
    '<div class="note">البيانات محفوظة على الجهاز ده لوحده. نزّل نسخة احتياطية كل فترة، لأن مسح بيانات المتصفح بيمسحها.</div>' +
    '<div class="sec" style="margin:16px 4px 8px"><h2>عن التطبيق</h2></div>' +
    '<div class="card" style="font-size:13px;color:var(--muted);line-height:1.7">' +
      'الفترة من <b style="color:var(--ink-2)">' + startDay() + '</b> لـ <b style="color:var(--ink-2)">' + (startDay() - 1) + '</b> من الشهر اللي بعده. ربح كل صنف بيتحسب وقت الشراء، والبضاعة اللي بتتحول للفترة الجاية بتخرج بسعر بيعها.' +
      '<div style="margin-top:8px">الإصدار 2.0 · بناء <b style="color:var(--ink-2)">' + BUILD + '</b></div>' +
    '</div>' +
    '<button class="btn sec block" data-act="forceUpdate" style="margin-top:4px">تحديث التطبيق</button>' +
    '<div class="note" style="margin-top:8px">بيجيب آخر نسخة من غير ما يمسح أي بيانات. لو التطبيق باين قديم، ده اللي تدوس عليه.</div>' +
    '<button class="btn dan block" data-act="askReset" style="margin-top:10px">رجوع لبيانات الملف الأصلي</button>');
}

/* ---------- download ---------- */
function download(name, content, mime) {
  var b = new Blob([content], { type: mime + ';charset=utf-8' });
  var u = URL.createObjectURL(b);
  var a = document.createElement('a');
  a.href = u; a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(u); if (a.parentNode) a.parentNode.removeChild(a); }, 1200);
}
function exportCsv() {
  var p = viewPeriod(), invs = sortedInvoices(invIn(p));
  var rows = [['رقم الفاتورة', 'المصدر', 'التاريخ', 'الصنف', 'نوع الصنف', 'الشراء', 'العدد', 'شراء القطعة', 'بيع القطعة', 'بيع الصنف', 'الربح', 'الهامش']];
  invs.forEach(function (inv) {
    inv.lines.forEach(function (l) {
      var k = calcLine(l);
      rows.push([inv.id, (SOURCES[inv.source] || SOURCES.grocery).label, inv.date || 'غير مؤرخ', l.item, l.type, num(l.cost),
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

/* ---------- navigation ---------- */
function go(s) {
  screen = s;
  $$('.screen').forEach(function (el) { el.classList.toggle('on', el.id === 'screen-' + s); });
  var tab = s === 'entry' ? 'invoices' : s;
  $$('.tab').forEach(function (b) { b.classList.toggle('on', b.dataset.screen === tab); });
  if (s === 'entry' && !draft) draft = newDraft(view.src || 'grocery');
  if (location.hash !== '#' + s) { try { history.replaceState(null, '', '#' + s); } catch (e) {} }
  render();
  window.scrollTo(0, 0);
}
function render() {
  renderRangeBar();
  if (screen === 'dash') renderDash();
  else if (screen === 'invoices') renderInvoices();
  else if (screen === 'entry') renderEntry();
  else if (screen === 'expenses') renderExpenses();
  else if (screen === 'closing') renderClosing();
  else if (screen === 'reports') renderReports();
}
function curKey() { return view.key || currentPeriod().key; }
function shiftPeriod(dir) {
  if (view.all) { view.all = false; view.key = currentPeriod().key; }
  else view.key = dir < 0 ? prevKey(curKey()) : nextKey(curKey());
  render(); window.scrollTo(0, 0);
}

/* ---------- actions ---------- */
document.addEventListener('click', function (e) {
  var b = e.target.closest ? e.target.closest('[data-act]') : null;
  if (!b) return;
  var act = b.dataset.act;

  if (act === 'go') { go(b.dataset.screen); return; }
  if (act === 'src') { view.src = b.dataset.src; renderInvoices(); return; }
  if (act === 'newEntry') { view.src = b.dataset.src; draft = newDraft(b.dataset.src); go('entry'); return; }
  if (act === 'periodPrev') { shiftPeriod(-1); return; }
  if (act === 'periodNext') { shiftPeriod(1); return; }
  if (act === 'allPeriods') { view.all = !view.all; render(); window.scrollTo(0, 0); return; }
  if (act === 'forceUpdate') { forceUpdate(); return; }
  if (act === 'rangeSheet') { openRangeSheet(); return; }
  if (act === 'applyRange') { applyRange(($('#r-start') || {}).value, ($('#r-end') || {}).value); return; }
  if (act === 'clearRange') { clearCustomRange(); return; }

  if (act === 'addLine') {
    draft.lines.push(emptyLine()); renderEntry();
    var ls = $$('#lines .line');
    if (ls.length) { var inp = ls[ls.length - 1].querySelector('[data-bind="item"]'); if (inp) inp.focus(); }
    return;
  }
  if (act === 'delLine') {
    var i = +b.dataset.i;
    draft.lines.splice(i, 1);
    if (!draft.lines.length) draft.lines.push(emptyLine());
    renderEntry(); return;
  }
  if (act === 'toggleRaw') {
    var j = +b.dataset.i, l = draft.lines[j];
    l.type = l.type === RAW ? T_DIRECT : RAW;
    renderEntry(); return;
  }
  if (act === 'quick') {
    var name = b.dataset.name, cat = catalog().get(name);
    var last = draft.lines[draft.lines.length - 1];
    if (last && (last.item || '').trim()) { draft.lines.push(emptyLine()); last = draft.lines[draft.lines.length - 1]; }
    last.item = name;
    if (cat) { if (!num(last.qty) && cat.qty) last.qty = cat.qty; if (!num(last.cost) && cat.cost) last.cost = cat.cost; if (!num(last.price) && cat.price) last.price = cat.price; }
    renderEntry(); return;
  }
  if (act === 'clearDate') { draft.date = null; renderEntry(); return; }
  if (act === 'todayDate') { draft.date = todayISO(); renderEntry(); return; }
  if (act === 'saveInvoice') { saveInvoice(); return; }

  if (act === 'addExpense') { openExpenseSheet(); return; }
  if (act === 'saveExpense') { saveExpense(); return; }
  if (act === 'delExpense') {
    var eid = b.dataset.id;
    db.expenses = db.expenses.filter(function (x) { return x.id !== eid; });
    persist(); render(); toast('تم الحذف'); return;
  }

  if (act === 'addCarried') {
    var p = viewPeriod();
    if (!p.all) { closingOf(closeKeyOf(p)).carried.push({ name: '', qty: '', price: '' }); persist(); renderClosing(); }
    return;
  }
  if (act === 'delCarried') {
    var pp = viewPeriod();
    if (!pp.all) { closingOf(closeKeyOf(pp)).carried.splice(+b.dataset.i, 1); persist(); renderClosing(); }
    return;
  }

  if (act === 'openInvoice') { openInvoice(b.dataset.id); return; }
  if (act === 'editInvoice') {
    var inv = null, src = b.dataset.src || 'grocery';
    db.invoices.forEach(function (x) { if (x.id === b.dataset.id && (x.source || 'grocery') === src) inv = x; });
    if (inv) {
      draft = {
        id: inv.id, date: inv.date || null, note: inv.note || '', source: inv.source || 'grocery', existing: inv.id,
        lines: inv.lines.map(function (l) { return { item: l.item, type: l.type, cost: l.cost === null ? '' : l.cost, qty: l.qty === null ? '' : l.qty, price: l.price === null ? '' : l.price, note: l.note || '' }; })
      };
      closeSheet(); go('entry');
    }
    return;
  }
  if (act === 'askDeleteInvoice') { askDeleteInvoice(b.dataset.id, b.dataset.src); return; }
  if (act === 'delInvoice') {
    var did = b.dataset.id, dsrc = b.dataset.src || 'grocery';
    db.invoices = db.invoices.filter(function (x) { return !(x.id === did && (x.source || 'grocery') === dsrc); });
    persist(); closeSheet(); render(); toast('تم حذف الفاتورة'); return;
  }

  if (act === 'exportCsv') { exportCsv(); return; }
  if (act === 'print') { window.print(); return; }
  if (act === 'backup') { backup(); return; }
  if (act === 'pickImport') { var f = $('#importFile'); if (f) f.click(); return; }
  if (act === 'settings') { openSettings(); return; }
  if (act === 'closeSheet') { closeSheet(); return; }
  if (act === 'askReset') {
    openSheet('<div class="sheet-h"><h3>رجوع لبيانات الملف الأصلي؟</h3><button class="close" data-act="closeSheet">' + ICON.close + '</button></div>' +
      '<div class="note">أي فاتورة أو نثريات أو تقفيل ضفته بعد كده هيتشال. نزّل نسخة احتياطية الأول لو محتاجها.</div>' +
      '<div class="btnrow"><button class="btn sec" data-act="closeSheet">إلغاء</button><button class="btn dan" data-act="reset">تأكيد</button></div>');
    return;
  }
  if (act === 'reset') {
    db = migrate(clone(window.SEED)); persist(); draft = newDraft('grocery'); closeSheet(); refreshCatalogList(); render(); toast('رجعنا لبيانات الملف'); return;
  }
});

/* ---------- input ---------- */
document.addEventListener('input', function (e) {
  var el = e.target;
  if (el.id === 'e-qty' || el.id === 'e-amt') { updateExpTotal(); return; }
  if (el.id === 's-start') { return; }

  if (el.hasAttribute && el.hasAttribute('data-bind')) {
    var f = el.dataset.bind, i = el.dataset.i;
    if (i !== undefined && i !== '') {
      var line = draft.lines[+i];
      if (!line) return;
      if (f === 'total') {
        var q = num(line.qty);
        if (q > 0) { line.price = num(el.value) / q; syncLine(+i, 'total'); }
        return;
      }
      line[f] = el.value;
      if (f === 'item') {
        var cat = catalog().get(el.value.trim());
        if (cat) {
          if (!num(line.qty) && cat.qty) line.qty = cat.qty;
          if (!num(line.cost) && cat.cost) line.cost = cat.cost;
          if (!num(line.price) && cat.price) line.price = cat.price;
          var card = $('.line[data-line="' + i + '"]');
          if (card) {
            var qi = $('[data-bind="qty"]', card), ci = $('[data-bind="cost"]', card), pi = $('[data-bind="price"]', card);
            if (qi && !num(qi.value) && num(line.qty)) qi.value = numStr(line.qty);
            if (ci && !num(ci.value) && num(line.cost)) ci.value = numStr(line.cost);
            if (pi && !num(pi.value) && num(line.price)) pi.value = numStr(line.price);
          }
        }
      }
      syncLine(+i, f);
      return;
    }
    if (f === 'id' || f === 'note') { draft[f] = el.value; return; }
    if (f === 'date') { draft.date = el.value || null; return; }
    return;
  }

  if (el.hasAttribute && el.hasAttribute('data-cls')) {
    var p = viewPeriod();
    if (p.all) return;
    var c = closingOf(closeKeyOf(p));
    c[el.dataset.cls] = el.value;
    persist(); refreshClosing(); return;
  }

  if (el.hasAttribute && el.hasAttribute('data-cb')) {
    var pp = viewPeriod();
    if (pp.all) return;
    var items = closingOf(closeKeyOf(pp)).carried, k = +el.dataset.i;
    if (!items[k]) return;
    items[k][el.dataset.cb] = el.value;
    persist(); refreshClosing(); return;
  }
});

/* ---------- change ---------- */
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
        db = migrate(d); persist(); closeSheet(); draft = newDraft('grocery'); refreshCatalogList(); render(); toast('تم استيراد النسخة');
      } catch (err) { toast('الملف مش نسخة صالحة'); }
    };
    r.readAsText(file);
    return;
  }
  if (el.id === 'r-start' || el.id === 'r-end') {
    var pv = $('#r-prev');
    if (pv) pv.innerHTML = rangePreview(($('#r-start') || {}).value, ($('#r-end') || {}).value);
    return;
  }
  if (el.id === 's-start') {
    var v = parseInt(el.value, 10);
    if (v >= 1 && v <= 28) {
      db.settings.startDay = v; persist(); closeSheet();
      view.all = false; view.key = currentPeriod().key;
      render(); toast('بداية الفترة بقت يوم ' + v);
    }
    else toast('اكتب يوم من 1 لـ 28');
    return;
  }
  if (el.hasAttribute && el.hasAttribute('data-cls')) {
    var p = viewPeriod();
    if (p.all) return;
    var c = closingOf(closeKeyOf(p));
    c[el.dataset.cls] = (el.type === 'checkbox') ? el.checked : el.value;
    persist(); refreshClosing(); return;
  }
  if (el.hasAttribute && el.hasAttribute('data-cb')) {
    var pp = viewPeriod();
    if (pp.all) return;
    var items = closingOf(closeKeyOf(pp)).carried, k = +el.dataset.i;
    if (items[k]) { items[k][el.dataset.cb] = el.value; persist(); refreshClosing(); }
    return;
  }
});

window.addEventListener('hashchange', function () {
  var h = (location.hash || '').replace('#', '');
  if (['dash', 'invoices', 'entry', 'expenses', 'closing', 'reports'].indexOf(h) >= 0 && h !== screen) go(h);
});

/* ---------- init ---------- */
db = loadDb();
view.key = currentPeriod().key;
view.src = 'grocery';
draft = newDraft('grocery');
refreshCatalogList();
var startHash = (location.hash || '').replace('#', '');
go(['dash', 'invoices', 'entry', 'expenses', 'closing', 'reports'].indexOf(startHash) >= 0 ? startHash : 'dash');
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  });
}
window.addEventListener('load', checkBuild);
setTimeout(checkBuild, 2500);
})();
