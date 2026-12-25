/* المجسمات: كل مجسم بيتبني من أشكال بسيطة وبيتدمج في شبكة واحدة ملوّنة */
const T = THREE, PI = Math.PI;
const lin = h => new T.Color(h).convertSRGBToLinear();
const G = {
  sph: (r, w = 16, h = 12, ...a) => new T.SphereGeometry(r, w, h, ...a),
  cyl: (a, b, h, s = 14, open = false) => new T.CylinderGeometry(a, b, h, s, 1, open),
  cone: (r, h, s = 12) => new T.ConeGeometry(r, h, s),
  box: (w, h, d) => new T.BoxGeometry(w, h, d),
  tor: (R, r, a = 8, b = 20, arc = PI * 2) => new T.TorusGeometry(R, r, a, b, arc),
  cap: (r, l, a = 5, b = 12) => new T.CapsuleGeometry(r, l, a, b),
  ico: (r, d = 1) => new T.IcosahedronGeometry(r, d),
  rb(w, h, d, r = .1, s = 3) {
    r = Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001);
    const g = new T.BoxGeometry(1, 1, 1, s, s, s), p = g.attributes.position, n = g.attributes.normal, v = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); const sx = Math.sign(v.x), sy = Math.sign(v.y), sz = Math.sign(v.z); v.normalize(); n.setXYZ(i, v.x, v.y, v.z);
      p.setXYZ(i, sx * (w / 2 - r) + v.x * r, sy * (h / 2 - r) + v.y * r, sz * (d / 2 - r) + v.z * r);
    } return g;
  }
};
class Kit {
  constructor() { this.parts = []; }
  add(g, c, o = {}) {
    g = g.index ? g.toNonIndexed() : g.clone(); const p = g.attributes.position, n = p.count, a = new Float32Array(n * 3), c1 = lin(c), c2 = o.c2 ? lin(o.c2) : null, t = new T.Color();
    g.computeBoundingBox(); const y0 = g.boundingBox.min.y, yh = Math.max(.001, g.boundingBox.max.y - y0);
    for (let i = 0; i < n; i++) { t.copy(c1); if (c2) t.lerp(c2, 1 - (p.getY(i) - y0) / yh); a[i * 3] = t.r; a[i * 3 + 1] = t.g; a[i * 3 + 2] = t.b; }
    g.setAttribute('color', new T.BufferAttribute(a, 3)); const s = o.s || 1;
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(o.x || 0, o.y || 0, o.z || 0), new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), new T.Vector3((o.sx || 1) * s, (o.sy || 1) * s, (o.sz || 1) * s)));
    this.parts.push(g); return this;
  }
  pair(g, c, o) { this.add(g, c, o); return this.add(g, c, { ...o, x: -(o.x || 0), ry: -(o.ry || 0), rz: -(o.rz || 0) }); }
  geo() {
    let n = 0; for (const g of this.parts) n += g.attributes.position.count; const out = new T.BufferGeometry();
    for (const k of ['position', 'normal', 'color']) { const a = new Float32Array(n * 3); let o = 0; for (const g of this.parts) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new T.BufferAttribute(a, 3)); }
    this.parts = []; out.computeBoundingSphere(); return out;
  }
}
function rim(m, k = .35) {
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { float rf = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0); totalEmissiveRadiance += diffuseColor.rgb * pow(rf, 2.5) * ${k.toFixed(2)}; }`); }; return m;
}
const Mat = {
  toy: rim(new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: 0 }), .55),
  prop: rim(new T.MeshLambertMaterial({ vertexColors: true }), .2),
  cloth: new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
  glow: new T.MeshBasicMaterial({ vertexColors: true })
};

/* ---------- الإخوات ---------- */
const KIDS = [
  { n: 'سالم', skin: '#f0b98d', hair: 'short', hc: '#3b2417', a: '#2f7bff', b: '#ffffff', p: '#26335e', shoe: '#ff4b4b', hat: 'cap', hatc: '#ff3d4f' },
  { n: 'ليلى', skin: '#f7c9a2', hair: 'pig', hc: '#6b3516', a: '#ff5fa8', b: '#ffe14d', p: '#7d4be0', shoe: '#ffffff', hat: 'bow', hatc: '#ffe14d' },
  { n: 'زياد', skin: '#e5a677', hair: 'none', hc: '#2a1a10', a: '#35c65a', b: '#c9f56b', p: '#249a48', shoe: '#ffb01f', hat: 'dino', hatc: '#35c65a' },
  { n: 'مريم', skin: '#f3c39c', hair: 'none', hc: '#2a1a10', a: '#12b5b0', b: '#fff2c7', p: '#0c7f8c', shoe: '#ffffff', hat: 'hijab', hatc: '#19c9c2' },
  { n: 'كريم', skin: '#c98a5c', hair: 'short', hc: '#1b120c', a: '#f4f6ff', b: '#ff7a1a', p: '#e4e8f6', shoe: '#ff7a1a', hat: 'astro', hatc: '#ffffff' },
  { n: 'فرح', skin: '#f9cfae', hair: 'none', hc: '#8a4a1e', a: '#b48cff', b: '#ffffff', p: '#9468ee', shoe: '#ff7fc0', hat: 'bunny', hatc: '#b48cff' },
  { n: 'بدر', skin: '#dc9f70', hair: 'none', hc: '#1b120c', a: '#ffffff', b: '#8c1f3f', p: '#f3f1ea', shoe: '#8a5a2b', hat: 'ghutra', hatc: '#ffffff' },
  { n: 'نور', skin: '#eeb88c', hair: 'long', hc: '#21140d', a: '#ff4b6e', b: '#ffd23e', p: '#d92f58', shoe: '#ffd23e', hat: 'crown', hatc: '#ffc928' },
  { n: 'عمر', skin: '#d6986a', hair: 'short', hc: '#24150c', a: '#ffcc1c', b: '#e6304a', p: '#e6304a', shoe: '#ffcc1c', hat: 'hero', hatc: '#e6304a' },
  { n: 'تالا', skin: '#f6c6a0', hair: 'none', hc: '#a7521c', a: '#ff9233', b: '#fff0dc', p: '#e2741a', shoe: '#5b3a22', hat: 'cat', hatc: '#ff9233' },
  { n: 'ياسين', skin: '#8f5a37', hair: 'curly', hc: '#17100c', a: '#1fc2ff', b: '#ffffff', p: '#ffffff', shoe: '#1c2747', hat: 'band', hatc: '#ffdd2e' },
  { n: 'حمزة', skin: '#e9b286', hair: 'short', hc: '#5a3216', a: '#cfa35c', b: '#7a4a22', p: '#8b6a3c', shoe: '#5a3a1e', hat: 'safari', hatc: '#dcb873' }
];
function headGeo(k) {
  const q = new Kit(), dk = '#2b1a14';
  q.add(G.sph(.5, 26, 20), k.skin, { sy: .95, sz: .95 });
  q.pair(G.sph(.105, 10, 8), k.skin, { x: .49, y: -.02, sx: .6 });
  q.pair(G.sph(.135, 14, 12), '#ffffff', { x: .175, y: .03, z: .405, sy: 1.22, sz: .5, ry: .3 });
  q.pair(G.sph(.092, 12, 10), dk, { x: .168, y: .025, z: .452, sy: 1.25, sz: .42, ry: .3 });
  q.add(G.sph(.034, 8, 6), '#ffffff', { x: .2, y: .085, z: .485 }); q.add(G.sph(.034, 8, 6), '#ffffff', { x: -.136, y: .085, z: .492 });
  q.pair(G.cap(.022, .12, 3, 6), k.hat === 'hero' ? '#fff' : k.hc, { x: .18, y: .245, z: .43, rz: PI / 2 + .16 });
  q.pair(G.sph(.075, 10, 6), '#ff8c86', { x: .315, y: -.13, z: .345, sy: .7, sz: .4, ry: .75 });
  q.add(G.sph(.045, 8, 6), k.skin, { y: -.055, z: .485, c2: '#e08d68' });
  q.add(G.tor(.095, .02, 6, 12, PI), '#8c2f2f', { y: -.135, z: .452, rz: PI, rx: .18 });
  const cap = (r, th, c, o) => q.add(G.sph(r, 26, 12, 0, PI * 2, 0, th), c, o);
  if (k.hair === 'short') { cap(.535, 1.45, k.hc, { rx: -.42, y: .02 }); if (!['cap', 'safari', 'astro'].includes(k.hat)) [[-.22, .42, .25], [0, .47, .27], [.2, .43, .26]].forEach(([x, y, z], i) => q.add(G.sph(.14, 10, 8), k.hc, { x, y, z, sy: .75, rz: i - 1 })); }
  if (k.hair === 'curly') for (let i = 0; i < 26; i++) { const a = i * 2.4, u = i / 26, y = 1 - u * .95, r = Math.sqrt(1 - y * y); q.add(G.ico(.17, 1), k.hc, { x: Math.cos(a) * r * .46, y: y * .46 + .03, z: Math.sin(a) * r * .44 - .08 }); }
  if (k.hair === 'pig') { cap(.535, 1.5, k.hc, { rx: -.42, y: .02 }); q.add(G.sph(.2, 10, 8), k.hc, { x: .16, y: .38, z: .27, sx: 1.4, sy: .7, rz: -.5 }); q.pair(G.sph(.2, 12, 10), k.hc, { x: .6, y: .1, z: -.08, sy: 1.25 }); q.pair(G.sph(.13, 10, 8), k.hc, { x: .68, y: -.16, z: -.08, sy: 1.3 }); q.pair(G.tor(.07, .035, 6, 12), k.hatc, { x: .5, y: .2, z: -.07, ry: PI / 2 }); }
  if (k.hair === 'long') { cap(.54, 1.5, k.hc, { rx: -.42, y: .02 }); q.add(G.rb(.86, .8, .3, .15), k.hc, { y: -.2, z: -.32 }); q.pair(G.cap(.09, .3, 4, 8), k.hc, { x: .45, y: -.12, z: .08 }); q.add(G.sph(.2, 10, 8), k.hc, { x: -.15, y: .38, z: .27, sx: 1.5, sy: .65, rz: .5 }); }
  const hood = (c, inner) => { cap(.575, 2.1, c, { rx: -PI / 2 }); q.add(G.tor(.497, .055, 8, 26), inner, { z: .285 }); };
  switch (k.hat) {
    case 'cap': cap(.565, 1.35, k.hatc, { rx: -.12, y: .05 }); q.add(G.rb(.62, .07, .42, .035), k.hatc, { y: .23, z: .58, rx: .14, c2: '#c9213a' }); q.add(G.sph(.06, 8, 6), '#fff', { y: .61, z: -.06 }); q.add(G.cyl(.14, .14, .04, 5), '#ffe14d', { y: .38, z: .5, rx: 1.1 }); break;
    case 'bow': q.pair(G.sph(.13, 10, 8), k.hatc, { x: .13, y: .56, z: .1, sx: 1.2, sz: .5, rz: .4 }); q.add(G.sph(.075, 8, 6), '#ff9d1f', { y: .55, z: .14 }); break;
    case 'dino': hood(k.hatc, '#c9f56b');[[.56, .16], [.5, -.2], [.27, -.48], [-.05, -.58]].forEach(([y, z], i) => q.add(G.cone(.13, .28, 6), '#ffb01f', { y: y + .06, z: z - .02, rx: -.1 - i * .5 })); q.pair(G.sph(.1, 10, 8), '#fff', { x: .24, y: .5, z: .2 }); q.pair(G.sph(.05, 8, 6), '#222', { x: .25, y: .53, z: .29 }); break;
    case 'bunny': hood(k.hatc, '#fff'); q.pair(G.cap(.1, .42, 4, 10), k.hatc, { x: .2, y: .8, z: -.02, rz: -.16 }); q.pair(G.cap(.055, .36, 4, 8), '#ffb8dc', { x: .205, y: .8, z: .065, rz: -.16 }); break;
    case 'cat': hood(k.hatc, '#fff0dc'); q.pair(G.cone(.17, .32, 4), k.hatc, { x: .3, y: .58, z: .02, rz: -.35, ry: .7 }); q.pair(G.cone(.09, .2, 4), '#ffd0b0', { x: .3, y: .57, z: .11, rz: -.35 });[-.2, 0, .2].forEach(x => q.add(G.cap(.03, .2, 3, 6), '#7a3a10', { x, y: .54, z: .12, rx: 1.1 })); break;
    case 'hijab': hood(k.hatc, '#0e9d98'); q.add(G.sph(.4, 18, 12), k.hatc, { y: -.45, z: .05, sx: 1.08, sy: .55, c2: '#0e9d98' }); q.add(G.sph(.07, 6, 5), '#ffd23e', { x: .38, y: .28, z: .34 }); break;
    case 'ghutra': hood(k.hatc, '#fff'); q.add(G.rb(.95, .8, .16, .08), '#fff', { y: -.28, z: -.42, rx: .12, c2: '#e4e2ee' }); q.pair(G.rb(.14, .72, .4, .07), '#fff', { x: .5, y: -.3, z: .02, rz: .12, c2: '#e4e2ee' }); q.add(G.tor(.45, .05, 8, 28), '#191919', { y: .37, z: -.05, rx: PI / 2 - .15 }); q.add(G.tor(.42, .05, 8, 28), '#191919', { y: .455, z: -.06, rx: PI / 2 - .15 }); break;
    case 'astro': cap(.6, 2.05, '#fff', { rx: -PI / 2 }); q.add(G.tor(.53, .065, 8, 28), '#ff7a1a', { z: .28 }); q.pair(G.cyl(.17, .17, .12, 16), '#ff7a1a', { x: .6, rz: PI / 2 }); q.add(G.cyl(.02, .02, .3, 6), '#aab2cc', { x: .5, y: .55, z: -.1 }); q.add(G.sph(.07, 8, 6), '#ff3d4f', { x: .5, y: .72, z: -.1 }); q.add(G.rb(.22, .08, .5, .04), '#2f7bff', { y: .6, z: -.05 }); break;
    case 'crown': q.add(G.cyl(.34, .3, .16, 20), k.hatc, { y: .53, z: -.03 }); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; q.add(G.cone(.09, .2, 6), k.hatc, { x: Math.sin(a) * .3, y: .69, z: Math.cos(a) * .3 - .03 }); q.add(G.sph(.045, 6, 5), i % 2 ? '#ff4b6e' : '#2fc6ff', { x: Math.sin(a) * .34, y: .54, z: Math.cos(a) * .34 - .03 }); } break;
    case 'hero': q.add(G.sph(.51, 26, 4, 0, PI * 2, 1.22, .5), k.hatc, { sz: .955 }); q.add(G.tor(.05, .03, 6, 10), k.hatc, { z: -.52 }); q.add(G.rb(.09, .3, .04, .02), k.hatc, { x: .1, y: -.14, z: -.55, rz: .4 }); q.add(G.rb(.09, .3, .04, .02), k.hatc, { x: -.1, y: -.14, z: -.55, rz: -.4 }); break;
    case 'band': q.add(G.tor(.5, .055, 8, 28), k.hatc, { y: .22, rx: PI / 2 - .16 }); break;
    case 'safari': cap(.55, 1.4, k.hatc, { y: .1, sy: .95 }); q.add(G.cyl(.82, .86, .05, 26), k.hatc, { y: .22, rx: .06, c2: '#b8904c' }); q.add(G.tor(.545, .05, 6, 26), '#7a4a22', { y: .27, rx: PI / 2 }); break;
  }
  return q.geo();
}
function bodyGeo(k) {
  const q = new Kit();
  q.add(G.rb(.78, .76, .54, .24, 7), k.a, { y: .32 }); q.add(G.rb(.72, .3, .5, .15), k.p, { y: .03 });
  if (k.hat === 'ghutra') { q.add(G.cyl(.34, .47, .62, 18), '#fff', { y: -.06, c2: '#e3e0ea' });[.5, .36, .22].forEach(y => q.add(G.sph(.028, 6, 5), '#c9b27a', { y, z: .275 })); }
  else if (['dino', 'bunny', 'cat', 'astro'].includes(k.hat)) q.add(G.sph(.27, 16, 12), k.hat === 'astro' ? '#dfe5f7' : k.b, { y: .3, z: .12, sy: 1.12, sz: .62 });
  else if (k.hat === 'hero') { q.add(G.cyl(.17, .17, .05, 20), k.b, { y: .4, z: .27, rx: PI / 2 }); q.add(G.cyl(.09, .09, .07, 5), '#fff', { y: .4, z: .275, rx: PI / 2 }); }
  else { q.add(G.rb(.795, .13, .555, .065), k.b, { y: .33 }); q.add(G.tor(.2, .045, 6, 16), k.b, { y: .68, rx: PI / 2 }); }
  if (k.hat === 'astro') { q.add(G.rb(.26, .16, .06, .03), '#2f7bff', { y: .42, z: .29 }); q.add(G.sph(.03, 6, 5), '#ff3d4f', { x: .06, y: .43, z: .33 }); q.add(G.sph(.03, 6, 5), '#ffe14d', { x: -.06, y: .43, z: .33 }); }
  if (k.hat === 'hero') q.add(G.rb(.86, 1, .07, .035), k.hatc, { y: .16, z: -.36, rx: .16, c2: '#a5162f' });
  else if (k.hat === 'dino') [[.25, .16], [.02, .22], [-.12, .3]].forEach(([y, s], i) => q.add(G.cone(s, .6, 8), i ? k.a : '#ffb01f', { y: y - .05, z: -.38 - i * .1, rx: -1.9 }));
  else if (k.hat === 'bunny') q.add(G.sph(.15, 10, 8), '#fff', { y: .05, z: -.34 });
  else if (k.hat === 'cat') q.add(G.tor(.26, .07, 8, 14, 3.6), k.a, { y: .2, z: -.45, ry: PI / 2, rz: -1.6 });
  else { q.add(G.rb(.5, .54, .26, .11), k.hatc, { y: .32, z: -.36, c2: k.b === '#ffffff' ? '#d6dcf0' : k.b }); q.add(G.rb(.34, .2, .1, .05), k.b, { y: .22, z: -.49 }); }
  if (k.hat === 'safari') q.add(G.rb(.8, .1, .56, .05), '#5a3a1e', { y: .1 }).add(G.rb(.14, .13, .05, .02), '#ffd23e', { y: .1, z: .28 });
  return q.geo();
}
function limbGeos(k) {
  const arm = new Kit().add(G.cap(.125, .24, 5, 12), k.a, { y: -.16 }).add(G.tor(.105, .035, 6, 12), k.b, { y: -.32, rx: PI / 2 }).add(G.sph(.135, 12, 10), k.hat === 'astro' ? '#ff7a1a' : k.skin, { y: -.42 }).geo();
  const leg = new Kit().add(G.cap(.145, .16, 5, 12), k.p, { y: -.14 }).add(G.rb(.27, .19, .42, .09), k.shoe, { y: -.42, z: .05 }).add(G.rb(.29, .07, .44, .03), k.shoe === '#ffffff' ? '#ff9ac9' : '#ffffff', { y: -.49, z: .05 }).geo();
  return { arm, leg };
}
const WEAPONS = {
  blaster: { n: 'مسدس الفقاعات', c: '#ff8a1f', dmg: 13, cd: .34, range: 34, sp: 46 },
  triple: { n: 'مسدس 3 طلقات', c: '#a55bff', dmg: 9, cd: .62, range: 26, sp: 42 },
  laser: { n: 'مسدس الليزر', c: '#12d8c4', dmg: 10, cd: .26, range: 44 }
};
const wGeo = {
  blaster: new Kit().add(G.rb(.2, .24, .62, .09), '#2f8bff', { c2: '#1b62d8' }).add(G.cyl(.09, .11, .34, 14), '#ff8a1f', { z: .42, rx: PI / 2 }).add(G.tor(.105, .04, 8, 16), '#ffd23e', { z: .6 }).add(G.rb(.14, .32, .17, .06), '#ff8a1f', { y: -.23, z: -.14, rx: .25 }).add(G.sph(.16, 14, 10), '#ff5fa8', { y: .2, z: -.05 }).add(G.cyl(.05, .05, .1, 8), '#fff', { y: .37, z: -.05 }).geo(),
  triple: new Kit().add(G.rb(.34, .26, .56, .1), '#a55bff', { c2: '#7a34d6' }).add(G.cyl(.075, .085, .44, 12), '#ffd23e', { x: .13, y: -.02, z: .42, rx: PI / 2 }).add(G.cyl(.075, .085, .44, 12), '#ffd23e', { x: -.13, y: -.02, z: .42, rx: PI / 2 }).add(G.cyl(.075, .085, .44, 12), '#ff5fa8', { y: .1, z: .42, rx: PI / 2 }).add(G.rb(.36, .1, .1, .04), '#fff', { z: .36 }).add(G.rb(.14, .32, .17, .06), '#ff5fa8', { y: -.24, z: -.14, rx: .25 }).add(G.sph(.09, 10, 8), '#7dff6b', { y: .17, z: -.12 }).geo(),
  laser: new Kit().add(G.rb(.2, .24, .7, .1), '#ffffff', { c2: '#c4d3ee' }).add(G.cyl(.05, .1, .42, 12), '#12d8c4', { z: .5, rx: PI / 2 }).add(G.tor(.13, .03, 8, 16), '#ff3d6e', { z: .38 }).add(G.tor(.11, .03, 8, 16), '#ff3d6e', { z: .52 }).add(G.sph(.09, 12, 8), '#aefff5', { z: .72 }).add(G.rb(.14, .32, .17, .06), '#12b0a4', { y: -.23, z: -.18, rx: .25 }).add(G.cone(.09, .28, 6), '#12d8c4', { y: .2, z: -.12, rx: -1 }).geo()
};
const itemGeo = {
  ...wGeo,
  shield: new Kit().add(G.cyl(.5, .5, .12, 6), '#2fa8ff', { rx: PI / 2, sy: 1 }).add(G.cyl(.38, .38, .16, 6), '#bfe9ff', { rx: PI / 2 }).add(G.cyl(.2, .2, .2, 5), '#ffd23e', { rx: PI / 2 }).geo(),
  juice: new Kit().add(G.cyl(.27, .22, .62, 18), '#ff9d1f', { c2: '#ff5a3c' }).add(G.cyl(.285, .23, .2, 18), '#fff', { y: -.06 }).add(G.cyl(.3, .3, .06, 18), '#fff', { y: .33 }).add(G.cyl(.03, .03, .5, 8), '#ff3d6e', { x: .08, y: .52, rz: -.2 }).add(G.cyl(.16, .16, .05, 16), '#ffe14d', { x: -.26, y: .36, rz: PI / 2 }).geo()
};
const kidCache = {};
class Kid {
  constructor(i) {
    const k = this.k = KIDS[i], g = kidCache[i] || (kidCache[i] = { head: headGeo(k), body: bodyGeo(k), ...limbGeos(k) });
    const mk = (geo, x, y, z, par) => { const m = new T.Mesh(geo, Mat.toy); m.position.set(x, y, z); m.castShadow = true; par.add(m); return m; };
    this.root = new T.Group(); this.body = new T.Group(); this.body.position.y = .56; this.root.add(this.body);
    this.torso = mk(g.body, 0, 0, 0, this.body); this.head = mk(g.head, 0, 1.08, 0, this.body);
    this.aL = mk(g.arm, .45, .56, 0, this.body); this.aR = mk(g.arm, -.45, .56, 0, this.body);
    this.lL = mk(g.leg, .19, .54, 0, this.root); this.lR = mk(g.leg, -.19, .54, 0, this.root);
    this.gun = new T.Mesh(wGeo.blaster, Mat.toy); this.gun.position.set(-.18, .36, .62); this.gun.visible = false; this.gun.castShadow = true; this.body.add(this.gun);
    this.t = Math.random() * 9; this.sp = 0; this.recoil = 0; this.pose = {}; this.squash = 0;
  }
  weapon(w) { this.gun.visible = !!w; if (w) this.gun.geometry = wGeo[w]; this.armed = !!w; }
  anim(dt, st, sp = 0) {
    this.t += dt; const t = this.t, S = Math.sin, k = Math.min(1, dt * 14); this.recoil = Math.max(0, this.recoil - dt * 7); this.squash *= Math.pow(.001, dt);
    let by = 0, bx = 0, bz = 0, hx = 0, hy = 0, aLx = 0, aLz = .18, aRx = 0, aRz = -.18, lLx = 0, lRx = 0, lz = .02, ry = 0;
    const aim = () => { aLx = -1.35; aRx = -1.4; aLz = -.62; aRz = .12; };
    if (st === 'run') { const f = t * (7 + sp * .75), a = Math.min(1, sp / 6); lLx = S(f) * 1.05 * a; lRx = -lLx; aLx = -lLx * .95; aRx = lLx * .95; by = Math.abs(S(f)) * .11 * a; bx = .14 * a; bz = S(f) * .05; hx = -.08; if (this.armed) { aim(); ry = S(f) * .06; } }
    else if (st === 'idle') { by = S(t * 2.6) * .025; hy = S(t * .9) * .22; aLz += S(t * 2.6) * .05; aRz -= S(t * 2.6) * .05; if (this.armed) aim(); }
    else if (st === 'air') { lLx = -.7; lRx = .4; aLz = 1.5; aRz = -1.5; if (this.armed) aim(); }
    else if (st === 'dive') { bx = 1.25; hx = -.85; aLz = 1.9 + S(t * 18) * .1; aRz = -1.9 - S(t * 17) * .1; lLx = .9 + S(t * 14) * .16; lRx = .9 - S(t * 14) * .16; lz = .3; by = .1; }
    else if (st === 'chute') { aLz = 2.75; aRz = -2.75; lLx = S(t * 2.4) * .35 - .2; lRx = -S(t * 2.4) * .35 - .2; bz = S(t * 1.8) * .08; hx = .2; }
    else if (st === 'sit') { lLx = lRx = -1.45; by = -.12; aLx = aRx = -.5; hy = S(t * 1.3) * .3; }
    else if (st === 'drive') { lLx = lRx = -1.45; by = -.12; aLx = -1.25 + S(t * 9) * .05; aRx = -1.25 - S(t * 9) * .05; aLz = -.25 + this.steer * .3; aRz = .25 + this.steer * .3; hy = this.steer * -.5; }
    else if (st === 'dance') { const f = t * 8; by = Math.abs(S(f)) * .22; aLz = 2.5 + S(f) * .5; aRz = -2.5 + S(f) * .5; lLx = Math.max(0, S(f)) * -.9; lRx = Math.max(0, -S(f)) * -.9; hy = S(f * .5) * .4; bz = S(f) * .1; }
    else if (st === 'wave') { by = S(t * 3) * .03; aRz = -2.6 + S(t * 9) * .3; aLz = .3; hy = S(t * 1.1) * .16; bz = -.04; }
    else if (st === 'jailed') { const f = t * 3; by = Math.abs(S(f)) * .04; aLx = aRx = -1.7 + S(f * 2) * .1; aLz = -.1; aRz = .1; hy = S(t * 1.4) * .4; bz = S(f) * .05; }
    if (this.armed && (st === 'run' || st === 'idle' || st === 'air')) bx -= this.recoil * .12;
    const L = (o, p, v) => { o[p] += (v - o[p]) * k; };
    L(this.body.position, 'y', .56 + by); L(this.body.rotation, 'x', bx); L(this.body.rotation, 'z', bz); L(this.body.rotation, 'y', ry); L(this.head.rotation, 'x', hx); L(this.head.rotation, 'y', hy);
    L(this.aL.rotation, 'x', aLx); L(this.aL.rotation, 'z', aLz); L(this.aR.rotation, 'x', aRx); L(this.aR.rotation, 'z', aRz);
    L(this.lL.rotation, 'x', lLx + bx * (st === 'dive' ? 0 : 0)); L(this.lR.rotation, 'x', lRx); L(this.lL.rotation, 'z', lz); L(this.lR.rotation, 'z', -lz);
    this.gun.position.z = .62 - this.recoil * .2; const q = this.squash; this.root.scale.set(1 + q * .3, 1 - q * .35, 1 + q * .3);
  }
}
function chuteGeo(cols) {
  const q = new Kit(); for (let i = 0; i < 10; i++) q.add(G.sph(2.1, 4, 7, i * PI / 5, PI / 5, 0, 1.2), cols[i % cols.length], { sy: .85 });
  for (let i = 0; i < 6; i++) { const a = i * PI / 3, R = 1.93, l = 2.75; q.add(G.cyl(.018, .018, l, 4), '#ffffff', { x: Math.cos(a) * R * .55, y: -.45, z: Math.sin(a) * R * .55, rz: -Math.cos(a) * .58, rx: Math.sin(a) * .58 }); } return q.geo();
}
/* الباص */
function busGeo(c, c2, fly) {
  const q = new Kit(), L = fly ? 9.4 : 6, W = 2.7;
  q.add(G.rb(W, 1.15, L, .38, 7), c, { y: 1.12 }); q.add(G.rb(W + .08, .26, L + .08, .13), '#ffffff', { y: 1.18 }); q.add(G.rb(W + .12, .24, L + .16, .12), c2, { y: .66 });
  q.add(G.rb(W - .5, .1, L - .7, .04), '#5a4a6e', { y: 1.66 });
  const f = L / 2;
  q.pair(G.sph(.25, 14, 10), '#fffbe0', { x: .86, y: 1.2, z: f - .02, sz: .5 }); q.pair(G.tor(.26, .05, 8, 18), '#ffffff', { x: .86, y: 1.2, z: f + .02 }); q.pair(G.sph(.11, 10, 8), '#2b1a14', { x: .82, y: 1.22, z: f + .11, sz: .5 });
  q.add(G.tor(.34, .055, 8, 16, PI), '#3a1f3f', { y: 1.14, z: f + .04, rz: PI }); q.pair(G.rb(.4, .2, .1, .05), '#ff3d4f', { x: .9, y: 1.2, z: -f });
  if (!fly) {
    q.pair(G.rb(.16, 1.5, .18, .06), c, { x: W / 2 - .12, y: 2.3, z: f - .28, rx: -.1 }); q.pair(G.rb(.16, 1.5, .18, .06), c, { x: W / 2 - .12, y: 2.3, z: -f + .22 }); q.pair(G.rb(.14, 1.5, .16, .05), c, { x: W / 2 - .12, y: 2.3, z: -.2 });
    q.add(G.rb(W + .06, .34, L - .1, .16), c, { y: 3.12, z: -.05 }); q.add(G.rb(W - .5, .16, L - 1, .07), '#ffffff', { y: 3.33, z: -.05 });
    q.add(G.rb(1.3, .32, .12, .06), '#ffffff', { y: 3.12, z: f - .06 });[-.4, 0, .4].forEach((x, i) => q.add(G.cyl(.09, .09, .06, 5), ['#ff5fa8', '#ffb01f', '#2fa8ff'][i], { x, y: 3.12, z: f + .02, rx: PI / 2 }));
    q.add(G.rb(W - .35, .34, .12, .06), c2, { y: 1.82, z: -f + .3 }); q.pair(G.sph(.12, 8, 6), '#ffffff', { x: W / 2 + .22, y: 2.05, z: f - .3, sy: 1.5, sz: .5 });
    for (const z of [-.7, -2]) q.pair(G.rb(.8, .46, .3, .12), '#ffd9ee', { x: .62, y: 1.88, z }); q.add(G.rb(.9, .46, .3, .12), '#ffd9ee', { y: 1.88, z: .75 });
  } else {
    for (let i = 0; i < 6; i++) q.pair(G.rb(.86, .7, .22, .1), i % 2 ? '#ffd9ee' : '#c9f1ff', { x: .62, y: 2, z: -4 + i * 1.32 });
    q.add(G.rb(W - .3, .7, .1, .05), '#bfefff', { y: 2, z: f - .4, rx: -.3 });
    q.pair(G.rb(4.2, .2, 1.9, .1), '#ffffff', { x: 3.1, y: 1.25, z: .3, rz: .1, ry: .12 }); q.pair(G.rb(1.2, .24, 1.7, .11), c2, { x: 4.7, y: 1.41, z: .12, rz: .1, ry: .12 });
    q.pair(G.cyl(.42, .5, 1.6, 16), '#ff4b6e', { x: 2.6, y: .92, z: .1, rx: PI / 2 }); q.pair(G.cone(.42, .55, 16), '#ffffff', { x: 2.6, y: .92, z: 1.1, rx: PI / 2 });
    q.add(G.rb(.2, 1.7, 1.2, .1), c2, { y: 2.3, z: -f + .4, rx: -.35 }); q.pair(G.rb(1.7, .16, .8, .08), '#ffffff', { x: .9, y: 1.7, z: -f + .1 });
  } return q.geo();
}
const wheelGeo = new Kit().add(G.cyl(.5, .5, .36, 20), '#2d2a3c', { rz: PI / 2 }).add(G.cyl(.29, .29, .4, 14), '#ffffff', { rz: PI / 2 }).add(G.rb(.42, .44, .1, .04), '#ff5fa8', {}).add(G.rb(.42, .1, .44, .04), '#ff5fa8', {}).geo();
const steerGeo = new Kit().add(G.tor(.27, .045, 8, 18), '#2d2a3c').add(G.box(.5, .05, .04), '#ffd23e').add(G.cyl(.04, .04, .6, 6), '#777', { z: .28, y: -.12, rx: 1.35 }).geo();
const propGeo = new Kit().add(G.rb(.24, 1.9, .06, .03), '#ffd23e').add(G.rb(1.9, .24, .06, .03), '#ffd23e').add(G.sph(.2, 12, 8), '#fff').geo();
class Bus {
  constructor(c, c2, fly) {
    this.root = new T.Group(); this.mesh = new T.Mesh(busGeo(c, c2, fly), Mat.toy); this.mesh.castShadow = true; this.root.add(this.mesh); this.wheels = []; this.props = []; const f = fly ? 3.4 : 1.95;
    for (const [x, z] of [[1.24, f], [-1.24, f], [1.24, -f], [-1.24, -f]]) { const g = new T.Group(), w = new T.Mesh(wheelGeo, Mat.toy); g.position.set(x, .5, z); g.add(w); this.root.add(g); this.wheels.push({ g, w, front: z > 0 }); }
    if (fly) for (const x of [2.6, -2.6]) { const p = new T.Mesh(propGeo, Mat.toy); p.position.set(x, .92, 1.42); this.root.add(p); this.props.push(p); }
    else { this.st = new T.Mesh(steerGeo, Mat.toy); this.st.position.set(0, 2.05, 1.95); this.st.rotation.x = -.3; this.root.add(this.st); }
  }
}
/* صندوق الهدايا وصندوق الحبس */
const crateGeo = c => new Kit().add(G.rb(1.5, 1.3, 1.5, .18), c, { y: .68 }).add(G.rb(1.62, .3, 1.62, .13), '#ffffff', { y: 1.28 }).add(G.rb(.34, 1.36, 1.56, .06), '#ffd23e', { y: .68 }).add(G.rb(1.56, 1.36, .34, .06), '#ffd23e', { y: .68 }).add(G.sph(.2, 10, 8), '#ffd23e', { x: .22, y: 1.52, sx: 1.3, sy: .8 }).add(G.sph(.2, 10, 8), '#ffd23e', { x: -.22, y: 1.52, sx: 1.3, sy: .8 }).geo();
const jailGeo = (() => {
  const q = new Kit(), w = 2.1, h = 2.75; q.add(G.rb(w + .2, .24, w + .2, .1), '#ff9d1f', { y: .1, c2: '#e07a10' }).add(G.rb(w + .2, .26, w + .2, .1), '#ff9d1f', { y: h });
  for (const x of [-1, 1]) for (const z of [-1, 1]) q.add(G.rb(.22, h, .22, .08), '#ffb84a', { x: x * w / 2, y: h / 2, z: z * w / 2 });
  for (let i = -2; i <= 2; i++) { const o = { x: i * .34, y: h / 2, z: w / 2 }; for (const s of [1, -1]) { q.add(G.cyl(.05, .05, h - .2, 8), '#ffe9b8', { ...o, z: s * w / 2 }); q.add(G.cyl(.05, .05, h - .2, 8), '#ffe9b8', { x: s * w / 2, y: h / 2, z: i * .34 }); } }
  q.add(G.rb(.5, .42, .16, .08), '#ff4b6e', { y: .55, z: w / 2 + .08 }).add(G.tor(.16, .045, 8, 14, PI), '#e4e8f6', { y: .74, z: w / 2 + .08 }).add(G.cyl(.06, .06, .05, 10), '#5a1230', { y: .57, z: w / 2 + .17, rx: PI / 2 }); return q.geo();
})();
