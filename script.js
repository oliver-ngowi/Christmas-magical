"use strict";
/* A Little Christmas Magic
   Link format:  index.html?to=Name&from=YourName
   No name in the link -> shows the little link maker instead. */

const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const wait = ms => new Promise(r => setTimeout(r, ms));
const reflow = el => void el.offsetWidth;
const centerOf = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };

/* =====================  Sky: stars, snow, glitter  ===================== */
function fitCanvas(c) {
  const ctx = c.getContext("2d");
  const fit = () => {
    const d = window.devicePixelRatio || 1;
    c.width = innerWidth * d; c.height = innerHeight * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
  };
  addEventListener("resize", fit); fit();
  return ctx;
}
const sky = fitCanvas($("sky"));
const fx = fitCanvas($("fx"));

const stars = Array.from({ length: 80 }, () => ({ x: Math.random(), y: Math.random() * .6, r: rnd(.4, 1.3), p: rnd(0, 6) }));
const newFlake = anywhere => {
  const z = Math.random();
  return { x: rnd(0, innerWidth), y: anywhere ? rnd(0, innerHeight) : -10, r: .8 + z * 3, s: .35 + z * 1.3, d: rnd(0, 6), a: .35 + z * .55 };
};
const flakes = Array.from({ length: 150 }, () => newFlake(true));

const GLITTER = ["#fff7c2", "#ffd166", "#ffe9a8", "#ffffff", "#ffc2e2"];
const CONFETTI = ["#e63946", "#2a9d8f", "#ffd166", "#ffffff", "#ff8fd1", "#4cc9f0"];
const parts = [];
let emitters = [];

function sparkle(x, y, o = {}) {
  parts.push({ type: "spark", x, y, vx: o.vx ?? rnd(-.4, .4), vy: o.vy ?? rnd(-.4, .4), g: o.g ?? 0,
    life: 0, max: o.max ?? rnd(35, 70), s: o.s ?? rnd(1.2, 3), c: o.c ?? pick(GLITTER), t: rnd(0, 6) });
}
function burst(x, y, n = 50, speed = 5, confetti = false) {
  for (let i = 0; i < n; i++) {
    const a = rnd(0, Math.PI * 2), v = rnd(1, speed);
    if (confetti && i % 2) {
      parts.push({ type: "conf", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3, g: .13, life: 0, max: rnd(80, 130),
        w: rnd(5, 9), h: rnd(3, 5), rot: rnd(0, 6), vr: rnd(-.3, .3), c: pick(CONFETTI) });
    } else {
      sparkle(x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, g: .06, max: rnd(50, 90), s: rnd(1.5, 3.5) });
    }
  }
}
function drawSpark(ctx, x, y, s) {
  const r = s * 2.4;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
}

function frame(t) {
  const w = innerWidth, h = innerHeight;
  sky.clearRect(0, 0, w, h);
  sky.fillStyle = "#fff";
  for (const s of stars) {
    sky.globalAlpha = .3 + .7 * Math.abs(Math.sin(t / 900 + s.p));
    sky.beginPath(); sky.arc(s.x * w, s.y * h, s.r, 0, 7); sky.fill();
  }
  for (const f of flakes) {
    f.y += f.s; f.d += .012; f.x += Math.sin(f.d) * .5;
    if (f.y > h + 10) Object.assign(f, newFlake(false));
    sky.globalAlpha = f.a;
    sky.beginPath(); sky.arc(f.x, f.y, f.r, 0, 7); sky.fill();
  }
  sky.globalAlpha = 1;

  emitters.forEach(e => e(t));

  fx.clearRect(0, 0, w, h);
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    if (++p.life > p.max) { parts.splice(i, 1); continue; }
    p.vy += p.g; p.vx *= .985; p.x += p.vx; p.y += p.vy;
    const a = 1 - p.life / p.max;
    fx.fillStyle = p.c;
    if (p.type === "conf") {
      p.rot += p.vr;
      fx.globalAlpha = a;
      fx.save(); fx.translate(p.x, p.y); fx.rotate(p.rot); fx.scale(1, Math.cos(p.life * .2));
      fx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); fx.restore();
    } else {
      fx.globalAlpha = a * (.55 + .45 * Math.sin(p.life * .4 + p.t));
      drawSpark(fx, p.x, p.y, p.s);
    }
  }
  fx.globalAlpha = 1;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* A glittering comet that spirals from a to b */
function comet(a, b, ms, swirl = 0) {
  return new Promise(done => {
    const t0 = performance.now();
    const fn = t => {
      const p = Math.min(1, (t - t0) / ms);
      const e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      const x = a.x + (b.x - a.x) * e + Math.sin(p * Math.PI * 4) * swirl * (1 - p);
      const y = a.y + (b.y - a.y) * e;
      for (let i = 0; i < 4; i++) sparkle(x + rnd(-4, 4), y + rnd(-4, 4), { vy: rnd(0, .7), max: rnd(25, 50) });
      if (p >= 1) { emitters = emitters.filter(f => f !== fn); done(); }
    };
    emitters.push(fn);
  });
}
function trailOn(el, rate = 2) {
  const fn = () => { const c = centerOf(el); for (let i = 0; i < rate; i++) sparkle(c.x + rnd(-5, 5), c.y + rnd(-5, 5), { vy: rnd(-.2, .6), max: rnd(25, 50) }); };
  emitters.push(fn);
  return () => { emitters = emitters.filter(f => f !== fn); };
}

/* =====================  The tree (drawn in SVG)  ===================== */
const NS = "http://www.w3.org/2000/svg", CX = 150;
function S(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
const f1 = n => n.toFixed(1);
// k = 0 is the top layer, 5 the bottom one
const LAYERS = Array.from({ length: 6 }, (_, k) => { const apex = 34 + k * 40; return { k, apex, bottom: apex + 78 + k * 9, half: 30 + k * 22 }; });

// A fir bough: sawtooth needle edges and drooping tips along the bottom
function layerPath({ k, apex, bottom, half }) {
  const h = bottom - apex, p = [[CX, apex]], tips = [], steps = [.2, .4, .6, .8];
  for (const t of steps) { const x = half * t, y = apex + h * t; p.push([CX + x - 3, y - 1], [CX + x + rnd(3, 6), y + rnd(4, 7)]); }
  p.push([CX + half + rnd(2, 5), bottom + rnd(2, 5)]); tips.push(p[p.length - 1]);
  const n = 4 + k, step = 2 * half / n;
  for (let j = 0; j < n; j++) {
    p.push([CX + half - step * (j + .5), bottom - rnd(7, 13)]);
    const tip = [CX + half - step * (j + 1) - (j === n - 1 ? rnd(2, 5) : 0), bottom + rnd(1, 8)];
    p.push(tip); tips.push(tip);
  }
  for (const t of [...steps].reverse()) { const x = half * t, y = apex + h * t; p.push([CX - x - rnd(3, 6), y + rnd(4, 7)], [CX - x + 3, y - 1]); }
  return { d: "M" + p.map(q => f1(q[0]) + " " + f1(q[1])).join(" L") + "Z", tips };
}
const spotIn = (L, tMin, tMax, spread) => {
  const t = rnd(tMin, tMax), y = L.apex + (L.bottom - L.apex) * t;
  return { x: CX + rnd(-1, 1) * L.half * t * spread, y };
};

function buildTree(svg) {
  svg.innerHTML = `<defs>
    <linearGradient id="needles" x1="0" x2="1"><stop offset="0" stop-color="#0e4426"/><stop offset=".5" stop-color="#2a874a"/><stop offset="1" stop-color="#0b3a20"/></linearGradient>
    <linearGradient id="bark" x1="0" x2="1"><stop offset="0" stop-color="#3b2312"/><stop offset=".5" stop-color="#7a4a26"/><stop offset="1" stop-color="#3b2312"/></linearGradient>
    <linearGradient id="goldStar" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6c8"/><stop offset=".45" stop-color="#ffd23f"/><stop offset="1" stop-color="#e09b00"/></linearGradient>
    <filter id="blur3" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="3"/></filter>
    <filter id="blur8" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="8"/></filter>
  </defs>`;
  const R = { layers: [], garlands: [], lights: [], orns: [] };

  R.trunk = S("g", { class: "trunk" }, svg);
  S("path", { d: "M139 335 L136 408 Q150 414 164 408 L161 335 Z", fill: "url(#bark)" }, R.trunk);
  S("ellipse", { cx: 150, cy: 410, rx: 48, ry: 8, fill: "#f4f8ff" }, svg);

  for (const L of [...LAYERS].reverse()) {           // bottom first, so upper boughs overlap lower ones
    const g = S("g", { class: "layer" }, svg);
    g.style.transformOrigin = `${CX}px ${L.apex}px`;
    const { d, tips } = layerPath(L), h = L.bottom - L.apex;
    S("path", { d, fill: "#06240f", transform: "translate(0 6)", opacity: ".55" }, g);
    S("path", { d, fill: "url(#needles)", stroke: "#0b3a20", "stroke-width": 1, "stroke-linejoin": "round" }, g);
    for (let i = 0; i < 30 + L.k * 14; i++) {         // needle texture
      const t = rnd(.12, .97), y = L.apex + h * t, x = CX + rnd(-1, 1) * L.half * t * .88, dir = x < CX ? -1 : 1;
      S("path", { d: `M${f1(x)} ${f1(y)} l${f1(dir * rnd(3, 6))} ${f1(rnd(3, 6))}`, stroke: pick(["#3fa45f", "#1f7a42", "#5cc07a", "#145c31"]),
        "stroke-width": 1.3, "stroke-linecap": "round", opacity: .7 }, g);
    }
    for (const [x, y] of tips) {                      // snow resting on the bough tips
      if (Math.random() > .5) continue;
      const w = rnd(9, 14), top = rnd(3, 4.5);
      S("path", { d: `M${f1(x - w / 2)} ${f1(y - 3)} q${f1(w / 2)} -${f1(top)} ${f1(w)} 0 q-${f1(w / 2)} 2 -${f1(w)} 0Z`, fill: "#eef5ff", opacity: .92 }, g);
    }
    for (let i = 0; i < 3 + L.k; i++) {               // a dusting of snow on top of the bough
      const { x, y } = spotIn(L, .3, .8, .7);
      S("ellipse", { cx: f1(x), cy: f1(y), rx: f1(rnd(3, 6)), ry: f1(rnd(1.2, 2)), fill: "#e8f1ff", opacity: .55 }, g);
    }
    R.layers[L.k] = g;
  }

  const deco = S("g", {}, svg);
  for (let k = 1; k < 6; k++) {                       // golden bead garlands
    const L = LAYERS[k], h = L.bottom - L.apex;
    const x1 = CX - L.half * .42 * .92, y1 = L.apex + h * .42, x2 = CX + L.half * .66 * .92, y2 = L.apex + h * .66;
    const path = S("path", { d: `M${f1(x1)} ${f1(y1)} Q${CX} ${f1((y1 + y2) / 2 + 18)} ${f1(x2)} ${f1(y2)}`, fill: "none", stroke: "#f2c14e", "stroke-width": 1.4, opacity: 0 }, deco);
    R.garlands.push({ path, beads: [] });
  }
  R.deco = deco;

  for (let i = 0; i < 46; i++) {                      // fairy lights
    const L = LAYERS[Math.floor(Math.sqrt(Math.random()) * 6)], { x, y } = spotIn(L, .25, .92, .8);
    const c = pick(["#fff3c4", "#ff4d5e", "#ffc93c", "#5ec8ff", "#ff8fd1", "#fff3c4"]);
    const g = S("g", { class: "light" }, deco);
    g.style.transformOrigin = `${f1(x)}px ${f1(y)}px`;
    const halo = S("circle", { cx: f1(x), cy: f1(y), r: 5.5, fill: c, filter: "url(#blur3)", class: "halo" }, g);
    halo.style.animationDelay = `${rnd(0, 1.5).toFixed(2)}s`;
    S("circle", { cx: f1(x), cy: f1(y), r: 2.1, fill: c }, g);
    S("circle", { cx: f1(x - .5), cy: f1(y - .5), r: .8, fill: "#fff", opacity: .9 }, g);
    R.lights.push(g);
  }

  for (let i = 0; i < 13; i++) {                      // baubles
    const L = LAYERS[1 + Math.floor(Math.sqrt(Math.random()) * 5)], { x, y } = spotIn(L, .55, .9, .75), r = rnd(4.5, 6.8);
    const c = pick(["#d62839", "#f4b400", "#1e88e5", "#c9c9e0", "#e056a0", "#8e44ad"]);
    const outer = S("g", { class: "orn" }, deco), sw = S("g", { class: "swing" }, outer);
    sw.style.transformOrigin = `${f1(x)}px ${f1(y - r - 4)}px`;
    sw.style.animationDelay = `${rnd(0, 2).toFixed(2)}s`;
    S("line", { x1: f1(x), y1: f1(y - r - 5), x2: f1(x), y2: f1(y - r), stroke: "#eee", "stroke-width": .7 }, sw);
    S("rect", { x: f1(x - 1.8), y: f1(y - r - 1.8), width: 3.6, height: 2.4, rx: .6, fill: "#d4af37" }, sw);
    S("circle", { cx: f1(x), cy: f1(y), r: f1(r), fill: c }, sw);
    S("circle", { cx: f1(x - r * .35), cy: f1(y - r * .35), r: f1(r * .3), fill: "#fff", opacity: .6 }, sw);
    R.orns.push(outer);
  }

  const star = S("g", { id: "star" }, svg);           // the star, with rays and a glow
  star.style.transformOrigin = "150px 26px";
  const rays = S("g", { class: "rays" }, star);
  rays.style.transformOrigin = "150px 26px";
  for (let i = 0; i < 12; i++) {
    const len = i % 2 ? 26 : 38;
    S("path", { d: `M150 26 L147.6 ${26 - len} L152.4 ${26 - len} Z`, fill: "#fff2b3", opacity: i % 2 ? .3 : .5, transform: `rotate(${i * 30} 150 26)` }, rays);
  }
  S("circle", { cx: 150, cy: 26, r: 20, fill: "#ffd86b", filter: "url(#blur8)", class: "star-halo" }, star);
  const body = S("g", { class: "star-body" }, star);
  body.style.transformOrigin = "150px 26px";
  const pts = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 7.5 : 17, a = -Math.PI / 2 + i * Math.PI / 5; return `${f1(150 + Math.cos(a) * r)},${f1(26 + Math.sin(a) * r)}`; }).join(" ");
  S("polygon", { points: pts, fill: "url(#goldStar)", stroke: "#fff5c0", "stroke-width": 1.2, "stroke-linejoin": "round" }, body);
  S("circle", { cx: 145.5, cy: 21, r: 2.4, fill: "#fff", opacity: .85 }, body);
  R.star = star; R.starBody = body;

  R.seed = S("g", { class: "seed" }, svg);            // the magic seed that falls from the sky
  S("circle", { cx: 150, cy: 404, r: 11, fill: "#fff1a8", filter: "url(#blur3)" }, R.seed);
  S("circle", { cx: 150, cy: 404, r: 3.6, fill: "#fff" }, R.seed);
  return R;
}

/* =====================  Creator mode  ===================== */
const params = new URLSearchParams(location.search);
const to = (params.get("to") || "").trim().slice(0, 30);
const from = (params.get("from") || "").trim().slice(0, 30);

if (!to) setupCreator(); else setupScene();

function setupCreator() {
  $("creator").classList.remove("hidden");
  $("makeBtn").onclick = () => {
    const name = $("toInput").value.trim();
    if (!name) return $("toInput").focus();
    const u = new URL(location.href.split(/[?#]/)[0]);
    u.searchParams.set("to", name);
    const f = $("fromInput").value.trim();
    if (f) u.searchParams.set("from", f);
    $("linkOut").value = u.href;
    $("previewLink").href = u.href;
    $("result").classList.remove("hidden");
    const c = centerOf($("makeBtn")); burst(c.x, c.y, 40, 5, true);
  };
  $("copyBtn").onclick = async () => {
    $("linkOut").select();
    try { await navigator.clipboard.writeText($("linkOut").value); } catch { document.execCommand("copy"); }
    $("copyBtn").textContent = "Copied ✓";
    setTimeout(() => $("copyBtn").textContent = "Copy link", 1500);
  };
}

/* =====================  The surprise  ===================== */
function setupScene() {
  $("scene").classList.remove("hidden");
  document.title = `A Little Christmas Magic for ${to}`;
  $("introName").textContent = `Psst… ${to} 🤫`;
  $("greet").dataset.text = `Dear ${to},`;
  $("sign").dataset.text = from ? `With love, ${from} ❤️` : "With love ❤️";
  $("envTo").textContent = `For ${to} 💌`;
  $("replay").onclick = () => location.reload();
  const R = buildTree($("tree"));

  const mute = $("mute");
  mute.onclick = () => { const m = Music.toggleMute(); mute.textContent = m ? "🔇" : "🔊"; mute.setAttribute("aria-label", m ? "Play music" : "Mute music"); };

  // browsers only allow sound after a tap, so the magic starts with one
  $("startBtn").onclick = () => {
    Music.init();
    Music.begin();
    Music.padStart();
    const c = centerOf($("startBtn")); burst(c.x, c.y, 60, 6);
    $("start").classList.add("out");
    setTimeout(() => $("start").classList.add("hidden"), 700);
    mute.classList.remove("hidden");
    $("intro").classList.remove("hidden");
    growTree(R).then(() => setupGift());
  };
}

async function growTree(R) {
  await wait(2900);
  $("intro").classList.add("out");
  await wait(400);

  // a glowing seed drifts down from the sky…
  R.seed.classList.add("fall");
  Music.seedFall(1.4);
  const stopSeed = trailOn(R.seed, 3);
  await wait(1400);
  stopSeed();
  const s = centerOf(R.seed); burst(s.x, s.y, 45, 4);
  Music.seedLand();
  R.seed.classList.add("gone");

  // …and a fir tree springs up, bough by bough, each one a note higher
  R.trunk.classList.add("grow");
  await wait(420);
  for (let k = 5; k >= 0; k--) { R.layers[k].classList.add("grow"); Music.layer(5 - k); await wait(280); }
  await wait(650);

  // garlands of golden beads
  for (const g of R.garlands) {
    const len = g.path.getTotalLength();
    for (let l = 0; l <= len; l += 7.5) {
      const p = g.path.getPointAtLength(l);
      g.beads.push(S("circle", { cx: f1(p.x), cy: f1(p.y), r: 1.8, fill: pick(["#ffe08a", "#fff4c9", "#f5b700"]), class: "bead" }, R.deco));
    }
  }
  R.deco.append(...R.lights, ...R.orns);   // keep lights & baubles above the garlands
  for (const g of R.garlands) {
    g.beads.forEach((b, i) => setTimeout(() => b.classList.add("on"), i * 14));
    Music.beads();
    await wait(230);
  }

  // fairy lights pop on one by one, twinkling like little bells
  R.lights.forEach((l, i) => setTimeout(() => { l.classList.add("on"); if (i % 2 === 0) Music.light(); }, i * 32));
  await wait(R.lights.length * 32 + 200);

  // baubles bounce into place
  R.orns.forEach((o, i) => setTimeout(() => { o.classList.add("on"); Music.orn(); }, i * 110));
  await wait(R.orns.length * 110 + 500);

  // the star shoots up and lands in a burst of glitter… and the music begins
  R.star.classList.add("fly");
  Music.starRise(1.4);
  const stopStar = trailOn(R.starBody, 4);
  await wait(1500);
  stopStar();
  const c = centerOf(R.starBody);
  burst(c.x, c.y, 90, 6);
  Music.starLand();
  setTimeout(() => Music.jingleBells(), 900);
  $("tree").classList.add("jiggle");
  emitters.push(() => {                       // never-ending glitter from the star
    const p = centerOf(R.starBody);
    if (Math.random() < .6) { const a = rnd(0, 6.3), r = rnd(4, 32); sparkle(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, { vy: rnd(-.2, .7), max: rnd(40, 80), s: rnd(.8, 2.2) }); }
    if (Math.random() < .07) sparkle(p.x + rnd(-10, 10), p.y + 10, { vy: rnd(.8, 1.3), vx: rnd(-.5, .5), max: 200, s: rnd(1, 1.8) });
  });
  await wait(1100);

  // a glitter comet spirals down the tree to the snow…
  const w = $("giftWrap").getBoundingClientRect();
  Music.comet(1.3);
  await comet(centerOf(R.starBody), { x: w.left + w.width / 2, y: w.top + 42 }, 1300, $("tree").getBoundingClientRect().width * .35);
}

function setupGift() {
  const gift = $("gift"), hint = $("hint");
  const gc = centerOf($("giftWrap"));
  burst(gc.x, gc.y - 20, 40, 5);
  gift.classList.add("show");
  Music.giftAppear();
  setTimeout(() => { gift.classList.replace("show", "ready"); }, 950);
  hint.textContent = `The star left something under the tree for you, ${to} 👀`;
  setTimeout(() => hint.classList.add("on"), 600);

  let taps = 0, opened = false;
  gift.onclick = async () => {
    if (opened || !gift.classList.contains("ready")) return;
    taps++;
    const c = centerOf(gift);
    burst(c.x, c.y, 10 + taps * 10, 2 + taps);
    if (taps < 2) {          // the first tap only wiggles it; the second one opens it
      Music.tap(taps);
      gift.classList.remove("wiggle"); reflow(gift); gift.classList.add("wiggle");
      hint.textContent = "Ooh… it’s wrapped really tight! One more tap ✨";
      return;
    }
    opened = true;
    gift.classList.add("open");
    hint.classList.remove("on");
    Music.giftOpen();
    burst(c.x, c.y - 20, 140, 9, true);
    await wait(650);
    showEnvelope(c);
  };
}

function showEnvelope(from) {
  const env = $("envelope");
  env.classList.remove("hidden");
  const dx = from.x - innerWidth / 2, dy = from.y - innerHeight / 2;
  env.style.transition = "none";
  env.style.transform = `translate(-50%, -50%) translate(${dx}px, ${dy}px) scale(.12) rotate(-25deg)`;
  reflow(env);
  env.style.transition = "transform 1.2s cubic-bezier(.2, .9, .3, 1.15)";
  env.style.transform = "translate(-50%, -50%)";
  const stop = trailOn(env, 3);
  setTimeout(stop, 1100);

  let opened = false;
  const open = async () => {
    if (opened) return;
    opened = true;
    Music.envelope();
    env.classList.add("open");
    const c = centerOf(env); burst(c.x, c.y, 50, 5);
    await wait(1400);
    env.classList.add("away");
    await wait(300);
    typeLetter();
  };
  env.onclick = open;
  env.onkeydown = e => { if (e.key === "Enter" || e.key === " ") open(); };
}

async function typeLetter() {
  const letter = $("letter");
  const els = [...letter.querySelectorAll("[data-text]")];
  // reserve the full space first so the card never jumps while typing
  const rows = els.map(el => {
    el.textContent = "";
    const shown = document.createElement("span"), ghost = document.createElement("span");
    shown.className = "shown"; ghost.className = "ghost";
    ghost.textContent = el.dataset.text;
    el.append(shown, ghost);
    return { el, shown, ghost, chars: Array.from(el.dataset.text) };
  });
  let skip = false;
  letter.onclick = e => { if (e.target.id !== "replay") skip = true; };
  letter.classList.remove("hidden");
  Music.wishYou();   // the music softens into "We Wish You a Merry Christmas"
  await wait(1000);

  for (const r of rows) {
    r.el.classList.add("typing");
    for (let i = 0; i < r.chars.length && !skip; i++) {
      r.shown.textContent += r.chars[i];
      r.ghost.textContent = r.chars.slice(i + 1).join("");
      await wait(/[,.!…]/.test(r.chars[i]) ? 170 : 34);
    }
    r.shown.textContent = r.el.dataset.text; r.ghost.textContent = "";
    r.el.classList.remove("typing");
    if (r.el.classList.contains("finale")) celebrate(letter);
    if (!skip) await wait(320);
  }
  $("replay").classList.remove("hidden");
}

function celebrate(letter) {
  Music.finale();
  const b = letter.getBoundingClientRect();
  [[b.left - 10, b.top + 40], [b.right + 10, b.top + 40], [b.left - 10, b.bottom - 40], [b.right + 10, b.bottom - 40]]
    .forEach(([x, y], i) => setTimeout(() => burst(x, y, 50, 6, true), i * 180));
}
