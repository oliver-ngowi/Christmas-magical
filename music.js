"use strict";
/* Christmas music, made live in the browser with Web Audio (no sound files).
   - A soft, dreamy pad while the tree grows
   - Music-box "Jingle Bells" once the star lights up
   - Gentle "We Wish You a Merry Christmas" while the letter is read
   - Little sounds for each magical moment, all tuned to the same key */

const Music = (() => {
  let ctx = null, master, bus, noiseBuf, song = null, pad = null, muted = false;
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const now = () => ctx.currentTime;
  const PENTA = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96];   // C major pentatonic: always sounds sweet
  const pickNote = arr => arr[Math.floor(Math.random() * arr.length)];

  function init() {
    if (ctx) { ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    master = ctx.createGain(); master.gain.value = .9; master.connect(ctx.destination);
    bus = ctx.createGain(); bus.connect(master);
    // a soft concert-hall reverb
    const rev = ctx.createConvolver(), wet = ctx.createGain();
    const r = ctx.sampleRate, len = r * 2.4, ir = ctx.createBuffer(2, len, r);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    rev.buffer = ir; wet.gain.value = .35;
    bus.connect(rev); rev.connect(wet); wet.connect(master);
    noiseBuf = ctx.createBuffer(1, r, r);
    const nd = noiseBuf.getChannelData(0); for (let i = 0; i < r; i++) nd[i] = Math.random() * 2 - 1;
  }

  /* ---------- instruments ---------- */
  function env(g, t, vol, a, dec) {
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + a);
    g.gain.exponentialRampToValueAtTime(.0001, t + a + dec);
  }
  function osc(type, freq, t, vol, a, dec, dest = bus) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    env(g, t, vol, a, dec); o.connect(g).connect(dest);
    o.start(t); o.stop(t + a + dec + .05);
    return o;
  }
  function musicBox(m, t, vol = .12, dest = bus) {
    const f = mtof(m);
    osc("sine", f, t, vol, .004, 1.3, dest);
    osc("sine", f * 2, t, vol * .35, .003, .5, dest);
    osc("triangle", f * 4, t, vol * .07, .002, .15, dest);
  }
  function bell(m, t, vol = .1, dest = bus) {
    const f = mtof(m);
    [[1, 1, 2.2], [2.01, .45, 1.4], [3.02, .25, .8], [4.17, .15, .5], [5.43, .08, .3]]
      .forEach(([ratio, v, d]) => osc("sine", f * ratio, t, vol * v, .003, d, dest));
  }
  function bass(m, t, dur, dest = bus) { osc("triangle", mtof(m), t, .13, .01, Math.min(dur * .9, 1.4), dest); }
  function noise(t, dur, vol, type, f0, f1, dest = bus) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true;
    f.type = type; f.Q.value = 1.2;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, vol, dur * .6, dur * .4);
    s.connect(f).connect(g).connect(dest);
    s.start(t, Math.random() * .5); s.stop(t + dur + .1);
  }
  const jingle = (t, vol = .045, dest = bus) => noise(t, .14, vol, "highpass", 7000, 9000, dest);
  function boing(t, f0, f1, dur = .15, vol = .06) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, vol, .005, dur); o.connect(g).connect(bus);
    o.start(t); o.stop(t + dur + .05);
  }

  /* ---------- songs (public domain) ---------- */
  const C = 72, D = 74, E = 76, F = 77, G = 79;
  const jbVerse = [[E,1],[E,1],[E,2], [E,1],[E,1],[E,2], [E,1],[G,1],[C,1.5],[D,.5], [E,4]];
  const jingleBells = {
    bpm: 150, vol: .55,
    tracks: [
      { inst: (m, t, d, o) => musicBox(m, t, .13, o), seq: [
        ...jbVerse,
        [F,1],[F,1],[F,1.5],[F,.5], [F,1],[E,1],[E,1],[E,.5],[E,.5], [E,1],[D,1],[D,1],[E,1], [D,2],[G,2],
        ...jbVerse,
        [F,1],[F,1],[F,1.5],[F,.5], [F,1],[E,1],[E,1],[E,.5],[E,.5], [G,1],[G,1],[F,1],[D,1], [C,4]] },
      { inst: bass, seq: [48,48,48,48,53,48,50,55,48,48,48,48,53,48,55,48].flatMap(r => [[r,2],[r + 7,2]]) },
      { inst: (m, t, d, o) => jingle(t, m ? .05 : .025, o), seq: Array.from({ length: 128 }, (_, i) => [i % 2 ? 0 : 1, .5]) },
    ],
  };
  const wishYou = {
    bpm: 132, vol: .5,
    tracks: [
      { inst: (m, t, d, o) => musicBox(m, t, .13, o), seq: [
        [74,1],
        [79,1],[79,.5],[81,.5],[79,.5],[78,.5], [76,1],[76,1],[76,1],
        [81,1],[81,.5],[83,.5],[81,.5],[79,.5], [78,1],[74,1],[74,1],
        [83,1],[83,.5],[84,.5],[83,.5],[81,.5], [79,1],[76,1],[74,.5],[74,.5],
        [76,1],[81,1],[78,1], [79,3]] },
      { inst: bass, seq: [[null,1], ...[43,48,45,50,47,40,50,43].map(r => [r,3])] },
      { inst: (m, t, d, o) => bell(m, t, .035, o), seq: [[null,1], ...[67,64,69,66,71,67,66,67].flatMap(n => [[null,1],[n + 12,1],[n + 12,1]])] },
    ],
  };

  function play(s) {
    if (!ctx) return;
    stopSong();
    const g = ctx.createGain(), beat = 60 / s.bpm;
    g.gain.setValueAtTime(.0001, now()); g.gain.exponentialRampToValueAtTime(s.vol, now() + 1.2);
    g.connect(bus);
    const tracks = s.tracks.map(tr => ({ ...tr, i: 0, next: now() + .15 }));
    const timer = setInterval(() => {
      for (const tr of tracks) {
        while (tr.next < now() + .3) {
          const [m, b] = tr.seq[tr.i];
          if (m !== null) tr.inst(m, tr.next, b * beat, g);
          tr.next += b * beat;
          tr.i = (tr.i + 1) % tr.seq.length;
        }
      }
    }, 60);
    song = { g, timer };
  }
  function stopSong(fade = 1.2) {
    if (!song) return;
    const { g, timer } = song; song = null;
    g.gain.cancelScheduledValues(now()); g.gain.setTargetAtTime(.0001, now(), fade / 4);
    setTimeout(() => { clearInterval(timer); g.disconnect(); }, fade * 1000 + 400);
  }

  /* dreamy chord pad: C – Am – F – G */
  function padStart() {
    if (!ctx) return;
    const g = ctx.createGain(), lp = ctx.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.value = 1400;
    g.gain.value = 1; g.connect(lp); lp.connect(bus);
    const chords = [[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]];
    const len = 3.2, t0 = now() + .05;
    for (let c = 0; c < 10; c++) {
      for (const m of chords[c % 4]) for (const det of [-4, 4]) {
        const o = ctx.createOscillator(), og = ctx.createGain(), t = t0 + c * len;
        o.type = "triangle"; o.frequency.value = mtof(m); o.detune.value = det;
        og.gain.setValueAtTime(.0001, t);
        og.gain.exponentialRampToValueAtTime(.022, t + 1);
        og.gain.setValueAtTime(.022, t + len - .4);
        og.gain.exponentialRampToValueAtTime(.0001, t + len + 1);
        o.connect(og).connect(g); o.start(t); o.stop(t + len + 1.1);
      }
    }
    pad = g;
  }
  function padStop() {
    if (!pad) return;
    const g = pad; pad = null;
    g.gain.setTargetAtTime(.0001, now(), .5);
    setTimeout(() => g.disconnect(), 3000);
  }

  /* ---------- a sound for every magical moment ---------- */
  const on = fn => (...a) => { if (ctx) fn(...a); };
  return {
    init,
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      if (ctx) master.gain.setTargetAtTime(muted ? 0 : .9, now(), .05);
      return muted;
    },
    begin: on(() => PENTA.slice(0, 8).forEach((m, i) => musicBox(m - 12, now() + i * .07, .09))),
    seedFall: on(dur => { [...PENTA].reverse().forEach((m, i) => bell(m, now() + i * dur / 11, .045)); noise(now(), dur, .02, "bandpass", 3000, 600); }),
    seedLand: on(() => { bell(60, now(), .14); musicBox(72, now() + .02, .1); boing(now(), 180, 90, .2, .08); }),
    layer: on(i => { const t = now(); boing(t, 220 + i * 40, 520 + i * 90, .14, .05); musicBox([72, 76, 79, 84, 88, 91][i], t + .05, .11); }),
    beads: on(() => PENTA.slice(3, 11).forEach((m, i) => musicBox(m, now() + i * .035, .03))),
    light: on(() => bell(pickNote(PENTA.slice(5)), now(), .03)),
    orn: on(() => { const t = now(); boing(t, 700, 300, .12, .04); bell(pickNote([76, 79, 81, 84]), t + .08, .06); }),
    starRise: on(dur => { noise(now(), dur, .06, "bandpass", 300, 5000); boing(now(), 200, 1200, dur, .04); }),
    starLand: on(() => {
      const t = now();
      [72, 76, 79, 84, 88].forEach((m, i) => bell(m, t + i * .04, .1));
      for (let i = 0; i < 12; i++) bell(pickNote(PENTA.slice(6)), t + .3 + Math.random() * 1.4, .03);
      padStop();
    }),
    comet: on(dur => [...PENTA].reverse().forEach((m, i) => musicBox(m, now() + i * dur / 11, .05))),
    giftAppear: on(() => { boing(now(), 150, 600, .2, .07); jingle(now() + .1, .06); }),
    tap: on(n => { boing(now(), 200 + n * 60, 500 + n * 150, .12, .07); jingle(now(), .05); musicBox([79, 84, 88][n - 1] || 88, now() + .04, .1); }),
    giftOpen: on(() => {
      const t = now();
      [72, 76, 79, 84, 88, 91, 96].forEach((m, i) => musicBox(m, t + i * .06, .11));
      [84, 88, 91].forEach(m => bell(m, t + .5, .08));
      for (let i = 0; i < 6; i++) jingle(t + i * .08, .06);
    }),
    envelope: on(() => { noise(now(), .35, .04, "bandpass", 1500, 4000); PENTA.slice(2, 9).forEach((m, i) => musicBox(m, now() + .2 + i * .07, .07)); }),
    finale: on(() => [72, 76, 79, 84].forEach((m, i) => bell(m, now() + i * .12, .07))),
    padStart: on(padStart),
    padStop,
    jingleBells: on(() => play(jingleBells)),
    wishYou: on(() => play(wishYou)),
  };
})();
