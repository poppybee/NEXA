// Pure logic: state + language + UI choices in, everything the page shows out. No wx calls here.
const W = require('./words.js');
const { CH, MS, QS, LANGS, LANGZH, CATS, CATZH, T } = require('./content.js');
const { diff, add, fmt, fmtY } = require('./dates.js');
const { MAX_PEOPLE } = require('./store.js');

const COLORS = ['#ffe7b0', '#bfe0ff', '#ffd2a6', '#d9c8ff', '#c4f0e0', '#ffc9d9', '#fff1a8', '#b8d4ff'];
const ALLQ = [...QS[0], ...QS[1]];
const PTS = [[30, 170], [70, 120], [110, 150], [140, 90], [185, 120], [215, 60], [255, 95], [290, 40], [270, 160], [220, 195]];
const MAP = [320, 230];

const initial = n => n ? [...n][0].toUpperCase() : '✦';
const answer = (p, id) => (p && p.qa && p.qa[id]) || '';
const person = S => S.ps.find(p => p.id === S.cur) || S.ps[0];
const itemsOf = (S, kind) => S.items.filter(x => x.kind === kind && x.pid === S.cur);
const chapterOf = d => { let c = 0; CH.forEach((x, i) => { if (d >= x.from) c = i; }); return c; };
const dayNo = (S, today) => { const r = person(S).rel; return r && r.met ? Math.max(1, diff(r.met, today) + 1) : 0; };
const langT = (l, zh) => zh ? LANGZH[l] || l : l;
const msName = (m, zh) => m.name[zh ? 1 : 0];

// Next yearly return of a date. Feb 29 falls back to Feb 28 in ordinary years.
function nextYearly(date, today) {
  const on = y => {
    const md = date.slice(5), leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    return y + '-' + (md === '02-29' && !leap ? '02-28' : md);
  };
  const y = +today.slice(0, 4), n = on(y);
  return n < today ? on(y + 1) : n;
}

function nextDays(S, lang, today) {
  const t = W[lang], zh = lang === 'zh', p = person(S), met = p.rel && p.rel.met, auto = [], out = [];
  const taName = (p.ta && p.ta.name) || t.Them, meName = S.me && S.me.name;
  if (S.me && S.me.birthday) auto.push({ id: '_bme', title: meName ? t.bday(meName) : t.yourBday, date: S.me.birthday });
  if (p.ta && p.ta.birthday) auto.push({ id: '_bta', title: t.bday(taName), date: p.ta.birthday });
  if (met) auto.push({ id: '_met', title: t.metDay, date: met });
  auto.forEach(x => { const next = nextYearly(x.date, today); if (next !== x.date) out.push({ id: x.id, title: x.title, next, left: diff(today, next), auto: true }); });
  itemsOf(S, 'day').forEach(x => {
    const next = x.yearly ? nextYearly(x.date, today) : x.date;
    if (next >= today) out.push({ id: x.id, title: x.title, next, left: diff(today, next), auto: false });
  });
  if (met) {
    const d = dayNo(S, today), m = [30, 90, 100, 365, 1000, 1095, 1825].find(v => v >= d) || Math.ceil(d / 365) * 365;
    const next = add(met, m - 1);
    if (!out.some(o => o.next === next)) {
      const ms = MS.find(x => x.day === m);
      out.push({ id: '_ms', title: t.msDay(m, ms && msName(ms, zh)), next, left: diff(today, next), auto: true });
    }
  }
  return out.sort((a, b) => a.left - b.left);
}

function sinceSurprise(S, today) {
  const last = itemsOf(S, 'surprise').filter(x => x.done && x.when).map(x => x.when).sort().pop();
  return last ? diff(last, today) : null;
}

function starMap(list, S, ta, width) {
  const k = width / MAP[0], pts = PTS.slice(0, list.length).map(([x, y]) => [x * k, y * k]);
  const lines = pts.slice(1).map(([x, y], i) => {
    const [a, b] = pts[i], dx = x - a, dy = y - b;
    return { x: a, y: b, w: Math.hypot(dx, dy), r: Math.atan2(dy, dx) * 180 / Math.PI };
  });
  const stars = list.map((q, i) => ({ id: q.id, x: pts[i][0], y: pts[i][1], lv: (answer(S.me, q.id) ? 1 : 0) + (answer(ta, q.id) ? 1 : 0) }));
  return { h: MAP[1] * k, lines, stars };
}

function soul(p, who, t, zh, met) {
  const color = (p && p.color) || COLORS[who === 'me' ? 0 : 1];
  if (!p || !p.name) return { color, ini: '+', name: who === 'me' ? t.you0 : t.person0, meta: who === 'me' ? t.youMeta : t.taMeta, bio: '' };
  const n = ALLQ.filter(q => answer(p, q.id)).length;
  const meta = [fmt(p.birthday, zh), p.mbti, p.lang && langT(p.lang, zh), p.likes && '♡ ' + p.likes, p.dislikes && '✕ ' + p.dislikes,
    who === 'ta' && met && t.metOn(fmtY(met, zh)), n && t.answers(n)].filter(Boolean).join('  ·  ');
  return { color, ini: initial(p.name), name: p.name, meta: meta || t.tapMore, bio: p.bio ? '“' + p.bio + '”' : '' };
}

function whispers(L, stage, t) {
  const out = [];
  L.tips[stage].forEach((x, i) => out.push({ lbl: t.doLbl, txt: x }, { lbl: t.talkLbl, txt: L.topics[stage][i % L.topics[stage].length] }));
  return out;
}

const surprisePool = (S, lang, ui, d) => {
  const zh = lang === 'zh', open = MS.filter(m => d >= m.day), chosen = ui.ms == null ? null : MS[ui.ms];
  const from = chosen && d >= chosen.day ? [chosen] : open;
  return from.reduce((a, m) => a.concat(m[lang].map(txt => ({ lbl: W[lang].surLbl(msName(m, zh)), txt }))), []);
};

function view(S, lang, ui, now) {
  const { today, hour } = now, t = W[lang], zh = lang === 'zh', L = T[lang];
  const p = person(S), ta = p.ta, met = (p.rel && p.rel.met) || '', d = dayNo(S, today), c = chapterOf(d), stage = Math.min(c, 2);
  const meName = (S.me && S.me.name) || '', taName = (ta && ta.name) || '', chName = i => CH[i][lang][0];
  const both = QS.map(l => l.filter(q => answer(S.me, q.id) && answer(ta, q.id)).length);
  const dates = itemsOf(S, 'date'), logged = dates.filter(x => x.done), open = MS.filter(m => d >= m.day);
  const ideas = open.reduce((a, m) => a + m[lang].length, 0), ss = sinceSurprise(S, today), days = nextDays(S, lang, today);

  // Today
  const F = t.F;
  const focus = !met ? [0, F.met]
    : c === 0 && both[0] < QS[0].length ? [1, F.q0(both[0], QS[0].length)]
    : c <= 1 && both[1] < QS[1].length ? [1, F.q1(both[1], QS[1].length)]
    : c <= 1 ? [2, F.date(logged.length)]
    : [4, ss === null || ss > 30 ? F.sur(open.length, ideas) : F.cnt(open.length, ideas)];
  const K = [1, 30, 90, 365, 1095, 1825];
  const pos = v => { if (v >= K[5]) return 100; let i = 0; while (v > K[i + 1]) i++; return (i + (v - K[i]) / (K[i + 1] - K[i])) * 20; };
  const nodes = (zh ? [['第1天', '相遇'], ['1个月'], ['3个月'], ['1年'], ['3年'], ['5年', '以后']] : [['Day 1', 'Met'], ['1 mo'], ['3 mo'], ['1 yr'], ['3 yr'], ['5 yr', '& on']])
    .map(([a, b], i) => ({ left: i * 20, a, b: b || '', on: d >= K[i] }));
  const nx = CH[c + 1], nm = MS.find(m => !m.yearly && m.day > d);
  const soon = dates.filter(x => !x.done && x.when && x.when >= today).sort((a, b) => a.when.localeCompare(b.when)).slice(0, 2)
    .map(x => ({ id: x.id, n: diff(today, x.when), l: x.title }));
  const horizon = soon.concat(days.slice(0, 4).map(x => ({ id: x.id, n: x.left, l: x.title }))).sort((a, b) => a.n - b.n)
    .map(x => ({ id: x.id, b: x.n === 0 ? t.today : t.dayN(x.n), l: x.l }));

  // Know
  const tier = ui.tier == null ? (met && c > 0 ? 1 : 0) : ui.tier;

  // Bond
  const weekly = c >= 2, checks = itemsOf(S, 'checkin').sort((a, b) => b.date.localeCompare(a.date) || b.ts - a.ts);
  const thisWeek = !!checks[0] && diff(checks[0].date, today) < 7;
  const thanks = itemsOf(S, 'thanks');

  // Celebrate
  const nudge = t.nudge(ss);
  const surprises = itemsOf(S, 'surprise').sort((a, b) => (a.done - b.done) || (b.ts - a.ts));

  const line = x => [fmt(x.when, zh) + (x.when && met && x.when >= met ? t.dayOf(diff(met, x.when) + 1) : ''), '✦'.repeat(x.rating || 0), x.where, x.memo].filter(Boolean).join(' · ');
  return {
    zh, realms: t.realms, w: words(lang), people: S.ps.length,
    hello: t.hello(hour) + (meName ? (zh ? '，' : ', ') + meName : ''),
    orbs: { me: initial(meName), ta: initial(taName), meC: (S.me && S.me.color) || COLORS[0], taC: (ta && ta.color) || COLORS[1], gap: met ? CH[c].gap : 30 },
    met, dayN: d ? String(d) : '✦', dayK: d ? t.daysSince(taName) : t.twoLights,
    path: { nodes, at: pos(d || 1) }, chapT: t.chapter(c + 1, chName(c)),
    chapS: CH[c][lang][1] + (nx ? t.daysUntil(nx.from - d, chName(c + 1)) : '') + (nm ? t.nextSur(nm.day) : ''),
    focus: { go: focus[0], t: focus[1][0], s: focus[1][1] }, horizon,
    glance: [[(both[0] + both[1]) + '/' + ALLQ.length, 1], [logged.length, 2], [thanks.length, 3]].map(([b, go], i) => ({ b: String(b), go, l: t.glance[i] })),
    whisper: whispers(L, stage, t),

    tier, map: starMap(QS[tier], S, ta, ui.mapW || MAP[0]), prog: both[tier] + ' / ' + QS[tier].length, progS: t.qProgS(tier),
    qs: QS[tier].map(q => { const a = !!answer(S.me, q.id), b = !!answer(ta, q.id); return { id: q.id, q: q[lang], lv: a + b, who: a && b ? t.both : a ? t.you : b ? taName || t.Them : '' }; }),

    dateSub: t.dateSub(c), ideas: L.ideas[stage].map(txt => ({ lbl: t.ideaLbl, txt })),
    planned: dates.filter(x => !x.done).sort((a, b) => (a.when || '9').localeCompare(b.when || '9'))
      .map(x => ({ id: x.id, t: x.title, s: x.when ? fmt(x.when, zh) + (x.when === today ? t.todayS : '') : t.pickDay })),
    logS: logged.length ? t.soFar(logged.length) : '',
    memories: logged.slice().sort((a, b) => (b.when || '').localeCompare(a.when || '')).map(x => ({ id: x.id, t: x.title, s: line(x) })),

    weekly, bondT: weekly ? t.weekT : t.beatT, bondS: weekly ? (thisWeek ? t.weekDone : t.weekTodo) : t.beatS(taName || t.them),
    pillars: (weekly ? t.pillars : [t.beat]).map((l, i) => ({ l, v: ui.vals[i] })),
    trend: checks.slice(0, 10).reverse().map(x => ({ id: x.id, h: 6 + (x.sc ? x.sc.reduce((a, b) => a + b, 0) / x.sc.length : x.feel || 0) * 6 })),
    checks: checks.slice(0, 4).map(x => ({ id: x.id, t: fmt(x.date, zh) + ' · ' + (x.sc ? x.sc.join(' / ') : '✦'.repeat(x.feel || 0)), s: [x.good, x.need && t.wish + x.need].filter(Boolean).join(' · ') || '—' })),
    jar: { label: t.jarLights(thanks.length), glow: Math.min(0.8, 0.15 + thanks.length * 0.03), dots: jarDots(Math.min(thanks.length, 40)) },

    medals: MS.map((m, i) => { const o = d >= m.day; return { i, open: o, sel: ui.ms === i, face: o ? '✦' : m.short[zh ? 1 : 0], n: msName(m, zh), s: o ? (m.yearly ? t.medal.every : t.medal.unlocked) : met ? t.inDays(m.day - d) : t.dayLbl(m.day) }; }),
    nudge: open.length ? { t: nudge[0], s: nudge[1] } : null,
    pool: surprisePool(S, lang, ui, d), sealed: met ? t.sealMet(30 - d) : t.sealNo,
    surprises: surprises.map(x => ({ id: x.id, t: x.title, done: !!x.done, s: x.done ? t.givenOn(fmt(x.when, zh)) : t.planned })),
    days: days.map(x => ({ id: x.id, t: x.title, auto: x.auto, s: fmt(x.next, zh) + ' · ' + (x.left === 0 ? t.today : t.inDays(x.left)) + (x.auto ? ' · ' + t.auto : '') })),

    who: { ini: initial(taName), c: (ta && ta.color) || COLORS[1], n: taName || t.newPerson, s: met ? chName(c) + ' · ' + t.dayLbl(d) : t.notStarted },
    peopleS: t.people(S.ps.length, MAX_PEOPLE), canAdd: S.ps.length < MAX_PEOPLE,
    ps: S.ps.map((x, i) => {
      const n = x.rel && x.rel.met ? Math.max(1, diff(x.rel.met, today) + 1) : 0;
      return { id: x.id, on: x.id === S.cur, ini: initial(x.ta && x.ta.name), n: (x.ta && x.ta.name) || t.newPerson, c: (x.ta && x.ta.color) || COLORS[(i + 1) % COLORS.length], a: n ? chName(chapterOf(n)) : t.notStarted, b: n ? t.dayLbl(n) : '' };
    }),
    souls: [{ who: 'me', ...soul(S.me, 'me', t, zh, met) }, { who: 'ta', ...soul(ta, 'ta', t, zh, met) }],
    qa: ALLQ.filter(q => !q.field && (answer(S.me, q.id) || answer(ta, q.id)))
      .map(q => ({ id: q.id, q: q[lang], me: answer(S.me, q.id), ta: answer(ta, q.id), meN: meName || t.you0, taN: taName || t.Them })),
    littleT: t.littleThings(taName || t.them),
    cats: CATS.map(k => ({ k, l: zh ? CATZH[k] : k, on: ui.cat === k })),
    notes: itemsOf(S, 'note').sort((a, b) => b.ts - a.ts).map(x => ({ id: x.id, c: zh ? CATZH[x.cat] || x.cat : x.cat, t: x.text })),
    setChap: met ? t.chapter(c + 1, chName(c)) : '—', metLabel: met ? fmtY(met, zh) : '—', today,
  };
}

function jarDots(n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i * 137.5) % 360 * Math.PI / 180, r = 8 + ((i * 53) % 38);
    out.push({ x: Math.round(75 + Math.cos(a) * r * 0.9), y: Math.round(140 - (i / 40) * 80 - ((i * 29) % 18)), d: (3 + (i % 3)) * 2, t: 2 + (i % 5) * 0.6 });
  }
  return out;
}

// Only plain text can be handed to the page, so leave the functions behind.
function words(lang) {
  const out = {};
  Object.keys(W[lang]).forEach(k => { if (typeof W[lang][k] === 'string' || k === 'sheet') out[k] = W[lang][k]; });
  return out;
}

// Milestones reached since the last visit: the one to celebrate now, and the day to remember.
function reached(d, seen) {
  const past = MS.filter(m => !m.yearly && m.day <= d);
  return { hit: seen ? past.filter(m => m.day > seen).pop() || null : null, seen: Math.max(seen, 0, ...past.map(m => m.day)) };
}

module.exports = { COLORS, ALLQ, QS, MS, CH, LANGS, person, itemsOf, answer, dayNo, chapterOf, nextDays, nextYearly, view, reached, langT, msName, initial };
