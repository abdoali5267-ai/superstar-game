/* أصوات اللعبة: كلها مولّدة بالكود، من غير أي ملفات خارجية */
const Sfx = (() => {
  let ac, out, fxBus, muBus, noiseBuf, eng, timer, step = 0, next = 0;
  const on = { fx: true, music: true };
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createDynamicsCompressor(); out.connect(ac.destination);
      fxBus = ac.createGain(); fxBus.gain.value = on.fx ? .5 : 0; fxBus.connect(out);
      muBus = ac.createGain(); muBus.gain.value = on.music ? .16 : 0; muBus.connect(out);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      next = ac.currentTime + .1; timer = setInterval(sched, 60);
    } catch (e) { ac = null; }
  }
  function tone(f0, f1, dur, type = 'sine', vol = .3, delay = 0, bus) {
    if (!ac) return; const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(bus || fxBus); o.start(t); o.stop(t + dur + .02);
  }
  function noise(dur, f0, f1, vol = .3, delay = 0, q = 1) {
    if (!ac) return; const t = ac.currentTime + delay, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f); f.connect(g); g.connect(fxBus); s.start(t); s.stop(t + dur);
  }
  const S = {
    tap: () => tone(620, 880, .08, 'triangle', .25),
    blaster: v => { tone(780, 260, .11, 'square', .1 * v); tone(420, 900, .08, 'sine', .3 * v); },
    triple: v => { [0, .03, .06].forEach((d, i) => tone(520 + i * 160, 240, .12, 'triangle', .26 * v, d)); },
    laser: v => { tone(1900, 480, .16, 'sawtooth', .08 * v); tone(2400, 700, .13, 'sine', .16 * v); },
    hit: v => { tone(300, 620, .09, 'sine', .4 * v); noise(.07, 2200, 900, .2 * v); },
    ouch: () => { tone(520, 300, .14, 'triangle', .35); },
    pick: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f * 1.01, .16, 'triangle', .26, i * .06)),
    drink: () => [0, .12, .24].forEach(d => tone(240, 420, .1, 'sine', .4, d)),
    shield: () => { tone(300, 900, .35, 'sine', .3); tone(450, 1350, .35, 'triangle', .14); },
    jump: () => tone(280, 560, .16, 'sine', .28),
    boing: () => { tone(180, 760, .3, 'sine', .45); tone(360, 1100, .3, 'triangle', .12); },
    chute: () => noise(.5, 500, 1800, .5),
    land: () => { tone(160, 70, .14, 'sine', .5); noise(.12, 500, 200, .25); },
    box: v => { tone(200, 90, .2, 'square', .16 * v); noise(.16, 900, 300, .5 * v); [660, 520, 400].forEach((f, i) => tone(f, f * .8, .13, 'triangle', .22 * v, .18 + i * .1)); },
    beep: () => tone(660, 660, .14, 'triangle', .3),
    go: () => { [784, 988, 1318].forEach(f => tone(f, f, .5, 'triangle', .2)); },
    horn: () => { tone(415, 410, .3, 'square', .1); tone(523, 518, .3, 'square', .1); },
    warn: () => [0, .22].forEach(d => tone(880, 660, .18, 'triangle', .22, d)),
    win: () => [523, 523, 523, 698, 880, 1047, 880, 1047].forEach((f, i) => tone(f, f, .3, 'triangle', .3, i * .14)),
    lose: () => [523, 466, 415, 392].forEach((f, i) => tone(f, f * .98, .26, 'triangle', .26, i * .18))
  };
  /* لحن مرح بسيط يدور في الخلفية */
  const mel = [0, 4, 7, 4, 9, 7, 4, -1, 2, 5, 9, 5, 7, -1, 4, 2, 0, 4, 7, 12, 11, 7, 9, -1, 5, 9, 7, 4, 2, -1, 0, -1], bas = [0, 0, 5, 5, 0, 9, 5, 7];
  const hz = n => 261.63 * Math.pow(2, n / 12);
  function sched() {
    if (!ac || ac.state !== 'running') return; if (next < ac.currentTime) next = ac.currentTime + .05;
    while (next < ac.currentTime + .2) {
      const d = next - ac.currentTime, i = step % 32, n = mel[i], b = bas[(step >> 2) % 8];
      if (on.music) {
        if (n >= 0) { tone(hz(n + 12), hz(n + 12), .2, 'triangle', .5, d, muBus); tone(hz(n + 24), hz(n + 24), .09, 'sine', .22, d, muBus); }
        if (i % 4 === 0) tone(hz(b - 24), hz(b - 24), .26, 'sine', 1, d, muBus);
        if (i % 4 === 2) { tone(hz(b), hz(b), .1, 'triangle', .3, d, muBus); tone(hz(b + 4), hz(b + 4), .1, 'triangle', .26, d, muBus); }
      }
      step++; next += .165;
    }
  }
  /* لما اللعبة تروح للخلفية الصوت يقف */
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
  return {
    init, hush(v) { if (ac) v ? ac.suspend() : ac.resume(); }, play(n, v = 1) { if (ac && on.fx && S[n] && v > .04) S[n](v); },
    set(k, v) { on[k] = v; if (ac) (k === 'fx' ? fxBus : muBus).gain.value = v ? (k === 'fx' ? .5 : .16) : 0; },
    engine(active, sp = 0) {
      if (!ac) return;
      if (!eng) { const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 340; g.gain.value = 0; o.connect(f); f.connect(g); g.connect(fxBus); o.start(); eng = { o, g }; }
      eng.g.gain.setTargetAtTime(active ? .16 : 0, ac.currentTime, .1); eng.o.frequency.setTargetAtTime(48 + sp * 5, ac.currentTime, .08);
    }
  };
})();
