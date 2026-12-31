import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../core.js';
const eq = assert.deepEqual;
const base = (o = {}) => C.newState({ income: 90000, bills: [{ name: 'Rent', amt: 40000 }, { name: 'Transport', amt: 3000 }], left: null, today: '2027-01-01', ...o });
let k = 0;
const ex = (s, date, amt, cat = 'fun', note = '') => s.expenses.push({ id: 'e' + k++, date, amt, cat, note });

test('reads amounts the way people type them', () => {
  for (const [t, c] of [['12', 1200], ['12.5', 1250], ['12,50', 1250], ['1.234,50', 123450], ['1,234.50', 123450], ['1.234', 123400], ['€ 9.05', 905], [',5', 50], ['0', 0], ['0.1', 10], ['12.', 1200]]) assert.equal(C.parseMoney(t), c, t);
  for (const t of ['', 'abc', '-5', '1.2.3', '12.3456', null, '99999999']) assert.equal(C.parseMoney(t), null, String(t));
  assert.equal(C.eur(123405), '€1,234.05'); assert.equal(C.eur(-500), '−€5'); assert.equal(C.eur(500, '+'), '+€5');
});
test('bills come off on the 1st and spending lowers what is left', () => {
  const s = base(); ex(s, '2027-01-05', 2000);
  const r = C.monthRow(s, '2027-01');
  assert.equal(r.left, 45000); assert.equal(r.byCat.bills, 43000); assert.equal(r.byCat.fun, 2000);
  assert.equal(C.perDay(r, '2027-01-31'), 45000); assert.equal(C.perDay(r, '2027-01-22'), 4500);
});
test('starting mid-month uses what is really left, in both directions', () => {
  const s = base({ today: '2027-01-20', left: 12000 });
  assert.equal(C.monthRow(s, '2027-01').left, 12000); assert.equal(C.monthRow(s, '2027-01').before, 35000);
  assert.equal(C.monthRow(s, '2027-02').left, 12000 + 47000);
  const t = base({ today: '2027-01-20', left: 60000 });
  assert.equal(C.monthRow(t, '2027-01').left, 60000); assert.equal(C.monthRow(t, '2027-01').carry, 13000);
});
test('leftover moves on, going over starts fresh', () => {
  const s = base(); ex(s, '2027-01-10', 40000); assert.equal(C.monthRow(s, '2027-02').left, 54000);
  ex(s, '2027-02-10', 60000);
  assert.equal(C.monthRow(s, '2027-02').left, -6000); assert.equal(C.monthRow(s, '2027-03').left, 47000);
});
test('changing income or bills never rewrites old months', () => {
  const s = base(); s.income = C.setFrom(s.income, '2027-03', 100000); s.bills[0].hist = C.setFrom(s.bills[0].hist, '2027-02', 0);
  assert.equal(C.monthRow(s, '2027-01').left, 47000);
  const r = C.ledger(s, '2027-03'); assert.equal(r[1].bills, 3000); assert.equal(r[2].income, 100000);
  eq(C.activeBills(s, '2027-02').map((b) => b.name), ['Transport']);
});
test('extra money and savings each move the right pots', () => {
  const s = base(); s.goals.push({ id: 'g', name: 'Trip', target: 100000, start: 20000, color: 0 });
  s.saves.push({ id: 'a', goal: 'g', amt: 5000, date: '2027-01-03', from: 'budget' }, { id: 'b', goal: 'g', amt: 7000, date: '2027-01-03', from: 'outside' });
  assert.equal(C.monthRow(s, '2027-01').left, 42000); assert.equal(C.goalSaved(s, 'g'), 32000);
  s.extras.push({ id: 'c', amt: 10000, date: '2027-01-04', source: 'savings', goal: 'g' }, { id: 'd', amt: 2000, date: '2027-01-04', source: 'family' });
  assert.equal(C.monthRow(s, '2027-01').left, 54000); assert.equal(C.goalSaved(s, 'g'), 22000);
  assert.equal(C.goalMonths(s, 'g', '2027-01-10'), null);
});
test('goal estimate uses the last three months', () => {
  const s = base(); s.goals.push({ id: 'g', name: 'Trip', target: 60000, start: 0, color: 0 });
  for (const m of ['01', '02', '03']) s.saves.push({ id: m, goal: 'g', amt: 10000, date: `2027-${m}-03`, from: 'budget' });
  assert.equal(C.goalMonths(s, 'g', '2027-03-10'), 3);
});
test('months, leap years and year ends', () => {
  assert.equal(C.addMonths('2026-12', 1), '2027-01'); assert.equal(C.addMonths('2027-01', -1), '2026-12');
  assert.equal(C.daysIn('2028-02'), 29); assert.equal(C.validDay('2027-02-30'), false);
  assert.equal(C.ledger(base({ today: '2026-12-01' }), '2027-01').length, 2);
});
test('analyzer waits until it knows enough', () => {
  const s = base(); ex(s, '2027-01-02', 1000); assert.equal(C.analyze(s, '2027-01-02').status, 'learning');
});
test('analyzer warns early and the cuts cover the gap', () => {
  const s = base(); for (let d = 1; d <= 10; d++) { ex(s, `2027-01-${String(d).padStart(2, '0')}`, 1500, 'fun'); ex(s, `2027-01-${String(d).padStart(2, '0')}`, 1000, 'groceries'); }
  const a = C.analyze(s, '2027-01-10');                       // 25 a day, 220 left, 21 days to go
  assert.equal(a.status, 'warn'); assert.equal(a.warn.short, 30500); assert.equal(a.warn.day, 18);
  eq(a.warn.cuts, [{ cat: 'fun', amt: 30500 }]); assert.equal(a.warn.open, 0);
});
test('one big night does not count as daily pace, and is pointed out', () => {
  const s = base(); for (const d of ['02', '04', '06', '08']) ex(s, `2027-01-${d}`, 1000); ex(s, '2027-01-09', 9000, 'fun', 'Club');
  const a = C.analyze(s, '2027-01-10');
  assert.equal(a.status, 'ok'); assert.equal(a.big.length, 1);
  eq([a.big[0].usual, a.big[0].over, a.big[0].note], [1000, 8000, 'Club']);
});
test('an expensive gift with no history is judged by its share', () => {
  const s = base(); ex(s, '2027-01-05', 9400, 'gifts'); assert.equal(C.bigSpends(s, '2027-01-06')[0].share, 20);
});
test('comparison stops at the same day and skips a half first month', () => {
  const s = base({ today: '2027-01-20', left: 20000 }); ex(s, '2027-01-25', 5000);
  ex(s, '2027-02-05', 2000); ex(s, '2027-02-20', 9000); ex(s, '2027-03-04', 5000);
  eq(C.analyze(s, '2027-02-10').compare, []);
  const a = C.analyze(s, '2027-03-10'); eq(a.past, ['2027-02']);
  eq(a.compare, [{ cat: 'fun', now: 5000, avg: 2000, diff: 3000 }]); eq(a.usual, [{ cat: 'fun', amt: 11000 }]); assert.equal(a.more.cat, 'fun');
});
test('entries from before setup are history and never change what is left', () => {
  const s = base({ today: '2026-12-31', left: 0 }), jan = C.monthRow(s, '2027-01').left;
  ex(s, '2026-10-05', 3000); ex(s, '2026-12-10', 20000, 'groceries');
  let r = C.monthRow(s, '2026-12');
  eq([r.left, r.before, r.spent, r.byCat.groceries], [0, 27000, 20000, 20000]);
  ex(s, '2026-12-11', 40000); r = C.monthRow(s, '2026-12');            // more than the plan allowed
  eq([r.left, r.before, r.carry], [0, 0, 13000]);
  s.goals.push({ id: 'g', name: 'Trip', target: 100000, start: 0, color: 0 });
  s.saves.push({ id: 'a', goal: 'g', amt: 5000, date: '2026-12-03', from: 'budget' }); s.extras.push({ id: 'b', amt: 9000, date: '2026-12-04', source: 'family' });
  assert.equal(C.monthRow(s, '2026-12').left, 0); assert.equal(C.monthRow(s, '2027-01').left, jan);
  r = C.monthRow(s, '2026-10'); eq([r.past, r.spent, r.byCat.fun], [true, 3000, 3000]); assert.equal(C.monthRow(s, '2026-09').spent, 0);
  ex(s, '2026-12-31', 500); assert.equal(C.monthRow(s, '2026-12').left, -500); assert.equal(C.monthRow(s, '2027-01').left, jan);
  eq(C.checkBackup(JSON.stringify(s)), s);
});
test('analyzer uses past months, but not half-filled ones', () => {
  const s = base({ today: '2026-12-31', left: 0 });
  ex(s, '2026-10-20', 9000); ex(s, '2026-11-02', 4000); ex(s, '2026-11-20', 2000);
  for (const d of ['01', '05', '12', '20']) ex(s, `2026-12-${d}`, 2000);
  const a = C.analyze(s, '2026-12-31');
  eq(a.past, ['2026-11']); eq(a.compare, [{ cat: 'fun', now: 8000, avg: 6000, diff: 2000 }]); assert.equal(a.status, 'ok');
  eq(C.analyze(s, '2027-01-05').past, ['2026-11', '2026-12']);
});
test('backup survives a round trip and bad files are refused', () => {
  const s = base(); ex(s, '2027-01-05', 2000); eq(C.checkBackup(JSON.stringify(s)), s);
  for (const f of ['nope', '{}', 'null', JSON.stringify({ ...s, v: 2 }), JSON.stringify({ ...s, income: [] }), JSON.stringify({ ...s, expenses: [{ id: 'x', amt: -5, date: '2027-01-01', cat: 'fun' }] }), JSON.stringify({ ...s, saves: [{ id: 'x', amt: 5, date: '2027-01-01', goal: 'missing', from: 'budget' }] })]) assert.throws(() => C.checkBackup(f));
});
