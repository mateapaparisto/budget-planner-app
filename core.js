// Money rules for Student Budget Planner. No screen code in here, so it can be tested alone.
// All amounts are whole cents. Months are 'YYYY-MM', days are 'YYYY-MM-DD', both in local time.

export const CATS = [
  { id: 'bills', name: 'Bills', color: '#6E4A8E', ink: '#FFF8EC' },
  { id: 'groceries', name: 'Groceries', color: '#0D697D', ink: '#FFF8EC' },
  { id: 'mensa', name: 'Mensa', color: '#F7DB78', ink: '#33161D' },
  { id: 'fun', name: 'Fun', color: '#E9835F', ink: '#33161D' },
  { id: 'shopping', name: 'Shopping', color: '#7E9440', ink: '#33161D' },
  { id: 'gifts', name: 'Gifts', color: '#A32B46', ink: '#FFF8EC' },
  { id: 'others', name: 'Others', color: '#B79A8C', ink: '#33161D' },
];
export const SPEND = CATS.filter((c) => c.id !== 'bills');
export const cat = (id) => CATS.find((c) => c.id === id) || CATS[6];
const FLEX = ['fun', 'shopping', 'gifts', 'others'];   // things a person can choose to skip

// ---------- dates ----------
const p2 = (n) => String(n).padStart(2, '0');
export const dayStr = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const monthOf = (day) => day.slice(0, 7);
export const dayNum = (day) => +day.slice(8, 10);
export const daysIn = (m) => new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate();
export function addMonths(m, n) {
  const d = new Date(+m.slice(0, 4), +m.slice(5, 7) - 1 + n, 1);
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}`;
}
export const toDate = (day) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10));
export const monthName = (m) => toDate(m + '-01').toLocaleDateString('en-GB', { month: 'long' });
export const validDay = (s) => /^\d{4}-\d\d-\d\d$/.test(s) && dayStr(toDate(s)) === s;
const validMonth = (s) => typeof s === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(s);

// ---------- money ----------
export function eur(c, sign = '') {
  const a = Math.abs(c), whole = Math.floor(a / 100).toLocaleString('en-GB'), cents = a % 100;
  return `${c < 0 ? '−' : sign}€${whole}${cents ? '.' + p2(cents) : ''}`;
}
export const eurRound = (c) => eur(Math.round(c / 100) * 100);
// Accepts 12, 12.5, 12,50, 1.234,50 and 1,234.50. Returns cents, or null if it is not an amount.
export function parseMoney(text) {
  let s = String(text ?? '').replace(/[€\s]/g, '');
  if (!/^\d[\d.,]*$|^[.,]\d+$/.test(s)) return null;
  const i = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','));
  let whole = s, dec = '';
  if (i >= 0) {
    const tail = s.slice(i + 1), seps = s.replace(/\d/g, '');
    if (tail.length === 3 && s.slice(0, i) !== '' && !/^0+$/.test(s.slice(0, i))) whole = s;            // 1.234
    else if (tail.length <= 2 && !(seps.length > 1 && new Set(seps).size === 1)) { whole = s.slice(0, i); dec = tail; }
    else return null;
  }
  whole = whole.replace(/[.,]/g, '') || '0';
  const c = +whole * 100 + +(dec.padEnd(2, '0') || 0);
  return Number.isSafeInteger(c) && c <= 99999999 ? c : null;
}

// ---------- data ----------
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export function newState({ income, bills, left, today }) {
  const m = monthOf(today);
  const s = { app: 'student-budget-planner', v: 1, startDay: today, adj: 0, income: [{ from: m, amt: income }],
    bills: bills.map((b) => ({ id: newId(), name: b.name, hist: [{ from: m, amt: b.amt }] })),
    expenses: [], extras: [], goals: [], saves: [], lastBackup: null };
  // Starting in the middle of a month: remember the gap between the plan and what is really left.
  if (left != null) s.adj = left - (income - billsIn(s, m));
  return s;
}
// Income and bills keep a history, so a change today never rewrites an old month.
export function valueAt(hist, m) {
  let v = 0, best = '';
  for (const h of hist) if (h.from <= m && h.from >= best) { best = h.from; v = h.amt; }
  return v;
}
export function setFrom(hist, from, amt) {
  return [...hist.filter((h) => h.from < from), { from, amt }];
}
export const billsIn = (s, m) => s.bills.reduce((t, b) => t + valueAt(b.hist, m), 0);
export const activeBills = (s, m) => s.bills.map((b) => ({ ...b, amt: valueAt(b.hist, m) })).filter((b) => b.amt > 0);

const inMonth = (list, m) => list.filter((x) => monthOf(x.date) === m);
const sum = (list) => list.reduce((t, x) => t + x.amt, 0);

// Entries dated before setup are history. The amount left that was typed in at setup already includes them.
export const isPast = (s, day) => day < s.startDay;
export const earliest = (s) => addMonths(monthOf(s.startDay), -24) + '-01';
function byCat(es, bills) {
  const t = {}; for (const c of SPEND) t[c.id] = 0;
  for (const e of es) t[cat(e.cat).id] += e.amt;
  return { ...t, bills };
}
// A month before the app was set up. Its income and bills are unknown, so it has spending but no money left.
function pastRow(s, m) {
  const es = inMonth(s.expenses, m);
  return { m, past: true, spent: sum(es), byCat: byCat(es, 0) };
}

// One row per month, from the month of setup up to `upto`.
export function ledger(s, upto) {
  const rows = []; let carry = 0;
  const first = monthOf(s.startDay);
  const by = {}; const at = (m) => (by[m] ||= { e: [], x: [], v: [] });
  for (const e of s.expenses) at(monthOf(e.date)).e.push(e);
  for (const x of s.extras) at(monthOf(x.date)).x.push(x);
  for (const v of s.saves) if (v.from === 'budget') at(monthOf(v.date)).v.push(v);
  for (let m = first; m <= upto; m = addMonths(m, 1)) {
    const g = by[m] || { e: [], x: [], v: [] };
    // Earlier entries in the month of setup fill in the gap, so what is left stays the same.
    const old = (l) => m === first ? l.filter((x) => isPast(s, x.date)) : [];
    const early = sum(old(g.e));
    const adj = m === first ? s.adj + early + sum(old(g.v)) - sum(old(g.x)) : 0;
    const r = { m, income: valueAt(s.income, m), carry: carry + Math.max(adj, 0), before: Math.max(-adj, 0),
      extra: sum(g.x), bills: billsIn(s, m), spent: sum(g.e), toSavings: sum(g.v), early, byCat: byCat(g.e, billsIn(s, m)) };
    r.total = r.income + r.carry + r.extra;
    r.left = r.total - r.before - r.bills - r.spent - r.toSavings;
    rows.push(r);
    carry = Math.max(r.left, 0);
  }
  return rows;
}
export const monthRow = (s, m) => m < monthOf(s.startDay) ? pastRow(s, m) : ledger(s, m).at(-1);
export function perDay(row, today) {
  const n = daysIn(row.m) - dayNum(today) + 1;
  return Math.max(0, Math.floor(row.left / n));
}
export function goalSaved(s, id) {
  const g = s.goals.find((x) => x.id === id);
  return (g ? g.start : 0) + sum(s.saves.filter((v) => v.goal === id)) - sum(s.extras.filter((x) => x.goal === id));
}
// Months until a goal is full, from what went in over the last three months. Null when it can't tell yet.
export function goalMonths(s, id, today) {
  const g = s.goals.find((x) => x.id === id), missing = g.target - goalSaved(s, id);
  if (missing <= 0) return 0;
  const m = monthOf(today), ms = [0, -1, -2].map((n) => addMonths(m, n));
  const inn = s.saves.filter((v) => v.goal === id && ms.includes(monthOf(v.date)));
  if (new Set(inn.map((v) => monthOf(v.date))).size < 2) return null;
  const rate = (sum(inn) - sum(s.extras.filter((x) => x.goal === id && ms.includes(monthOf(x.date))))) / 3;
  const k = rate > 0 ? Math.ceil(missing / rate) : null;
  return k && k <= 60 ? k : null;
}

// ---------- analyzer ----------
const median = (a) => { const b = [...a].sort((x, y) => x - y), h = b.length >> 1; return b.length % 2 ? b[h] : (b[h - 1] + b[h]) / 2; };
const list = (a) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);

// Days on which one category cost far more than usual.
export function bigSpends(s, today) {
  const m = monthOf(today), row = monthRow(s, m), out = [];
  const pot = row.total - row.before - row.bills;
  const since = addMonths(m, -3) + '-01';
  for (const id of FLEX) {
    const days = {};
    for (const e of s.expenses) if (e.cat === id && e.date >= since && e.date <= today) (days[e.date] ||= []).push(e);
    const totals = Object.entries(days).map(([d, es]) => ({ d, amt: sum(es), es }));
    for (const t of totals) {
      if (monthOf(t.d) !== m) continue;
      const others = totals.filter((o) => o.d !== t.d).map((o) => o.amt);
      const top = [...t.es].sort((a, b) => b.amt - a.amt)[0];
      const base = { date: t.d, cat: id, amt: t.amt, note: top.note || '' };
      if (others.length >= 3) {
        const usual = Math.round(median(others));
        if (t.amt >= 2 * usual && t.amt - usual >= 1000) out.push({ ...base, usual, over: t.amt - usual });
      } else if (t.amt >= 2500 && pot > 0 && t.amt >= pot * 0.15) out.push({ ...base, usual: null, over: 0, share: Math.round(t.amt / pot * 100) });
    }
  }
  return out.sort((a, b) => b.amt - a.amt);
}

export function analyze(s, today) {
  const m = monthOf(today), d = dayNum(today), n = daysIn(m), first = monthOf(s.startDay);
  const row = monthRow(s, m);
  const firstDay = (x) => Math.min(...inMonth(s.expenses, x).map((e) => dayNum(e.date)));    // Infinity when empty
  const mine = inMonth(s.expenses, m).filter((e) => e.date <= today);
  const big = bigSpends(s, today);
  const elapsed = d - (m === first ? Math.min(dayNum(s.startDay), firstDay(m)) : 1) + 1;
  const res = { row, big, compare: [], past: [], usual: [], warn: null, status: 'learning' };

  // Pace: normal days repeat, big one-off days don't.
  const oneOff = {}; for (const b of big) oneOff[b.cat] = (oneOff[b.cat] || 0) + b.amt - (b.usual || 0);
  const normal = row.spent - Object.values(oneOff).reduce((a, b) => a + b, 0);
  if (elapsed >= 4 && mine.length >= 3) {
    res.status = 'ok';
    const daily = normal / elapsed, rest = n - d;
    res.endLeft = Math.round(row.left - daily * rest);
    if (row.left >= 0 && res.endLeft < 0) {
      const short = -res.endLeft, cuts = [];
      let open = short;
      const room = FLEX.map((id) => ({ id, amt: Math.round((row.byCat[id] - (oneOff[id] || 0)) / elapsed * rest) }))
        .filter((c) => c.amt >= 100).sort((a, b) => b.amt - a.amt);
      for (const c of room) { if (open <= 0) break; const x = Math.min(open, c.amt); cuts.push({ cat: c.id, amt: x }); open -= x; }
      res.status = 'warn';
      res.warn = { day: Math.min(n, d + Math.floor(row.left / daily)), short, cuts, open: Math.max(open, 0) };
    }
  }
  if (row.left < 0) res.status = 'over';

  // Compare with up to three earlier months, up to the same day. A month up to setup only
  // counts if it was recorded from its first days on, so a half-filled one doesn't look cheap.
  const full = (x) => x > first || (x === first && dayNum(s.startDay) <= 3) || firstDay(x) <= 7;
  const usable = [-3, -2, -1].map((k) => addMonths(m, k)).filter(full).map((x) => monthRow(s, x));
  res.past = usable.map((r) => r.m);
  if (usable.length) {
    for (const c of SPEND) {
      const now = sum(mine.filter((e) => cat(e.cat).id === c.id));
      const was = usable.map((r) => sum(inMonth(s.expenses, r.m).filter((e) => cat(e.cat).id === c.id && dayNum(e.date) <= d)));
      const avg = Math.round(was.reduce((a, b) => a + b, 0) / was.length);
      if (now || avg) res.compare.push({ cat: c.id, now, avg, diff: now - avg });
      const month = Math.round(usable.reduce((t, r) => t + r.byCat[c.id], 0) / usable.length);
      if (month) res.usual.push({ cat: c.id, amt: month });
    }
    res.compare.sort((a, b) => b.diff - a.diff);
    res.usual.sort((a, b) => b.amt - a.amt);
  }
  res.more = res.compare[0] && res.compare[0].diff >= 1000 ? res.compare[0] : null;
  return res;
}
export { list as joinWords };

// ---------- backup ----------
export function checkBackup(text) {
  let s; try { s = JSON.parse(text); } catch { throw new Error('This file isn’t a budget backup.'); }
  if (!s || s.app !== 'student-budget-planner') throw new Error('This file isn’t a budget backup.');
  if (s.v !== 1) throw new Error('This backup comes from a newer version. Update the app first.');
  const bad = () => { throw new Error('This backup is damaged, so nothing was changed.'); };
  const amt = (x) => Number.isSafeInteger(x) && x >= 0;
  const str = (x) => typeof x === 'string';
  const hist = (h) => Array.isArray(h) && h.length > 0 && h.every((x) => x && validMonth(x.from) && amt(x.amt));
  const arr = (a, f) => Array.isArray(a) && a.every((x) => x && typeof x === 'object' && f(x));
  const entry = (x) => str(x.id) && amt(x.amt) && str(x.date) && validDay(x.date);
  if (!str(s.startDay) || !validDay(s.startDay) || !Number.isSafeInteger(s.adj) || !hist(s.income)) bad();
  if (!arr(s.bills, (b) => str(b.id) && str(b.name) && hist(b.hist))) bad();
  if (!arr(s.goals, (g) => str(g.id) && str(g.name) && amt(g.target) && amt(g.start) && Number.isSafeInteger(g.color))) bad();
  const goal = (id) => s.goals.some((g) => g.id === id);
  if (!arr(s.expenses, (e) => entry(e) && SPEND.some((c) => c.id === e.cat))) bad();
  if (!arr(s.extras, (x) => entry(x) && str(x.source) && (x.source !== 'savings' || goal(x.goal)))) bad();
  if (!arr(s.saves, (v) => entry(v) && goal(v.goal) && ['budget', 'outside'].includes(v.from))) bad();
  return s;
}
