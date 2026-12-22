// Dates are 'YYYY-MM-DD' strings in the phone's own time zone.
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parse = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const diff = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const add = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmt = (s, zh) => { if (!s) return ''; const d = parse(s); return zh ? (d.getMonth() + 1) + '月' + d.getDate() + '日' : MON[d.getMonth()] + ' ' + d.getDate(); };
const fmtY = (s, zh) => !s ? '' : zh ? s.slice(0, 4) + '年' + fmt(s, zh) : fmt(s, zh) + ' ' + s.slice(0, 4);
module.exports = { ymd, parse, diff, add, fmt, fmtY };
