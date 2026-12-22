const store = require('../../lib/store.js');
const M = require('../../lib/model.js');
const W = require('../../lib/words.js');
const { ymd } = require('../../lib/dates.js');
const { createSky } = require('../../lib/sky.js');

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const HOLD = 900;
const seenKey = id => id === 'p1' ? 'nexa.ms' : 'nexa.ms.' + id;

Page({
  data: { realm: 0, deckW: 0, deckI: 0, deckS: 0, vals: [3, 3, 3], beginDate: '', dayDate: '', toast: '', toastOn: false, reveal: '', shake: false, holding: false, panel: '', sheet: null, armErase: false, armRemove: false, inputs: { name: '', date: '', good: '', need: '', thanks: '', day: '', note: '' } },

  /* ---------- life ---------- */
  onLoad() {
    const win = wx.getWindowInfo(), cap = wx.getMenuButtonBoundingClientRect();
    this.win = win;
    this.S = store.load();
    this.lang = store.get('nexa.lang') === 'zh' ? 'zh' : 'en'; // English unless Chinese was chosen in Settings
    this.motion = store.get('nexa.motion') !== 'off';
    this.ui = { tier: null, ms: null, cat: 'Loves', vals: [3, 3, 3], mapW: win.windowWidth - 40 };
    this.form = {};
    const p = M.person(this.S), today = ymd(new Date());
    this.setData({
      top: cap.top, barH: cap.height, headH: cap.bottom + 10, sideW: win.windowWidth - cap.left + 6,
      safeB: win.safeArea ? win.screenHeight - win.safeArea.bottom : 0,
      motion: this.motion, beginDate: today, dayDate: today, 'inputs.name': (p.ta && p.ta.name) || '',
    });
    this.render();
    this.checkMilestones();
  },
  onReady() {
    wx.createSelectorQuery().select('#sky').node(r => {
      if (!r || !r.node) return;
      this.sky = createSky(r.node, this.win.windowWidth, this.win.windowHeight, this.win.pixelRatio, this.motion);
      this.sky.go(this.data.realm); this.sky.start();
    }).exec();
  },
  onShow() { if (this.sky) this.sky.start(); if (this.S && this.day !== ymd(new Date())) this.render(); },
  onHide() { if (this.sky) this.sky.stop(); this.holdEnd(); },
  onUnload() { if (this.sky) this.sky.stop(); [this.toastT, this.holdT, this.armT, this.shakeT, this.hitT].forEach(clearTimeout); },
  // Shares the mini program itself, never anything the person wrote.
  onShareAppMessage() { return { title: this.t('share'), path: '/pages/index/index' }; },

  /* ---------- helpers ---------- */
  t(k) { return W[this.lang][k]; },
  render(extra) {
    const now = new Date();
    this.day = ymd(now);
    this.setData({ ...M.view(this.S, this.lang, this.ui, { today: this.day, hour: now.getHours() }), ...extra });
  },
  save(extra) { if (!store.save(this.S)) this.toast(this.t('saveFail')); this.render(extra); },
  put(item) {
    const it = { ...item, pid: item.pid || this.S.cur }, i = this.S.items.findIndex(x => x.id === it.id);
    if (i >= 0) this.S.items[i] = it; else this.S.items.push(it);
  },
  toast(text) {
    clearTimeout(this.toastT);
    this.setData({ toast: text, toastOn: true });
    this.toastT = setTimeout(() => this.setData({ toastOn: false }), 2200);
  },
  burst(e, n) {
    if (!this.sky) return;
    const t = (e && ((e.changedTouches && e.changedTouches[0]) || (e.detail && e.detail.x != null && { clientX: e.detail.x, clientY: e.detail.y }))) || null;
    this.sky.burst(t ? t.clientX : this.win.windowWidth / 2, t ? t.clientY : this.win.windowHeight / 2, n || 50);
  },
  checkMilestones() {
    const key = seenKey(this.S.cur), d = M.dayNo(this.S, this.day), r = M.reached(d, +store.get(key) || 0);
    if (d) store.set(key, String(r.seen));
    if (r.hit) this.hitT = setTimeout(() => { this.burst(null, 120); this.toast(this.t('reached')(M.msName(r.hit, this.lang === 'zh'))); }, 800);
  },
  noop() {},

  /* ---------- moving around ---------- */
  onSwiper(e) { this.goTo(e.detail.current); },
  go(e) { this.goTo(+e.currentTarget.dataset.go); },
  goTo(i) { if (i === this.data.realm) return; this.setData({ realm: i }); if (this.sky) this.sky.go(i); },
  onInput(e) { this.data.inputs[e.currentTarget.dataset.k] = e.detail.value; },
  input(k) { return String(this.data.inputs[k] || '').trim(); },

  /* ---------- today ---------- */
  onBeginDate(e) { this.setData({ beginDate: e.detail.value }); },
  begin(e) {
    const met = this.data.beginDate, name = this.input('name'), p = M.person(this.S);
    if (met > this.day) return this.toast(this.t('future'));
    if (name) p.ta = { ...p.ta, name };
    this.setMet(met);
    this.burst(e, 100);
  },
  setMet(met) {
    const p = M.person(this.S);
    p.rel = { ...p.rel, met };
    this.ui.tier = null;
    this.save();
    const c = M.chapterOf(M.dayNo(this.S, this.day));
    this.toast(this.t('nowIn')(c + 1, M.CH[c][this.lang][0]));
    // Milestones already behind them are not news.
    store.set(seenKey(this.S.cur), String(M.reached(M.dayNo(this.S, this.day), 0).seen));
  },
  holdStart(e) {
    const t = e.touches[0];
    this.holdAt = [t.clientX, t.clientY];
    this.setData({ holding: true });
    clearTimeout(this.holdT);
    this.holdT = setTimeout(() => {
      this.setData({ holding: false });
      this.put({ id: uid(), kind: 'thanks', text: '', date: this.day, ts: Date.now() });
      this.save();
      this.burst({ changedTouches: [t] }, 90);
      const ta = M.person(this.S).ta;
      this.toast(this.t('lightTo')((ta && ta.name) || this.t('them')));
    }, HOLD);
  },
  holdMove(e) { const t = e.touches[0]; if (this.holdAt && Math.hypot(t.clientX - this.holdAt[0], t.clientY - this.holdAt[1]) > 16) this.holdEnd(); },
  holdEnd() { clearTimeout(this.holdT); this.holdAt = null; if (this.data.holding) this.setData({ holding: false }); },
  nextWhisper() { this.setData({ deckW: this.data.deckW + 1 }); },

  /* ---------- know ---------- */
  setTier(e) { this.ui.tier = +e.currentTarget.dataset.tier; this.render(); },
  openQ(e) {
    const q = M.ALLQ.find(x => x.id === e.currentTarget.dataset.q), s = this.t('sheet'), ta = M.person(this.S).ta, me = this.S.me;
    const val = p => (q.field && p && p[q.field]) || M.answer(p, q.id);
    const field = (k, p, label, ph) => ({ k, type: q.type || 'area', label, value: val(p), ph });
    this.openSheet({
      kind: 'q', id: q.id, over: this.t(M.QS[0].includes(q) ? 'tier0' : 'tier1'), title: q[this.lang], note: s.qNote,
      fields: [field('me', me, (me && me.name) || this.t('you0'), s.ansMe), field('ta', ta, (ta && ta.name) || this.t('Them'), s.ansTa)],
    });
  },
  saveQ(id, f) {
    const q = M.ALLQ.find(x => x.id === id), p = M.person(this.S);
    const lit = () => (M.answer(this.S.me, id) ? 1 : 0) + (M.answer(p.ta, id) ? 1 : 0), before = lit();
    const write = (who, v) => {
      const n = { ...who, qa: { ...(who && who.qa) } };
      if (v) n.qa[id] = v; else delete n.qa[id];
      if (q.field) n[q.field] = v;
      return n;
    };
    this.S.me = write(this.S.me, f.me); p.ta = write(p.ta, f.ta);
    this.save();
    const after = lit();
    if (after > before) { this.burst(null, after === 2 ? 70 : 35); this.toast(this.t(after === 2 ? 'star2' : 'star1')); }
  },

  /* ---------- dates ---------- */
  flyIdea(e) { this.selectComponent('#ideaDeck').fly(+e.currentTarget.dataset.dir); },
  onIdea(e) {
    this.setData({ deckI: this.data.deckI + 1 });
    if (e.detail.dir > 0) this.addDate(e.detail.txt);
  },
  addDate(title) {
    this.put({ id: uid(), kind: 'date', title, when: '', memo: '', done: false, ts: Date.now() });
    this.save(); this.burst(null, 50); this.toast(this.t('lanternLit'));
  },
  addCustom() { const v = this.input('date'); if (!v) return; this.setData({ 'inputs.date': '' }); this.addDate(v); },
  openDate(e) {
    const d = this.S.items.find(x => x.id === e.currentTarget.dataset.id), s = this.t('sheet');
    if (!d) return;
    this.openSheet({
      kind: 'date', id: d.id, title: d.title, del: s.letGo,
      fields: [
        { k: 'when', type: 'date', label: s.when, value: d.when || '', open: true },
        { k: 'rating', type: 'rate', label: d.done ? s.howFelt : s.rateIt, value: d.rating || 0 },
        { k: 'where', type: 'text', label: s.where, value: d.where || '', ph: s.wherePh },
        { k: 'memo', type: 'area', label: s.moment, value: d.memo || '', ph: s.momentPh },
      ],
    });
  },
  saveDate(id, f) {
    const d = this.S.items.find(x => x.id === id), rating = +f.rating || 0, first = rating && !d.done;
    this.put({ ...d, when: f.when || (rating ? this.day : ''), rating, done: rating > 0 || d.done, where: f.where, memo: f.memo });
    this.save();
    if (first) { this.burst(null, 50); this.toast(this.t('sheet').toLog); }
  },

  /* ---------- bond ---------- */
  pillarStart(e) {
    const i = +e.currentTarget.dataset.i, y = e.touches[0].clientY;
    this.rail = null;
    wx.createSelectorQuery().selectAll('.track').boundingClientRect(r => { this.rail = r && r[i]; if (this.rail) this.setPillar(i, y); }).exec();
  },
  pillarMove(e) { if (this.rail) this.setPillar(+e.currentTarget.dataset.i, e.touches[0].clientY); },
  setPillar(i, y) {
    const v = Math.max(1, Math.min(5, Math.ceil((1 - (y - this.rail.top) / this.rail.height) * 5)));
    if (v === this.ui.vals[i]) return;
    this.ui.vals[i] = v;
    this.setData({ ['pillars[' + i + '].v']: v });
  },
  saveCheck(e) {
    const good = this.input('good'), need = this.input('need'), v = this.ui.vals, base = { id: uid(), kind: 'checkin', date: this.day, good, need, ts: Date.now() };
    this.put(this.data.weekly ? { ...base, stage: 'steady', sc: v.slice(0, 3) } : { ...base, stage: 'early', feel: v[0] });
    this.save({ 'inputs.good': '', 'inputs.need': '' });
    this.burst(e, 60); this.toast(this.t('kept'));
  },
  shakeJar(e) {
    const all = M.itemsOf(this.S, 'thanks'), said = all.filter(x => x.text);
    const reveal = said.length ? '“' + said[Math.floor(Math.random() * said.length)].text + '”' : this.t(all.length ? 'jarSilent' : 'jarEmpty');
    clearTimeout(this.shakeT);
    this.setData({ reveal, shake: true });
    this.shakeT = setTimeout(() => this.setData({ shake: false }), 500);
    this.burst(e, 30);
  },
  addThanks() {
    const text = this.input('thanks'); if (!text) return;
    this.put({ id: uid(), kind: 'thanks', text, date: this.day, ts: Date.now() });
    this.save({ 'inputs.thanks': '' }); this.burst(null, 40); this.toast(this.t('intoJar'));
  },

  /* ---------- celebrate ---------- */
  pickMedal(e) {
    const i = +e.currentTarget.dataset.i, m = M.MS[i];
    if (M.dayNo(this.S, this.day) < m.day) return this.toast(this.t('unlocksOn')(M.msName(m, this.lang === 'zh'), m.day));
    this.ui.ms = this.ui.ms === i ? null : i;
    this.render({ deckS: 0 }); this.burst(e, 30);
  },
  flySurprise(e) { this.selectComponent('#surDeck').fly(+e.currentTarget.dataset.dir); },
  onSurprise(e) {
    this.setData({ deckS: this.data.deckS + 1 });
    if (e.detail.dir < 0) return;
    this.put({ id: uid(), kind: 'surprise', title: e.detail.txt, when: '', done: false, ts: Date.now() });
    this.save(); this.burst(null, 50); this.toast(this.t('keptSecret'));
  },
  give(e) {
    const x = this.S.items.find(i => i.id === e.currentTarget.dataset.id); if (!x) return;
    this.put({ ...x, done: true, when: this.day });
    this.save(); this.burst(e, 60); this.toast(this.t('surGiven'));
  },
  onDayDate(e) { this.setData({ dayDate: e.detail.value }); },
  addDay() {
    const title = this.input('day'); if (!title) return;
    this.put({ id: uid(), kind: 'day', title, date: this.data.dayDate, yearly: true, ts: Date.now() });
    this.save({ 'inputs.day': '' }); this.toast(this.t('yearly'));
  },

  /* ---------- us ---------- */
  pickPerson(e) {
    const id = e.currentTarget.dataset.id; if (id === this.S.cur) return;
    this.switchTo(id); this.burst(e, 40);
    const ta = M.person(this.S).ta;
    this.toast(this.t('switched')((ta && ta.name) || this.t('newPerson')));
  },
  switchTo(id) {
    this.S.cur = id; this.ui.tier = null; this.ui.ms = null;
    const ta = M.person(this.S).ta;
    this.save({ deckW: 0, deckI: 0, deckS: 0, reveal: '', 'inputs.name': (ta && ta.name) || '' });
    this.checkMilestones();
  },
  addPerson() {
    if (this.S.ps.length >= store.MAX_PEOPLE) return this.toast(this.t('limit'));
    const id = 'p' + uid();
    this.S.ps.push({ id, ta: null, rel: null });
    this.switchTo(id); this.goTo(0);
  },
  editSoul(e) {
    const who = e.currentTarget.dataset.who, p = (who === 'me' ? this.S.me : M.person(this.S).ta) || {}, rel = M.person(this.S).rel, s = this.t('sheet'), mine = who === 'me';
    const fields = [
      { k: 'color', type: 'color', label: s.glow, value: p.color || M.COLORS[mine ? 0 : 1] },
      { k: 'name', type: 'text', label: s.name, value: p.name || '', ph: mine ? s.nameMe : s.nameTa },
      { k: 'birthday', type: 'date', label: s.bday, value: p.birthday || '' },
      { k: 'mbti', type: 'text', label: s.mbti, value: p.mbti || '', ph: 'INFP', max: 6 },
      { k: 'lang', type: 'lang', label: s.lang, value: p.lang || '' },
      { k: 'likes', type: 'text', label: s.likes, value: p.likes || '' },
      { k: 'dislikes', type: 'text', label: s.dislikes, value: p.dislikes || '' },
      { k: 'bio', type: 'text', label: s.bio, value: p.bio || '', ph: mine ? s.bioMe : s.bioTa },
    ];
    if (!mine) fields.push({ k: 'met', type: 'date', label: s.met, value: (rel && rel.met) || '', note: s.metNote });
    this.openSheet({ kind: 'soul', id: who, title: mine ? s.yourLight : s.theirLight, fields, remove: !mine && this.S.ps.length > 1 });
  },
  saveSoul(who, f) {
    if (!f.name) { this.toast(this.t('sheet').nameFirst); return false; }
    if (f.met && f.met > this.day) { this.toast(this.t('future')); return false; }
    const p = M.person(this.S), old = (who === 'me' ? this.S.me : p.ta) || {}, { met, ...rest } = f;
    const n = { ...old, ...rest, mbti: f.mbti.toUpperCase(), qa: { ...old.qa } };
    if (n.birthday) n.qa.bday = n.birthday;
    if (n.lang) n.qa.lang = n.lang; else delete n.qa.lang;
    if (who === 'me') this.S.me = n; else p.ta = n;
    if (who === 'ta' && met && met !== (p.rel && p.rel.met)) this.setMet(met); else this.save();
    this.setData({ 'inputs.name': (p.ta && p.ta.name) || '' });
    this.burst(null, 40);
  },
  removePerson() {
    if (!this.data.armRemove) return this.setData({ armRemove: true });
    const id = this.S.cur;
    this.S.items = this.S.items.filter(x => x.pid !== id);
    this.S.ps = this.S.ps.filter(p => p.id !== id);
    store.drop(seenKey(id));
    this.closeSheet(); this.switchTo(this.S.ps[0].id); this.toast(this.t('removed'));
  },
  setCat(e) { this.ui.cat = e.currentTarget.dataset.k; this.render(); },
  addNote() {
    const text = this.input('note'); if (!text) return;
    this.put({ id: uid(), kind: 'note', cat: this.ui.cat, text, ts: Date.now() });
    this.save({ 'inputs.note': '' }); this.toast(this.t('remembered'));
  },
  del(e) { this.remove(e.currentTarget.dataset.id); },
  remove(id) { this.S.items = this.S.items.filter(x => x.id !== id); this.save(); this.toast(this.t('letGone')); },

  /* ---------- sheet: one form for every edit ---------- */
  openSheet(sheet) {
    this.form = {};
    const s = this.t('sheet');
    const langs = M.LANGS.map(l => l ? M.langT(l, this.lang === 'zh') : s.notSure);
    sheet.fields.forEach(f => { this.form[f.k] = f.value; if (f.type === 'lang') f.at = Math.max(0, M.LANGS.indexOf(f.value)); });
    this.setData({ sheet, langs, colors: M.COLORS, armRemove: false, sheetOn: true });
  },
  closeSheet() { this.setData({ sheetOn: false, sheet: null }); },
  onField(e) { this.form[e.currentTarget.dataset.k] = e.detail.value; },
  setField(i, value, extra) {
    this.form[this.data.sheet.fields[i].k] = value;
    this.setData({ ['sheet.fields[' + i + '].value']: value, ...extra });
  },
  onFieldDate(e) { this.setField(+e.currentTarget.dataset.i, e.detail.value); },
  clearField(e) { this.setField(+e.currentTarget.dataset.i, ''); },
  onFieldLang(e) { const i = +e.currentTarget.dataset.i, at = +e.detail.value; this.setField(i, M.LANGS[at], { ['sheet.fields[' + i + '].at']: at }); },
  onFieldPick(e) { const { i, v } = e.currentTarget.dataset; this.setField(+i, v); },
  saveSheet() {
    const { kind, id } = this.data.sheet, f = {};
    Object.keys(this.form).forEach(k => { f[k] = typeof this.form[k] === 'string' ? this.form[k].trim() : this.form[k]; });
    const ok = kind === 'q' ? this.saveQ(id, f) : kind === 'date' ? this.saveDate(id, f) : kind === 'soul' ? this.saveSoul(id, f) : this.restore(f.text);
    if (ok !== false) this.closeSheet();
  },
  deleteSheet() { const { id } = this.data.sheet; this.closeSheet(); this.remove(id); },

  /* ---------- settings ---------- */
  openSettings() { this.setData({ settingsOn: true, armErase: false }); },
  closeSettings() { this.setData({ settingsOn: false }); },
  setLang(e) {
    this.lang = e.currentTarget.dataset.lang; store.set('nexa.lang', this.lang);
    this.render({ reveal: '' }); this.burst(e, 30);
  },
  onSetMet(e) { if (e.detail.value > this.day) return this.toast(this.t('future')); this.setMet(e.detail.value); },
  setMotion(e) {
    this.motion = e.detail.value; store.set('nexa.motion', this.motion ? 'on' : 'off');
    this.setData({ motion: this.motion }); if (this.sky) this.sky.setMotion(this.motion);
  },
  copyData() {
    wx.setClipboardData({
      data: JSON.stringify(this.S),
      success: () => { wx.hideToast(); this.toast(this.t('copied')); },
      fail: () => this.toast(this.t('copyFail')),
    });
  },
  openRestore() {
    this.openSheet({ kind: 'restore', title: this.t('sRestore'), note: this.t('restoreS'), fields: [{ k: 'text', type: 'area', label: '', value: '', ph: this.t('restorePh'), max: -1 }] });
  },
  restore(text) {
    const next = store.parse(text);
    if (!next) { this.toast(this.t('restoreBad')); return false; }
    this.S = next; this.closeSettings(); this.switchTo(next.cur); this.toast(this.t('restored'));
  },
  erase() {
    clearTimeout(this.armT);
    if (!this.data.armErase) { this.setData({ armErase: true }); this.armT = setTimeout(() => this.setData({ armErase: false }), 4000); return; }
    this.S.ps.forEach(p => store.drop(seenKey(p.id)));
    this.S = store.empty();
    this.setData({ armErase: false }); this.closeSettings(); this.switchTo('p1'); this.goTo(0); this.toast(this.t('erased'));
  },
});
