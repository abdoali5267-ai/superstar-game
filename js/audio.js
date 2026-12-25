/* مؤثرات صوتية فقط (بدون أي موسيقى أو ألحان): كلها مولّدة بالكود بدون ملفات خارجية */
const Sfx = (() => {
  let ac, out, fxBus, noiseBuf, eng;
  const on = { fx: true };
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createDynamicsCompressor(); out.connect(ac.destination);
      fxBus = ac.createGain(); fxBus.gain.value = on.fx ? .5 : 0; fxBus.connect(out);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ac = null; }
  }
  function pop(f0, f1, dur, vol = .28, delay = 0) {
    if (!ac) return;
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + .006);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(fxBus); o.start(t); o.stop(t + dur + .015);
  }
  function noise(dur, f0, f1, vol = .3, delay = 0, q = 1) {
    if (!ac) return;
    const t = ac.currentTime + delay, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(fxBus); s.start(t); s.stop(t + dur);
  }
  const S = {
    tap: () => noise(.035, 1600, 900, .22, 0, 2.2),
    blaster: v => { pop(520, 140, .09, .26 * v); noise(.06, 1800, 600, .18 * v); },
    triple: v => { [0, .035, .07].forEach(d => { pop(460, 130, .08, .22 * v, d); noise(.05, 1500, 500, .14 * v, d); }); },
    laser: v => { noise(.13, 3200, 700, .24 * v, 0, 3); pop(900, 180, .11, .16 * v); },
    hit: v => { noise(.06, 2200, 800, .26 * v); pop(260, 110, .07, .24 * v); },
    ouch: () => { noise(.1, 700, 240, .28); pop(220, 95, .11, .28); },
    pick: () => { noise(.06, 2000, 3200, .24); pop(360, 680, .09, .22, .03); },
    drink: () => { [0, .11, .22].forEach(d => { noise(.08, 700, 1400, .22, d, 2.5); pop(210, 360, .08, .24, d); }); },
    shield: () => { noise(.28, 600, 2400, .26, 0, 1.5); pop(240, 520, .22, .2); },
    jump: () => { noise(.12, 500, 1200, .22); pop(190, 360, .11, .24); },
    boing: () => { pop(140, 480, .2, .32); noise(.12, 800, 1600, .18); },
    chute: () => noise(.5, 500, 1800, .48),
    land: () => { pop(140, 55, .13, .45); noise(.12, 480, 180, .28); },
    box: v => { pop(160, 55, .18, .35 * v); noise(.18, 900, 240, .48 * v); noise(.08, 1200, 400, .28 * v, .14); },
    beep: () => noise(.05, 1400, 1000, .26, 0, 3),
    go: () => { noise(.26, 400, 1900, .35); pop(180, 420, .18, .26); },
    horn: () => { noise(.14, 900, 850, .25, 0, 5); noise(.16, 900, 850, .25, .18, 5); },
    warn: () => { noise(.14, 1500, 900, .24, 0, 3); noise(.14, 1500, 900, .24, .2, 3); },
    win: () => { [0, .11, .22, .34, .48].forEach((d, i) => noise(.09, 1200 + i * 160, 800, .32, d, 1.4)); },
    lose: () => { noise(.32, 650, 180, .3); pop(170, 65, .24, .24); }
  };
  /* لما اللعبة تروح للخلفية الصوت يقف */
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
  return {
    init,
    hush(v) { if (ac) v ? ac.suspend() : ac.resume(); },
    play(n, v = 1) { if (ac && on.fx && S[n] && v > .04) S[n](v); },
    set(k, v) { if (k === 'fx') { on.fx = !!v; if (ac && fxBus) fxBus.gain.value = on.fx ? .5 : 0; } },
    engine(active, sp = 0) {
      if (!ac) return;
      if (!eng) {
        const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
        s.buffer = noiseBuf; s.loop = true; f.type = 'lowpass'; f.frequency.value = 180; g.gain.value = 0;
        s.connect(f); f.connect(g); g.connect(fxBus); s.start(); eng = { f, g };
      }
      eng.g.gain.setTargetAtTime(active ? .18 : 0, ac.currentTime, .1);
      eng.f.frequency.setTargetAtTime(140 + sp * 18, ac.currentTime, .08);
    }
  };
})();
