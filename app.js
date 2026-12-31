// Screens of Student Budget Planner. The money rules live in core.js.
import * as C from './core.js';
const { CATS, SPEND, cat, eur, eurRound, parseMoney, monthOf, addMonths, monthName } = C;
const $ = (q, el = document) => el.querySelector(q);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// ---------- storage ----------
const KEY = 'sbp.data';
let s = null, loadError = false;
try { const raw = localStorage.getItem(KEY); if (raw) s = C.checkBackup(raw); } catch { loadError = true; }
// Returns false, and puts the old data back, if the phone refuses to store the change.
function commit(change) {
  const old = s, next = structuredClone(s); change(next);
  try { localStorage.setItem(KEY, JSON.stringify(next)); s = next; render(); return true; }
  catch { s = old; toast('Your phone couldn’t save that. Free up some storage and try again.'); return false; }
}
const today = () => { const d = C.dayStr(new Date()); return s && d < s.startDay ? s.startDay : d; };
const standalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

// ---------- icons ----------
const I = {
  bills: 'M13 2L5 14h6l-1 8 8-12h-6l1-8z', groceries: 'M3 9h18l-2 11H5L3 9zM8 9l3-6M16 9l-3-6M9.5 13v3.5M14.5 13v3.5',
  mensa: 'M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21v-7M17 14c-2 0-3-2-3-5s1-6 3-6v11z', fun: 'M4 4h16l-8 9-8-9zM12 13v7M8 20h8M7 7.500h10',
  shopping: 'M5 8h14l1 13H4L5 8zM9 11V6a3 3 0 0 1 6 0v5', gifts: 'M4 12h16v9H4v-9zM3 8h18v4H3V8zM12 8v13M12 8c-5 0-5-5-2.500-5S12 8 12 8zM12 8c5 0 5-5 2.500-5S12 8 12 8z',
  others: 'M6 12h.01M12 12h.01M18 12h.01', home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4v-9z', cal: 'M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM4 10h16M8 3v4M16 3v4',
  save: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9zM12 12h.01', ana: 'M4 20V10M10 20V4M16 20v-8M21 20H3',
  plus: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18', gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM9 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', in: 'M12 4v14M6 12l6 6 6-6', check: 'M5 12.500l4.500 4.500L19 7.500', edit: 'M4 20l1-5L16 4l4 4L9 19l-5 1z',
  del: 'M9 5h11a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6-7 6-7zM12 9.500l5 5M17 9.500l-5 5',
};
const ic = (n, z = 22, w = 2) => `<svg width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${n === 'others' ? 3.4 : w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${I[n]}"/></svg>`;
const badge = (n, bg, ink) => `<span class="tile" style="background:${bg};color:${ink}">${ic(n, 21, 2.1)}</span>`;
const tile = (id) => badge(id, cat(id).color, cat(id).ink);
const GOALC = [['#F7DB78', '#33161D', '#FBF0CB', '#EBE0BF'], ['#0D697D', '#FFF8EC', '#C5DCDC', '#A9CACC'], ['#A32B46', '#FFF8EC', '#F1C9C6', '#E6B0AE'], ['#6E4A8E', '#FFF8EC', '#DDD0E4', '#C6B4D2'], ['#7E9440', '#33161D', '#DEE3C3', '#C8D0A2'], ['#E9835F', '#33161D', '#F9D7C8', '#F0C0AB']];
const SAVEC = '#8FB9BF', BEFORE = '#CDB9A6';
const SOURCES = { family: 'Family', gift: 'Gift', job: 'Job', savings: 'My savings', other: 'Something else' };

// ---------- words ----------
const longDay = (d) => d === today() ? 'Today' : C.toDate(d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const shortDay = (d) => d === today() ? 'Today' : C.toDate(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const nth = (n) => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const goalOf = (id) => s.goals.find((g) => g.id === id);

// ---------- screens ----------
let tab = 'home', calM = null, calD = null;
const TABS = [['home', 'Home', 'home'], ['cal', 'Calendar', 'cal'], null, ['save', 'Savings', 'save'], ['ana', 'Analyzer', 'ana']];
const nav = () => `<nav aria-label="Main">${TABS.map((t) => t ? `<button data-act="tab" data-v="${t[0]}"${t[0] === tab ? ' aria-current="page"' : ''}>${ic(t[2], 23, t[0] === tab ? 2.3 : 1.8)}<span>${t[1]}</span></button>` : `<button class="plus" data-act="add" aria-label="Add expense">${ic('plus', 26, 2.4)}</button>`).join('')}</nav>`;
const backupDue = () => s.expenses.length >= 20 && (!s.lastBackup || (C.toDate(today()) - C.toDate(s.lastBackup)) / 864e5 > 30);

function render() {
  if (!s) return renderSetup();
  const y = scrollY, view = { home, cal, save, ana }[tab]();
  $('#app').innerHTML = `<div class="screen">${view}</div>${nav()}`;
  $('meta[name=theme-color]').content = tab === 'home' || tab === 'ana' ? '#EFB89D' : '#FAF0E2';
  scrollTo(0, y);
}

function ring(row) {
  const r = 133, L = 2 * Math.PI * r, all = Math.max(row.total, row.total - row.left, 1);
  const parts = [...CATS.map((c) => [row.byCat[c.id], c.color]), [row.toSavings, SAVEC], [row.before, BEFORE]].filter((p) => p[0] > 0);
  let a = 0;
  return `<svg viewBox="0 0 310 310" aria-hidden="true"><circle cx="155" cy="155" r="${r}" fill="none" stroke="#E9D9C4" stroke-width="28"/>${parts.map(([v, c]) => {
    const f = v / all, o = `<circle cx="155" cy="155" r="${r}" fill="none" stroke="${c}" stroke-width="28" stroke-dasharray="${Math.max(f * L - 2.2, 1)} ${L}" stroke-dashoffset="${-a * L}"/>`; a += f; return o; }).join('')}</svg>`;
}

function home() {
  const t = today(), m = monthOf(t), row = C.monthRow(s, m), a = C.analyze(s, t);
  const big = eur(row.left), size = Math.min(58, Math.round(330 / big.length));
  const per = C.perDay(row, t);
  const spent = row.spent + row.bills;
  return `<div class="hill"></div>
<header class="topbar"><span>${monthName(m)}</span><button class="icon${backupDue() ? ' dot' : ''}" data-act="settings" aria-label="Settings${backupDue() ? ', backup due' : ''}">${ic('gear', 24)}</button></header>
<main><button class="ring" data-act="breakdown" aria-label="${big} left of ${eur(row.total)}. See how it adds up.">${ring(row)}<div><strong style="font-size:${size}px">${big}</strong><span class="b" style="margin-top:6px">${row.left < 0 ? 'over budget' : `left of ${eur(row.total)}`}</span><span class="sm mut" style="margin-top:4px">${row.left > 0 ? `about ${eur(per >= 100 ? Math.floor(per / 100) * 100 : per)} a day` : `${monthName(addMonths(m, 1))} starts fresh`}</span></div></button>
<div class="pair" style="margin:18px 0 0"><button class="btn alt" data-act="extra">Extra money</button><button class="btn alt" data-act="saveTo">Add to savings</button></div>
${a.warn ? `<button class="note warn" style="margin-top:12px" data-act="tab" data-v="ana"><b>Money could run out around the ${nth(a.warn.day)}.</b> See what you could cut.</button>` : ''}
<h2 style="margin-top:22px">${eur(spent)} spent so far</h2>
<div class="cats">${CATS.map((c) => `<button data-act="cat" data-v="${c.id}">${tile(c.id)}<span><span class="n">${c.name}</span><span class="a">${eur(row.byCat[c.id])}</span></span></button>`).join('')}
<button data-act="tab" data-v="save">${badge('save', SAVEC, '#33161D')}<span><span class="n">To savings</span><span class="a">${eur(row.toSavings)}</span></span></button></div></main>`;
}

const expRow = (e, sub) => `<button data-act="editExp" data-v="${esc(e.id)}">${tile(e.cat)}<span class="t"><span>${esc(e.note || cat(e.cat).name)}</span><span>${sub ?? (e.note ? cat(e.cat).name : '')}</span></span><span class="v">${eur(e.amt)}</span></button>`;
const extraRow = (x, sub) => `<button data-act="editExtra" data-v="${esc(x.id)}">${badge('in', '#EFB89D', '#33161D')}<span class="t"><span>${esc(x.note || 'Extra money')}</span><span>${sub ?? ''}${x.source === 'savings' ? (sub ? 'from ' : 'From ') + esc(goalOf(x.goal).name) : sub ? (SOURCES[x.source] || SOURCES.other).toLowerCase() : SOURCES[x.source] || SOURCES.other}</span></span><span class="v teal">${eur(x.amt, '+')}</span></button>`;
const saveRow = (v, sub) => `<button data-act="editSave" data-v="${esc(v.id)}">${badge('save', SAVEC, '#33161D')}<span class="t"><span>To ${esc(goalOf(v.goal).name)}</span><span>${sub ?? ''}${v.from === 'budget' ? (sub ? 'from my budget' : 'From my budget') : sub ? 'outside money' : 'Outside money'}</span></span><span class="v">${eur(v.amt)}</span></button>`;

function cal() {
  const t = today(), now = monthOf(t), first = monthOf(C.earliest(s));
  calM ||= now; if (!calD || monthOf(calD) !== calM) calD = calM === now ? t : calM + '-01';
  const row = C.monthRow(s, calM), n = C.daysIn(calM), lead = (C.toDate(calM + '-01').getDay() + 6) % 7;
  const by = {}; for (const e of s.expenses) if (monthOf(e.date) === calM) (by[e.date] ||= []).push(e);
  let cells = '<span></span>'.repeat(lead);
  for (let i = 1; i <= n; i++) {
    const d = `${calM}-${String(i).padStart(2, '0')}`, tot = {};
    for (const e of by[d] || []) tot[e.cat] = (tot[e.cat] || 0) + e.amt;
    const all = Object.values(tot).reduce((a, b) => a + b, 0);
    const segs = Object.entries(tot).sort((a, b) => b[1] - a[1]).map(([c, v]) => `<b style="flex:${Math.max(v / all, .22)} 1 0;background:${cat(c).color}"></b>`).join('');
    cells += `<button data-act="day" data-v="${d}" aria-pressed="${d === calD}" aria-label="${C.toDate(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}${all ? ', ' + eur(all) : ''}"><span class="${d > t ? 'f' : d === t ? 'now' : ''}">${i}</span><i>${segs}</i></button>`;
  }
  const es = by[calD] || [], xs = s.extras.filter((x) => x.date === calD), vs = s.saves.filter((v) => v.date === calD);
  const total = es.reduce((a, e) => a + e.amt, 0), empty = !es.length && !xs.length && !vs.length;
  const ok = calD <= t;
  return `<header class="head" style="padding-bottom:10px"><div class="row sp"><button class="icon" data-act="mon" data-v="-1" aria-label="Previous month"${calM <= first ? ' disabled style="opacity:.25"' : ''}>${ic('back', 24, 2.4)}</button><h1>${monthName(calM)}${calM.slice(0, 4) !== now.slice(0, 4) ? ' ' + calM.slice(0, 4) : ''}</h1><button class="icon" data-act="mon" data-v="1" aria-label="Next month"${calM >= now ? ' disabled style="opacity:.25"' : ''}>${ic('next', 24, 2.4)}</button></div><p>${eur(row.spent)} spent, not counting bills</p></header>
<main style="padding:0 16px"><div class="wk"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div><div class="days">${cells}</div>
<div class="legend">${SPEND.map((c) => `<span><i style="background:${c.color}"></i>${c.name}</span>`).join('')}</div>
<div class="row sp"><h2>${longDay(calD)}</h2>${total ? `<span class="b">${eur(total)}</span>` : ''}</div>
${empty ? `<p class="mut" style="margin:8px 0 12px">${calD > t ? 'Nothing here yet.' : calD === t ? 'Nothing spent yet today.' : C.isPast(s, calD) ? 'Nothing added for this day.' : 'You spent nothing this day.'}</p>` : `<div class="list" style="margin-bottom:8px">${es.map((e) => expRow(e)).join('')}${xs.map((x) => extraRow(x)).join('')}${vs.map((v) => saveRow(v)).join('')}</div>`}
${ok ? `<button class="btn alt" data-act="add" data-v="${calD}">Add expense ${calD === t ? 'today' : 'on this day'}</button>` : ''}</main>`;
}

function save() {
  const all = s.goals.reduce((t, g) => t + C.goalSaved(s, g.id), 0);
  return `<header class="head"><h1>${eur(all)} saved</h1><p>${s.goals.length ? 'Tap a goal to see or change it.' : 'Save for something you want.'}</p></header>
<main style="padding:0 16px">${s.goals.map((g) => {
    const v = C.goalSaved(s, g.id), p = Math.max(0, Math.min(1, v / g.target)), [col, ink, tint, deep] = GOALC[g.color % GOALC.length], k = C.goalMonths(s, g.id, today());
    const pct = `${Math.floor(p * 100)}%`, miss = g.target - v;
    return `<button class="goal" data-act="goal" data-v="${esc(g.id)}" style="background:${tint}"><span class="h"><span><b>${esc(g.name)}</b><span class="sm" style="font-weight:600">${miss <= 0 ? 'You made it' : `${eur(miss)} to go${k ? `, ready in ${monthName(addMonths(monthOf(today()), k))}` : ''}`}</span></span><strong>${eur(v)}</strong></span>
<span class="bar f" style="background:${deep}"><span class="fill" style="width:${p * 100}%;background:${col};color:${ink}${p < .3 ? ';padding:0' : ''}">${p >= .3 ? `${ic(miss <= 0 ? 'check' : 'save', 24)}<span>${pct}</span>` : ''}</span>${p < .3 ? `<span class="out" style="left:${p * 100}%">${pct}</span>` : ''}</span></button>`; }).join('')}
${s.goals.length ? `<div class="pair" style="margin-top:4px"><button class="btn" data-act="saveTo">Add to savings</button><button class="btn alt" data-act="goalNew">New goal</button></div>` : `<div class="note" style="margin-bottom:14px">Give your goal a name and an amount, such as Summer vacation, €1,000. Then add money whenever you can and watch it fill up.</div><button class="btn" data-act="goalNew">Create a goal</button>`}</main>`;
}

function ana() {
  const t = today(), a = C.analyze(s, t), m = monthOf(t), d = C.dayNum(t), row = a.row;
  let h, sub;
  if (a.status === 'over') { h = `You’re ${eur(-row.left)} over`; sub = `${monthName(addMonths(m, 1))} starts fresh, so this doesn’t carry over.`; }
  else if (a.status === 'warn') { h = `Money could run out around the ${nth(a.warn.day)}`; sub = `At this pace you’d be ${eurRound(a.warn.short)} short by the end of ${monthName(m)}.`; }
  else if (a.more) { h = `You spent ${eurRound(a.more.diff)} more on ${cat(a.more.cat).name}`; sub = a.past.length > 1 ? `Compared with your usual by the ${nth(d)}` : `Compared with ${monthName(a.past[0])} by the ${nth(d)}`; }
  else if (a.status === 'ok') { h = 'You’re on track'; sub = a.endLeft > 0 ? `At this pace you’d have about ${eurRound(a.endLeft)} left at the end of ${monthName(m)}.` : 'Your money should just last the month.'; }
  else { h = 'Still getting to know you'; sub = 'Add your expenses for a few days, and advice will show up here.'; }
  const tips = [];
  if (a.warn) {
    const f = cat(a.warn.cuts[0]?.cat);
    for (const c of a.warn.cuts) tips.push([tile(c.cat), `Spend ${eurRound(c.amt)} less on ${cat(c.cat).name}`, a.warn.cuts.length === 1 && !a.warn.open ? 'That alone would get you to the end of the month.' : `You’ve spent ${eur(row.byCat[c.cat])} so far this month.`, `Save ${eurRound(c.amt)}`]);
    if (a.warn.open >= 100) tips.push([badge('in', '#EFB89D', '#33161D'), a.warn.cuts.length ? `You’d still need about ${eurRound(a.warn.open)}` : `You’d need about ${eurRound(a.warn.open)} more`, 'Extra money from family, a job or your savings could cover it.', '']);
  }
  for (const b of a.big.slice(0, 3)) {
    const day = C.toDate(b.date).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric' }), what = b.note ? `${esc(b.note)}: ` : '';
    tips.push([tile(b.cat), `${what}${eur(b.amt)} ${b.cat === 'others' ? 'on other things' : 'on ' + cat(b.cat).name.toLowerCase()}`, b.usual != null ? `${day} was a big one. You usually spend about ${eurRound(b.usual)} a time.` : `On ${day}, that was ${b.share}% of your money for the month.`, b.over ? `${eurRound(b.over)} extra` : '']);
  }
  const mx = Math.max(...a.compare.map((c) => Math.abs(c.diff)), 1);
  return `<header class="head fill"><h1>${h}</h1><p style="margin-top:8px">${sub}</p></header><main>
${tips.length ? `<h2>${a.warn ? 'What you could cut' : 'What stood out'}</h2><div class="list">${tips.map(([i, x, y, z]) => `<div>${i}<span class="t"><span>${x}</span><span>${y}</span></span><span class="v teal">${z}</span></div>`).join('')}</div>` : a.status !== 'learning' && a.status !== 'over' ? `<div class="note row">${ic('check', 24, 2.6)}<span>No unusually big spends this month.</span></div>` : ''}
${a.compare.length ? `<section class="block"><h2>Compared with ${C.joinWords(a.past.map(monthName))}</h2><p class="sm mut">What you’d spent by the ${nth(d)}</p><div style="margin-top:8px">${a.compare.map((c) => {
    const w = Math.abs(c.diff) / mx * 48, tx = eurRound(Math.abs(c.diff)), even = Math.abs(c.diff) < 50;
    return `<div class="cmp"><span>${cat(c.cat).name}</span><div class="l">${c.diff < 0 && !even ? `${tx} less<i style="width:${w}%;max-width:62px;background:var(--teal);border-radius:6px 0 0 6px"></i>` : ''}</div><div>${even ? '<span style="padding-left:8px">same</span>' : c.diff > 0 ? `<i style="width:${w}%;max-width:62px;background:var(--wine);border-radius:0 6px 6px 0"></i>${tx} more` : ''}</div></div>`; }).join('')}</div></section>` : ''}
${a.usual.length ? `<section class="block"><h2>Your usual month</h2><p class="sm mut">A rough guide per category, from ${C.joinWords(a.past.map(monthName))}</p><div class="list">${a.usual.map((u) => `<div>${tile(u.cat)}<span class="t"><span>${cat(u.cat).name}</span><span>${eur(row.byCat[u.cat])} this month</span></span><span class="v">about ${eurRound(u.amt)}</span></div>`).join('')}</div></section>` : `<p class="note" style="margin-top:18px">To compare months and see what you usually spend, add expenses from past months in the Calendar, starting from the first days of a month. Or wait until your first full month is over.</p>`}</main>`;
}

// ---------- sheets ----------
let S = null; const stack = [];
const sheet = $('#sheet');
function open(name, draft = {}, back = false) {
  if (back && S) stack.push(S); else if (!back) stack.length = 0;
  S = { name, d: draft, err: '' }; draw(true);
}
function draw(fresh) {
  sheet.className = (S.name === 'add' ? 'full' : '') + (fresh && !sheet.open ? '' : ' still');
  const y = fresh ? 0 : $('.in', sheet)?.scrollTop || 0;
  $('#sheetc').innerHTML = `<div class="in">${SHEETS[S.name](S.d)}</div>`;
  if (!sheet.open) sheet.showModal();
  $('.in', sheet).scrollTop = y;
  if (fresh) $('h2[tabindex], .add-h', sheet)?.focus?.({ preventScroll: true });
}
function close(all) {
  const p = all ? null : stack.pop(); if (all) stack.length = 0;
  if (p) { S = p; draw(true); } else { S = null; sheet.close(); $('#sheetc').innerHTML = ''; }
}
sheet.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
sheet.addEventListener('click', (e) => { if (e.target === sheet) close(); });
const bar = (t) => `<div class="bar3"><button class="icon" data-act="close" aria-label="${stack.length ? 'Back' : 'Close'}">${ic(stack.length ? 'back' : 'x', 24, 2.3)}</button><h2 tabindex="-1" style="outline:0">${t}</h2><span></span></div>`;
const err = () => `<p class="err" role="alert">${esc(S.err)}</p>`;
const fail = (m) => { S.err = m; draw(); $('.err', sheet)?.scrollIntoView({ block: 'nearest' }); };
const money = (l, n, v, ph = '€0') => `<label class="field"><span>${l}</span><input name="${n}" inputmode="decimal" autocomplete="off" placeholder="${ph}" value="${esc(v ?? '')}"></label>`;
const text = (l, n, v, ph = '') => `<label class="field"><span>${l}</span><input name="${n}" maxlength="60" autocomplete="off" placeholder="${esc(ph)}" value="${esc(v ?? '')}"></label>`;
const date = (v) => `<label class="field"><span>Date</span><input type="date" name="date" min="${C.earliest(s)}" max="${today()}" value="${esc(v)}"></label>`;
const pastHint = () => `<p class="mut sm" style="margin:-6px 0 16px">Dates before ${C.toDate(s.startDay).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}, when you set up the app, don’t change your money left.</p>`;
const seg = (n, v, opts) => `<div class="seg">${opts.map(([k, l]) => `<button data-act="pick" data-n="${n}" data-v="${esc(k)}" aria-pressed="${k === v}">${esc(l)}</button>`).join('')}</div>`;
const label = (t) => `<p class="b" style="font-size:15px;margin-bottom:8px;font-weight:600">${t}</p>`;
const plain = (c) => c == null ? '' : (c / 100).toFixed(c % 100 ? 2 : 0);
const goodDate = (d) => C.validDay(d || '') && d <= today() && d >= C.earliest(s);
const goalPick = (d) => seg('goal', d.goal, s.goals.map((g) => [g.id, g.name]));
const del = (l) => `<button class="btn line" data-act="del">${l}</button>`;

const SHEETS = {
  add: (d) => {
    const past = C.isPast(s, d.date), same = d.was && !C.isPast(s, d.wasDate) && monthOf(d.wasDate) === monthOf(d.date);
    const left = past ? 0 : C.monthRow(s, monthOf(d.date)).left + (same ? d.was : 0) - (parseMoney(d.amt) || 0);
    return `<div class="add-h"><div class="row sp"><button class="icon" data-act="close" aria-label="Close" style="margin-left:-10px">${ic('x', 26, 2.4)}</button><h2 class="sm">${d.id ? 'Edit expense' : ''}</h2><label class="when"><span>${shortDay(d.date)}</span><input type="date" name="date" aria-label="Date" min="${C.earliest(s)}" max="${today()}" value="${d.date}"></label></div>
<div class="amt" aria-live="polite">€${esc(d.amt || '0')}</div><p style="margin-top:4px">${past ? 'Doesn’t change your money left' : left < 0 ? `${eur(-left)} over budget after this` : `${eur(left)} left after this`}</p></div>
<div class="add-b"><div class="pick">${SPEND.map((c) => `<button data-act="pick" data-n="cat" data-v="${c.id}" aria-pressed="${c.id === d.cat}"><span class="o">${tile(c.id)}</span>${c.name}</button>`).join('')}</div>
<input class="inp" name="note" maxlength="60" placeholder="Note (optional)" aria-label="Note" autocomplete="off" value="${esc(d.note || '')}">
<div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '.', 0].map((k) => `<button data-act="key" data-v="${k}"${k === '.' ? ' aria-label="Decimal point"' : ''}>${k}</button>`).join('')}<button data-act="key" data-v="del" aria-label="Delete last digit">${ic('del', 28)}</button></div>
${err()}<button class="btn" style="flex:none" data-act="saveExp"${parseMoney(d.amt) && d.cat ? '' : ' disabled'}>${!parseMoney(d.amt) ? 'Enter an amount' : !d.cat ? 'Pick a category' : d.id ? 'Save changes' : 'Save expense'}</button>${d.id ? del('Delete expense') : ''}</div>`;
  },
  extra: (d) => `${bar(d.id ? 'Edit extra money' : 'Extra money')}<p class="mut" style="margin-bottom:16px">Raises the budget of the month you pick. Your usual income stays the same.</p>
${money('How much?', 'amt', d.amt)}${label('Where is it from?')}${seg('source', d.source, Object.entries(SOURCES).filter(([k]) => k !== 'savings' || s.goals.length))}
${d.source === 'savings' ? label('From which goal?') + seg('goal', d.goal, s.goals.map((g) => [g.id, `${g.name}, ${eur(room(g.id, d))}`])) : ''}${text('Note (optional)', 'note', d.note)}${date(d.date)}${pastHint()}${err()}<button class="btn" data-act="saveExtra">${d.id ? 'Save changes' : 'Add extra money'}</button>${d.id ? del('Delete') : ''}`,
  saveTo: (d) => `${bar(d.id ? 'Edit saving' : 'Add to savings')}${money('How much?', 'amt', d.amt)}${label('For which goal?')}${goalPick(d)}
${label('Where is it from?')}${seg('from', d.from, [['budget', 'My budget'], ['outside', 'Outside money']])}<p class="mut" style="margin:-6px 0 16px">${d.from === 'budget' ? 'This lowers what you have left in that month.' : 'Such as a gift that goes straight into savings. Your monthly budget stays the same.'}</p>${date(d.date)}${pastHint()}${err()}<button class="btn" data-act="saveSave">${d.id ? 'Save changes' : 'Add to savings'}</button>${d.id ? del('Delete') : ''}`,
  goalEdit: (d) => `${bar(d.id ? 'Edit goal' : 'New goal')}${text('What are you saving for?', 'name', d.name, 'Summer vacation')}${money('How much do you need?', 'target', d.target, '€1,000')}${money(d.id ? 'Saved before you added this goal' : 'How much have you already saved?', 'start', d.start)}<p class="mut" style="margin:-4px 0 16px">Money you already had doesn’t change this month’s budget.</p>${err()}<button class="btn" data-act="saveGoal">${d.id ? 'Save changes' : 'Create goal'}</button>${d.id ? del('Delete goal') : ''}`,
  goal: (d) => {
    const g = goalOf(d.id), v = C.goalSaved(s, g.id);
    const rows = [...s.saves.filter((x) => x.goal === g.id).map((x) => [x.date, saveRow(x, shortDay(x.date) + ', ')]), ...s.extras.filter((x) => x.goal === g.id).map((x) => [x.date, `<button data-act="editExtra" data-v="${esc(x.id)}">${badge('in', '#EFB89D', '#33161D')}<span class="t"><span>Moved to your budget</span><span>${shortDay(x.date)}</span></span><span class="v">${eur(-x.amt)}</span></button>`])].sort((a, b) => b[0].localeCompare(a[0]));
    return `${bar(esc(g.name))}<p class="c" style="font-size:40px;font-weight:700;letter-spacing:-.03em;line-height:1.1">${eur(v)}</p><p class="c mut" style="margin-bottom:16px">of ${eur(g.target)}${g.target > v ? `, ${eur(g.target - v)} to go` : '. You made it.'}</p>
<div class="pair"><button class="btn" data-act="saveTo" data-v="${esc(g.id)}">Add money</button><button class="btn alt" data-act="goalEdit" data-v="${esc(g.id)}">Edit goal</button></div>
<div class="list" style="margin-top:14px">${rows.map((r) => r[1]).join('')}${g.start ? `<div>${badge('save', '#E9D9C4', '#33161D')}<span class="t"><span>Already saved</span><span>Before you added this goal</span></span><span class="v">${eur(g.start)}</span></div>` : ''}</div>`;
  },
  cat: (d) => {
    const m = monthOf(today()), c = cat(d.id);
    const es = s.expenses.filter((e) => e.cat === d.id && monthOf(e.date) === m).sort((a, b) => b.date.localeCompare(a.date));
    if (d.id === 'bills') return `${bar('Fixed bills')}<p class="mut c" style="margin-bottom:8px">Taken off automatically on the 1st.</p>${billList()}`;
    return `${bar(c.name)}<p class="c" style="font-size:36px;font-weight:700;letter-spacing:-.03em">${eur(es.reduce((t, e) => t + e.amt, 0))}</p><p class="c mut" style="margin-bottom:10px">in ${monthName(m)}</p>${es.length ? `<div class="list">${es.map((e) => expRow(e, shortDay(e.date))).join('')}</div>` : '<p class="c mut" style="margin-bottom:16px">Nothing in this category yet.</p>'}<button class="btn" style="margin-top:12px" data-act="add" data-c="${d.id}">Add expense</button>`;
  },
  breakdown: () => {
    const m = monthOf(today()), r = C.monthRow(s, m), xs = s.extras.filter((x) => monthOf(x.date) === m);
    const l = (n, v, sg) => v ? `<div style="min-height:46px"><span class="t"><span>${n}</span></span><span class="v">${sg === '+' ? eur(v, '+') : eur(-v)}</span></div>` : '';
    return `${bar(monthName(m))}<div class="list">${l('Income', r.income, '+')}${l(m === monthOf(s.startDay) ? 'Money you already had' : `Left over from ${monthName(addMonths(m, -1))}`, r.carry, '+')}${xs.map((x) => extraRow(x, shortDay(x.date) + ', ')).join('')}${l('Fixed bills', r.bills)}${l(r.early ? 'Earlier spending not added yet' : 'Spent before you started the app', r.before)}${l('Spent since', r.spent)}${l('Moved to savings', r.toSavings)}<div><span class="t"><span class="b">${r.left < 0 ? 'Over budget' : 'Left'}</span></span><span class="v" style="font-size:24px">${eur(Math.abs(r.left))}</span></div></div>`.replace('Spent since', r.before && !r.early ? 'Spent since then' : 'Spent');
  },
  settings: () => `${bar('Settings')}<div class="list">
<button data-act="income"><span class="t"><span>Monthly income</span><span>Applies from this month on</span></span><span class="v">${eur(C.valueAt(s.income, monthOf(today())))}</span>${ic('edit', 18)}</button></div>
<h2 style="margin:18px 0 2px">Fixed bills</h2><p class="mut sm">Taken off automatically on the 1st.</p>${billList()}
<h2 style="margin:24px 0 2px">Backup</h2><p class="mut sm" style="margin-bottom:12px">Your data is only on this device. Save a backup now and then, so a lost phone doesn’t mean lost data. ${s.lastBackup ? `Last backup: ${shortDay(s.lastBackup)}.` : 'No backup yet.'}</p>
<div class="pair"><button class="btn${backupDue() ? '' : ' alt'}" data-act="backup">Save backup</button><button class="btn alt" data-act="restore">Restore</button></div>
<h2 style="margin:24px 0 6px">Start over</h2><button class="btn line" style="background:var(--panel)" data-act="wipe">Delete all my data</button>`,
  income: (d) => `${bar('Monthly income')}${money('What do you get each month?', 'amt', d.amt)}${label('From when?')}${seg('from', d.from, whenOpts())}<p class="mut" style="margin:-6px 0 16px">Earlier months stay as they were.</p>${err()}<button class="btn" data-act="saveIncome">Save income</button>`,
  bill: (d) => `${bar(d.id ? 'Edit bill' : 'New bill')}${text('Name', 'name', d.name, 'Rent')}${money('How much each month?', 'amt', d.amt)}${label(d.id ? 'Change it from when?' : 'From when?')}${seg('from', d.from, whenOpts())}${err()}<button class="btn" data-act="saveBill">${d.id ? 'Save changes' : 'Add bill'}</button>${d.id ? `<button class="btn line" data-act="del">Stop this bill from ${d.from === 'now' ? 'this' : 'next'} month</button>` : ''}`,
  confirm: (d) => `${bar(d.title)}<p style="margin-bottom:18px">${d.body}</p>${err()}<button class="btn" data-act="yes">${d.yes}</button><button class="btn line" data-act="close">Cancel</button>`,
};
const whenOpts = () => { const m = monthOf(today()); return [['now', monthName(m)], ['next', monthName(addMonths(m, 1))]]; };
const fromM = (d) => addMonths(monthOf(today()), d.from === 'next' ? 1 : 0);
// Money that can be taken from a goal; when editing, what this entry already took counts as available.
const room = (id, d) => C.goalSaved(s, id) + (d.id ? s.extras.filter((x) => x.id === d.id && x.goal === id).reduce((t, x) => t + x.amt, 0) : 0);
function billList() {
  const m = monthOf(today()), nx = addMonths(m, 1);
  const rows = s.bills.map((b) => ({ ...b, a: C.valueAt(b.hist, m), n: C.valueAt(b.hist, nx) })).filter((b) => b.a || b.n);
  return `<div class="list">${rows.map((b) => `<button data-act="editBill" data-v="${esc(b.id)}"><span class="t"><span>${esc(b.name)}</span>${b.a !== b.n ? `<span>${!b.a ? `Starts in ${monthName(nx)}` : !b.n ? `Stops in ${monthName(nx)}` : `${eur(b.n)} from ${monthName(nx)}`}</span>` : ''}</span><span class="v">${eur(b.a || b.n)}</span>${ic('edit', 18)}</button>`).join('')}</div><button class="btn alt" style="margin-top:8px" data-act="newBill">Add a bill</button>`;
}

// ---------- setup ----------
let W = { step: 0, bills: [] };
const IDEAS = ['Rent', 'Insurance', 'Transport subscription', 'Phone', 'Music or streaming'];
function renderSetup() {
  $('meta[name=theme-color]').content = '#FAF0E2';
  const m = monthOf(C.dayStr(new Date())), day = new Date().getDate();
  const e = `<p class="err" role="alert">${esc(W.err || '')}</p>`, back = `<button class="btn line" data-act="wback">Back</button>`;
  const inc = parseMoney(W.income) || 0, bl = W.bills.reduce((t, b) => t + b.amt, 0);
  const steps = [
    () => `<img src="./icons/icon-192.png" alt="" width="84" height="84" style="border-radius:20px"><h1>Student Budget Planner</h1>${loadError ? `<p class="note warn"><b>Your saved data couldn’t be read.</b> If you have a backup, restore it below. Starting new replaces what’s stored here.</p>` : ''}<p style="font-size:18px">See what’s left this month, log what you spend, and save for the things you want.</p>
<p class="note">Everything stays on this device. There’s no account, and nobody else can see your numbers.</p>
${standalone() ? '' : `<div class="note"><b>On your iPhone, add it to your Home Screen first</b><ol><li>In Safari, tap the Share button.</li><li>Tap Add to Home Screen.</li><li>Open Budget from your Home Screen and set it up there.</li></ol>Safari and the Home Screen app keep separate data, so set it up in the one you’ll use.</div>`}
<div class="push"><button class="btn" data-act="wnext">${standalone() ? 'Set up my budget' : 'Set it up here'}</button><button class="btn line" data-act="restore">Restore a backup</button></div>`,
    () => `<h1>What do you get each month?</h1><p class="mut">All the money you usually have for a month, before bills. You can change it anytime.</p><input class="inp big" name="income" inputmode="decimal" autocomplete="off" placeholder="€0" aria-label="Monthly income" value="${esc(W.income || '')}">${e}<div class="push"><button class="btn" data-act="wnext">Next</button>${back}</div>`,
    () => `<h1>Which bills are the same every month?</h1><p class="mut">They come off automatically on the 1st, so you never have to log them.</p>
${W.bills.length ? `<div class="list">${W.bills.map((b, i) => `<div><span class="t"><span>${esc(b.name)}</span></span><span class="v">${eur(b.amt)}</span><button class="icon" style="width:44px;min-height:44px" data-act="wrm" data-v="${i}" aria-label="Remove ${esc(b.name)}">${ic('x', 18)}</button></div>`).join('')}<div><span class="t"><span class="b">Together</span></span><span class="v">${eur(bl)}</span></div></div>` : ''}
<div class="seg" style="margin:0">${IDEAS.filter((n) => !W.bills.some((b) => b.name === n)).map((n) => `<button data-act="widea" data-v="${n}">${n}</button>`).join('')}</div>
<div class="row" style="align-items:flex-end"><label class="field grow" style="margin:0"><span>Name</span><input name="bname" maxlength="60" autocomplete="off" placeholder="Rent" value="${esc(W.bname || '')}"></label><label class="field" style="margin:0;width:112px"><span>Amount</span><input name="bamt" inputmode="decimal" autocomplete="off" placeholder="€0" value="${esc(W.bamt || '')}"></label></div>
<button class="btn alt" data-act="wbill">Add this bill</button>${e}<div class="push"><button class="btn" data-act="wnext">${W.bills.length ? 'Next' : 'I have no fixed bills'}</button>${back}</div>`,
    () => `<h1>How much do you have left for ${monthName(m)}?</h1><p class="mut">${monthName(m)} has already started, so enter what you can still spend until the end of the month. The planner counts from there.</p><input class="inp big" name="left" inputmode="decimal" autocomplete="off" placeholder="€0" aria-label="Money left this month" value="${esc(W.left || '')}">${e}<p class="note">With ${eur(inc)} income and ${eur(bl)} in bills, a full month gives you ${eur(inc - bl)} to spend.</p><div class="push"><button class="btn" data-act="wdone">Start planning</button>${back}</div>`,
  ];
  $('#app').innerHTML = `<div class="setup">${steps[W.step]()}</div>`;
  W.last = day === 1 ? 2 : 3;
}
function finish(left) {
  const st = C.newState({ income: parseMoney(W.income), bills: W.bills, left, today: C.dayStr(new Date()) });
  try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { W.err = 'Your browser is blocking storage, so nothing can be saved. Turn off private browsing and try again.'; return renderSetup(); }
  s = st; loadError = false; W = { step: 0, bills: [] }; tab = 'home'; navigator.storage?.persist?.().catch(() => {}); render(); scrollTo(0, 0);
}
function addBill() {
  if (!W.bname?.trim() && !W.bamt?.trim()) return true;
  const a = parseMoney(W.bamt);
  if (!W.bname?.trim()) W.err = 'Give the bill a name.'; else if (!a) W.err = `Enter an amount for ${W.bname.trim()}, such as 12.50.`;
  else { W.bills.push({ name: W.bname.trim(), amt: a }); W.bname = W.bamt = W.err = ''; return true; }
  return false;
}

// ---------- backup ----------
async function backup() {
  const t = today(), text = JSON.stringify({ ...s, lastBackup: t }), name = `budget-backup-${t}.json`;
  const file = new File([text], name, { type: 'application/json' });
  try {
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
    else {
      const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    }
  } catch (e) { if (e.name !== 'AbortError') toast('The backup couldn’t be saved. Try again.'); return; }
  if (commit((n) => { n.lastBackup = t; })) { if (S) draw(); toast('Backup created'); }
}
function restore() {
  const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.style.display = 'none'; document.body.append(i);
  i.onchange = async () => {
    const f = i.files[0]; i.remove(); if (!f) return;
    try {
      const n = C.checkBackup(await f.text());
      open('confirm', { title: 'Restore this backup?', body: `It has ${n.expenses.length} expense${n.expenses.length === 1 ? '' : 's'} and ${n.goals.length} savings goal${n.goals.length === 1 ? '' : 's'}.${s ? ' It replaces everything that’s in the app now.' : ''}`, yes: 'Restore backup', run: () => {
        try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { return fail('Your phone couldn’t store the backup. Nothing was changed.'); }
        s = n; loadError = false; tab = 'home'; calM = calD = null; close(true); render(); toast('Backup restored'); } }, !!S);
    } catch (e) { toast(e.message); }
  };
  i.click();
}
let tt; function toast(m, btn) {
  const el = $('#toast'); el.innerHTML = `<span>${esc(m)}</span>${btn ? `<button>${btn[0]}</button>` : ''}`;
  (sheet.open ? sheet : document.body).append(el); if (btn) $('button', el).onclick = () => { el.innerHTML = ''; btn[1](); };
  clearTimeout(tt); tt = setTimeout(() => { el.innerHTML = ''; }, btn ? 7000 : 3500);
}
sheet.addEventListener('close', () => document.body.append($('#toast')));

// ---------- actions ----------
const put = (list, x) => { const i = list.findIndex((y) => y.id === x.id); if (i < 0) list.push(x); else list[i] = x; };
const undoable = (key, id, msg) => {
  const old = s[key].find((x) => x.id === id);
  if (commit((n) => { n[key] = n[key].filter((x) => x.id !== id); })) { leave(); toast(msg, ['Undo', () => { if (old && (!old.goal || goalOf(old.goal))) commit((n) => { n[key].push(old); }); if (S) draw(); }]); }
};
const leave = () => { while (stack.length && !['goal', 'cat', 'breakdown', 'settings'].includes(stack.at(-1).name)) stack.pop(); close(); };
const goalsOK = () => { for (const g of s.goals) if (C.goalSaved(s, g.id) < 0) return false; return true; };
// Applies a change only if no savings goal would drop below zero.
function commitGoals(change, msg) {
  const old = s; const n = structuredClone(s); change(n); s = n; const ok = goalsOK(); s = old;
  if (!ok) { fail(msg); return false; } return commit(change);
}
const A = {
  tab: (v) => { tab = v; if (S) close(true); render(); scrollTo(0, 0); },
  mon: (v) => { calM = addMonths(calM, +v); calD = null; render(); },
  day: (v) => { calD = v; render(); },
  close: () => close(),
  settings: () => open('settings'), breakdown: () => open('breakdown'), cat: (v) => open('cat', { id: v }),
  add: (v, el) => open('add', { amt: '', cat: el.dataset.c || '', note: '', date: v || today() }, !!S),
  editExp: (v) => { const e = s.expenses.find((x) => x.id === v); open('add', { ...e, amt: plain(e.amt), was: e.amt, wasDate: e.date }, !!S); },
  extra: () => open('extra', { amt: '', source: 'family', goal: s.goals[0]?.id, date: today() }),
  editExtra: (v) => { const x = s.extras.find((y) => y.id === v); open('extra', { ...x, goal: x.goal || s.goals[0]?.id, amt: plain(x.amt) }, !!S); },
  saveTo: (v) => { if (!s.goals.length) { toast('Create a savings goal first'); return A.goalNew(); } open('saveTo', { amt: '', goal: v || s.goals[0].id, from: 'budget', date: today() }, !!S); },
  editSave: (v) => { const x = s.saves.find((y) => y.id === v); open('saveTo', { ...x, amt: plain(x.amt) }, !!S); },
  goalNew: () => open('goalEdit', {}), goal: (v) => open('goal', { id: v }),
  goalEdit: (v) => { const g = goalOf(v); open('goalEdit', { id: g.id, name: g.name, target: plain(g.target), start: plain(g.start) }, true); },
  income: () => open('income', { amt: plain(C.valueAt(s.income, monthOf(today()))), from: 'now' }, true),
  newBill: () => open('bill', { from: 'now' }, true),
  editBill: (v) => { const b = s.bills.find((x) => x.id === v), m = monthOf(today()); open('bill', { id: b.id, name: b.name, amt: plain(C.valueAt(b.hist, m) || C.valueAt(b.hist, addMonths(m, 1))), from: C.valueAt(b.hist, m) ? 'now' : 'next' }, true); },
  pick: (v, el) => { S.d[el.dataset.n] = v; S.err = ''; draw(); $(`[data-n="${el.dataset.n}"][data-v="${CSS.escape(v)}"]`, sheet)?.focus({ preventScroll: true }); },
  key: (v) => {
    const a = S.d.amt; let n = a;
    if (v === 'del') n = a.slice(0, -1);
    else if (v === '.') n = a.includes('.') ? a : (a || '0') + '.';
    else if (a.includes('.') ? a.split('.')[1].length < 2 : a.length < 5) n = a === '0' ? v : a + v;
    S.d.amt = n; S.err = ''; draw(); $(`[data-act=key][data-v="${v}"]`, sheet)?.focus({ preventScroll: true });
  },
  saveExp: () => {
    const d = S.d, amt = parseMoney(d.amt); if (!amt || !d.cat) return;
    if (!goodDate(d.date)) return fail('Pick a date from the last two years, up to today.');
    const e = { id: d.id || C.newId(), date: d.date, amt, cat: d.cat, note: (d.note || '').trim() };
    if (commit((n) => put(n.expenses, e))) { leave(); toast(d.id ? 'Expense changed' : `${eur(amt)} saved to ${cat(d.cat).name}`); }
  },
  saveExtra: () => {
    const d = S.d, amt = parseMoney(d.amt);
    if (!amt) return fail('Enter an amount, such as 50 or 12.50.'); if (!goodDate(d.date)) return fail('Pick a date from the last two years, up to today.');
    const sv = d.source === 'savings';
    if (sv && amt > room(d.goal, d)) return fail(`${goalOf(d.goal).name} only has ${eur(room(d.goal, d))}.`);
    const x = { id: d.id || C.newId(), date: d.date, amt, source: d.source, note: (d.note || '').trim(), ...(sv ? { goal: d.goal } : {}) };
    if (commit((n) => put(n.extras, x))) { leave(); toast(d.id ? 'Extra money changed' : `${eur(amt)} added to ${monthName(monthOf(d.date))}`); }
  },
  saveSave: () => {
    const d = S.d, amt = parseMoney(d.amt);
    if (!amt) return fail('Enter an amount, such as 50 or 12.50.'); if (!goodDate(d.date)) return fail('Pick a date from the last two years, up to today.');
    if (commitGoals((n) => put(n.saves, { id: d.id || C.newId(), goal: d.goal, amt, date: d.date, from: d.from }), 'You already took some of this money back out, so it can’t be this low.')) { leave(); toast(d.id ? 'Saving changed' : `${eur(amt)} added to ${goalOf(d.goal).name}`); }
  },
  saveGoal: () => {
    const d = S.d, name = (d.name || '').trim(), target = parseMoney(d.target), start = d.start?.trim() ? parseMoney(d.start) : 0;
    if (!name) return fail('Give your goal a name.'); if (!target) return fail('Enter how much you need, such as 1000.'); if (start == null) return fail('Enter what you’ve already saved, such as 200, or leave it empty.');
    const g = { id: d.id || C.newId(), name, target, start, color: d.id ? goalOf(d.id).color : (s.goals.reduce((m, x) => Math.max(m, x.color), -1) + 1) % GOALC.length };
    if (commitGoals((n) => put(n.goals, g), 'You already took more than that out of this goal.')) { leave(); if (!S) { tab = 'save'; render(); } toast(d.id ? 'Goal changed' : 'Goal created'); }
  },
  saveIncome: () => { const a = parseMoney(S.d.amt), f = fromM(S.d); if (a == null) return fail('Enter an amount, such as 900.'); if (commit((n) => { n.income = C.setFrom(n.income, f, a); })) { close(); toast(`Income is ${eur(a)} from ${monthName(f)}`); } },
  saveBill: () => {
    const d = S.d, name = (d.name || '').trim(), a = parseMoney(d.amt), f = fromM(d);
    if (!name) return fail('Give the bill a name.'); if (!a) return fail('Enter an amount, such as 12.50.');
    if (commit((n) => { const b = n.bills.find((x) => x.id === d.id); if (b) { b.name = name; b.hist = C.setFrom(b.hist, f, a); } else n.bills.push({ id: C.newId(), name, hist: [{ from: f, amt: a }] }); })) { close(); toast('Bill saved'); }
  },
  del: () => {
    const { name, d } = S;
    if (name === 'add') return undoable('expenses', d.id, 'Expense deleted');
    if (name === 'extra') return undoable('extras', d.id, 'Extra money deleted');
    if (name === 'saveTo') { const n = structuredClone(s), old = s; n.saves = n.saves.filter((x) => x.id !== d.id); s = n; const ok = goalsOK(); s = old; return ok ? undoable('saves', d.id, 'Saving deleted') : fail('You already took some of this money back out, so it can’t be deleted.'); }
    if (name === 'bill') { const f = fromM(d); if (commit((n) => { const b = n.bills.find((x) => x.id === d.id); b.hist = C.setFrom(b.hist, f, 0); n.bills = n.bills.filter((x) => x.hist.some((h) => h.amt)); })) { close(); toast(`${d.name} stops from ${monthName(f)}`); } return; }
    if (name === 'goalEdit') {
      const v = C.goalSaved(s, d.id), g = goalOf(d.id);
      open('confirm', { title: 'Delete this goal?', body: `${esc(g.name)} has ${eur(v)} in it. The goal and its history go away. Months where you added money from your budget get that money back, and months where you took savings out lose it.`, yes: 'Delete goal', run: () => { if (commit((n) => { n.goals = n.goals.filter((x) => x.id !== d.id); n.saves = n.saves.filter((x) => x.goal !== d.id); n.extras = n.extras.filter((x) => x.goal !== d.id); })) { close(true); toast('Goal deleted'); } } }, true);
    }
  },
  yes: () => S.d.run(),
  backup, restore,
  wipe: () => open('confirm', { title: 'Delete everything?', body: 'Your income, bills, expenses and savings are removed from this device. This can’t be undone, so save a backup first if you might need them.', yes: 'Delete all my data', run: () => { localStorage.removeItem(KEY); s = null; calM = calD = null; W = { step: 0, bills: [] }; close(true); render(); scrollTo(0, 0); } }, true),
  wnext: () => {
    W.err = '';
    if (W.step === 1 && !parseMoney(W.income)) { W.err = 'Enter an amount, such as 900.'; return renderSetup(); }
    if (W.step === 2) { if (!addBill()) return renderSetup(); if (W.last === 2) return finish(null); }
    W.step++; renderSetup(); scrollTo(0, 0);
  },
  wback: () => { W.err = ''; W.step--; renderSetup(); scrollTo(0, 0); },
  wbill: () => { if (addBill() && !W.err && !W.bills.length) W.err = 'Enter a name and an amount.'; renderSetup(); },
  wrm: (v) => { W.bills.splice(+v, 1); renderSetup(); },
  widea: (v) => { W.bname = v; W.err = ''; renderSetup(); $('[name=bamt]').focus(); },
  wdone: () => { const l = parseMoney(W.left); if (l == null) { W.err = 'Enter what you have left, such as 250. If nothing is left, enter 0.'; return renderSetup(); } finish(l); },
};
document.addEventListener('click', (e) => { const el = e.target.closest('[data-act]'); if (el && !el.disabled) A[el.dataset.act](el.dataset.v, el); });
document.addEventListener('input', (e) => {
  const { name, value, type } = e.target; if (!name) return;
  if (S && sheet.contains(e.target)) { if (type === 'date') { if (value) S.d.date = value; if (S.name === 'add') draw(); } else S.d[name] = value; }
  else if (!s) W[name] = value;
});
document.addEventListener('keydown', (e) => {
  if (S?.name === 'add' && !e.target.matches('input') && !e.metaKey && !e.ctrlKey) { const k = e.key === 'Backspace' ? 'del' : e.key === ',' ? '.' : e.key; if (/^([0-9.]|del)$/.test(k)) { e.preventDefault(); A.key(k); } }
  else if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); e.target.blur(); }
});
// A new day or month can begin while the app sits in the background.
let seen = C.dayStr(new Date());
document.addEventListener('visibilitychange', () => { const n = C.dayStr(new Date()); if (!document.hidden && n !== seen) { seen = n; calM = calD = null; if (s) render(); } });
// The same app open twice: show what the other one saved.
addEventListener('storage', (e) => { if (e.key === KEY && e.newValue) { try { s = C.checkBackup(e.newValue); if (S) close(true); render(); } catch { /* keep what we have */ } } });

render();

// ---------- offline ----------
if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost') {
  navigator.serviceWorker?.register('./sw.js').then((r) => {
    const offer = (w) => toast('A new version is ready', ['Update', () => w.postMessage('go')]);
    if (r.waiting && navigator.serviceWorker.controller) offer(r.waiting);
    r.addEventListener('updatefound', () => { const w = r.installing; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); }); });
  }).catch(() => {});
  let had = !!navigator.serviceWorker?.controller;
  navigator.serviceWorker?.addEventListener('controllerchange', () => { if (had) location.reload(); had = true; });
}
