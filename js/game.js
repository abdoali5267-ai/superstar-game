/* سوبر ستار: منطق اللعبة */
const $ = id => document.getElementById(id), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const angD = (a, b) => { let d = (b - a) % (PI * 2); if (d > PI) d -= PI * 2; if (d < -PI) d += PI * 2; return d; };
const store = { get() { try { return JSON.parse(localStorage.getItem('ikhwat') || '{}'); } catch (e) { return {}; } }, set(o) { try { localStorage.setItem('ikhwat', JSON.stringify(o)); } catch (e) { } } };
const KID_PRICE=[0,0,0,0,35,45,55,65,75,85,95,110], MAP_PRICE={island:0,candy:60,snow:90};
const cfg = Object.assign({ kid: 0, map: 'island', wait: 10, count: 12, level: 'easy', autoAim: true, autoFire: false, fx: true, sens: 1, quality: 'auto', wins: 0, best: 0, coins: 20, uk: [0,1,2,3], um: ['island'] }, store.get());
if(!Array.isArray(cfg.uk)) cfg.uk=[0,1,2,3]; if(!Array.isArray(cfg.um)) cfg.um=['island']; if(!cfg.uk.includes(cfg.kid)) cfg.kid=0; if(!cfg.um.includes(cfg.map)) cfg.map='island';
const isKidOpen=i=>KID_PRICE[i]===0||cfg.uk.includes(i), isMapOpen=k=>MAP_PRICE[k]===0||cfg.um.includes(k);
if (!MAPS[cfg.map]) cfg.map = 'island'; if (!KIDS[cfg.kid]) cfg.kid = 0;
const save = () => store.set(cfg);
const LEVEL = { easy: { hit: .68, dmg: .32, err: .17, cd: 2.3, att: 1, grace: 14 }, normal: { hit: .6, dmg: .55, err: .11, cd: 1.6, att: 2, grace: 9 }, hard: { hit: .55, dmg: .9, err: .06, cd: 1.15, att: 3, grace: 5 } };
const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- المشهد ---------- */
const canvas = $('c'); let R3;
try { R3 = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('load').innerHTML = '<b>المتصفح ده مش بيدعم الرسوم ثلاثية الأبعاد</b><p>جرّب تفتح اللعبة من متصفح Chrome أو Edge حديث.</p>'; throw e; }
R3.outputEncoding = T.sRGBEncoding; R3.shadowMap.enabled = true; R3.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(58, 1, .1, 900); const hemi = new T.HemisphereLight(0xffffff, 0x88aa66, .72), sun = new T.DirectionalLight(0xffffff, .82);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 150 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05; scene.add(hemi, sun, sun.target);
const phone = matchMedia('(pointer:coarse)').matches; let PR = Math.min(devicePixelRatio || 1, phone ? 1.6 : 1.75), world, W = 1, HH = 1;
function applyQ() { const q = cfg.quality; PR = q === 'low' ? .9 : Math.min(devicePixelRatio || 1, q === 'high' ? 2 : phone ? 1.6 : 1.75); R3.shadowMap.enabled = q !== 'low'; sun.castShadow = q !== 'low'; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); resize(); }
function resize() { W = innerWidth || 1; HH = innerHeight || 1; R3.setPixelRatio(PR); R3.setSize(W, HH, false); cam.aspect = W / HH; cam.updateProjectionMatrix(); view(); }
function loadMap(k) { if (world && world.key === k) return; if (world) world.dispose(); world = new World(scene, k, cfg.quality === 'high' || (!phone && cfg.quality !== 'low'), cfg.quality === 'low' ? 1024 : 2048); const m = world.m; hemi.color = lin(m.hemi[0]); hemi.groundColor = lin(m.hemi[1]); hemi.intensity = k === 'island' ? .72 : .6; sun.intensity = k === 'snow' ? .7 : .8; sun.color = lin(m.sun); }

/* ---------- مؤثرات ---------- */
class Pool {
  constructor(geo, n, mat) { this.n = n; this.m = new T.InstancedMesh(geo, mat, n); this.m.frustumCulled = false; this.m.instanceMatrix.setUsage(T.DynamicDrawUsage); this.p = Array.from({ length: n }, () => ({ l: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0, g: 0, m: 1, r: 0, w: 0 })); this.i = 0; this.o = new T.Object3D(); this.o.scale.setScalar(0); this.o.updateMatrix(); for (let i = 0; i < n; i++) { this.m.setMatrixAt(i, this.o.matrix); this.m.setColorAt(i, new T.Color(1, 1, 1)); } scene.add(this.m); }
  add(x, y, z, vx, vy, vz, s, l, c, g = 9) { const i = this.i = (this.i + 1) % this.n; Object.assign(this.p[i], { x, y, z, vx, vy, vz, s, l, m: l, g, r: Math.random() * 6, w: rnd(-9, 9) }); this.m.setColorAt(i, typeof c === 'string' ? lin(c) : c); this.m.instanceColor.needsUpdate = true; }
  step(dt) { const o = this.o; this.p.forEach((p, i) => { if (p.l <= 0) { if (p.dead) return; p.dead = 1; o.scale.setScalar(0); } else { p.dead = 0; p.l -= dt; p.vy -= p.g * dt; p.vx *= 1 - dt * 1.4; p.vz *= 1 - dt * 1.4; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.w * dt; o.position.set(p.x, p.y, p.z); o.rotation.set(p.r, p.r * .7, 0); const k = p.l / p.m; o.scale.setScalar(Math.max(0, p.s * (k > .7 ? 1.7 - k : k / .7))); } o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); }); this.m.instanceMatrix.needsUpdate = true; }
}
const puff = new Pool(G.ico(1, 1), 420, new T.MeshLambertMaterial({ color: 0xffffff, emissive: 0x444444 })), conf = new Pool(G.box(1, .08, .6), 360, new T.MeshLambertMaterial({ color: 0xffffff, emissive: 0x333333 }));
const PARTY = ['#ff4b6e', '#ffd23e', '#2fc6ff', '#7ee36a', '#a55bff', '#ff9d1f'];
const splash = (p, c, n = 9, s = .2, sp = 5) => { for (let i = 0; i < n; i++) puff.add(p.x, p.y, p.z, rnd(-sp, sp), rnd(0, sp), rnd(-sp, sp), rnd(s * .5, s), rnd(.3, .6), Math.random() < .25 ? '#ffffff' : c); };
const party = (p, n = 40, sp = 8) => { for (let i = 0; i < n; i++) conf.add(p.x, p.y, p.z, rnd(-sp, sp), rnd(sp * .6, sp * 1.7), rnd(-sp, sp), rnd(.12, .24), rnd(1.2, 2.4), pick(PARTY), 8); };
const dust = (p, n = 4) => { for (let i = 0; i < n; i++) puff.add(p.x + rnd(-.3, .3), p.y + .1, p.z + rnd(-.3, .3), rnd(-1.4, 1.4), rnd(.4, 1.4), rnd(-1.4, 1.4), rnd(.12, .26), rnd(.3, .55), '#ffffff', 0); };
const balls = (() => { const m = new T.InstancedMesh(G.sph(1, 12, 9), new T.MeshLambertMaterial({ color: 0xffffff, emissive: 0x777777 }), 90); m.frustumCulled = false; for (let i = 0; i < 90; i++) m.setColorAt(i, new T.Color(1, 1, 1)); m.count = 0; scene.add(m); return m; })();
const beams = Array.from({ length: 12 }, () => { const g = G.cyl(1, 1, 1, 8); g.rotateX(PI / 2); g.translate(0, 0, .5); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0x7dfff2, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })); m.visible = false; m.l = 0; scene.add(m); return m; });
const wall = (() => { const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { t: { value: 0 }, r: { value: 100 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float t,r;varying vec2 u;void main(){float a=u.x*r*1.2,y=u.y*46.;float s=smoothstep(.35,.5,abs(fract((a+y)*.09-t*.12)-.5));float h=pow(1.-u.y,1.5);vec3 c=mix(vec3(.42,.2,1.),vec3(.1,.75,1.),s);float e=smoothstep(.05,0.,u.y);gl_FragColor=vec4(c+e*.5,h*(.26+s*.2)+e*.35);}' }); const g = new T.CylinderGeometry(1, 1, 46, 90, 1, true); g.translate(0, 20, 0); const w = new T.Mesh(g, m); w.visible = false; w.renderOrder = 4; scene.add(w); return w; })();
const mark = (() => { const g = new T.Group(), m = new T.MeshBasicMaterial({ color: lin('#ff3d5e'), transparent: true, opacity: .95, depthTest: false }); for (let i = 0; i < 4; i++) { const t = new T.Mesh(new T.TorusGeometry(1, .09, 6, 10, .9), m); t.rotation.z = i * PI / 2 + .33; g.add(t); } g.renderOrder = 9; g.children.forEach(c => c.renderOrder = 9); g.visible = false; scene.add(g); return g; })();
const arrow = (() => { const s = new T.Shape();[[0, .75], [.62, -.2], [.24, -.08], [.24, -.6], [-.24, -.6], [-.24, -.08], [-.62, -.2]].forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](...p)); const g = new T.ExtrudeGeometry(s, { depth: .14, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 2 }); g.rotateX(PI / 2); const m = new T.Mesh(g, new T.MeshLambertMaterial({ color: lin('#ffd23e'), emissive: lin('#c98a00') })); m.visible = false; scene.add(m); return m; })();
const bubbleG = G.sph(1.35, 20, 14), bubbleM = new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 n,v;void main(){float f=1.-abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(.45,.85,1.,pow(f,2.2)*.75+.05);}' });
const CR = { blaster: '#2f8bff', triple: '#a55bff', laser: '#12c8b6', shield: '#2fc6ff', juice: '#ff8a1f' }, crG = {}, chG = {}; for (const k in CR) { crG[k] = crateGeo(CR[k]); chG[k] = chuteGeo([CR[k], '#ffffff']); }
const kidChute = KIDS.map(k => null), chuteFor = i => kidChute[i] || (kidChute[i] = chuteGeo([KIDS[i].a === '#ffffff' ? KIDS[i].b : KIDS[i].a, '#ffffff', KIDS[i].hatc === '#ffffff' ? KIDS[i].b : KIDS[i].hatc, '#ffd23e']));
const beamG = G.cyl(.5, .75, 13, 14, true); beamG.translate(0, 6.5, 0); const beamM = {}; for (const k in CR) beamM[k] = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { c: { value: lin(CR[k]) } }, vertexShader: 'varying float h;void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;varying float h;void main(){gl_FragColor=vec4(c+.25,(1.-h)*.42);}' });

/* ---------- الحالة ---------- */
const S = { phase: 'menu', paused: false, t: 0, actors: [], crates: [], buses: [], shots: [], me: null, watch: null };
let camYaw = 0, camPitch = .3, camD = 8, lookIdle = 9, camK = 1, camPos = V(0, 20, 40), camLook = V(), shake = 0;
const inp = { x: 0, z: 0, fire: false, jump: false, keys: {} };
const add = (geo, mat, sh = true) => { const m = new T.Mesh(geo, mat); m.castShadow = sh; scene.add(m); return m; };
class Actor {
  constructor(i, me) { this.i = i; this.me = me; this.n = KIDS[i].n; this.kid = new Kid(i); scene.add(this.kid.root); this.p = V(); this.vx = this.vz = this.vy = 0; this.yaw = 0; this.hp = 100; this.sh = 0; this.guns = []; this.cur = 0; this.juice = 0; this.boost = 0; this.cd = 0; this.st = 'box'; this.ix = this.iz = 0; this.kills = 0; this.faceT = 0; this.ground = true; this.bub = new T.Mesh(bubbleG, bubbleM); this.bub.position.y = 1.05; this.bub.visible = false; this.kid.root.add(this.bub); this.ai = { think: rnd(0, .4), goal: null, tgt: null, side: 1, burst: rnd(1, 3), stuck: 0, dodge: 0, last: V() }; }
  get gun() { return this.guns[this.cur]; }
  alive() { return this.st !== 'jailed'; }
  setGun(i) { if (i < 0 || i >= this.guns.length) return; this.cur = i; this.kid.weapon(this.guns[i]); }
}
const living = () => S.actors.filter(a => a.alive()), vol = p => S.watch ? clamp(1.15 - Math.hypot(p.x - camPos.x, p.z - camPos.z) / 55, 0, 1) : 0;
function clearRound() {
  S.actors.forEach(a => { scene.remove(a.kid.root); a.chute && scene.remove(a.chute); a.jail && scene.remove(a.jail); }); S.crates.forEach(dropCrate); S.buses.forEach(b => scene.remove(b.o.root)); S.fly && scene.remove(S.fly.o.root); S.box && scene.remove(S.box); S.menuG && scene.remove(S.menuG);
  Object.assign(S, { actors: [], crates: [], buses: [], shots: [], fly: null, box: null, menuG: null, menuKid: null, zone: null, me: null, watch: null, tgt: null, over: 0, paid: 0, doubled: 0, revived: 0 }); wall.visible = mark.visible = arrow.visible = false; balls.count = 0; Sfx.engine(false); $('tags').innerHTML = ''; $('feed').innerHTML = '';
}
const dropCrate = c => { scene.remove(c.m, c.ch, c.it, c.b); c.gone = true; };

/* ---------- القائمة ---------- */
function menu() {
  clearRound(); S.phase = 'menu'; document.body.dataset.phase = 'menu'; loadMap(cfg.map); const g = S.menuG = new T.Group(); scene.add(g);
  const P = V(9, 0, 9.6); P.y = world.h(P.x, P.z); const pod = new T.Mesh(new Kit().add(G.cyl(1.7, 1.9, .5, 30), '#ffd23e', { y: .25 }).add(G.cyl(1.5, 1.5, .1, 30), '#ffffff', { y: .52 }).geo(), Mat.toy); pod.position.copy(P); pod.receiveShadow = true; pod.castShadow = true; g.add(pod); S.menuP = P;
  const others = KIDS.map((_, i) => i).filter(i => i !== cfg.kid).sort((a, b) => (a * 7 % 12) - (b * 7 % 12)).slice(0, 6); S.menuKids = others.map((i, j) => { const k = new Kid(i), s = j % 2 ? 1 : -1, r = 2.7 + (j >> 1) * 1.9, b = 1.8 + (j >> 1) * 1.7; k.root.position.set(P.x + Math.cos(PI / 4) * s * r - Math.sin(PI / 4) * b, 0, P.z - Math.sin(PI / 4) * s * r - Math.cos(PI / 4) * b); k.root.position.y = world.h(k.root.position.x, k.root.position.z); k.root.rotation.y = PI / 4 + s * -.15; g.add(k.root); return k; });
  const b = new Bus('#ffb01f', '#ff4b6e'); b.root.position.set(P.x - 11.5, world.h(0, 0), P.z + 3); b.root.rotation.y = 1.3; g.add(b.root); setMenuKid(); view(); ui();
}
function setMenuKid() { if (!S.menuG) return; if (S.menuKid) S.menuG.remove(S.menuKid.root); const k = S.menuKid = new Kid(cfg.kid); k.root.position.copy(S.menuP); k.root.position.y += .55; k.root.rotation.y = PI / 4; k.squash = .5; S.menuG.add(k.root); }
function view() { if (S.phase === 'menu') { const r = $('panel').getBoundingClientRect(); if (W > 720 && W > HH) cam.setViewOffset(W, HH, r.width / 2 * (r.left + r.width / 2 > W / 2 ? 1 : -1), 0, W, HH); else cam.setViewOffset(W, HH, 0, r.height / 2 - 26, W, HH); } else if (S.phase === 'end' && !$('res').hidden) (HH < 521 && W > HH ? cam.setViewOffset(W, HH, W * .22, 0, W, HH) : cam.setViewOffset(W, HH, 0, HH * .25, W, HH)); else cam.clearViewOffset(); }

/* ---------- بداية الجولة ---------- */
const BOXY = 96;
function start() {
  Sfx.init(); clearRound(); loadMap(cfg.map); S.phase = 'box'; document.body.dataset.phase = 'box'; S.t = 0; S.left = cfg.wait + .99; S.beep = 99; S.sup = 0;
  const ids = KIDS.map((_, i) => i).filter(i => i !== cfg.kid).sort(() => Math.random() - .5).slice(0, cfg.count - 1); S.actors = [new Actor(cfg.kid, true), ...ids.map(i => new Actor(i, false))]; S.me = S.watch = S.actors[0];
  S.actors.forEach((a, i) => { const q = i ? i / (cfg.count - 1) * PI * 2 : 0, r = i ? 4.1 : 0; a.p.set(Math.sin(q) * r, BOXY, Math.cos(q) * r); a.yaw = a.me ? PI : q + PI; }); camYaw = PI; camPitch = .34; lookIdle = 9;
  const q = new Kit(), s = 13, h = 6.4; q.add(G.rb(s + .8, .9, s + .8, .35), '#ff9d1f', { y: -.45, c2: '#e0610c' }).add(G.rb(s - .4, .1, s - .4, .04), '#ffe9b8', { y: 0 }); for (const x of [-1, 1]) for (const z of [-1, 1]) q.add(G.rb(.6, h, .6, .2), '#ff4b6e', { x: x * s / 2, y: h / 2, z: z * s / 2 }).add(G.sph(.55, 14, 10), '#ffd23e', { x: x * s / 2, y: h + .35, z: z * s / 2 });
  for (const z of [-1, 1]) q.add(G.rb(s, .5, .5, .18), '#ffb84a', { y: h, z: z * s / 2 }).add(G.rb(.5, .5, s, .18), '#ffb84a', { y: h, x: z * s / 2 }).add(G.rb(s, .4, .4, .15), '#ffb84a', { y: .3, z: z * s / 2 }).add(G.rb(.4, .4, s, .15), '#ffb84a', { y: .3, x: z * s / 2 });
  q.add(G.cyl(2, 2, .05, 30), '#ffffff', { y: .07 }).add(G.cyl(1.7, 1.7, .06, 30), '#2fc6ff', { y: .08 }).add(G.cyl(1.1, 1.1, .07, 5), '#ffd23e', { y: .09 });
  S.box = new T.Group(); const f = new T.Mesh(q.geo(), Mat.toy); f.receiveShadow = f.castShadow = true; S.box.add(f); const gm = new T.MeshBasicMaterial({ color: lin('#bff0ff'), transparent: true, opacity: .16, depthWrite: false, side: T.DoubleSide }); for (const [x, z, r] of [[0, s / 2, 0], [0, -s / 2, 0], [s / 2, 0, PI / 2], [-s / 2, 0, PI / 2]]) { const g = new T.Mesh(new T.PlaneGeometry(s, h), gm); g.position.set(x, h / 2, z); g.rotation.y = r; S.box.add(g); } S.box.position.y = BOXY; scene.add(S.box);
  /* باصات على الطريق */
  const L = world.ring, cols = [['#ffb01f', '#ff4b6e'], ['#2fa8ff', '#ffd23e'], ['#ff6fae', '#8d6bff'], ['#4fce6a', '#ff9d1f'], ['#a06bff', '#2fe0c8']]; for (let i = 0; i < 5; i++) { const k = (i * 30 + 8) % L.length, p = L[k], n = L[(k + 1) % L.length], o = new Bus(...cols[i]); scene.add(o.root); const y = Math.atan2(n[0] - p[0], n[1] - p[1]); S.buses.push({ o, p: V(p[0] + Math.cos(y) * 1.6, 0, p[1] - Math.sin(y) * 1.6), yaw: y, sp: 0, spin: 0, driver: null, pitch: 0, steer: 0, hop: 0 }); }
  view(); ui(); clearIn();
}
const clearIn = () => { inp.x = inp.z = 0; inp.fire = inp.jump = false; inp.keys = {}; joyEnd(); };
function flash(fn) { const f = $('flash'); f.classList.add('on'); setTimeout(() => { fn(); f.classList.remove('on'); }, reduce ? 0 : 260); }
function startBus() {
  if (S.phase !== 'box') return; S.phase = 'bus'; document.body.dataset.phase = 'bus'; Sfx.play('go'); scene.remove(S.box); S.box = null; const a = Math.random() * PI * 2, o = new Bus('#8d5bff', '#ffd23e', true); o.root.scale.setScalar(1.25); scene.add(o.root); const off = rnd(-22, 22);
  S.fly = { o, a, d: -152, x: Math.cos(a) * off, z: -Math.sin(a) * off, y: 62 }; S.actors.forEach((k, i) => { k.st = 'bus'; k.seat = i === 0 ? 11 : i - 1; k.exit = rnd(-72, 78); k.kid.weapon(null); }); camYaw = a + .5; camPitch = .36;
  for (let i = 0; i < 15; i++) crate(null, rnd(38, 62)); toast('اختار مكانك واضغط «اقفز»', 4); ui();
}
/* ---------- صناديق السماء ---------- */
const LOOT = ['blaster', 'blaster', 'triple', 'triple', 'laser', 'shield', 'juice'];
function spot(cx = 0, cz = 0, r = 92) { for (let i = 0; i < 60; i++) { const a = Math.random() * PI * 2, d = Math.sqrt(Math.random()) * r, x = cx + Math.sin(a) * d, z = cz + Math.cos(a) * d; if (Math.hypot(x, z) < world.edgeR(x, z) - 16 && world.slope(x, z) < .5 && !world.cols.some(c => Math.hypot(c.x - x, c.z - z) < (c.r || Math.hypot(c.hw, c.hd)) + 1.5)) return [x, z]; } return [cx, cz + 17]; }
function crate(k, y = 44, at) {
  k = k || pick(LOOT); const z = S.zone, [x, zz] = at || spot(z ? z.nx : 0, z ? z.nz : 0, z ? Math.max(8, z.nr) : 92), c = { k, x, z: zz, y, gy: 0, land: false, t: Math.random() * 6, sq: 0, m: add(crG[k], Mat.toy), ch: add(chG[k], Mat.cloth), it: add(itemGeo[k], Mat.toy, false), b: add(beamG, beamM[k], false) }; c.gy = world.groundAt(x, zz, 90); if (c.gy > world.h(x, zz) + 5) c.gy = world.h(x, zz); c.ch.scale.setScalar(.95); c.it.scale.setScalar(1.25); c.it.visible = c.b.visible = false; S.crates.push(c); return c;
}
function crates(dt) {
  for (const c of S.crates) {
    c.t += dt; if (!c.land) { c.y -= dt * 5.2; if (c.y <= c.gy) { c.y = c.gy; c.land = true; c.sq = 1; scene.remove(c.ch); c.it.visible = c.b.visible = true; dust({ x: c.x, y: c.y, z: c.z }, 9); Sfx.play('land', vol(c)); } c.m.rotation.z = Math.sin(c.t * 1.6) * .09; c.ch.position.set(c.x, c.y + 3.6, c.z); c.ch.rotation.z = c.m.rotation.z * .5; } else { c.m.rotation.z = 0; }
    c.sq *= Math.pow(.004, dt); c.m.scale.set(1 + c.sq * .3 * Math.cos(c.t * 16), 1 - c.sq * .35 * Math.cos(c.t * 16), 1 + c.sq * .3 * Math.cos(c.t * 16)); c.m.position.set(c.x, c.y, c.z); c.it.position.set(c.x, c.y + 2.55 + Math.sin(c.t * 2.4) * .16, c.z); c.it.rotation.y = c.t * 1.7; c.b.position.set(c.x, c.y + .2, c.z);
    if (c.y < c.gy + 2) for (const a of S.actors) { if (c.gone) break; const inBus = a.st === 'drive'; if (a.st !== 'ground' && !inBus) continue; if (Math.hypot(a.p.x - c.x, a.p.z - c.z) < (inBus ? 3.4 : 2) && Math.abs(a.p.y - c.y) < 3) open(c, a); }
  } S.crates = S.crates.filter(c => !c.gone);
}
function open(c, a) {
  const k = c.k, p = { x: c.x, y: c.y + 1, z: c.z }; dropCrate(c); party(p, a.me ? 34 : 14, 5); splash(p, CR[k], 8, .3, 4); let msg = '';
  if (WEAPONS[k]) { if (!a.guns.includes(k)) { a.guns.push(k); const best = ['blaster', 'triple', 'laser']; if (a.me || best.indexOf(k) > best.indexOf(a.gun)) a.setGun(a.guns.length - 1); else if (a.guns.length === 1) a.setGun(0); msg = 'معاك ' + WEAPONS[k].n; } else { a.sh = Math.min(100, a.sh + 25); msg = 'عندك المسدس ده! خد درع زيادة'; } }
  if (k === 'shield') { a.sh = Math.min(100, a.sh + 50); msg = 'درع حماية!'; } if (k === 'juice') { a.juice++; msg = 'عصير طاقة! اشربه لما تتعب'; }
  if (a.me) { Sfx.play(k === 'shield' ? 'shield' : 'pick'); toast(msg, 2.2); hud(); } else Sfx.play('pick', vol(p) * .4);
}
function drink(a) { if (a.juice < 1 || !a.alive() || a.st === 'box' || a.st === 'bus') return; a.juice--; a.hp = Math.min(100, a.hp + 50); a.boost = 6; splash({ x: a.p.x, y: a.p.y + 1.4, z: a.p.z }, '#ff9d1f', 14, .2, 4); if (a.me) { Sfx.play('drink'); toast('طاقة وسرعة!', 1.6); hud(); } }
/* ---------- اللعب ---------- */
function fire(a, at) {
  const w = WEAPONS[a.gun]; if (!w || a.cd > 0 || a.st !== 'ground') return; a.cd = w.cd; a.kid.recoil = 1; const o = V(a.p.x, a.p.y + .95, a.p.z), d = at.clone().sub(o); a.yaw = Math.atan2(d.x, d.z); a.faceT = .5; d.normalize(); o.addScaledVector(d, .95).add(V(-Math.cos(a.yaw) * .18, 0, Math.sin(a.yaw) * .18)); Sfx.play(a.gun, a.me ? 1 : vol(a.p) * .55);
  if (a.gun === 'laser') {
    const e = o.clone().addScaledVector(d, w.range); let t = world.ray(o, e), hit = null; for (const b of S.actors) { if (b === a || !hittable(b)) continue; const q = V(b.p.x, b.p.y + 1, b.p.z).sub(o), k = q.dot(d); if (k < 0 || k > t * w.range) continue; if (q.addScaledVector(d, -k).length() < (a.me ? 1.05 : .8)) { t = k / w.range; hit = b; } }
    const m = beams.reduce((x, y) => x.l < y.l ? x : y); m.position.copy(o); m.lookAt(e); m.scale.set(.09, .09, Math.max(.5, t * w.range)); m.l = 1; m.visible = true; m.material.color.copy(lin(a.me ? '#4dffe9' : '#ff8ad0')); const h = o.clone().addScaledVector(d, t * w.range); splash(h, '#5dfff0', 6, .16, 4); if (hit) hurt(hit, w.dmg, a);
  } else for (let i = 0; i < (a.gun === 'triple' ? 3 : 1); i++) { const v = d.clone(); if (a.gun === 'triple') v.applyAxisAngle(V(0, 1, 0), (i - 1) * .075); S.shots.push({ p: o.clone(), v: v.multiplyScalar(w.sp), l: w.range / w.sp, a, d: w.dmg, c: a.gun === 'triple' ? PARTY[(i * 2 + 4) % 6] : a.me ? '#ffb01f' : pick(['#ff5fa8', '#2fc6ff', '#7ee36a']), tgt: a.me && cfg.autoAim ? S.tgt : null, r: a.gun === 'triple' ? .2 : .26 }); }
  splash(o, '#ffffff', 3, .13, 2);
}
const hittable = b => b.st === 'ground' || b.st === 'drive';
function shots(dt) {
  const o = new T.Object3D(); let n = 0; for (const s of S.shots) {
    s.l -= dt; if (s.tgt && hittable(s.tgt)) { const q = V(s.tgt.p.x, s.tgt.p.y + 1, s.tgt.p.z).sub(s.p), sp = s.v.length(); if (q.dot(s.v) > 0) s.v.lerp(q.normalize().multiplyScalar(sp), Math.min(1, dt * 7)).setLength(sp); }
    const e = s.p.clone().addScaledVector(s.v, dt); let t = world.ray(s.p, e), hit = null; for (const b of S.actors) { if (b === s.a || !hittable(b)) continue; const m = V(b.p.x, b.p.y + 1, b.p.z), ab = e.clone().sub(s.p), k = clamp(m.clone().sub(s.p).dot(ab) / ab.lengthSq(), 0, 1); if (k <= t && m.distanceTo(s.p.clone().addScaledVector(ab, k)) < (s.a.me ? 1.1 : b.st === 'drive' ? 1.6 : .85)) { hit = b; t = k; } }
    if (hit || t < 1) { const h = s.p.clone().lerp(e, t); splash(h, s.c, 10, .24, 5); if (hit) hurt(hit, s.d, s.a); s.l = -1; } s.p.copy(e); if (s.l > 0 && n < 90) { o.position.copy(s.p); o.lookAt(e.add(s.v)); o.scale.set(s.r, s.r, s.r * 1.7); o.updateMatrix(); balls.setMatrixAt(n, o.matrix); balls.setColorAt(n++, lin(s.c)); }
  } S.shots = S.shots.filter(s => s.l > 0); balls.count = n; balls.instanceMatrix.needsUpdate = true; balls.instanceColor.needsUpdate = true; beams.forEach(b => { if (b.visible) { b.l -= dt * 8; b.material.opacity = Math.max(0, b.l); if (b.l <= 0) b.visible = false; } });
}
function hurt(b, d, by) {
  if (!b.alive() || S.phase !== 'play') return; if (by) d *= b.me ? LEVEL[cfg.level].dmg : by.me ? LEVEL[cfg.level].hit : .34; if (b.st === 'drive') d *= .5; const s = Math.min(b.sh, d); b.sh -= s; b.hp -= d - s; b.kid.squash = Math.max(b.kid.squash, .35);
  if (by && by.me) { num(b, Math.round(d)); Sfx.play('hit', 1); } else if (b.me && by) { Sfx.play('ouch'); $('hurt').classList.add('on'); clearTimeout(S.ht); S.ht = setTimeout(() => $('hurt').classList.remove('on'), 180); shake = .25; } if (by && !b.me) b.ai.foe = by; if (b.hp <= 0) jail(b, by);
}
function jail(b, by) {
  const rank = living().length; b.hp = 0; b.rank = rank; if (b.st === 'drive') leave(b, true); b.st = 'jailed'; b.sh = 0; b.kid.weapon(null); b.bub.visible = false; b.jt = 0; b.jail = add(jailGeo, Mat.toy); b.jail.position.set(b.p.x, b.p.y + 9, b.p.z); b.yaw = Math.atan2(camPos.x - b.p.x, camPos.z - b.p.z); const p = { x: b.p.x, y: b.p.y + 1, z: b.p.z }; splash(p, '#ffffff', 16, .5, 5); Sfx.play('box', b.me || (by && by.me) ? 1 : vol(b.p));
  if (by) { by.kills++; if (by.me) toast('برافو! حبست ' + b.n + ' في الصندوق', 2); } feed(by ? `<b>${by.n}</b> حبس <b>${b.n}</b>` : `<b>${b.n}</b> اتحبس برّه الدايرة`); const L = living();
  if (b.me) { S.over = 1; S.rank = rank; Sfx.play('lose'); if (!cfg.best || rank < cfg.best) cfg.best = rank; save(); clearIn(); mark.visible = arrow.visible = false; S.tgt = null; if (L.length > 1) setTimeout(() => S.me === b && result(false), 2300); }
  if (S.watch === b && !b.me) S.watch = by && by.alive() ? by : L[0]; if (L.length === 1) finish(L[0]); hud();
}
function finish(w) { S.phase = 'end'; document.body.dataset.phase = 'end'; S.win = w; w.rank = 1; if (w.st === 'drive') leave(w, true); if (w.st !== 'ground') { w.chute && (w.chute.visible = false); w.p.y = world.h(w.p.x, w.p.z); w.st = 'ground'; } w.kid.weapon(null); S.watch = w; S.et = 0; S.shots = []; wall.visible = mark.visible = arrow.visible = false; clearIn(); if (w.me) { cfg.wins++; cfg.best = 1; save(); Sfx.play('win'); } setTimeout(() => S.win === w && result(w.me), w.me ? 2600 : S.me.alive() ? 1500 : 2500); ui(); }
/* الباصات */
const nearBus = a => { let r = null, m = 5; for (const b of S.buses) { if (b.driver) continue; const d = Math.hypot(b.p.x - a.p.x, b.p.z - a.p.z); if (d < m) { m = d; r = b; } } return r; };
function ride(a) { const b = nearBus(a); if (!b || a.st !== 'ground') return; b.driver = a; a.bus = b; a.st = 'drive'; a.kid.weapon(null); b.hop = 1; Sfx.play('horn'); if (a.me) { camYaw = b.yaw; camPitch = .3; toast('انطلق! حرّك العصا للسواقة', 2.4); S.rode = 1; ui(); } }
function leave(a, q) { const b = a.bus; if (!b) return; b.driver = null; a.bus = null; a.st = 'ground'; for (const s of [1, -1]) { const x = b.p.x + Math.cos(b.yaw) * 2.6 * s, z = b.p.z - Math.sin(b.yaw) * 2.6 * s; a.p.set(x, world.h(x, z), z); if (!world.push({ x, z }, .5, a.p.y) && world.safe(x, z)) break; } a.vx = a.vz = a.vy = 0; if (a.gun) a.kid.weapon(a.gun); if (a.me) { Sfx.engine(false); if (!q) ui(); } }
function buses(dt) {
  for (const b of S.buses) {
    const a = b.driver; let th = 0, st = 0; if (a) { if (a.me) { th = inp.z < -.35 ? inp.z : Math.max(inp.z, Math.abs(inp.x) * .55); st = inp.x; } a.p.set(b.p.x, b.p.y, b.p.z); }
    b.steer += (st - b.steer) * Math.min(1, dt * 7); const max = 21; b.sp += th * (th * b.sp < 0 ? 34 : 15) * dt; b.sp -= b.sp * dt * (a ? th ? .25 : 1.1 : 3); b.sp = clamp(b.sp, -8, max); if (Math.abs(b.sp) < .05) b.sp = 0; b.yaw -= b.steer * dt * 1.75 * clamp(b.sp / 7, -1, 1);
    if (b.sp) { const f = [Math.sin(b.yaw), Math.cos(b.yaw)], ox = b.p.x, oz = b.p.z; b.p.x += f[0] * b.sp * dt; b.p.z += f[1] * b.sp * dt; let bump = false; for (const s of [1.75, -1.75]) { const q = { x: b.p.x + f[0] * s, z: b.p.z + f[1] * s }, w = { ...q }; if (world.push(q, 1.4, b.p.y)) { b.p.x += q.x - w.x; b.p.z += q.z - w.z; bump = true; } if (!world.safe(w.x, w.z)) { b.p.x = ox; b.p.z = oz; b.sp *= -.4; } } for (const c of S.buses) if (c !== b) { const dx = b.p.x - c.p.x, dz = b.p.z - c.p.z, d = Math.hypot(dx, dz); if (d < 4) { b.p.x += dx / d * (4 - d); b.p.z += dz / d * (4 - d); c.p.x -= dx / d * .3; c.p.z -= dz / d * .3; bump = true; } } if (bump) { if (Math.abs(b.sp) > 9 && a && a.me) { Sfx.play('boing'); shake = .3; b.hop = .7; } b.sp *= Math.pow(.02, dt); }
      if (a && Math.abs(b.sp) > 6 && Math.random() < dt * 22) puff.add(b.p.x - f[0] * 3 + rnd(-1, 1), b.p.y + .3, b.p.z - f[1] * 3 + rnd(-1, 1), 0, 1.2, 0, rnd(.2, .42), .6, '#ffffff', 0);
      for (const k of S.actors) if (k.st === 'ground') { const dx = k.p.x - b.p.x, dz = k.p.z - b.p.z; if (Math.hypot(dx, dz) < 2.9 && Math.abs(b.sp) > 5) { k.vx = f[0] * b.sp * .9 + dx * 3; k.vz = f[1] * b.sp * .9 + dz * 3; k.vy = 9; k.ground = false; k.kid.squash = .6; k.kb = .6; Sfx.play('boing', vol(k.p)); } } }
    const f = [Math.sin(b.yaw), Math.cos(b.yaw)], h1 = world.h(b.p.x + f[0] * 2, b.p.z + f[1] * 2), h2 = world.h(b.p.x - f[0] * 2, b.p.z - f[1] * 2); b.p.y = (h1 + h2) / 2; b.pitch += (Math.atan2(h2 - h1, 4) - b.pitch) * Math.min(1, dt * 10); b.hop *= Math.pow(.02, dt); b.t = (b.t || 0) + dt; b.spin += b.sp * dt * 2; const r = b.o.root; r.position.copy(b.p); r.position.y += Math.abs(Math.sin(b.t * 9)) * b.hop * .5 + (a ? Math.sin(b.t * 30) * .012 : 0); r.rotation.set(b.pitch, b.yaw, b.steer * b.sp * .004, 'YXZ'); r.scale.set(1 + b.hop * .06, 1 - b.hop * .1, 1); b.o.wheels.forEach(w => { w.w.rotation.x = b.spin; if (w.front) w.g.rotation.y = -b.steer * .45; }); b.o.st.rotation.z = b.steer * 1.4; if (a) { a.yaw = b.yaw; a.kid.steer = b.steer; if (a.me) Sfx.engine(true, Math.abs(b.sp)); }
  }
}
function flyBus(dt) {
  const f = S.fly; if (!f) return; f.d += dt * 17; const dx = Math.sin(f.a), dz = Math.cos(f.a); f.p = V(f.x + dx * f.d, f.y + Math.sin(S.t * 1.6) * .5, f.z + dz * f.d); f.o.root.position.copy(f.p); f.o.root.rotation.set(Math.sin(S.t * 1.2) * .025, f.a, Math.sin(S.t * 1.4) * .04, 'YXZ'); f.o.props.forEach(p => p.rotation.z += dt * 26);
  if (Math.random() < dt * 40) for (const s of [3.2, -3.2]) puff.add(f.p.x + Math.cos(f.a) * s - dx * 2, f.p.y + 1, f.p.z - Math.sin(f.a) * s - dz * 2, -dx * 6, 0, -dz * 6, rnd(.3, .6), .9, pick(PARTY), 0);
  for (const a of S.actors) if (a.st === 'bus') { const r = Math.floor(a.seat / 2), sx = (a.seat % 2 ? -.62 : .62) * 1.25, sz = (-3.62 + r * 1.32) * 1.25; a.p.set(f.p.x + Math.cos(f.a) * sx + dx * sz, f.p.y + 1.72, f.p.z - Math.sin(f.a) * sx + dz * sz); a.yaw = f.a; if ((!a.me && f.d > a.exit) || f.d > 84) hop(a); }
  if (S.phase === 'bus' && f.d > -100 && !S.can) { S.can = 1; ui(); } if (f.d > 175) { scene.remove(f.o.root); S.fly = null; }
}
function hop(a) { if (a.st !== 'bus' || S.fly.d < -100) return; a.st = 'dive'; a.vy = 3; a.vx = Math.sin(S.fly.a) * 9; a.vz = Math.cos(S.fly.a) * 9; a.p.y += 1; if (!a.me) { const [x, z] = spot(a.p.x, a.p.z, 42); a.ai.goal = { x, z }; } else { S.phase = 'play'; document.body.dataset.phase = 'play'; S.pt = 0; camPitch = .55; Sfx.play('chute'); toast('وجّه نفسك بالعصا، والمظلة هتفتح لوحدها', 3.4); startZone(); ui(); } }
/* الدايرة الآمنة */
const ZR = [128, 74, 46, 27, 14, 6, 0], ZW = [26, 16, 13, 11, 9, 14], ZS = [20, 17, 15, 12, 11, 16];
function startZone() { S.zone = { x: 0, z: 0, r: ZR[0], k: 0, t: ZW[0], mode: 'wait' }; nextZ(); wall.visible = true; }
function nextZ() { const z = S.zone; z.nr = ZR[z.k + 1]; for (let i = 0; i < 40; i++) { const a = Math.random() * PI * 2, d = Math.random() * Math.max(0, Math.min(z.r, 100) - z.nr) * .8; z.nx = z.x + Math.sin(a) * d; z.nz = z.z + Math.cos(a) * d; if (world.h(z.nx, z.nz) > .8 && Math.hypot(z.nx, z.nz) < 72 && Math.hypot(z.nx, z.nz) > (z.nr < 20 ? 14 : 0)) break; } z.ox = z.x; z.oz = z.z; z.or = z.r; }
function zone(dt) {
  const z = S.zone; if (!z) return; z.t -= dt; if (z.mode === 'shrink') { const k = clamp(1 - z.t / ZS[z.k], 0, 1); z.r = lerp(z.or, z.nr, k); z.x = lerp(z.ox, z.nx, k); z.z = lerp(z.oz, z.nz, k); } if (z.t <= 0) { if (z.mode === 'wait') { z.mode = 'shrink'; z.t = ZS[z.k]; Sfx.play('warn'); toast('الدايرة بتصغر! روح للدايرة البيضا', 2.6); } else if (z.k < 5) { z.k++; z.mode = 'wait'; z.t = ZW[z.k]; nextZ(); } else { z.t = 1e9; z.mode = 'done'; } }
  wall.position.set(z.x, 0, z.z); wall.scale.set(Math.max(z.r, .01), 1, Math.max(z.r, .01)); wall.material.uniforms.t.value = S.t; wall.material.uniforms.r.value = z.r; let mine = false; for (const a of S.actors) if (hittable(a) && Math.hypot(a.p.x - z.x, a.p.z - z.z) > z.r) { hurt(a, (z.k < 2 ? 2.2 : z.k < 4 ? 4 : 7) * dt); if (a.me) mine = true; } $('out').classList.toggle('on', mine);
  S.sup -= dt; if (S.sup <= 0) { S.sup = 13; if (S.crates.length < 16 && z.r > 9) { crate(); crate(); if (Math.random() < .5) crate(pick(['shield', 'juice'])); } }
}
/* اللي قريب قوي من الكاميرا بيختفي عشان ما يسدّش الرؤية */
function clearView() { const near = (p, r) => Math.hypot(p.x - camPos.x, p.y + 1.3 - camPos.y, p.z - camPos.z) > r; for (const a of S.actors) if (a.jail) a.jail.visible = a.kid.root.visible = near(a.p, 5.5) || S.watch === a; for (const c of S.crates) { const v = near(c, 4.6); c.m.visible = v; c.it.visible = v && c.land; c.b.visible = c.land && near(c, 9); } for (const b of S.buses) b.o.root.visible = !!b.driver || near(b.p, 5); }
/* حركة الشخصيات */
function move(a, dt) {
  const k = a.kid; a.cd -= dt; a.faceT -= dt; a.boost -= dt; a.kb = Math.max(0, (a.kb || 0) - dt); let anim = 'idle', sp = 0;
  if (a.st === 'jailed') { a.jt += dt; const g = world.groundAt(a.p.x, a.p.z, a.p.y); a.p.y = Math.max(g, a.p.y - dt * 14); const u = clamp(a.jt / .5, 0, 1); a.jail.position.set(a.p.x, a.p.y + (1 - u * u) * 9, a.p.z); const w = a.jt > .5 ? Math.exp(-(a.jt - .5) * 4) : 0; if (a.jt > .5 && !a.jd) { a.jd = 1; dust(a.p, 12); party({ x: a.p.x, y: a.p.y + 3, z: a.p.z }, 18, 5); } a.jail.scale.set(1 + w * .25 * Math.cos(a.jt * 22), 1 - w * .3 * Math.cos(a.jt * 22), 1 + w * .25 * Math.cos(a.jt * 22)); a.jail.rotation.y = a.yaw; a.jail.rotation.z = Math.sin(a.jt * 3) * .025; k.anim(dt, 'jailed'); }
  else if (a.st === 'box') { const v = 5.5; a.vx = a.ix * v; a.vz = a.iz * v; a.p.x = clamp(a.p.x + a.vx * dt, -5.7, 5.7); a.p.z = clamp(a.p.z + a.vz * dt, -5.7, 5.7); a.vy -= 24 * dt; a.p.y += a.vy * dt; if (a.p.y <= BOXY + .06) { a.p.y = BOXY + .06; a.vy = 0; a.ground = true; } sp = Math.hypot(a.vx, a.vz); anim = !a.ground ? 'air' : sp > .4 ? 'run' : 'idle'; if (sp > .4) turn(a, Math.atan2(a.vx, a.vz), dt * 12); }
  else if (a.st === 'bus') anim = 'sit'; else if (a.st === 'drive') { const b = a.bus, f = 1.12; a.p.copy(b.p); k.root.position.set(b.p.x + Math.sin(b.yaw) * f, b.o.root.position.y + 1.42, b.p.z + Math.cos(b.yaw) * f); k.root.rotation.set(b.pitch, b.yaw, 0, 'YXZ'); k.anim(dt, 'drive'); a.bub.visible = a.sh > 0; return; }
  else if (a.st === 'dive' || a.st === 'chute') {
    const g = world.groundAt(a.p.x, a.p.z, a.p.y), al = a.p.y - g, ch = a.st === 'chute'; if (!ch && (al < 30 || a.wantC)) { a.st = 'chute'; a.wantC = 0; a.chute = add(chuteFor(a.i), Mat.cloth); a.cs = 0; if (a.me) Sfx.play('chute'); }
    const v = ch ? 10 : 13; let tx = a.ix * v, tz = a.iz * v; const safe = world.safe(a.p.x, a.p.z); if (!safe || Math.hypot(a.p.x, a.p.z) > world.edgeR(a.p.x, a.p.z) - 9) { const d = Math.hypot(a.p.x, a.p.z); tx = -a.p.x / d * 14; tz = -a.p.z / d * 14; } a.vx += (tx - a.vx) * Math.min(1, dt * 2.6); a.vz += (tz - a.vz) * Math.min(1, dt * 2.6); a.vy += ((ch ? -6.6 : -17) - a.vy) * Math.min(1, dt * (ch ? 3.5 : 1.6)); a.p.x += a.vx * dt; a.p.z += a.vz * dt; a.p.y += a.vy * dt; if (!safe) a.p.y = Math.max(a.p.y, 5); world.push(a.p, .45, a.p.y, .3); sp = Math.hypot(a.vx, a.vz); if (sp > 1) turn(a, Math.atan2(a.vx, a.vz), dt * 4); anim = ch ? 'chute' : 'dive';
    if (a.chute) { a.cs = Math.min(1, a.cs + dt * 3); const s = a.cs * (2 - a.cs); a.chute.position.set(a.p.x, a.p.y + 4.1, a.p.z); a.chute.scale.set(s, Math.max(.1, s), s); a.chute.rotation.set(a.vz * .018, a.yaw, -a.vx * .018); }
    const g2 = world.groundAt(a.p.x, a.p.z, a.p.y + .5); if (a.p.y <= g2 && safe) { a.p.y = g2; a.st = 'ground'; a.ground = true; a.vy = 0; k.squash = 1; dust(a.p, 10); if (a.chute) { scene.remove(a.chute); a.chute = null; } a.landT = S.t; if (a.me) landed(a); }
  } else {
    const v = (a.boost > 0 ? 11 : a.me ? 8 : 6.9) * (a.ai.slow || 1), q = a.kb > 0 ? 1.2 : a.ground ? 11 : 4; a.vx += (a.ix * v - a.vx) * Math.min(1, dt * q); a.vz += (a.iz * v - a.vz) * Math.min(1, dt * q); const ox = a.p.x, oz = a.p.z; a.p.x += a.vx * dt; a.p.z += a.vz * dt; world.push(a.p, .45, a.p.y);
    for (const b of S.buses) if (b.driver !== a) for (const s of [1.7, -1.7]) { const bx = b.p.x + Math.sin(b.yaw) * s, bz = b.p.z + Math.cos(b.yaw) * s, dx = a.p.x - bx, dz = a.p.z - bz, d = Math.hypot(dx, dz); if (d < 1.95 && a.p.y < b.p.y + 3) { a.p.x = bx + dx / (d || 1) * 1.95; a.p.z = bz + dz / (d || 1) * 1.95; } }
    if (!world.safe(a.p.x, a.p.z)) { if (world.safe(ox, a.p.z)) a.p.x = ox; else if (world.safe(a.p.x, oz)) a.p.z = oz; else { a.p.x = ox; a.p.z = oz; if (!world.safe(ox, oz)) { a.p.x *= 1 - dt * .2; a.p.z *= 1 - dt * .2; } } }
    a.vy -= 26 * dt; a.p.y += a.vy * dt; const g = world.groundAt(a.p.x, a.p.z, a.p.y + .3); if (a.p.y <= g || (a.ground && a.vy <= 0 && a.p.y - g < .45)) { if (!a.ground && a.vy < -7) { k.squash = .6; dust(a.p, 5); } a.p.y = g; a.vy = 0; a.ground = true; } else a.ground = false;
    for (const p of world.pads) if (a.ground && Math.hypot(a.p.x - p.x, a.p.z - p.z) < 1.7) { a.vy = 19; a.ground = false; k.squash = 1; Sfx.play('boing', a.me ? 1 : vol(a.p)); splash({ x: p.x, y: a.p.y + .4, z: p.z }, '#ff5fa8', 10, .25, 5); }
    sp = Math.hypot(a.p.x - ox, a.p.z - oz) / dt; anim = !a.ground ? 'air' : sp > .5 ? 'run' : 'idle'; if (a.faceT <= 0 && Math.hypot(a.ix, a.iz) > .1) turn(a, Math.atan2(a.ix, a.iz), dt * 13); if (a.ground && sp > 6 && Math.random() < dt * (a.boost > 0 ? 24 : 7)) puff.add(a.p.x, a.p.y + .12, a.p.z, 0, .8, 0, rnd(.1, .2), .4, a.boost > 0 ? pick(PARTY) : '#ffffff', 0); if (S.phase === 'end' && a === S.win) anim = 'wave';
  }
  k.root.position.copy(a.p); k.root.rotation.set(0, a.yaw, 0); if (a.st !== 'jailed') k.anim(dt, anim, sp); a.bub.visible = a.sh > 0 && a.st === 'ground'; if (a.bub.visible) a.bub.scale.setScalar(1 + Math.sin(S.t * 3 + a.i) * .03);
}
function apart() { const L = S.actors.filter(a => a.st === 'ground' || a.st === 'box'); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], dx = b.p.x - a.p.x, dz = b.p.z - a.p.z, d = Math.hypot(dx, dz) || .01, m = 1.15; if (d < m && Math.abs(a.p.y - b.p.y) < 1.8) { const k = (m - d) / d, u = a.me ? 0 : b.me ? 1 : .5; a.p.x -= dx * k * u; a.p.z -= dz * k * u; b.p.x += dx * k * (1 - u); b.p.z += dz * k * (1 - u); } } }
const turn = (a, y, k) => { a.yaw += angD(a.yaw, y) * Math.min(1, k); }, jump = a => { if (a.ground && (a.st === 'ground' || a.st === 'box')) { a.vy = a.st === 'box' ? 8.5 : 10; a.ground = false; if (a.me) Sfx.play('jump'); } };
function landed(a) { Sfx.play('land'); S.landT = S.t; const f = [Math.sin(camYaw), Math.cos(camYaw)]; let at = [a.p.x + f[0] * 7, a.p.z + f[1] * 7]; if (!world.free(at[0], at[1], .8, -9)) at = spot(a.p.x, a.p.z, 11); crate('blaster', world.h(at[0], at[1]) + 11, at); toast('امشي ورا السهم وخد أول مسدس من الصندوق', 4); ui(); }

/* ---------- ذكاء البوتات ---------- */
function bot(a, dt) {
  const A = a.ai, L = LEVEL[cfg.level]; A.think -= dt;
  if (a.st === 'box') { if (A.think < 0) { A.think = rnd(.4, 1.6); if (Math.random() < .5) { const q = Math.random() * PI * 2; a.ix = Math.sin(q); a.iz = Math.cos(q); } else a.ix = a.iz = 0; if (Math.random() < .4) jump(a); } return; }
  if (a.st === 'dive' || a.st === 'chute') { const g = A.goal, dx = g.x - a.p.x, dz = g.z - a.p.z, d = Math.hypot(dx, dz) || 1, m = Math.min(1, d / 5); a.ix = dx / d * m; a.iz = dz / d * m; return; } if (a.st !== 'ground') return;
  const z = S.zone, me = S.me;
  if (A.think < 0) {
    A.think = rnd(.25, .5); A.tgt = null; let best = 25; if (a.gun) for (const b of S.actors) { if (b === a || !hittable(b)) continue; let d = Math.hypot(b.p.x - a.p.x, b.p.z - a.p.z); if (d > 30) continue; if (b.me) { if (!S.landT || S.t - S.landT < L.grace || (!b.gun && S.t - S.landT < 40)) continue; if (S.actors.filter(q => q !== a && q.ai.tgt === b && q.alive()).length >= L.att) continue; d += 3; } if (b === A.foe) d -= 7; if (d < best && world.ray(V(a.p.x, a.p.y + 1.2, a.p.z), V(b.p.x, b.p.y + 1.2, b.p.z)) >= .97) { best = d; A.tgt = b; } }
    const dz = z ? Math.hypot(a.p.x - z.nx, a.p.z - z.nz) : 0; if (z && (dz > z.nr * .9 && (z.mode === 'shrink' || z.t < 9 || z.k > 1))) { const q = Math.random() * 6.28, r = z.nr * .5 * Math.random(); A.goal = { x: z.nx + Math.sin(q) * r, z: z.nz + Math.cos(q) * r, run: 1 }; }
    else if (!A.goal || A.goal.run || Math.hypot(A.goal.x - a.p.x, A.goal.z - a.p.z) < 2 || (A.goal.c && A.goal.c.gone)) { let c = null, m = a.guns.length > 1 ? 32 : 85; for (const q of S.crates) { const d = Math.hypot(q.x - a.p.x, q.z - a.p.z) + (q.land ? 0 : 8) + (me && !me.gun && Math.hypot(q.x - me.p.x, q.z - me.p.z) < 14 ? 60 : 0); if (d < m && !(WEAPONS[q.k] && a.guns.includes(q.k)) && (!z || Math.hypot(q.x - z.x, q.z - z.z) < z.r)) { m = d; c = q; } } if (c) A.goal = { x: c.x, z: c.z, c }; else { const [x, zz] = z ? spot(z.nx, z.nz, Math.max(4, Math.min(z.nr * .85, 60))) : spot(); A.goal = { x, z: zz }; } }
    if (a.hp < 45 && a.juice) drink(a); if (Math.random() < .5) A.side *= -1; const mv = Math.hypot(a.p.x - A.last.x, a.p.z - A.last.z); if (mv < .5 && Math.hypot(a.ix, a.iz) > .5) { A.dodge = .75; A.da = (Math.random() < .5 ? 1 : -1) * rnd(1, 1.9); if (Math.random() < .5) jump(a); if (++A.stuck > 6) { A.goal = null; A.stuck = 0; } } else A.stuck = 0; A.last.copy(a.p);
  }
  let dx = 0, dz = 0; if (A.goal) { dx = A.goal.x - a.p.x; dz = A.goal.z - a.p.z; } const t = A.tgt; a.ai.slow = 1;
  if (t && hittable(t)) { const tx = t.p.x - a.p.x, tz = t.p.z - a.p.z, d = Math.hypot(tx, tz) || 1; if (!(A.goal && A.goal.run && Math.hypot(dx, dz) > 6)) { const f = d > 14 ? .9 : d < 8 ? -.7 : 0; dx = tx / d * f + -tz / d * A.side * .8; dz = tz / d * f + tx / d * A.side * .8; a.ai.slow = .7; } A.burst -= dt; if (a.faceT <= .1) turn(a, Math.atan2(tx, tz), dt * 8); if (A.burst < 0 && d < WEAPONS[a.gun].range * .85) { const e = L.err * d * (t.me ? 1.35 : .9), l = a.gun === 'laser' ? 0 : d / WEAPONS[a.gun].sp; fire(a, V(t.p.x + (t.vx || 0) * l * .7 + rnd(-e, e), t.p.y + 1 + rnd(-e, e) * .3, t.p.z + (t.vz || 0) * l * .7 + rnd(-e, e))); if (Math.random() < .3) A.burst = L.cd * rnd(.6, 1.3) * (t.me ? 1 : .75); } }
  const d = Math.hypot(dx, dz); if (d > .3) { dx /= d; dz /= d; if (A.dodge > 0) { A.dodge -= dt; const c = Math.cos(A.da), s = Math.sin(A.da); [dx, dz] = [dx * c - dz * s, dx * s + dz * c]; } a.ix = dx; a.iz = dz; } else a.ix = a.iz = 0;
}
/* ---------- اللاعب ---------- */
function player(dt) {
  const a = S.me, K = inp.keys; if (!a || !a.alive()) return; let x = joy.x, z = joy.y; if (K.KeyD || K.ArrowRight) x += 1; if (K.KeyA || K.ArrowLeft) x -= 1; if (K.KeyW || K.ArrowUp) z += 1; if (K.KeyS || K.ArrowDown) z -= 1; const m = Math.hypot(x, z); if (m > 1) { x /= m; z /= m; } inp.x = x; inp.z = z; if (S.phase === 'end') { a.ix = a.iz = 0; return; }
  const s = Math.sin(camYaw), c = Math.cos(camYaw); a.ix = s * z - c * x; a.iz = c * z + s * x; if (a.st === 'drive') { a.ix = a.iz = 0; return; }
  let t = null; if (cfg.autoAim && a.gun && a.st === 'ground') { let bs = 1e9; const R = WEAPONS[a.gun].range * .85; for (const b of S.actors) { if (b === a || !hittable(b)) continue; const dx = b.p.x - a.p.x, dz = b.p.z - a.p.z, d = Math.hypot(dx, dz); if (d > R) continue; const an = Math.abs(angD(camYaw, Math.atan2(dx, dz))), sc = d + an * 9 - (b === S.tgt ? 6 : 0); if (sc < bs && world.ray(V(a.p.x, a.p.y + 1.2, a.p.z), V(b.p.x, b.p.y + 1.1, b.p.z)) >= .96) { bs = sc; t = b; } } } S.tgt = t;
  if ((inp.fire || (cfg.autoFire && t)) && a.gun && a.st === 'ground') { let at; if (cfg.autoAim && t) { const d = a.p.distanceTo(t.p), l = a.gun === 'laser' ? 0 : d / WEAPONS[a.gun].sp; at = V(t.p.x + t.vx * l, t.p.y + 1, t.p.z + t.vz * l); if (lookIdle > .6) camYaw += angD(camYaw, Math.atan2(t.p.x - a.p.x, t.p.z - a.p.z)) * Math.min(1, dt * 2.6); } else if (cfg.autoAim) at = V(a.p.x + Math.sin(a.yaw) * 30, a.p.y + 1, a.p.z + Math.cos(a.yaw) * 30); else { const d = camLook.clone().sub(camPos).normalize(), e = camPos.clone().addScaledVector(d, 70); let k = Math.max(world.ray(camPos.clone().addScaledVector(d, camD), e), 0) * (70 - camD) + camD; for (const b of S.actors) if (b !== a && hittable(b)) { const q = V(b.p.x, b.p.y + 1, b.p.z).sub(camPos), u = q.dot(d); if (u > camD && u < k && q.addScaledVector(d, -u).length() < 1.3) k = u; } at = camPos.clone().addScaledVector(d, Math.max(k, camD + 3)); } fire(a, at); }
  else if (inp.fire && !a.gun && a.st === 'ground' && !(S.nog > S.t)) { S.nog = S.t + 2.5; toast('لسه مفيش مسدس! روح للصندوق ورا السهم', 2); }
}
function guide(dt) {
  const a = S.me; mark.visible = false; arrow.visible = false; if (!a || !a.alive() || S.phase !== 'play') return; if (S.tgt && hittable(S.tgt)) { mark.visible = true; mark.position.set(S.tgt.p.x, S.tgt.p.y + 1.1, S.tgt.p.z); mark.quaternion.copy(cam.quaternion); mark.rotateZ(S.t * 1.5); mark.scale.setScalar(1.35 + Math.sin(S.t * 8) * .08); }
  if (a.st !== 'ground' && a.st !== 'drive') return; const z = S.zone; let g = null; if (z && Math.hypot(a.p.x - z.nx, a.p.z - z.nz) > z.nr && (z.mode === 'shrink' || z.t < 8 || a.gun)) g = { x: z.nx, z: z.nz, c: '#ffffff' }; else if (!a.gun) { let m = 1e9; for (const c of S.crates) if (WEAPONS[c.k]) { const d = Math.hypot(c.x - a.p.x, c.z - a.p.z) + (c.land ? 0 : 3); if (d < m) { m = d; g = { x: c.x, z: c.z, c: '#ffd23e' }; } } }
  if (g) { arrow.visible = true; const y = Math.atan2(g.x - a.p.x, g.z - a.p.z), r = (a.st === 'drive' ? 4.4 : 1.9) + Math.sin(S.t * 7) * .18; arrow.position.set(a.p.x + Math.sin(y) * r, 0, a.p.z + Math.cos(y) * r); arrow.position.y = Math.max(a.p.y, world.h(arrow.position.x, arrow.position.z)) + .5; arrow.rotation.y = y; arrow.material.color.copy(lin(g.c)); arrow.material.emissive.copy(lin(g.c === '#ffffff' ? '#8fd4ff' : '#c98a00')); }
}
/* ---------- الكاميرا ---------- */
function camera(dt) {
  lookIdle += dt; if (S.phase === 'menu') { const P = S.menuP, wide = W > 720 && W > HH, d = wide ? 7.2 : 9, y = PI / 4 + Math.sin(S.t * .3) * .1; camPos.set(P.x + Math.sin(y) * d, P.y + 2.5, P.z + Math.cos(y) * d); camLook.set(P.x, P.y + (wide ? 1.95 : 1.9), P.z); cam.fov = 48; cam.position.copy(camPos); cam.lookAt(camLook); cam.updateProjectionMatrix(); return; }
  const a = S.watch; if (!a) return; const port = HH > W; let D = 8.4, up = 2, P = null; if (a.st === 'box') { D = 12; up = 1.6; } if (a.st === 'bus') { D = 23; up = 1; if (lookIdle > 2) camYaw += dt * .06; } if (a.st === 'dive' || a.st === 'chute') { D = 13; up = 2.6; if (lookIdle > 1) camPitch += (.5 - camPitch) * dt * 2; } else if (a.st === 'ground' && lookIdle > 1.2) camPitch += ((cfg.autoAim ? .34 : .2) - camPitch) * dt * 1.6; if (a.st === 'drive') { D = 13.5; up = 3; if (lookIdle > .7) { camYaw += angD(camYaw, a.bus.yaw) * Math.min(1, dt * 3); camPitch += (.32 - camPitch) * dt * 2; } } if (a.st === 'jailed') { D = 8; camYaw += dt * .25; }
  if (S.phase === 'end' && a === S.win) { S.et += dt; D = 6.4; up = 1.5; P = .16; camYaw += dt * .45; if (S.et < 9 && Math.random() < dt * 9) party({ x: a.p.x + rnd(-4, 4), y: a.p.y + rnd(1, 3), z: a.p.z + rnd(-4, 4) }, 12, 6); }
  else if (a.me && (a.st === 'ground' || a.st === 'box') && lookIdle > .8 && inp.z > -.4) camYaw -= inp.x * dt * 1.25; if (!a.me && a.alive() && lookIdle > 1 && S.phase !== 'end') camYaw += angD(camYaw, a.yaw) * dt * .8;
  if (port) D *= 1.22; const pt = P ?? camPitch, tx = a.p.x, tz = a.p.z, ty = a.p.y + up; const f = V(Math.sin(camYaw) * Math.cos(pt), -Math.sin(pt), Math.cos(camYaw) * Math.cos(pt)), L = V(tx, ty, tz); if (!cfg.autoAim && a.me && a.st === 'ground') { L.x -= Math.cos(camYaw) * .9; L.z += Math.sin(camYaw) * .9; } const far = L.clone().addScaledVector(f, -D); let k = 1; if (a.p.y < 60) k = clamp(world.ray(L, far) - .04, .22, 1); camK += (k - camK) * Math.min(1, dt * (k < camK ? 14 : 3)); camD = D * camK; const want = L.clone().addScaledVector(f, -camD); if (a.p.y < 60) want.y = Math.max(want.y, world.h(want.x, want.z) + 1.5, 1);
  if (S.cut) { camLook.copy(L); camPos.copy(want); S.cut = 0; } else { const s = Math.min(1, dt * 16); camLook.lerp(L, s); camPos.lerp(want, s); } shake = Math.max(0, shake - dt); cam.position.copy(camPos); if (shake && !reduce) { cam.position.x += rnd(-.12, .12) * shake * 3; cam.position.y += rnd(-.12, .12) * shake * 3; } const fv = port ? 66 : 58; cam.fov += (fv + (a.boost > 0 ? 7 : 0) - cam.fov) * Math.min(1, dt * 4); cam.updateProjectionMatrix(); cam.lookAt(camLook);
}
/* ---------- الواجهة ---------- */
const svg = id => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
function toast(t, d = 2) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(S.tt); S.tt = setTimeout(() => e.classList.remove('on'), d * 1000); }
function feed(h) { const e = document.createElement('p'); e.innerHTML = h; $('feed').prepend(e); while ($('feed').children.length > 3) $('feed').lastChild.remove(); setTimeout(() => e.remove(), 5000); }
const nums = []; function num(b, d) { const e = document.createElement('i'); e.textContent = d; $('nums').append(e); nums.push({ e, x: b.p.x + rnd(-.4, .4), y: b.p.y + 2.4, z: b.p.z, l: .8 }); }
const tagE = new Map(), pv = V(), proj = (x, y, z) => { pv.set(x, y, z).project(cam); return pv.z < 1 ? [(pv.x * .5 + .5) * W, (-pv.y * .5 + .5) * HH] : null; };
function overlay(dt) {
  for (let i = nums.length - 1; i >= 0; i--) { const n = nums[i]; n.l -= dt; n.y += dt * 1.8; const q = proj(n.x, n.y, n.z); if (n.l <= 0) { n.e.remove(); nums.splice(i, 1); } else if (q) n.e.style.transform = `translate(${q[0]}px,${q[1]}px) translate(-50%,-50%) scale(${Math.min(1.2, (0.9 - n.l) * 9)})`; else n.e.style.transform = 'translate(-99px,-99px)'; }
  if (S.phase === 'menu') return; for (const a of S.actors) { if (a.me) continue; let e = tagE.get(a); if (!e || !e.isConnected) { e = document.createElement('div'); e.innerHTML = `<span>${a.n}</span><u><s></s></u>`; $('tags').append(e); tagE.set(a, e); } const far = Math.hypot(a.p.x - camPos.x, a.p.z - camPos.z); let q = null; if (far < (a.alive() ? 40 : 22) && a.st !== 'bus' && S.phase !== 'end') q = proj(a.p.x, a.p.y + (a.st === 'jailed' ? 3.3 : 2.55), a.p.z); if (!q) { if (e.v !== 0) { e.v = 0; e.style.display = 'none'; } continue; } if (e.v !== 1) { e.v = 1; e.style.display = ''; } e.style.transform = `translate(${q[0]}px,${q[1]}px) translate(-50%,-100%) scale(${clamp(1.15 - far / 60, .6, 1)})`; const h = Math.round(a.hp); if (e.h !== h) { e.h = h; e.querySelector('s').style.width = h + '%'; e.querySelector('u').style.display = a.st === 'jailed' || a.st === 'box' ? 'none' : ''; } }
}
function hud() {
  const a = S.me; if (!a) return; $('hp').style.width = Math.max(0, a.hp) + '%'; $('hpn').textContent = Math.ceil(a.hp); $('sh').style.width = a.sh + '%'; $('shr').style.opacity = a.sh > 0 ? 1 : .45; const L = living().length; $('alive').textContent = L; $('kills').textContent = a.kills;
  const key = a.guns.join() + a.cur + a.juice; if (S.hk !== key) { S.hk = key; $('guns').innerHTML = [0, 1, 2].map(i => a.guns[i] ? `<button data-g="${i}" class="${i === a.cur ? 'sel' : ''}" aria-label="${WEAPONS[a.guns[i]].n}"><img src="${icons[a.guns[i]]}" alt=""></button>` : '<span></span>').join(''); $('juice').hidden = !a.juice; $('jn').textContent = a.juice; }
}
const show = (id, v) => { const e = $(id); if (e.hidden === v) e.hidden = !v; };
function ui() {
  const p = S.phase, a = S.me, al = a && a.alive(), st = a && a.st; show('menu', p === 'menu'); show('hud', p !== 'menu'); show('count', p === 'box'); show('skip', p === 'box'); show('info', p === 'play'); show('mapw', p === 'play' || p === 'bus'); show('stat', p === 'play' && al); show('acts', !!al && p !== 'end' && p !== 'menu'); show('fire', st === 'ground' || st === 'drive'); show('jump', st !== 'drive' && !(p === 'bus')); show('hopb', p === 'bus' && !!S.can); show('joy', !!al && (p === 'play' || p === 'box')); show('cross', !cfg.autoAim && st === 'ground' && p === 'play'); const w = p === 'play' && a && !al; show('watch', !!w); $('fire').querySelector('use').setAttribute('href', st === 'drive' ? '#i-horn' : '#i-fire'); $('fire').querySelector('span').textContent = st === 'drive' ? 'زمّور' : 'ارمي'; $('jump').querySelector('span').textContent = st === 'dive' ? 'مظلة' : 'نط'; $('keys').hidden = touch || p === 'menu' || p === 'end' || !al;
}
let uiT = 0, last = ''; const mm = $('mini'), mx = mm.getContext('2d');
function slowUi(dt) {
  uiT -= dt; if (uiT > 0) return; uiT = .1; const a = S.me; if (!a) return; if (S.phase === 'box') { const n = Math.max(0, Math.floor(S.left)); if (n !== S.beep) { S.beep = n; $('cn').textContent = n; $('cn').getAnimations().forEach(x => x.cancel()); if (!reduce) $('cn').animate([{ transform: 'scale(1.6)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' }); if (n <= 5) Sfx.play('beep'); } } hud(); if (last !== a.st + S.phase) { last = a.st + S.phase; ui(); }
  const nb = a.st === 'ground' && S.phase === 'play' ? nearBus(a) : null; show('ride', !!nb || a.st === 'drive'); $('ride').querySelector('span').textContent = a.st === 'drive' ? 'انزل' : 'اركب الباص'; if (nb && !S.rode && !S.rt) { S.rt = 1; toast('باص فاضي! اضغط «اركب الباص» وسوقه', 2.6); } const z = S.zone; if (z) { const s = Math.max(0, Math.ceil(z.t)); $('zt').textContent = z.mode === 'done' ? 'آخر دايرة!' : (z.mode === 'wait' ? 'الدايرة هتصغر بعد ' : 'الدايرة بتصغر ') + s; $('zone').classList.toggle('hot', z.mode !== 'wait'); }
  if (S.phase === 'play' || S.phase === 'bus') minimap(); if (S.watch && !a.alive()) $('wn').textContent = S.watch.n;
}
function minimap() {
  const n = mm.width, s = n / SIZE, big = $('mapw').classList.contains('big'), k = big ? .62 : 1.25, X = v => (.5 - v / SIZE) * n, a = S.watch; mx.clearRect(0, 0, n, n); mx.fillStyle = world.m.sea[0]; mx.fillRect(0, 0, n, n); mx.drawImage(world.canvas, 0, 0, n, n); const z = S.zone; if (z) { mx.fillStyle = 'rgba(92,48,220,.5)'; mx.beginPath(); mx.rect(0, 0, n, n); mx.arc(X(z.x), X(z.z), z.r * s, 0, 7, true); mx.fill(); mx.lineWidth = 4 * k; mx.strokeStyle = '#4fd0ff'; mx.beginPath(); mx.arc(X(z.x), X(z.z), z.r * s, 0, 7); mx.stroke(); mx.strokeStyle = '#fff'; mx.lineWidth = 4 * k; mx.beginPath(); mx.arc(X(z.nx), X(z.nz), z.nr * s, 0, 7); mx.stroke(); }
  if (S.fly) { const f = S.fly, d = [Math.sin(f.a), Math.cos(f.a)]; mx.setLineDash([12, 10]); mx.strokeStyle = '#fff'; mx.lineWidth = 5; mx.beginPath(); mx.moveTo(X(f.x - d[0] * 130), X(f.z - d[1] * 130)); mx.lineTo(X(f.x + d[0] * 130), X(f.z + d[1] * 130)); mx.stroke(); mx.setLineDash([]); if (f.p) dot(f.p.x, f.p.z, 13, '#8d5bff'); }
  function dot(x, y, r, c) { mx.beginPath(); mx.arc(X(x), X(y), r * k, 0, 7); mx.fillStyle = c; mx.fill(); mx.lineWidth = 3.5 * k; mx.strokeStyle = '#fff'; mx.stroke(); }
  for (const c of S.crates) { const r = 8 * k; mx.fillStyle = CR[c.k]; mx.strokeStyle = '#fff'; mx.lineWidth = 3 * k; mx.beginPath(); mx.rect(X(c.x) - r, X(c.z) - r, r * 2, r * 2); mx.fill(); mx.stroke(); } for (const b of S.buses) { mx.save(); mx.translate(X(b.p.x), X(b.p.z)); mx.rotate(-b.yaw); mx.scale(k, k); mx.fillStyle = '#ffb01f'; mx.strokeStyle = '#2a2150'; mx.lineWidth = 3; mx.beginPath(); mx.rect(-8, -14, 16, 28); mx.fill(); mx.stroke(); mx.fillStyle = '#fff'; mx.fillRect(-5, -10, 10, 6); mx.restore(); }
  if (a && a.st !== 'bus') { mx.save(); mx.translate(X(a.p.x), X(a.p.z)); mx.rotate(-(a.st === 'ground' ? camYaw : a.yaw)); mx.scale(k, k); mx.fillStyle = '#ff2f55'; mx.strokeStyle = '#fff'; mx.lineWidth = 5; mx.lineJoin = 'round'; mx.beginPath(); mx.moveTo(0, -21); mx.lineTo(15, 15); mx.lineTo(0, 7); mx.lineTo(-15, 15); mx.closePath(); mx.stroke(); mx.fill(); mx.restore(); }
}
const ORD = ['', 'الأول', 'التاني', 'التالت', 'الرابع', 'الخامس', 'السادس', 'السابع', 'التامن', 'التاسع', 'العاشر', 'الـ 11', 'الـ 12'];
function reviveMe() {
  const a = S.me; if (!a || a.alive() || S.phase !== 'play') return;
  if (a.jail) { scene.remove(a.jail); a.jail = null; }
  a.st = 'ground'; a.hp = 100; a.sh = 60; a.jd = 0; a.jt = 0; S.over = 0; S.revived = 1; S.watch = a;
  const z = S.zone; if (z && Math.hypot(a.p.x - z.x, a.p.z - z.z) > z.r * .85) { const [x, zz] = spot(z.nx, z.nz, Math.max(4, z.nr * .5)); a.p.set(x, world.h(x, zz), zz); }
  if (a.gun) a.kid.weapon(a.gun);
  show('res', false); ui(); hud(); view(); party({ x: a.p.x, y: a.p.y + 1.5, z: a.p.z }, 30, 6); toast('فرصة تانية! رجعت للساحة بدرع كامل', 2.6);
}
function result(win) {
  const a = S.me; if (!a) return;
  if (!S.paid) { const rnk = win ? 1 : (a.rank || S.rank || 6); S.paid = (win ? 15 : rnk <= 3 ? 8 : 4) + a.kills * 2; cfg.coins = (cfg.coins || 0) + S.paid; save(); }
  $('rt').textContent = win ? 'المركز الأول!' : 'المركز ' + ORD[a.rank || S.rank || 2];
  $('rs').textContent = win ? 'إنت السوبر ستار! آخر واحد برّه الصندوق' : S.phase === 'end' && S.win ? 'الفايز: ' + S.win.n + '. شاطر! المرة الجاية هتبقى أحسن' : 'لعبت حلو! تقدر تكمل بفرصة تانية أو تلعب تاني';
  $('rk').textContent = a.kills; $('rc').textContent = S.doubled ? S.paid * 2 : S.paid; $('rw').textContent = cfg.wins;
  $('trophy').style.display = win ? '' : 'none'; $('rface').src = icons['k' + a.i];
  show('look', !win && S.phase === 'play');
  show('revive', !win && !S.revived && S.phase === 'play' && living().length > 1);
  show('dbl', !S.doubled && S.paid > 0);
  $('res').className = win ? 'ov win' : 'ov'; show('res', true); view();
}

/* ---------- الإدخال ---------- */
let touch = phone; const joy = { x: 0, y: 0, id: null, cx: 0, cy: 0 }; function joyEnd() { joy.id = null; joy.x = joy.y = 0; $('knob').style.transform = ''; $('base').style.transform = ''; }
$('joy').addEventListener('pointerdown', e => { if (joy.id !== null) return; touch = touch || e.pointerType === 'touch'; joy.id = e.pointerId; try { $('joy').setPointerCapture(e.pointerId); } catch (x) { } const r = $('base').getBoundingClientRect(), ox = r.left + r.width / 2, oy = r.top + r.height / 2; joy.cx = clamp(e.clientX, 72, W); joy.cy = clamp(e.clientY, 0, HH - 72); $('base').style.transform = `translate(${joy.cx - ox}px,${joy.cy - oy}px)`; joyMv(e); e.preventDefault(); });
const joyMv = e => { let x = e.clientX - joy.cx, y = e.clientY - joy.cy; const R = 52, m = Math.hypot(x, y); if (m > R) { x *= R / m; y *= R / m; } $('knob').style.transform = `translate(${x}px,${y}px)`; const d = Math.min(1, m / R); if (d < .16) { joy.x = joy.y = 0; } else { joy.x = x / R; joy.y = -y / R; } };
$('joy').addEventListener('pointermove', e => { if (e.pointerId === joy.id) joyMv(e); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) $('joy').addEventListener(k, e => { if (e.pointerId === joy.id) joyEnd(); });
const drag = { id: null }; function look(dx, dy) { camYaw -= dx * .0052 * cfg.sens; camPitch = clamp(camPitch + dy * .004 * cfg.sens, -.25, 1.15); lookIdle = 0; }
canvas.addEventListener('pointerdown', e => { if (S.phase === 'menu') return; if (document.pointerLockElement === canvas) { inp.fire = true; return; } drag.id = e.pointerId; drag.x = e.clientX; drag.y = e.clientY; try { canvas.setPointerCapture(e.pointerId); } catch (x) { } if (e.pointerType === 'mouse' && S.me) { if (S.me.st === 'ground' && e.button === 0) inp.fire = true; if (!cfg.autoAim && S.phase === 'play' && S.me.alive()) try { const q = canvas.requestPointerLock(); q && q.catch && q.catch(() => { }); } catch (x) { } } });
canvas.addEventListener('pointermove', e => { if (document.pointerLockElement === canvas) look(e.movementX * .7, e.movementY * .7); else if (e.pointerId === drag.id) { look((e.clientX - drag.x) * 1.25, (e.clientY - drag.y) * 1.25); drag.x = e.clientX; drag.y = e.clientY; } }); addEventListener('pointerup', e => { if (e.pointerId === drag.id || document.pointerLockElement === canvas) { drag.id = null; inp.fire = false; } }); addEventListener('pointercancel', () => { drag.id = null; inp.fire = false; }); canvas.addEventListener('contextmenu', e => e.preventDefault());
const btn = (id, dn, up) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { } b.classList.add('dn'); if (e.pointerType === 'touch' && !touch) { touch = true; ui(); } dn(); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(k, () => { b.classList.remove('dn'); up && up(); }); b.addEventListener('click', e => { if (e.detail === 0) { dn(); up && up(); } }); };
const doFire = v => { const a = S.me; if (v && a && a.st === 'drive') { Sfx.play('horn'); return; } inp.fire = v; }, doJump = () => { const a = S.me; if (!a) return; if (S.phase === 'bus') { if (S.can) { hop(a); } return; } if (a.st === 'dive') a.wantC = 1; else jump(a); }, doRide = () => { const a = S.me; if (!a || S.phase !== 'play') return; a.st === 'drive' ? leave(a) : ride(a); };
btn('fire', () => doFire(true), () => doFire(false)); btn('jump', doJump); btn('hopb', doJump); btn('ride', doRide); btn('juice', () => drink(S.me)); $('guns').addEventListener('pointerdown', e => { const b = e.target.closest('[data-g]'); if (b) { S.me.setGun(+b.dataset.g); Sfx.play('tap'); hud(); } });
addEventListener('keydown', e => { if (e.target.matches && e.target.matches('input,select')) return; const k = e.code; if (S.phase === 'menu') { if (k === 'Enter' && $('set').hidden && e.target === document.body) go(); return; } if (/^(Arrow|Space|Tab)/.test(k)) e.preventDefault(); if (k === 'Escape') { pause(!S.paused); return; } if (e.repeat || S.paused) return; inp.keys[k] = 1; if (k === 'Space') doJump(); if (k === 'KeyF' || k === 'KeyX') doFire(true); if (k === 'KeyE') doRide(); if (k === 'KeyQ') drink(S.me); if (/^Digit[123]$/.test(k)) { S.me.setGun(+k[5] - 1); hud(); } if (k === 'Tab' && S.me.guns.length) { S.me.setGun((S.me.cur + 1) % S.me.guns.length); hud(); } if (k === 'KeyM') $('mapw').classList.toggle('big'); if (k === 'Enter' && S.phase === 'box') skip(); });
addEventListener('keyup', e => { delete inp.keys[e.code]; if (e.code === 'KeyF' || e.code === 'KeyX') inp.fire = false; }); addEventListener('blur', () => { inp.keys = {}; inp.fire = false; }); document.addEventListener('visibilitychange', () => { if (document.hidden && S.phase !== 'menu' && S.phase !== 'end' && $('res').hidden) pause(true); });
const skip = () => { if (S.phase === 'box' && !S.go) { S.go = 1; flash(() => { S.go = 0; S.cut = 1; startBus(); }); } };
const go = () => { Sfx.init(); Sfx.play('go'); show('res', false); show('set', false); S.paused = false; S.can = S.rode = S.rt = S.landT = 0; S.hk = ''; $('mapw').classList.remove('big'); flash(() => { S.cut = 1; start(); }); };
function pause(v) { S.paused = v; if (v) { clearIn(); Sfx.engine(false); try { document.exitPointerLock(); } catch (e) { } } $('sett').textContent = S.phase === 'menu' ? 'الإعدادات' : 'استراحة'; $('home').hidden = $('resume').hidden = S.phase === 'menu'; $('done').hidden = S.phase !== 'menu'; form(); show('set', v); }
$('play').onclick = $('again').onclick = go; $('skip').onclick = skip; $('gear').onclick = $('gear2').onclick = () => { Sfx.init(); Sfx.play('tap'); pause(true); }; $('done').onclick = $('resume').onclick = () => { Sfx.play('tap'); pause(false); }; $('home').onclick = $('rhome').onclick = () => { show('set', false); show('res', false); S.paused = false; flash(menu); }; $('mapw').onclick = () => $('mapw').classList.toggle('big'); $('look').onclick = () => { show('res', false); S.watch = living().find(a => !a.me) || S.watch; ui(); }; $('next').onclick = () => { const L = living(); S.watch = L[(L.indexOf(S.watch) + 1) % L.length]; }; $('quit').onclick = () => result(false);

/* الإعدادات */
const OPT = [['wait', 'وقت صندوق الانتظار', [[5, '5 ثواني'], [10, '10'], [15, '15'], [20, '20']]], ['count', 'عدد الإخوات', [[8, '8'], [10, '10'], [12, '12']]], ['level', 'المستوى', [['easy', 'سهل'], ['normal', 'متوسط'], ['hard', 'بطل']]], ['autoAim', 'التصويب', [[true, 'تلقائي'], [false, 'يدوي']]], ['autoFire', 'الرمي لوحده', [[false, 'لأ'], [true, 'آه']]], ['sens', 'سرعة الكاميرا', [[.6, 'هادية'], [1, 'عادية'], [1.5, 'سريعة']]], ['fx', 'المؤثرات الصوتية', [[true, 'شغّال'], [false, 'مقفول']]], ['quality', 'جودة الرسوم', [['low', 'خفيفة'], ['auto', 'تلقائي'], ['high', 'عالية']]]];
function form() { $('opts').innerHTML = OPT.map(([k, l, o], i) => (S.phase !== 'menu' && i < 2) ? '' : `<div role="group" aria-label="${l}"><b>${l}</b><span>${o.map(([v, t], j) => `<button data-o="${i},${j}" aria-pressed="${cfg[k] === v}">${t}</button>`).join('')}</span></div>`).join(''); }
$('opts').onclick = e => { const b = e.target.closest('[data-o]'); if (!b) return; const [i, j] = b.dataset.o.split(',').map(Number), k = OPT[i][0]; cfg[k] = OPT[i][2][j][0]; save(); if (k === 'fx') Sfx.set(k, cfg[k]); if (k === 'quality') applyQ(); Sfx.play('tap'); form(); if (S.phase !== 'menu') ui(); };
/* صور الشخصيات والأدوات من المجسمات نفسها */
const icons = {}; function shoot() {
  const s = new T.Scene(), c = new T.PerspectiveCamera(30, 1, .1, 50), n = 176; s.add(new T.HemisphereLight(0xffffff, 0xc9b8e8, .85)); const l = new T.DirectionalLight(0xffffff, .6); l.position.set(2, 3, 4); s.add(l); R3.setPixelRatio(1); R3.setSize(n, n, false); const q = document.createElement('canvas'); q.width = q.height = n; const x = q.getContext('2d'); const sh = (k, o, bg, look, pos) => { R3.setClearColor(lin(bg)); s.add(o); c.position.set(...pos); c.lookAt(...look); R3.render(s, c); x.drawImage(R3.domElement, 0, 0, n, n); icons[k] = q.toDataURL('image/png'); s.remove(o); };
  KIDS.forEach((k, i) => { const d = new Kid(i); d.root.rotation.y = -.28; sh('k' + i, d.root, ['#8fdcff', '#ffe27a', '#ffb8dc', '#c9f7c0', '#d9c8ff', '#ffd0a8'][i % 6], [0, 1.68, 0], [0, 1.85, 3.5]); }); for (const k in WEAPONS) { const m = new T.Mesh(wGeo[k], Mat.toy); m.rotation.set(.25, 1.2, 0); sh(k, m, '#ffffff', [.05, 0, 0], [0, .1, 2.7]); } R3.setClearColor(0x000000);
}
let unlkItem = null;
function openUnlock(type, id, name, price) {
  unlkItem = { type, id, name, price };
  $('ut').textContent = 'فتح ' + name;
  $('us').textContent = 'معاك ' + (cfg.coins || 0) + ' عملة • السعر ' + price + ' عملة أو افتح مجاناً بمشاهدة إعلان فيديو';
  $('ubuy').textContent = 'شراء بـ 🪙 ' + price;
  $('ubuy').disabled = (cfg.coins || 0) < price;
  $('ubuy').style.opacity = (cfg.coins || 0) < price ? '.5' : '1';
  show('unlk', true);
}
function finishUnlock() {
  if (!unlkItem) return;
  const u = unlkItem; unlkItem = null; show('unlk', false);
  if (u.type === 'kid') { if (!cfg.uk.includes(u.id)) cfg.uk.push(u.id); cfg.kid = u.id; save(); buildMenu(); menu(); }
  else { if (!cfg.um.includes(u.id)) cfg.um.push(u.id); cfg.map = u.id; save(); buildMenu(); flash(menu); }
  Sfx.play('pick'); toast('مبروك! اتفتحت ' + u.name, 2.5);
}
$('ux').onclick = () => { unlkItem = null; show('unlk', false); };
$('ubuy').onclick = () => { if (!unlkItem || (cfg.coins || 0) < unlkItem.price) return; cfg.coins -= unlkItem.price; finishUnlock(); };
$('uad').onclick = () => { if (!unlkItem || !window.GameAds) return; GameAds.showReward(() => finishUnlock()); };
$('adcoin').onclick = () => { Sfx.init(); if (!window.GameAds) return; GameAds.showReward(() => { cfg.coins = (cfg.coins || 0) + 25; save(); sel(); Sfx.play('pick'); GameAds.toast('مبروك! كسبت +25 عملة 🪙'); }); };
$('revive').onclick = () => { if (!window.GameAds) return; GameAds.showReward(() => reviveMe()); };
$('dbl').onclick = () => { if (!window.GameAds || S.doubled) return; GameAds.showReward(() => { S.doubled = 1; cfg.coins = (cfg.coins || 0) + S.paid; save(); $('rc').textContent = S.paid * 2; show('dbl', false); Sfx.play('pick'); GameAds.toast('ضاعفت عملات الجولة ×2! 🪙'); }); };
function buildMenu() {
  $('kids').innerHTML = KIDS.map((k, i) => { const op = isKidOpen(i); return `<button data-k="${i}" class="${op ? '' : 'locked'}" aria-label="${k.n}"><img src="${icons['k' + i]}" alt="">${op ? '' : `<span class="lockb">🔒${KID_PRICE[i]}</span>`}</button>`; }).join('');
  $('maps').innerHTML = Object.entries(MAPS).map(([k, m]) => { const op = isMapOpen(k); return `<button data-m="${k}" class="${op ? '' : 'locked'}"><img src="img/${k}.jpg" alt="">${op ? '' : `<span class="lockb">🔒${MAP_PRICE[k]}</span>`}<span>${m.n}</span></button>`; }).join('');
  sel();
}
function sel() { document.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.k === cfg.kid)); document.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === cfg.map)); $('kn').textContent = KIDS[cfg.kid].n; $('wins').textContent = cfg.wins; if ($('coins')) $('coins').textContent = cfg.coins || 0; }
$('kids').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; Sfx.init(); const i = +b.dataset.k; if (!isKidOpen(i)) { Sfx.play('tap'); openUnlock('kid', i, KIDS[i].n, KID_PRICE[i]); return; } Sfx.play('jump'); cfg.kid = i; save(); sel(); menu(); };
$('maps').onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; Sfx.init(); const k = b.dataset.m; if (!isMapOpen(k)) { Sfx.play('tap'); openUnlock('map', k, MAPS[k].n, MAP_PRICE[k]); return; } if (k === cfg.map) return; Sfx.play('tap'); cfg.map = k; save(); sel(); flash(menu); };

/* زر الرجوع في تطبيق أندرويد: يرجّع true لو اللعبة اتصرفت، وfalse لو المفروض التطبيق يقفل */
window.appBack = () => { if (!$('set').hidden) { pause(false); return true; } if (S.phase === 'menu') return false; if (!$('res').hidden) { $('rhome').click(); return true; } pause(true); return true; };
window.appPause = v => { if (v && S.phase !== 'menu' && S.phase !== 'end' && $('res').hidden) pause(true); Sfx.hush(v); };

/* ---------- الحلقة ---------- */
function step(dt) {
  S.t += dt; const p = S.phase; if (p === 'menu') { S.menuKid && S.menuKid.anim(dt, 'wave'); S.menuKids && S.menuKids.forEach((k, i) => k.anim(dt, i % 3 ? 'wave' : 'idle')); }
  else { player(dt); if (p === 'box') { S.left -= dt; if (S.left < 1) skip(); } for (const a of S.actors) if (!a.me && p !== 'end') bot(a, dt); else if (p === 'end') a.ix = a.iz = 0; flyBus(dt); buses(dt); for (const a of S.actors) move(a, dt); apart(); if (p !== 'end') { crates(dt); shots(dt); } if (S.phase === 'play') zone(dt); guide(dt); }
  camera(dt); clearView(); puff.step(dt); conf.step(dt); world.update(dt, camPos); const f = p === 'menu' ? S.menuP : S.watch ? S.watch.p : camLook; sun.target.position.copy(f); sun.position.set(f.x + 34, f.y + 52, f.z + 26); if (p !== 'menu') slowUi(dt); overlay(dt);
}
let prev = 0, acc = 0, fr = 0; function frame(t) { if (!window.__stop) requestAnimationFrame(frame); const raw = (t - prev) / 1000; prev = t; if (S.paused) { R3.render(scene, cam); return; } step(Math.min(.05, Math.max(.001, raw))); R3.render(scene, cam); if (cfg.quality === 'auto' && raw < .5 && S.phase !== 'menu') { acc += raw; if (++fr === 80) { const a = acc / 80; if (a > .027) { if (PR > .85) { PR = Math.max(.8, PR * .8); resize(); } else if (sun.castShadow && a > .036) { sun.castShadow = false; } } fr = acc = 0; } } }
addEventListener('resize', resize);
function boot() { Sfx.set('fx', cfg.fx); sun.castShadow = cfg.quality !== 'low'; shoot(); buildMenu(); resize(); menu(); $('load').remove(); requestAnimationFrame(t => { prev = t; frame(t); }); }
requestAnimationFrame(() => setTimeout(boot, 30));
