const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const M = require('../lib/model.js');
const W = require('../lib/words.js');
const store = require('../lib/store.js');
const { add, diff } = require('../lib/dates.js');

const UI = () => ({ tier: null, ms: null, cat: 'Loves', vals: [3, 3, 3], mapW: 350 });
const today = '2026-12-22', now = { today, hour: 9 };
const couple = day => ({ ...store.empty(), me: { name: 'Mia' }, ps: [{ id: 'p1', ta: { name: 'Leo' }, rel: { met: add(today, 1 - day) } }] });

test('the day they met is day 1, and chapters change on the right days', () => {
  assert.equal(M.dayNo(couple(1), today), 1);
  const at = d => M.chapterOf(M.dayNo(couple(d), today));
  assert.deepEqual([30, 31, 90, 91, 365, 366, 1095, 1096, 1825, 1826].map(at), [0, 1, 1, 2, 2, 3, 3, 4, 4, 5]);
});

test('every chapter renders in both languages with nothing undefined', () => {
  for (const lang of ['en', 'zh']) for (const d of [1, 45, 200, 500, 1200, 3000]) {
    const walk = (v, at) => {
      assert.notEqual(v, undefined, at); assert.equal(typeof v === 'function' || Number.isNaN(v), false, at);
      if (typeof v === 'string') assert.doesNotMatch(v, /undefined|NaN|\[object/, at);
      if (v && typeof v === 'object') Object.keys(v).forEach(k => walk(v[k], at + '.' + k));
    };
    walk(M.view(couple(d), lang, UI(), now), lang + d);
  }
  assert.equal(M.view(store.empty(), 'en', UI(), now).dayN, '✦');
});

test('yearly dates roll over, and Feb 29 works in ordinary years', () => {
  assert.equal(M.nextYearly('1998-12-22', today), today);
  assert.equal(M.nextYearly('1998-12-21', today), '2027-12-21');
  assert.equal(M.nextYearly('2000-02-29', today), '2027-02-28');
  assert.equal(M.nextYearly('2000-02-29', '2027-12-01'), '2028-02-29');
  assert.equal(diff('2026-03-01', '2026-04-01'), 31);
});

test('milestones unlock on their day and are announced once', () => {
  const open = d => M.view(couple(d), 'en', UI(), now).medals.filter(m => m.open).length;
  assert.deepEqual([29, 30, 90].map(open), [0, 1, 2]);
  assert.equal(M.reached(95, 30).hit.day, 90);
  assert.equal(M.reached(95, 90).hit, null);
  assert.equal(M.reached(95, 0).hit, null);
});

test('each person keeps their own records', () => {
  const S = couple(10);
  S.ps.push({ id: 'p2', ta: { name: 'Sam' }, rel: null });
  S.items.push({ id: 'x', kind: 'note', cat: 'Loves', text: 'tea', ts: 1, pid: 'p1' });
  assert.equal(M.view(S, 'en', UI(), now).notes.length, 1);
  S.cur = 'p2';
  assert.equal(M.view(S, 'en', UI(), now).notes.length, 0);
});

test('restore accepts app data, and refuses anything else', () => {
  assert.equal(store.parse('hello'), null);
  assert.equal(store.parse('{}'), null);
  assert.equal(store.parse('null'), null);
  const old = store.parse(JSON.stringify({ me: { name: 'Mia' }, ta: { name: 'Leo' }, rel: { met: '2026-01-01' }, items: [{ id: 'a', kind: 'note', text: 'x' }, { id: 'b', kind: 'checkin' }, null] }));
  assert.equal(old.ps[0].ta.name, 'Leo');
  assert.deepEqual(old.items.map(i => [i.id, i.pid]), [['a', 'p1']]);
  assert.deepEqual(store.parse(JSON.stringify(old)), old);
});

test('both languages have the same words', () => {
  assert.deepEqual(Object.keys(W.en).sort(), Object.keys(W.zh).sort());
  assert.deepEqual(Object.keys(W.en.sheet).sort(), Object.keys(W.zh.sheet).sort());
});

// These rules come from WeChat's review: see "Rules to keep" in the README.
test('nothing WeChat review would reject is in the package', () => {
  const root = path.join(__dirname, '..');
  const files = ['lib/words.js', 'lib/content.js', 'lib/model.js', 'pages/index/index.js', 'pages/index/index.wxml', 'app.js'];
  const all = files.map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n');
  assert.doesNotMatch(all, /juno|zodiac|astrolog|horoscope|tarot|星座|星盘|塔罗|占卜|玄学|App Store|\$13/i);
  assert.doesNotMatch(all, /wx\.(request|uploadFile|connectSocket|cloud|login|getUserProfile)/);
});

test('dragging a card sideways holds the page still; up and down still scrolls', () => {
  const src = fs.readFileSync(path.join(__dirname, '../components/deck/deck.wxs'), 'utf8');
  const box = { exports: {} };
  new Function('module', src)(box);
  const run = (dx, dy) => {
    const state = {}, flown = [], styles = [], ins = { getState: () => state, callMethod: (n, a) => flown.push([n, a.dir]) };
    const ev = (x, y) => ({ touches: [{ clientX: x, clientY: y }], instance: { setStyle: s => styles.push(s) } });
    box.exports.start(ev(200, 200), ins);
    const kept = box.exports.move(ev(200 + dx, 200 + dy), ins);
    box.exports.end(ev(0, 0), ins);
    return { kept, flown };
  };
  assert.deepEqual(run(120, 5), { kept: false, flown: [['fly', 1]] });
  assert.deepEqual(run(-120, 5), { kept: false, flown: [['fly', -1]] });
  assert.deepEqual(run(40, 5), { kept: false, flown: [] });
  assert.deepEqual(run(5, 120), { kept: true, flown: [] });
});
