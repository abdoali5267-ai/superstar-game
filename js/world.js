/* العالم: ثلاث خرائط، كل واحدة بأرضها وبيوتها وأشجارها */
const SIZE = 280, GN = 180, CELL = SIZE / GN;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sstep = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const h2 = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const noise2 = (x, y) => { const a = Math.floor(x), b = Math.floor(y); let u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return lerp(lerp(h2(a, b), h2(a + 1, b), u), lerp(h2(a, b + 1), h2(a + 1, b + 1), u), v); };

const MAPS = {
  island: { n: 'جزيرة المرح', seed: 7, sky: ['#1f8fff', '#9fe3ff', '#fff3d1'], fog: '#bfeaff', sea: ['#0aa3d8', '#46e0e6'], g: ['#6fd34a', '#8de25a', '#52bd45'], sand: '#ffe3a0', cliff: '#c99a5e', road: '#6b6f8c', edge: '#f7e7c0', dash: '#ffffff', hemi: ['#dff5ff', '#8bc46a'], sun: '#fff1cf', tuft: '#4fb93f', flowers: ['#ff5f8d', '#ffffff', '#ffd23e', '#b07bff'] },
  candy: { n: 'مدينة الحلوى', seed: 21, sky: ['#8d6bff', '#ffb3e6', '#fff0c9'], fog: '#ffd3ee', sea: ['#ff7cc0', '#ffc6e6'], g: ['#ffc4e2', '#ffd9ec', '#ffadd6'], sand: '#fff3dc', cliff: '#9a5a3c', road: '#7d4630', edge: '#fff6e6', dash: '#ffe14d', hemi: ['#fff0fb', '#f0a8d0'], sun: '#fff3dc', tuft: '#8fe3c2', flowers: ['#ff4b6e', '#2fc6ff', '#ffd23e', '#8d6bff'] },
  snow: { n: 'أرض الثلج', seed: 44, sky: ['#2f6fe0', '#a9d8ff', '#ffe6ef'], fog: '#d8ecff', sea: ['#2b8fd6', '#9fe6ff'], g: ['#f4f9ff', '#ffffff', '#dcebfb'], sand: '#cfe6fa', cliff: '#7f93b8', road: '#7c8db0', edge: '#e3effc', dash: '#ffd23e', hemi: ['#f1f8ff', '#a9c4ea'], sun: '#fff0dc', tuft: '#8fc7e8', flowers: ['#ff5f6e', '#7cc4ff', '#ffffff', '#ffb6cf'] }
};

/* ---- قطع الديكور: كل دالة ترجع الشكل + حدود الاصطدام ---- */
const gable = (w, h, d) => { const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.lineTo(-w / 2, 0); const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .12, bevelThickness: .12, bevelSegments: 2 }); g.translate(0, 0, -d / 2); return g; };
function windows(q, w, d, y, frame, glass) {
  for (const s of [1, -1]) for (const x of [-w * .27, w * .27]) { if (s === 1 && y < 2.4) { q.add(G.rb(1.1, 1.1, .16, .07), frame, { x: x * 1.12, y, z: s * d / 2 }).add(G.rb(.84, .84, .2, .06), glass, { x: x * 1.12, y, z: s * d / 2, c2: '#ffffff' }); } else q.add(G.rb(1.3, 1.2, .16, .07), frame, { x, y, z: s * d / 2 }).add(G.rb(1.02, .92, .2, .06), glass, { x, y, z: s * d / 2, c2: '#ffffff' }); }
  for (const s of [1, -1]) for (const z of [-d * .24, d * .24]) q.add(G.rb(.16, 1.2, 1.3, .07), frame, { x: s * w / 2, y, z }).add(G.rb(.2, .92, 1.02, .06), glass, { x: s * w / 2, y, z, c2: '#ffffff' });
}
const door = (q, d, c, k) => { q.add(G.rb(1.45, 2.4, .2, .1), k, { y: 1.15, z: d / 2 }).add(G.rb(1.12, 2.1, .26, .1), c, { y: 1.05, z: d / 2 }).add(G.sph(.08, 6, 5), '#ffd23e', { x: .36, y: 1.05, z: d / 2 + .16 }).add(G.rb(1.9, .22, .9, .08), k, { y: .08, z: d / 2 + .4 }); };
const House = {
  cottage(wall, roof, dr) { const q = new Kit(), w = 7, d = 6.4, h = 3.7; q.add(G.rb(w, h, d, .25), wall, { y: h / 2 }).add(G.rb(w + .2, .5, d + .2, .12), '#d9c7a4', { y: .2 }); q.add(gable(w + 1.3, 2.9, d + 1), roof, { y: h - .1 }).add(gable(w - .3, 2.2, d + 1.16), '#fff', { y: h }); q.add(gable(w - .9, 1.9, d + 1.24), wall, { y: h }); windows(q, w, d, 2, '#fff', '#5fc8ff'); door(q, d, dr, '#fff'); q.add(G.rb(.8, 1.9, .8, .1), '#c96a4a', { x: 2, y: 5.6, z: -1.4 }).add(G.rb(1, .26, 1, .08), '#fff', { x: 2, y: 6.55, z: -1.4 }); q.add(G.cyl(.42, .42, .2, 14), '#ffd23e', { y: h + 1, z: d / 2 + .62, rx: PI / 2 }); return { g: q.geo(), w, d, top: 99 }; },
  tower(wall, trim, dr) { const q = new Kit(), w = 7.4, d = 7, h = 7.2; q.add(G.rb(w, h, d, .3), wall, { y: h / 2 }).add(G.rb(w + .3, .4, d + .3, .15), trim, { y: 3.7 }).add(G.rb(w + .4, .3, d + .4, .12), trim, { y: h - .06 }).add(G.rb(w + .2, .5, d + .2, .12), trim, { y: .2 }); windows(q, w, d, 1.95, '#fff', '#5fc8ff'); windows(q, w, d, 5.4, '#fff', '#ffe58a'); door(q, d, dr, '#fff'); for (let i = 0; i < 6; i++) q.add(G.rb(1.12, .16, 1.5, .06), i % 2 ? '#fff' : dr, { x: -2.8 + i * 1.12, y: 3.25, z: d / 2 + .7, rx: .35 }); for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) q.add(G.rb(.9, .7, .9, .15), trim, { x: x * w * .45, y: h + .3, z: z * d * .45 }); return { g: q.geo(), w, d, top: h + .1 }; },
  ginger() { const q = new Kit(), w = 7, d = 6.4, h = 3.7, br = '#c97a42'; q.add(G.rb(w, h, d, .35), br, { y: h / 2, c2: '#a85c2c' }); q.add(gable(w + 1.4, 3, d + 1), '#fff4fa', { y: h - .1 }).add(gable(w - .5, 2.2, d + 1.2), br, { y: h }); for (let i = 0; i < 8; i++) q.pair(G.sph(.34, 10, 8), '#fff4fa', { x: 4.05, y: h - .15 - (i % 2) * .22, z: -3.2 + i * .92, sy: 1.5 }); const cs = ['#ff4b6e', '#2fc6ff', '#7ee36a', '#ffd23e', '#a55bff']; for (const s of [1, -1]) for (let i = 0; i < 9; i++) q.add(G.sph(.3, 10, 8), cs[i % 5], { x: s * (3.4 - (i % 3) * 1.1), y: h + .72 + (i % 3) * .82, z: -2.4 + Math.floor(i / 3) * 2.4, sy: .7, rz: s * -.65 }); windows(q, w, d, 2, '#fff4fa', '#ffd76b'); door(q, d, '#ff5fa8', '#fff4fa'); q.pair(G.cyl(.18, .18, 3, 10), '#ff4b6e', { x: 1.25, y: 1.5, z: d / 2 + .5 }); for (let i = 0; i < 4; i++) q.pair(G.tor(.17, .07, 6, 10), '#fff', { x: 1.25, y: .4 + i * .75, z: d / 2 + .5, rx: 1.1 }); return { g: q.geo(), w, d, top: 99 }; },
  cupcake(ic, cup) { const q = new Kit(); q.add(G.cyl(4, 3.1, 3.8, 22), cup, { y: 1.9 }); for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2; q.add(G.cap(.2, 3, 3, 6), i % 2 ? '#fff' : cup, { x: Math.sin(a) * 3.6, y: 1.9, z: Math.cos(a) * 3.6, rx: Math.cos(a) * .22, rz: -Math.sin(a) * .22 }); } [[4.1, 3.9, 1], [3.3, 5.1, .95], [2.3, 6.2, .85], [1.3, 7.1, .7]].forEach(([r, y, t], i) => q.add(G.tor(r * .62, r * .42, 10, 24), ic, { y, rx: PI / 2, c2: i ? ic : '#ffffff' })); q.add(G.sph(.95, 16, 12), '#ff2f4f', { y: 8.2 }).add(G.cyl(.06, .06, 1.2, 6), '#5aa53a', { x: .15, y: 9.3, rz: -.3 }); const cs = ['#ffd23e', '#2fc6ff', '#7ee36a', '#a55bff', '#fff']; for (let i = 0; i < 34; i++) { const a = i * 2.4, k = i / 34, r = lerp(4.1, 1.7, k); q.add(G.cap(.07, .26, 3, 6), cs[i % 5], { x: Math.sin(a) * r, y: 4.2 + k * 3, z: Math.cos(a) * r, rx: a, rz: a * 2 }); } q.add(G.rb(1.5, 2.3, .3, .14), '#7d4630', { y: 1.15, z: 3.35, rx: .2 }); return { g: q.geo(), r: 3.9, top: 99 }; },
  cabin(roofTop) { const q = new Kit(), w = 7, d = 6.4, h = 3.6; for (let i = 0; i < 7; i++) { q.pair(G.cap(.28, d - .1, 3, 8), i % 2 ? '#a9683a' : '#96582d', { x: w / 2 - .1, y: .3 + i * .53, rx: PI / 2 }); for (const s of [1, -1]) q.add(G.cap(.28, w - .1, 3, 8), i % 2 ? '#96582d' : '#a9683a', { y: .3 + i * .53, z: s * (d / 2 - .1), rz: PI / 2 }); } q.add(G.box(w - .3, h, d - .3), '#7c4622', { y: h / 2 }); q.add(gable(w + 1.5, 3.1, d + 1.1), '#ffffff', { y: h - .1 }).add(gable(w - .5, 2.2, d + 1.3), '#b5743f', { y: h }); for (let i = 0; i < 7; i++) q.pair(G.cone(.12, .8, 6), '#c9ecff', { x: 4.1, y: h - .55, z: -3 + i, rx: PI }); windows(q, w, d, 2, roofTop, '#ffd76b'); door(q, d, roofTop, '#fff'); q.add(G.rb(1, 2.4, 1, .12), '#8e94a8', { x: 2.1, y: 5.8, z: -1.2 }).add(G.rb(1.2, .4, 1.2, .16), '#fff', { x: 2.1, y: 7, z: -1.2 }); return { g: q.geo(), w, d, top: 99 }; },
  igloo() { const q = new Kit(); q.add(G.sph(3.5, 26, 12, 0, PI * 2, 0, PI / 2), '#ffffff', { sy: .92, c2: '#b8dcfb' }); for (let i = 1; i < 4; i++) q.add(G.tor(3.52 * Math.cos(i * .33), .05, 5, 30), '#9cc8ee', { y: 3.24 * Math.sin(i * .33), rx: PI / 2 }); q.add(G.cyl(1.35, 1.35, 2, 18), '#e6f4ff', { y: .5, z: 3.5, rx: PI / 2 }).add(G.tor(1.3, .2, 8, 20), '#fff', { y: .5, z: 4.5 }).add(G.cyl(1.12, 1.12, .1, 18), '#2d4a7a', { y: .5, z: 4.5, rx: PI / 2 }); q.add(G.cyl(.05, .05, 1.6, 6), '#a9683a', { y: 3.9 }).add(G.rb(.9, .55, .06, .02), '#ff4b6e', { x: .48, y: 4.4 }); return { g: q.geo(), r: 3.7, top: 99 }; }
};
const Tree = {
  palm() { const q = new Kit(); let x = 0; for (let i = 0; i < 7; i++) { q.add(G.cyl(.24 - i * .012, .32 - i * .012, .86, 9), i % 2 ? '#b98350' : '#a8733f', { x, y: .35 + i * .78, rz: -.05 * i }); x += .04 * i + .02; } for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2, u = i % 2; for (let j = 0; j < 3; j++) q.add(G.sph(.62, 7, 5), u ? '#3fbf4a' : '#58d957', { x: x + Math.cos(a) * (.6 + j * .85), y: 5.75 + (u ? .25 : 0) - j * j * .3, z: Math.sin(a) * (.6 + j * .85), sx: 1.25, sy: .16, sz: .62 - j * .13, ry: -a, rz: -.15 - j * .38 }); } for (let i = 0; i < 3; i++) q.add(G.sph(.22, 8, 6), '#7a4a22', { x: x + Math.cos(i * 2.1) * .3, y: 5.45, z: Math.sin(i * 2.1) * .3 }); return { g: q.geo(), r: .5, top: 99 }; },
  round(a, b, tr = '#94603a') { const q = new Kit(); q.add(G.cyl(.24, .4, 2.2, 9), tr, { y: 1 }); [[0, 3.3, 0, 1.6], [.95, 2.75, .3, 1.05], [-.85, 2.85, -.4, 1.1], [.1, 2.7, -.95, 1], [-.1, 4.3, .2, 1.05]].forEach(([x, y, z, s]) => q.add(G.ico(s, 2), a, { x, y, z, c2: b, sy: .92 })); return { g: q.geo(), r: .55, top: 99 }; },
  lolly(a, b) { const q = new Kit(); q.add(G.cyl(.13, .13, 3.6, 10), '#fff', { y: 1.8 }); q.add(G.cyl(1.5, 1.5, .5, 28), a, { y: 4.6, rx: PI / 2 }).add(G.tor(1.46, .27, 10, 28), a, { y: 4.6 }); for (const s of [1, -1]) for (let i = 0; i < 26; i++) { const t = i * .52, r = 1.4 - i * .05; q.add(G.sph(.15, 7, 5), b, { x: Math.cos(t) * r, y: 4.6 + Math.sin(t) * r, z: s * .25, sz: .45, sx: 1.35, rz: t + PI / 2 }); } q.pair(G.cone(.3, .6, 4), b, { x: .3, y: 3, z: .1, rz: PI / 2 }); return { g: q.geo(), r: .45, top: 99 }; },
  cane(c) { const q = new Kit(), r = .26; for (let i = 0; i < 10; i++) q.add(G.cyl(r, r, .37, 12), i % 2 ? '#fff' : c, { y: .18 + i * .37 }); for (let i = 0; i < 9; i++) { const a = PI - i * PI / 8; q.add(G.cyl(r, r, .38, 12), i % 2 ? '#fff' : c, { x: .85 + Math.cos(a) * .85, y: 3.7 + Math.sin(a) * .85, rz: a }); } q.add(G.sph(.26, 10, 8), '#fff', { x: 1.7, y: 3.55 }); return { g: q.geo(), r: .4, top: 99 }; },
  pine(c, s) { const q = new Kit(); q.add(G.cyl(.25, .36, 1.4, 8), '#8a5a35', { y: .5 });[[1.8, 1.9, 1.8], [1.45, 1.7, 2.9], [1.05, 1.5, 3.95], [.62, 1.2, 4.85]].forEach(([r, h, y]) => { q.add(G.cone(r, h, 10), c, { y }); q.add(G.cone(r * .74, h * .72, 10), s, { y: y + h * .17 }); }); return { g: q.geo(), r: .6, top: 99 }; }
};
const Rock = {
  stone: (a, b) => ({ g: new Kit().add(G.ico(1.15, 1), a, { y: .55, sy: .85, c2: b, ry: .4 }).add(G.ico(.65, 1), a, { x: 1.05, y: .3, z: .4, c2: b }).geo(), r: 1.3, top: 1.35 }),
  gum: (a, b) => ({ g: new Kit().add(G.sph(1.15, 18, 10, 0, PI * 2, 0, PI / 2), a, { sy: 1.25, c2: b }).add(G.sph(.6, 14, 8, 0, PI * 2, 0, PI / 2), '#ffd23e', { x: 1.3, z: .5, sy: 1.2 }).geo(), r: 1.25, top: 1.3 }),
  ice: () => ({ g: new Kit().add(G.cone(.85, 2.7, 5), '#8fdcff', { y: 1.2, c2: '#e8faff' }).add(G.cone(.6, 1.8, 5), '#b9ecff', { x: .85, y: .75, rz: -.35, c2: '#fff' }).add(G.cone(.5, 1.5, 5), '#a5e4ff', { x: -.75, y: .6, z: .3, rz: .4, c2: '#fff' }).geo(), r: 1.15, top: 99 }),
  barrel: () => ({ g: new Kit().add(G.cyl(.62, .62, 1.3, 16), '#ff9d1f', { y: .65 }).add(G.cyl(.72, .72, .5, 16), '#ffb84a', { y: .65 }).add(G.tor(.66, .05, 6, 18), '#fff', { y: .98, rx: PI / 2 }).add(G.tor(.66, .05, 6, 18), '#fff', { y: .32, rx: PI / 2 }).geo(), r: .75, top: 1.3 }),
  macaron: () => ({ g: new Kit().add(G.rb(2, .7, 2, .34), '#7be0c4', { y: .4 }).add(G.cyl(.9, .9, .35, 18), '#fff', { y: .85 }).add(G.rb(2, .7, 2, .34), '#7be0c4', { y: 1.3 }).geo(), r: 1.1, top: 1.65 }),
  snowman: () => ({ g: new Kit().add(G.sph(1, 18, 14), '#fff', { y: .85, c2: '#cfe4fa' }).add(G.sph(.72, 16, 12), '#fff', { y: 2.15, c2: '#dcebfb' }).add(G.sph(.52, 16, 12), '#fff', { y: 3.15 }).add(G.cone(.1, .55, 8), '#ff8a1f', { y: 3.12, z: .68, rx: PI / 2 }).pair(G.sph(.07, 8, 6), '#222', { x: .18, y: 3.3, z: .46 }).add(G.tor(.5, .13, 8, 18), '#ff4b6e', { y: 2.72, rx: PI / 2 }).add(G.rb(.24, .8, .12, .05), '#ff4b6e', { x: .3, y: 2.35, z: .68, rz: .15 }).add(G.cyl(.62, .62, .08, 18), '#26335e', { y: 3.52 }).add(G.cyl(.4, .42, .62, 18), '#26335e', { y: 3.85 }).pair(G.cyl(.04, .05, 1.1, 5), '#8a5a35', { x: 1.05, y: 2.35, rz: -1 }).geo(), r: 1, top: 99 })
};
const lampGeo = (c) => new Kit().add(G.cyl(.09, .13, 3.6, 8), '#ffffff', { y: 1.8 }).add(G.cyl(.25, .3, .3, 10), c, { y: .15 }).add(G.sph(.36, 12, 10), '#fff3b0', { y: 3.85 }).add(G.sph(.4, 12, 6, 0, PI * 2, 0, PI / 2), c, { y: 3.92 }).geo();
const padGeo = new Kit().add(G.cyl(1.7, 1.9, .5, 24), '#ff5fa8', { y: .2 }).add(G.tor(1.55, .2, 8, 28), '#ffd23e', { y: .5, rx: PI / 2 }).add(G.cyl(1.42, 1.42, .08, 24), '#2fc6ff', { y: .5 }).add(G.cone(.6, .9, 3), '#ffffff', { y: .56, rx: -PI / 2, sz: .1 }).geo();
const Land = {
  island() { const q = new Kit(); for (let i = 0; i < 6; i++) q.add(G.cyl(3 - i * .28, 3.28 - i * .28, 2.6, 26), i % 2 ? '#ffffff' : '#ff4b4b', { y: 1.3 + i * 2.6 }); q.add(G.cyl(2.5, 2.2, .5, 26), '#26335e', { y: 15.8 }).add(G.cyl(1.2, 1.2, 1.8, 16), '#ffe98a', { y: 16.9 }).add(G.cone(2, 1.7, 20), '#ff4b4b', { y: 18.6 }).add(G.sph(.28, 8, 6), '#ffd23e', { y: 19.6 }); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; q.add(G.cyl(.05, .05, .9, 5), '#fff', { x: Math.sin(a) * 2.35, y: 16.4, z: Math.cos(a) * 2.35 }); } q.add(G.tor(2.35, .06, 5, 26), '#fff', { y: 16.85, rx: PI / 2 }); q.add(G.rb(1.6, 2.6, .4, .2), '#26335e', { y: 1.3, z: 3.1 }); return { g: q.geo(), r: 3.4, top: 99 }; },
  candy() { const q = new Kit(); q.add(G.cyl(3.6, .9, 9, 20), '#e8a552', { y: 4.4, c2: '#b8702c' }); for (let i = 0; i < 10; i++) { q.add(G.tor(1.2 + i * .27, .07, 5, 24), '#a8622a', { y: 1.1 + i * .82, rx: PI / 2 }); } [['#ff7fb8', 1.7, 0], ['#7be0c4', -1.6, .5], ['#fff0d0', 0, -1.4]].forEach(([c, x, z]) => { q.add(G.sph(2.5, 22, 16), c, { x, y: 10.4, z, c2: '#ffffff' }); }); q.add(G.sph(2.5, 22, 16), '#a77bff', { y: 13, c2: '#e7d8ff' }).add(G.sph(.8, 14, 10), '#ff2f4f', { y: 15.8 }).add(G.cyl(.36, .36, 6, 12), '#8a4a2a', { x: 2.6, y: 13.6, rz: -.5 }); for (let i = 0; i < 26; i++) { const a = i * 2.4; q.add(G.cap(.1, .36, 3, 6), ['#ffd23e', '#2fc6ff', '#7ee36a', '#ff4b6e'][i % 4], { x: Math.sin(a) * 2.2, y: 13.4 + (i % 5) * .32, z: Math.cos(a) * 2.2 * (1 - (i % 5) * .13), rx: a, rz: i }); } q.add(G.cyl(3.6, 4, .8, 24), '#fff4fa', { y: .3 }); return { g: q.geo(), r: 3.8, top: 99 }; },
  snow() { const s = Rock.snowman().g; s.scale(3.4, 3.4, 3.4); s.computeBoundingSphere(); return { g: s, r: 3.7, top: 99 }; }
};

class World {
  constructor(scene, key, hi, tex = 2048) {
    this.key = key; this.m = MAPS[key]; this.scene = scene; this.root = new T.Group(); scene.add(this.root); this.cols = []; this.own = []; this.R = rng(this.m.seed); this.t = 0;
    this.roads(); this.heights(); this.paint(tex); this.ground(); this.sky(); this.sea(); this.place(); this.extras(hi);
  }
  edgeR(x, z) { const a = Math.atan2(x, z), s = this.m.seed; return 112 + Math.sin(a * 3 + s) * 6 + Math.sin(a * 5 + s * 2) * 4 + Math.sin(a * 9 + s) * 2; }
  roads() {
    const s = this.m.seed, ring = [], N = 150; for (let i = 0; i < N; i++) { const a = i / N * PI * 2, r = 66 + Math.sin(a * 3 + s) * 7 + Math.sin(a * 2 + s * 3) * 5; ring.push([Math.sin(a) * r, Math.cos(a) * r]); }
    const mk = (i, j) => { const A = ring[i], B = ring[j], out = []; for (let k = 0; k <= 60; k++) { const t = k / 60, u = sstep(0, 1, t); let x = lerp(A[0], B[0], t), z = lerp(A[1], B[1], t); const w = Math.sin(t * PI * 2) * 12; const dx = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dx, dz); out.push([x - dz / l * w, z + dx / l * w]); } return out; };
    this.ring = ring; this.lines = [ring.concat([ring[0]]), mk(12, 88), mk(50, 126)]; this.rp = this.lines.flat();
  }
  roadD(x, z) { let m = 1e9; for (const p of this.rp) { const d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (d < m) m = d; } return Math.sqrt(m); }
  heights() {
    const s = this.m.seed * 13.7, H = this.H = new Float32Array((GN + 1) * (GN + 1)); this.maxRd = 0;
    for (let j = 0; j <= GN; j++) for (let i = 0; i <= GN; i++) {
      const x = -SIZE / 2 + i * CELL, z = -SIZE / 2 + j * CELL, d = Math.hypot(x, z), e = this.edgeR(x, z), rd = this.roadD(x, z), land = sstep(e, e - 20, d);
      const hill = Math.pow(noise2(x * .028 + s, z * .028 + s), 1.6) * 15 + noise2(x * .09 + s, z * .09) * 1.4, mask = sstep(5, 24, rd) * sstep(e - 14, e - 42, d) * sstep(16, 32, d);
      H[j * (GN + 1) + i] = lerp(-7, 1.5, land) + hill * mask;
    }
  }
  h(x, z) { let u = (x + SIZE / 2) / CELL, v = (z + SIZE / 2) / CELL; u = clamp(u, 0, GN - .001); v = clamp(v, 0, GN - .001); const i = u | 0, j = v | 0, a = u - i, b = v - j, H = this.H, w = GN + 1, k = j * w + i; return lerp(lerp(H[k], H[k + 1], a), lerp(H[k + w], H[k + w + 1], a), b); }
  slope(x, z) { return Math.hypot(this.h(x + 1, z) - this.h(x - 1, z), this.h(x, z + 1) - this.h(x, z - 1)) / 2; }
  paint(P) {
    const n = 512, c0 = document.createElement('canvas'), x0 = c0.getContext('2d'), im = x0.createImageData(c0.width = c0.height = n, n), hx = h => { const k = new T.Color(h); return [k.r * 255, k.g * 255, k.b * 255]; }, g = this.m.g.map(hx), sa = hx(this.m.sand), cl = hx(this.m.cliff), sh = hx(this.m.sea[1]);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = (.5 - (i + .5) / n) * SIZE, z = (.5 - (j + .5) / n) * SIZE, y = this.h(x, z), q = noise2(x * .11 + 9, z * .11), w = noise2(x * .035, z * .035 + 5), sl = this.slope(x, z); let c = q > .62 ? g[1] : w > .55 ? g[2] : g[0], k = 1 + (y - 1.5) * .012;
      const sd = sstep(1.1, .7, y + (q - .5) * .25), cf = sstep(.75, 1.05, sl) * (y > 1.5 ? 1 : 0), un = sstep(.1, -.9, y), o = (j * n + i) * 4;
      for (let e = 0; e < 3; e++) { let v = lerp(c[e], sa[e], sd); v = lerp(v, cl[e], cf) * k; im.data[o + e] = lerp(v, sh[e], un * .75); } im.data[o + 3] = 255;
    }
    x0.putImageData(im, 0, 0); const c = this.canvas = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = P; x.imageSmoothingQuality = 'high'; x.drawImage(c0, 0, 0, P, P);
    const s = P / SIZE, X = v => (.5 - v / SIZE) * P, R = this.R;
    for (let i = 0; i < 5200; i++) { const a = R() * PI * 2, r = Math.sqrt(R()) * 108, px = Math.sin(a) * r, pz = Math.cos(a) * r; if (this.h(px, pz) < 1.3) continue; x.globalAlpha = .25 + R() * .3; x.fillStyle = this.m.g[1 + (i & 1)]; x.beginPath(); x.ellipse(X(px), X(pz), s * (.25 + R() * .5), s * (.12 + R() * .2), R() * 3, 0, 7); x.fill(); } x.globalAlpha = 1;
    const st = (w, col, dash, al = 1) => { x.lineWidth = w * s; x.strokeStyle = col; x.globalAlpha = al; x.setLineDash((dash || []).map(d => d * s)); for (const l of this.lines) { x.beginPath(); l.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](X(p[0]), X(p[1]))); x.stroke(); } x.globalAlpha = 1; };
    x.lineJoin = 'round'; x.lineCap = 'round'; st(9.4, this.m.cliff, 0, .25); st(8.4, this.m.edge); st(7, this.m.road); x.lineCap = 'butt'; st(6.2, '#ffffff', 0, .07); st(.32, this.m.dash, [2.2, 2.2]);
    x.setLineDash([]); const cx = X(0); for (const [r, col] of [[17, this.m.edge], [16, this.m.road], [15, this.m.edge]]) { x.fillStyle = col; x.beginPath(); x.arc(cx, cx, r * s, 0, 7); x.fill(); }
    for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? this.m.g[1] : this.m.sand; x.beginPath(); x.moveTo(cx, cx); x.arc(cx, cx, 13.4 * s, i * PI / 6, (i + 1) * PI / 6); x.fill(); } x.lineWidth = .5 * s; x.strokeStyle = this.m.dash; x.beginPath(); x.arc(cx, cx, 13.4 * s, 0, 7); x.stroke();
    this.tex = new T.CanvasTexture(c); this.tex.encoding = T.sRGBEncoding; this.tex.anisotropy = 8; this.own.push(this.tex);
  }
  ground() {
    const w = GN + 1, p = new Float32Array(w * w * 3), uv = new Float32Array(w * w * 2), ix = new Uint32Array(GN * GN * 6); let o = 0;
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const k = j * w + i, x = -SIZE / 2 + i * CELL, z = -SIZE / 2 + j * CELL; p.set([x, this.H[k], z], k * 3); uv.set([.5 - x / SIZE, .5 + z / SIZE], k * 2); }
    for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) { const a = j * w + i; ix.set([a, a + w, a + 1, a + 1, a + w, a + w + 1], o); o += 6; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(new T.BufferAttribute(ix, 1)); g.computeVertexNormals();
    const m = new T.Mesh(g, new T.MeshLambertMaterial({ map: this.tex })); m.receiveShadow = true; this.root.add(m); this.own.push(g, m.material);
  }
  sky() {
    const [a, b, c] = this.m.sky.map(lin); const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: a }, b: { value: b }, c: { value: c }, s: { value: new T.Vector3(.45, .55, .4).normalize() } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform vec3 a,b,c,s;varying vec3 d;void main(){vec3 n=normalize(d);float y=n.y;vec3 k=mix(c,b,smoothstep(-.02,.16,y));k=mix(k,a,smoothstep(.12,.75,y));float q=max(dot(n,s),0.);k+=vec3(1.,.9,.65)*(smoothstep(.9965,.998,q)*.9+pow(q,24.)*.22);gl_FragColor=vec4(k,1.);
#include <encodings_fragment>
}` });
    this.dome = new T.Mesh(G.sph(460, 24, 16), m); this.dome.renderOrder = -5; this.root.add(this.dome); this.own.push(m);
    const q = new Kit();[[0, 0, 0, 5], [5, -.8, 1, 3.8], [-5, -.6, 0, 4], [2, 2.6, -1, 3.8], [-2.4, 1.8, 1.4, 3.2], [9, -1.7, 0, 2.4], [-9, -1.6, .4, 2.5]].forEach(([x, y, z, s]) => q.add(G.ico(s, 2), '#ffffff', { x, y, z, c2: this.key === 'candy' ? '#ffc2e8' : '#cfe6ff', sy: .8 }));
    const g = q.geo(), mt = new T.MeshLambertMaterial({ vertexColors: true, emissive: lin(this.key === 'candy' ? '#a86a90' : '#7f93a8'), fog: false }), n = 26; this.clouds = new T.InstancedMesh(g, mt, n); this.clouds.frustumCulled = false; const o = new T.Object3D();
    for (let i = 0; i < n; i++) { const a = i / n * PI * 2, r = i % 3 ? 190 + this.R() * 130 : 60 + this.R() * 90; o.position.set(Math.sin(a) * r, i % 3 ? 45 + this.R() * 65 : 34 + this.R() * 10, Math.cos(a) * r); o.rotation.y = this.R() * 6; o.scale.setScalar(i % 3 ? 1.2 + this.R() * 1.8 : .6 + this.R() * .4); o.updateMatrix(); this.clouds.setMatrixAt(i, o.matrix); } this.root.add(this.clouds); this.own.push(g, mt);
    this.scene.fog = new T.Fog(lin(this.m.fog), 90, 330);
  }
  sea() {
    const [a, b] = this.m.sea.map(lin), m = new T.ShaderMaterial({ transparent: true, uniforms: { t: { value: 0 }, a: { value: a }, b: { value: b }, f: { value: lin(this.m.fog) }, s: { value: this.m.seed } }, vertexShader: 'varying vec3 p;varying float v;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;vec4 q=viewMatrix*w;v=-q.z;gl_Position=projectionMatrix*q;}', fragmentShader: `uniform float t,s;uniform vec3 a,b,f;varying vec3 p;varying float v;
float w(vec2 q){return sin(q.x+sin(q.y*1.3+t*.6)*1.2+t*.5)*sin(q.y+sin(q.x*1.1-t*.4)*1.3);}
void main(){float an=atan(p.x,p.z),e=112.+sin(an*3.+s)*6.+sin(an*5.+s*2.)*4.+sin(an*9.+s)*2.,d=length(p.xz)-(e-7.);float k=smoothstep(-4.,46.,d);vec3 c=mix(b,a,k);
float n=w(p.xz*.32);c+=vec3(.13)*smoothstep(.55,.62,abs(n))*(1.-k*.55);float fo=sin(d*1.15-t*1.5+n*.8);c=mix(c,vec3(1.),smoothstep(.82,.95,fo)*(1.-smoothstep(1.,11.,d))*.85);
c=mix(c,f,smoothstep(110.,330.,v));gl_FragColor=vec4(c,mix(.62,.97,smoothstep(-6.,12.,d)));
#include <encodings_fragment>
}` });
    const g = new T.CircleGeometry(520, 48); g.rotateX(-PI / 2); this.water = new T.Mesh(g, m); this.root.add(this.water); this.own.push(g, m);
  }
  free(x, z, r, road = 5.2) { if (Math.hypot(x, z) > this.edgeR(x, z) - 17) return false; if (this.roadD(x, z) < r + road) return false; for (const c of this.cols) { const q = c.r || Math.hypot(c.hw, c.hd); if (Math.hypot(c.x - x, c.z - z) < q + r + .6) return false; } return true; }
  batch(def, list, shadow = true) {
    if (!list.length) return; const im = new T.InstancedMesh(def.g, Mat.prop, list.length), o = new T.Object3D(); im.frustumCulled = false; im.castShadow = shadow; im.receiveShadow = true;
    list.forEach(({ x, z, ry = 0, s = 1, y }, i) => { o.position.set(x, y ?? this.h(x, z), z); o.rotation.set(0, ry, 0); o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); this.root.add(im); this.own.push(def.g); return im;
  }
  solid(def, p) { const s = p.s || 1, y = p.y ?? this.h(p.x, p.z); this.cols.push(def.r ? { x: p.x, z: p.z, r: def.r * s, top: y + def.top * s } : { x: p.x, z: p.z, hw: def.w / 2, hd: def.d / 2, c: Math.cos(p.ry), s: Math.sin(p.ry), top: y + def.top }); }
  place() {
    const R = this.R, k = this.key, L = Land[k](), lp = { x: 0, z: 0, ry: .5 }; this.batch(L, [lp]); this.solid(L, lp); let defs, trees, rocks;
    if (k === 'island') { defs = [House.cottage('#fff3d8', '#ff6a4d', '#2f8bff'), House.tower('#ffd36b', '#ffffff', '#ff5f8d'), House.cottage('#bff0ff', '#4a7dff', '#ff8a1f'), House.tower('#ff9d86', '#fff3d8', '#12b5b0'), House.cottage('#d9ffc4', '#ffb01f', '#e6304a')]; trees = [[Tree.palm(), 46, 1], [Tree.round('#4fce58', '#2a9a4a'), 62], [Tree.round('#9be24a', '#4fae35'), 40], [Tree.round('#ff9ec4', '#e8609a'), 16]]; rocks = [[Rock.stone('#c5cbdc', '#8b93ad'), 22], [Rock.barrel(), 24]]; }
    if (k === 'candy') { defs = [House.ginger(), House.cupcake('#ff9fd0', '#8d6bff'), House.tower('#bff3e0', '#ffffff', '#ff5fa8'), House.cupcake('#a8f0dc', '#ff8a5c'), House.tower('#ffe27a', '#ff8fc4', '#8d6bff')]; trees = [[Tree.lolly('#ff4b6e', '#ffffff'), 30], [Tree.lolly('#2fc6ff', '#fff6c9'), 26], [Tree.cane('#ff3d4f'), 30], [Tree.cane('#2fbf6b'), 16], [Tree.round('#ff9fe0', '#c85fd0', '#fff'), 40], [Tree.round('#a8f0dc', '#4fc8b0', '#fff'), 26]]; rocks = [[Rock.gum('#7ee36a', '#35b04a'), 14], [Rock.gum('#ff8a5c', '#e64a3a'), 12], [Rock.macaron(), 18]]; }
    if (k === 'snow') { defs = [House.cabin('#e6304a'), House.igloo(), House.tower('#8fc7ff', '#ffffff', '#ff5f6e'), House.cabin('#2f8bff'), House.tower('#ffc2cf', '#ffffff', '#4a7dff')]; trees = [[Tree.pine('#2f9a78', '#ffffff'), 74], [Tree.pine('#3fb58c', '#e8f5ff'), 52], [Tree.round('#e4f3ff', '#9cc8ee'), 22]]; rocks = [[Rock.ice(), 26], [Rock.snowman(), 12], [Rock.stone('#eef6ff', '#8fa5c8'), 18], [Rock.barrel(), 14]]; }
    const spots = defs.map(() => []); let n = 0;
    for (const l of this.lines) for (let i = 4; i < l.length - 4; i += 4) for (const sd of [1, -1]) { if (R() < .22) continue; const p = l[i], q = l[i + 1], dx = q[0] - p[0], dz = q[1] - p[1], m = Math.hypot(dx, dz) || 1, off = 10.4 + R() * 2, x = p[0] - dz / m * off * sd, z = p[1] + dx / m * off * sd; if (Math.hypot(x, z) < 23 || !this.free(x, z, 4.8, 4.6) || this.slope(x, z) > .3) continue; const d = n++ % defs.length, s = { x, z, ry: Math.atan2(p[0] - x, p[1] - z) }; s.y = Math.min(this.h(x, z), this.h(x + 3, z + 3), this.h(x - 3, z - 3), this.h(x + 3, z - 3), this.h(x - 3, z + 3)) - .05; spots[d].push(s); this.solid(defs[d], s); }
    defs.forEach((d, i) => this.batch(d, spots[i]));
    const lamps = []; for (const l of this.lines) for (let i = 2; i < l.length - 2; i += 9) { const p = l[i], q = l[i + 1], dx = q[0] - p[0], dz = q[1] - p[1], m = Math.hypot(dx, dz) || 1, sd = i % 2 ? 1 : -1, x = p[0] - dz / m * 4.9 * sd, z = p[1] + dx / m * 4.9 * sd; if (Math.hypot(x, z) > 18 && this.roadD(x, z) > 4) { lamps.push({ x, z }); this.cols.push({ x, z, r: .25, top: 99 }); } } this.batch({ g: lampGeo(k === 'candy' ? '#ff5fa8' : k === 'snow' ? '#e6304a' : '#2f7bff') }, lamps);
    this.pads = []; for (let i = 0; i < 400 && this.pads.length < 7; i++) { const a = R() * PI * 2, r = 24 + R() * 66, x = Math.sin(a) * r, z = Math.cos(a) * r; if (this.free(x, z, 2.6) && this.slope(x, z) < .2 && this.pads.every(p => Math.hypot(p.x - x, p.z - z) > 28)) { this.pads.push({ x, z }); } } this.batch({ g: padGeo }, this.pads); this.padBlock = this.pads.map(p => ({ x: p.x, z: p.z, r: 2, top: -99 })); this.cols.push(...this.padBlock);
    const scatter = (def, cnt, beach, sc, rd) => { const out = []; for (let i = 0; i < cnt * 14 && out.length < cnt; i++) { const a = R() * PI * 2, r = Math.sqrt(R()) * 106, x = Math.sin(a) * r, z = Math.cos(a) * r, e = this.edgeR(x, z) - r; if (beach ? e > 40 || e < 9 : e < 15) continue; if (r < 20 || this.roadD(x, z) < rd || this.slope(x, z) > .75) continue; const s = sc + R() * .45; let ok = 1; for (const c of this.cols) if (Math.hypot(c.x - x, c.z - z) < (c.r || Math.hypot(c.hw, c.hd)) + def.r * s + 1.1) { ok = 0; break; } if (!ok) continue; const p = { x, z, ry: R() * 6.28, s }; out.push(p); this.solid(def, p); } this.batch(def, out); };
    trees.forEach(([d, c, b]) => scatter(d, c, b, .85, 6)); rocks.forEach(([d, c]) => scatter(d, c, 0, .85, 5.4)); this.cols = this.cols.filter(c => c.top > -50);
  }
  extras(hi) {
    const R = this.R, bl = new Kit(); for (let i = 0; i < 5; i++) bl.add(G.cone(.07, .55, 3), this.m.tuft, { x: Math.cos(i * 1.3) * .16, y: .24, z: Math.sin(i * 1.3) * .16, rz: Math.cos(i * 1.3) * -.35, rx: Math.sin(i * 1.3) * .35 });
    const pick = n => { const o = []; while (o.length < n) { const a = R() * PI * 2, r = Math.sqrt(R()) * 98, x = Math.sin(a) * r, z = Math.cos(a) * r; if (r > 18 && this.h(x, z) > 1.35 && this.roadD(x, z) > 4.6) o.push({ x, z, ry: R() * 6, s: .8 + R() * .8 }); } return o; };
    this.batch({ g: bl.geo() }, pick(hi ? 900 : 380), false);
    this.m.flowers.forEach(c => { const f = new Kit().add(G.cyl(.025, .025, .4, 4), '#4fae45', { y: .2 }); for (let i = 0; i < 5; i++) f.add(G.sph(.09, 6, 4), c, { x: Math.cos(i * 1.257) * .1, y: .42, z: Math.sin(i * 1.257) * .1, sy: .5 }); f.add(G.sph(.07, 6, 4), '#ffd23e', { y: .45 }); this.batch({ g: f.geo() }, pick(hi ? 110 : 50), false); });
    if (this.key === 'snow') { const n = 700, p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random() * 60 - 30; const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); const m = new T.PointsMaterial({ color: '#ffffff', size: .22, transparent: true, opacity: .9, depthWrite: false }); this.flakes = new T.Points(g, m); this.flakes.frustumCulled = false; this.root.add(this.flakes); this.own.push(g, m); }
  }
  update(dt, cam) {
    this.t += dt; this.water.material.uniforms.t.value = this.t; this.clouds.rotation.y += dt * .004; this.dome.position.copy(cam);
    if (this.flakes) { const a = this.flakes.geometry.attributes.position, p = a.array, f = (v, c) => { v = (v - c + 30) % 60; return c - 30 + (v < 0 ? v + 60 : v); }; for (let i = 0; i < p.length; i += 3) { p[i] = f(p[i] + Math.sin(this.t + i) * dt * .8, cam.x); p[i + 1] = f(p[i + 1] - dt * 3.2, cam.y); p[i + 2] = f(p[i + 2], cam.z); } a.needsUpdate = true; }
  }
  /* الاصطدام */
  groundAt(x, z, y) { let h = this.h(x, z); for (const c of this.cols) if (c.top < 90 && c.top > h && y >= c.top - .6) { if (c.r ? (c.x - x) ** 2 + (c.z - z) ** 2 < c.r * c.r : this.inBox(c, x, z, .1)) h = c.top; } return h; }
  inBox(c, x, z, e) { const dx = x - c.x, dz = z - c.z; return Math.abs(dx * c.c - dz * c.s) < c.hw + e && Math.abs(dx * c.s + dz * c.c) < c.hd + e; }
  push(p, r, y, max = 9) {
    let hit = false; for (const c of this.cols) {
      if (y > c.top - .6) continue; const dx = p.x - c.x, dz = p.z - c.z;
      if (c.r) { const m = c.r + r, d2 = dx * dx + dz * dz; if (d2 < m * m) { const d = Math.sqrt(d2) || .01, k = Math.min(m - d, max); p.x += dx / d * k; p.z += dz / d * k; hit = true; } }
      else { if (Math.abs(dx) + Math.abs(dz) > 14) continue; const lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c, ox = c.hw + r - Math.abs(lx), oz = c.hd + r - Math.abs(lz); if (ox > 0 && oz > 0) { let nx = lx, nz = lz; if (ox < oz) nx += Math.sign(lx || 1) * Math.min(ox, max); else nz += Math.sign(lz || 1) * Math.min(oz, max); p.x = c.x + nx * c.c + nz * c.s; p.z = c.z - nx * c.s + nz * c.c; hit = true; } }
    } return hit;
  }
  /* أول نقطة تصادم على الخط: 0..1 */
  ray(a, b) {
    let t = 1; const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1e-6;
    for (const c of this.cols) {
      const ex = a.x - c.x, ez = a.z - c.z; let k = 2;
      if (c.r) { const B = ex * dx + ez * dz, C = ex * ex + ez * ez - c.r * c.r, D = B * B - L2 * C; if (D < 0) continue; k = (-B - Math.sqrt(D)) / L2; if (C < 0) k = 0; }
      else { const ox = ex * c.c - ez * c.s, oz = ex * c.s + ez * c.c, vx = dx * c.c - dz * c.s, vz = dx * c.s + dz * c.c; let t0 = 0, t1 = 1; for (const [o, v, h] of [[ox, vx, c.hw], [oz, vz, c.hd]]) { if (Math.abs(v) < 1e-6) { if (Math.abs(o) > h) t1 = -1; } else { let p = (-h - o) / v, q = (h - o) / v; if (p > q) [p, q] = [q, p]; t0 = Math.max(t0, p); t1 = Math.min(t1, q); } } if (t0 > t1) continue; k = t0; }
      if (k >= 0 && k < t && a.y + dy * k < c.top) t = k;
    }
    const n = Math.min(24, Math.ceil(Math.sqrt(L2) / 1.6)); for (let i = 1; i <= n; i++) { const k = i / n; if (k >= t) break; if (a.y + dy * k < this.h(a.x + dx * k, a.z + dz * k) - .05) { t = k; break; } } return t;
  }
  safe(x, z) { return this.h(x, z) > -.5; }
  dispose() { this.scene.remove(this.root); this.root.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); this.own.forEach(o => o.dispose()); }
}
