const fs = require('fs');
const file = process.argv[2] || require('path').join(__dirname, '..', 'www', 'index.html');
const html = fs.readFileSync(file, 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n');
const els = {};
for (const m of html.matchAll(/<input[^>]*id="(\w+)"[^>]*>/g)) {
  const t = m[0];
  els[m[1]] = { value: (t.match(/value="([^"]*)"/) || [, ''])[1], checked: /\schecked/.test(t), style: {}, setAttribute() {}, addEventListener() {}, clientWidth: 100,
    getContext: () => ({ putImageData() {}, beginPath() {}, arc() {}, stroke() {} }) };
}
const get = (id) => els[id] || (els[id] = { value: '', checked: false, style: {}, setAttribute() {}, addEventListener() {}, clientWidth: 100, width: 0, getContext: () => ({ putImageData() {}, beginPath() {}, arc() {}, stroke() {} }) });
const T = {}; const win = { __sfTest: T };
new Function('window', 'document', 'ImageData', 'requestAnimationFrame', scripts)(win,
  { getElementById: get, querySelectorAll: () => [], createElement: () => ({}), addEventListener() {} }, class { constructor(d, w, h) { this.data = d; } }, (f) => f());
const api = T.api; if (process.env.SENS) els.sens.value = process.env.SENS;
// ---------- synthetic scenes ----------
let seed = 12345; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.2831853 * rnd());
function scene(o) {
  const { W, H } = o, rgb = new Float32Array(W * H * 3), bgOnly = new Float32Array(W * H * 3), truth = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) {
    let v = o.sky || 18;
    for (const b of o.neb || []) { const d = ((x - b.x) / b.sx) ** 2 + ((y - b.y) / b.sy) ** 2; v += b.a * Math.exp(-d) * b.t[c]; }
    bgOnly[(y * W + x) * 3 + c] = v;
  }
  for (let i = 0; i < bgOnly.length; i++) { bgOnly[i] = Math.min(255, Math.max(0, bgOnly[i] + gauss() * (o.noise || 3))); rgb[i] = bgOnly[i]; }
  for (const st of o.stars) {
    const x0 = st.x, y0 = st.y, f = st.fwhm, el = st.elong || 1, th = st.th || 0, a = f / (2 * Math.sqrt(2 ** (1 / 3) - 1));
    const R = Math.ceil(f * 5 * el);
    for (let y = Math.max(0, Math.floor(y0 - R)); y <= Math.min(H - 1, y0 + R); y++) for (let x = Math.max(0, Math.floor(x0 - R)); x <= Math.min(W - 1, x0 + R); x++) {
      const dx = x - x0, dy = y - y0, u = dx * Math.cos(th) + dy * Math.sin(th), v = -dx * Math.sin(th) + dy * Math.cos(th);
      const q = (1 + (u / el / a) ** 2 + (v / a) ** 2) ** -3;
      for (let c = 0; c < 3; c++) rgb[(y * W + x) * 3 + c] = Math.min(255, rgb[(y * W + x) * 3 + c] + st.amp * q * (st.t ? st.t[c] : 1));
    }
    truth.push(st);
  }
  for (let i = 0; i < (o.hot || 0); i++) { const p = (rnd() * W * H | 0) * 3; for (let c = 0; c < 3; c++) rgb[p + c] = 255; }
  const L = new Float32Array(W * H); for (let p = 0; p < W * H; p++) L[p] = (rgb[p * 3] + 2 * rgb[p * 3 + 1] + rgb[p * 3 + 2]) / 4;
  return { img: { W, H, rgb, L, raw: false, linear: false }, bgOnly, truth, noise: o.noise || 3 };
}
const rs = (n, W, H, fw, amp, m = 12) => Array.from({ length: n }, () => ({ x: m + rnd() * (W - 2 * m), y: m + rnd() * (H - 2 * m), fwhm: fw[0] + rnd() * (fw[1] - fw[0]), amp: amp[0] + rnd() * (amp[1] - amp[0]) }));
const nebula = (W, H, a = 150) => [{ x: W * .5, y: H * .45, sx: W * .25, sy: H * .22, a, t: [1, .75, .9] }, { x: W * .4, y: H * .7, sx: W * .3, sy: H * .15, a: a * .5, t: [1, .3, .6] }, { x: W * .5, y: H * .45, sx: W * .06, sy: W * .05, a: a * 1.2, t: [1, 1, 1] }];
const scenes = {
  clean: () => scene({ W: 600, H: 450, noise: 3, stars: rs(70, 600, 450, [2, 4.5], [40, 200]) }),
  orion: () => { const W = 520, H = 400, s = rs(40, W, H, [2.5, 5], [40, 200]); s.push(...rs(4, W, H, [9, 13], [90, 150])); for (let i = 0; i < 6; i++) s.push({ x: W * .5 + (rnd() - .5) * 60, y: H * .45 + (rnd() - .5) * 60, fwhm: 2.5 + rnd() * 2, amp: 90 + rnd() * 100 }); return scene({ W, H, noise: 6, neb: nebula(W, H), stars: s }); },
  noisy: () => scene({ W: 600, H: 450, noise: 12, hot: 40, stars: rs(60, 600, 450, [2.5, 4.5], [70, 220]) }),
  crowded: () => { const W = 400, H = 300, s = []; for (let i = 0; i < 28; i++) s.push({ x: 180 + rnd() * 50, y: 120 + rnd() * 50, fwhm: 2.5 + rnd() * 1.5, amp: 70 + rnd() * 120 }); return scene({ W, H, noise: 4, neb: nebula(W, H, 90), stars: [...s, ...rs(15, W, H, [3, 5], [60, 150])] }); },
  tiny: () => { const W = 130, H = 100, s = rs(12, W, H, [2, 3.5], [60, 160], 8); s.push({ x: 62, y: 38, fwhm: 3, amp: 90 }, { x: 70, y: 62, fwhm: 3, amp: 90 }); return scene({ W, H, noise: 5, neb: nebula(W, H, 170), stars: s }); },
  trailed: () => scene({ W: 500, H: 400, noise: 4, stars: rs(45, 500, 400, [2.5, 3.5], [70, 200]).map((s) => ({ ...s, elong: 2 + rnd() * 2.5, th: 0.7 })) }),
  nostars_neb: () => scene({ W: 500, H: 400, noise: 6, neb: nebula(500, 400, 190), stars: [] }),
  big: () => scene({ W: 2000, H: 1500, noise: 4, neb: nebula(2000, 1500), stars: rs(500, 2000, 1500, [2.5, 6], [40, 200]) }),
  black: () => scene({ W: 200, H: 150, sky: 0, noise: 0, stars: [] }),
  white: () => scene({ W: 200, H: 150, sky: 255, noise: 0, stars: [] }),
};
const only = process.argv[3] ? process.argv[3].split(',') : Object.keys(scenes);
(async () => {
  for (const name of only) {
    seed = 777;
    const sc = scenes[name](), { img, truth, noise, bgOnly } = sc;
    api.set(img);
    const t0 = Date.now();
    await new Promise((res) => { T.onfix = res; api.detect(); });
    const dt = Date.now() - t0, det = api.stars;
    // detectable truth: peak well above local noise
    const good = truth.filter((s) => s.amp / noise > 10 && (255 - bgOnly[(Math.round(s.y) * img.W + Math.round(s.x)) * 3 + 1]) > 0.5 * s.amp && s.x > 8 && s.y > 8 && s.x < img.W - 8 && s.y < img.H - 8);
    let hit = 0; const ratio = [];
    const used = new Set();
    for (const s of good) { let b = -1, bd = 3.5; det.forEach((d, i) => { const dd = Math.hypot(d.x - s.x, d.y - s.y); if (dd < bd && !used.has(i)) { bd = dd; b = i; } }); if (b >= 0) { hit++; used.add(b); ratio.push(2.355 * det[b].minor / (s.fwhm)); } }
    let fp = 0; det.forEach((d, i) => { if (!truth.some((s) => Math.hypot(d.x - s.x, d.y - s.y) < 4 + s.fwhm)) fp++; });
    ratio.sort((a, b) => a - b);
    if (process.env.DBG) { good.forEach((s) => { if (!det.some((d) => Math.hypot(d.x - s.x, d.y - s.y) < 3.5)) console.log('  MISS', s.x.toFixed(0), s.y.toFixed(0), 'fwhm', s.fwhm.toFixed(1), 'amp', s.amp.toFixed(0), 'near', good.filter((o) => o !== s && Math.hypot(o.x - s.x, o.y - s.y) < 5).length); });
      det.forEach((d) => { if (!truth.some((s) => Math.hypot(d.x - s.x, d.y - s.y) < 4 + s.fwhm)) console.log('  FP', d.x.toFixed(0), d.y.toFixed(0), 'rad', d.rad.toFixed(1), 'peak', d.peak.toFixed(0), 'minor', d.minor.toFixed(2), 'n', d.pix.length); }); }
    // removal quality: blurred error of clean vs truth-without-stars around detected stars
    let se = 0, n = 0;
    const per = [];
    for (const d of det) { const e0 = se; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const x = Math.round(d.x) + dx, y = Math.round(d.y) + dy; if (x < 2 || y < 2 || x >= img.W - 2 || y >= img.H - 2) continue;
      let a = 0, b = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) for (let c = 1; c < 2; c++) { a += api.clean[((y + j) * img.W + x + i) * 3 + c]; b += bgOnly[((y + j) * img.W + x + i) * 3 + c]; }
      se += ((a - b) / 25) ** 2; n++; } per.push([se - e0, d]); }
    if (process.env.DBG) per.sort((a, b) => b[0] - a[0]).slice(0, 3).forEach(([e, d]) => console.log('  WORSTFILL', d.x.toFixed(0), d.y.toFixed(0), 'rad', d.rad.toFixed(1), 'peak', d.peak.toFixed(0), 'err', (e / 49).toFixed(0)));
    console.log(name.padEnd(12), `truth ${String(good.length).padStart(3)} found ${String(hit).padStart(3)} recall ${(good.length ? hit / good.length * 100 : 100).toFixed(0).padStart(3)}%  detections ${String(det.length).padStart(3)} FP ${String(fp).padStart(3)}  sizeRatio(med) ${ratio.length ? ratio[ratio.length >> 1].toFixed(2) : '-'}  fillRMS ${n ? Math.sqrt(se / n).toFixed(2) : '-'} (noise ${noise})  ${dt}ms`);
  }
  if (process.env.UNDO) {
    seed = 777; const sc = scenes.orion(); api.set(sc.img);
    const sl = (ms) => new Promise((r) => setTimeout(r, ms));
    await new Promise((res) => { T.onfix = res; api.detect(); }); await sl(700);
    const n0 = api.stars.length, miss = sc.truth.find((s) => s.x > 20 && s.x < 500 && s.y > 20 && s.y < 380 && !api.stars.some((d) => Math.hypot(d.x - s.x, d.y - s.y) < 4));
    api.add(miss.x, miss.y); await sl(700); const n1 = api.stars.length;
    api.doUndo(); const n2 = api.stars.length; api.doRedo(); const n3 = api.stars.length;
    els.sens.value = '8'; await new Promise((res) => { T.onfix = res; api.detect(); }); await sl(700); const n4 = api.stars.length;
    api.doUndo(); console.log('UNDO', JSON.stringify({ n0, afterAdd: n1, afterUndo: n2, afterRedo: n3, atSens8: n4, undoSensBack: els.sens.value, starsBack: api.stars.length, counts: api.counts }));
  }
  if (process.env.SWEEP) {
    const combos = [{ reach: 3, sens: 3 }, { reach: 60, sens: 3 }, { reach: 60, sens: 20 }, { grow: 3, smooth: 1, sharp: 1 }, { grow: 0.5, sharp: 0, smooth: 0.5, blurw: 2, size: 2, boost: 2.5 }, { elong: 1, unf: true, blurw: 2 }];
    const defaults = {}; for (const k in els) defaults[k] = [els[k].value, els[k].checked];
    for (const c of combos) {
      for (const k in defaults) { els[k].value = defaults[k][0]; els[k].checked = defaults[k][1]; }
      for (const k in c) { if (typeof c[k] === 'boolean') els[k].checked = c[k]; else els[k].value = String(c[k]); }
      for (const name of ['orion', 'tiny', 'noisy']) {
        seed = 777; const sc = scenes[name](); api.set(sc.img); const t0 = Date.now();
        await new Promise((res) => { T.onfix = res; api.detect(); });
        const bad = (a) => { for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) return true; return false; };
        console.log('SWEEP', JSON.stringify(c).padEnd(70), name.padEnd(6), 'stars', String(api.stars.length).padStart(3), bad(api.out) || bad(api.clean) ? 'NaN!!' : 'ok', Date.now() - t0 + 'ms');
      }
    }
  }
  process.exit(0);
})().catch((e) => { console.log('CRASH', e.stack); process.exit(1); });
