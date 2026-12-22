// The sky behind every page: gradient, drifting clouds, light particles and bursts of light.
const PAL = [[[40, 52, 110], [200, 140, 170], [240, 184, 150]], [[10, 14, 48], [34, 44, 110], [96, 90, 160]], [[52, 96, 170], [120, 170, 220], [232, 196, 160]], [[52, 44, 110], [150, 130, 200], [230, 190, 190]], [[60, 50, 120], [190, 140, 160], [245, 195, 135]], [[18, 44, 80], [56, 116, 150], [150, 200, 210]]];
const NIGHT = [0, 1, 0, 0, 0, 0];
const LAST = PAL.length - 1;
const FRAME = 1000 / 30; // 30 frames a second is smooth enough here and easier on the battery
const mix = (a, b, f) => a.map((v, i) => Math.round(v + (b[i] - v) * f));

function createSky(canvas, W, H, dpr, motion) {
  const cx = canvas.getContext('2d');
  const scale = Math.min(2, dpr || 1);
  canvas.width = W * scale; canvas.height = H * scale; cx.scale(scale, scale);
  const rnd = Math.random, clouds = [], motes = [];
  let bursts = [], p = 0, target = 0, raf = 0, last = 0, on = false;
  for (let i = 0; i < 12; i++) clouds.push({ x: rnd(), y: 0.25 + rnd() * 0.7, r: 60 + rnd() * 120, v: 0.00004 + rnd() * 0.0001, l: rnd() });
  for (let i = 0; i < 64; i++) motes.push({ x: rnd(), y: rnd(), r: 0.6 + rnd() * 1.8, v: 0.00008 + rnd() * 0.0002, ph: rnd() * 6 });

  function draw(tm) {
    const i = Math.min(LAST, Math.floor(p)), j = Math.min(LAST, i + 1), f = p - i;
    const c = [0, 1, 2].map(k => mix(PAL[i][k], PAL[j][k], f)), night = NIGHT[i] + (NIGHT[j] - NIGHT[i]) * f;
    const g = cx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, `rgb(${c[0]})`); g.addColorStop(0.55, `rgb(${c[1]})`); g.addColorStop(1, `rgb(${c[2]})`);
    cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    const sun = cx.createRadialGradient(W / 2, H * 0.95, 0, W / 2, H * 0.95, Math.max(W, H) * 0.7);
    sun.addColorStop(0, `rgba(255,240,200,${0.45 * (1 - night * 0.6)})`); sun.addColorStop(1, 'rgba(255,240,200,0)');
    cx.fillStyle = sun; cx.fillRect(0, 0, W, H);
    clouds.forEach(k => {
      if (motion) { k.x += k.v; if (k.x > 1.3) k.x = -0.3; }
      const x = (((k.x - p * 0.08 * (0.5 + k.l)) % 1.6 + 1.6) % 1.6 - 0.3) * W, y = k.y * H, a = (0.18 + k.l * 0.18) * (1 - night * 0.75);
      cx.save(); cx.translate(x, y); cx.scale(1.8, 0.6);
      const cg = cx.createRadialGradient(0, 0, 0, 0, 0, k.r);
      cg.addColorStop(0, `rgba(255,250,245,${a})`); cg.addColorStop(1, 'rgba(255,250,245,0)');
      cx.fillStyle = cg; cx.beginPath(); cx.arc(0, 0, k.r, 0, Math.PI * 2); cx.fill(); cx.restore();
    });
    motes.forEach(m => {
      if (motion) { m.y -= m.v; if (m.y < -0.02) { m.y = 1.02; m.x = rnd(); } }
      const tw = 0.5 + 0.5 * Math.sin(tm * 0.002 + m.ph);
      cx.fillStyle = `rgba(255,246,215,${0.25 + tw * 0.6})`; cx.beginPath();
      cx.arc(m.x * W + Math.sin(tm * 0.0005 + m.ph) * 8, m.y * H, m.r * (1 + night * 0.6), 0, Math.PI * 2); cx.fill();
    });
    if (!bursts.length) return;
    cx.globalCompositeOperation = 'lighter';
    bursts = bursts.filter(b => b.life > 0);
    bursts.forEach(b => {
      b.x += b.vx; b.y += b.vy; b.vy -= 0.04; b.vx *= 0.96; b.life -= 0.024;
      cx.fillStyle = `rgba(255,226,160,${Math.max(0, b.life)})`; cx.beginPath(); cx.arc(b.x, b.y, b.r * (1 + Math.max(0, b.life)), 0, Math.PI * 2); cx.fill();
    });
    cx.globalCompositeOperation = 'source-over';
  }
  function loop(tm) {
    if (!on || !motion) return;
    raf = canvas.requestAnimationFrame(loop);
    if (tm - last < FRAME - 2) return;
    last = tm; p += (target - p) * 0.14; draw(tm);
  }
  const start = () => { if (on) return; on = true; last = 0; if (motion) raf = canvas.requestAnimationFrame(loop); else { p = target; draw(0); } };
  const stop = () => { on = false; canvas.cancelAnimationFrame(raf); };
  return {
    start, stop,
    go(i) { target = Math.max(0, Math.min(LAST, i)); if (!motion) { p = target; draw(0); } },
    setMotion(v) { stop(); motion = v; bursts = []; start(); },
    burst(x, y, n) {
      if (!motion) return;
      for (let i = 0; i < n; i++) { const a = rnd() * Math.PI * 2, s = 2 + rnd() * 8; bursts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 3, life: 1, r: 1 + rnd() * 2.5 }); }
    },
  };
}
module.exports = { createSky };
