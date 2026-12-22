// All data lives in this phone's local storage. Nothing is sent anywhere.
// The shape matches the app (nexa.v1), so a copy from one can be restored in the other.
const KEY = 'nexa.v1';
const MAX_PEOPLE = 2;

const empty = () => ({ me: null, items: [], ps: [{ id: 'p1', ta: null, rel: null }], cur: 'p1' });
const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);

// Turns anything we may read back into a complete, safe state. Returns null if it isn't NEXA data.
function clean(x) {
  if (!isObj(x) || !Array.isArray(x.items)) return null;
  let ps = Array.isArray(x.ps) ? x.ps.filter(p => isObj(p) && p.id) : [];
  if (!ps.length) ps = [{ id: 'p1', ta: x.ta, rel: x.rel }];
  ps = ps.map(p => ({ id: String(p.id), ta: isObj(p.ta) ? p.ta : null, rel: isObj(p.rel) && isDate(p.rel.met) ? p.rel : null }));
  const first = ps[0].id;
  const items = x.items.filter(i => isObj(i) && i.id && i.kind)
    .filter(i => (i.kind !== 'checkin' && i.kind !== 'day') || isDate(i.date))
    .map(i => ({ ...i, pid: i.pid || first }));
  return { me: isObj(x.me) ? x.me : null, items, ps, cur: ps.some(p => p.id === x.cur) ? x.cur : first };
}

const get = k => { try { return wx.getStorageSync(k); } catch (e) { return ''; } };
const set = (k, v) => { try { wx.setStorageSync(k, v); return true; } catch (e) { return false; } };
const drop = k => { try { wx.removeStorageSync(k); } catch (e) { /* nothing to remove */ } };

function parse(text) { try { return clean(JSON.parse(text)); } catch (e) { return null; } }
const load = () => parse(get(KEY)) || empty();
const save = S => set(KEY, JSON.stringify(S));

module.exports = { MAX_PEOPLE, empty, clean, parse, load, save, get, set, drop };
