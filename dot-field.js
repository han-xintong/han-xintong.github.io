/* Homepage dot field: one set of dots for the whole page.
   At rest the dots form a grid behind the text and give way to the pointer.
   Part of them gathers into figures: the He Tu in the open space of the hero,
   turning into the Luo Shu, then, behind the publications, a figure drawn from
   the paper being hovered, focused or read. Afterwards the dots return to the
   grid. Paper figures use only quantities verified for the detail-page figures
   (app/publication-figures.ts). The page is complete without this script. */
(() => {
  "use strict";
  const doc = document, root = doc.documentElement;
  const heroSlot = doc.querySelector('[data-field-slot="hero"]');
  if (!heroSlot || !doc.createElement("canvas").getContext) return;
  const cards = [...doc.querySelectorAll(".publication-card[data-figure]")];
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let still = motion.matches;

  const canvas = doc.createElement("canvas");
  canvas.className = "field-ground"; canvas.setAttribute("aria-hidden", "true");
  doc.body.prepend(canvas);
  const ctx = canvas.getContext("2d");
  root.classList.add("field-ready");

  const clamp = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v;
  const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a.toFixed(3)})`;
  const rand = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  // Fire → earth → metal.
  const EARTH = [114, 81, 57], TERRA = [152, 70, 47], CLAY = [176, 98, 60], GOLD = [184, 138, 58], PALE = [206, 160, 80];

  /* ================= figures, in plate units (x, y in [-1, 1], y up) ================= */
  // Point kinds: 0 filled (dark, yin), 1 ring (light, yang), 2 accent, 3 muted.
  // Each point is one field dot; s scales its drawn size (1 ≈ 2.6 px at full size).
  function Figure() { this.x = []; this.y = []; this.k = []; this.g = []; this.s = []; this.lines = []; this.groups = 0; }
  Figure.prototype.pt = function (x, y, k, g, s = 1.6) { this.x.push(x); this.y.push(y); this.k.push(k); this.g.push(g); this.s.push(s); };
  Figure.prototype.dot = function (cx, cy, s, k, g) { this.pt(cx, cy, k, g, s); };
  Figure.prototype.chain = function (pts) { for (let i = 1; i < pts.length; i++) this.lines.push([...pts[i - 1], ...pts[i]]); };
  // One numeral of He Tu / Luo Shu: dots joined by a line ("chain"), a cross
  // from the centre ("star"), or a closed ring of lines ("loop"), as in the old charts.
  Figure.prototype.number = function (pts, k, join = "chain") {
    const g = this.groups++;
    for (const [x, y] of pts) this.dot(x, y, 3.3, k, g);
    if (join === "star") for (const p of pts.slice(1)) this.lines.push([...pts[0], ...p]);
    else this.chain(join === "loop" ? [...pts, pts[0]] : pts);
  };
  const row = (n, cx, cy, s) => Array.from({ length: n }, (_, i) => [cx + (i - (n - 1) / 2) * s, cy]);
  const col = (n, cx, cy, s) => Array.from({ length: n }, (_, i) => [cx, cy + (i - (n - 1) / 2) * s]);
  const parity = n => n % 2 ? 1 : 0; // odd numbers are light (yang), even dark (yin)
  // A corner numeral of the Luo Shu: `n` dots along the diagonal toward the centre,
  // `across` rows wide, listed in the order they are joined.
  const radial = (n, across, cx, cy, s) => {
    const L = Math.hypot(cx, cy), ux = -cx / L, uy = -cy / L, out = [];
    for (let r = 0; r < across; r++) {
      const line = Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * s, (r - (across - 1) / 2) * s]);
      out.push(...(r % 2 ? line.reverse() : line));
    }
    return out.map(([a, b]) => [ux * a - uy * b, uy * a + ux * b]);
  };

  const figures = {
    hetu() { // south at the top: 2/7 south, 1/6 north, 3/8 east (left), 4/9 west (right), 5/10 centre
      const f = new Figure(), s = .085;
      f.number([[0, 0], [0, s], [0, -s], [-s, 0], [s, 0]], 1, "star");
      f.number([...row(5, 0, .22, .11), ...row(5, 0, -.22, .11).reverse()], 0, "loop"); // ten: a square around the five
      f.number(row(2, 0, .44, s), 0); f.number(row(7, 0, .66, s), 1);
      f.number(row(1, 0, -.44, s), 1); f.number(row(6, 0, -.66, s), 0);
      f.number(col(3, -.44, 0, s), 1); f.number(col(8, -.66, 0, s), 0);
      f.number(col(4, .44, 0, s), 0); f.number(col(9, .66, 0, s), 1);
      return f;
    },
    luoshu() { // 4 9 2 / 3 5 7 / 8 1 6, nine at the top
      const f = new Figure(), c = .62, s = .085;
      const at = { 4: [-c, c], 9: [0, c], 2: [c, c], 3: [-c, 0], 5: [0, 0], 7: [c, 0], 8: [-c, -c], 1: [0, -c], 6: [c, -c] };
      // Odd numerals stand on the four sides (three and seven upright); even ones sit in
      // the corners, turned along the diagonal toward the centre, closed into rings.
      const w = s * 1.3, shape = { 1: () => [[0, 0]], 2: () => radial(2, 1, c, c, s), 3: () => col(3, 0, 0, s), 4: () => radial(2, 2, -c, c, s),
        5: () => [[0, 0], [-w, 0], [w, 0], [0, w], [0, -w]], 6: () => radial(3, 2, c, -c, s), 7: () => col(7, 0, 0, s * .82),
        8: () => radial(4, 2, -c, -c, s), 9: () => row(9, 0, 0, s * .72) };
      const join = { 4: "loop", 6: "loop", 8: "loop", 5: "star" };
      for (let n = 1; n <= 9; n++) f.number(shape[n]().map(([x, y]) => [x + at[n][0], y + at[n][1]]), parity(n), join[n]);
      return f;
    },
    // Paper figures animate in cycles. move(t, X, Y, V, glow) places the dots for time t,
    // hides dots by setting V = 0 (they return to the grid) and may return moving lines.
    // `still` is the time shown when motion is reduced.
    referral() { // a subscription cycle: each referred-in customer is tethered to a referrer and renews with them
      const f = new Figure(), R = .8, pairs = 6;
      const ring = f.groups++;
      for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2; f.pt(Math.cos(a) * R, Math.sin(a) * R, 3, ring, 1.4); }
      const gate = f.groups++;
      for (const d of [-.07, 0, .07]) f.pt(d, R + .1, 2, gate, 1.7); // the renewal point
      const start = f.x.length;
      for (let i = 0; i < pairs; i++) { f.pt(0, 0, 0, f.groups++, 4.4); f.pt(0, 0, 1, f.groups++, 3.9); }
      f.still = .6;
      f.move = (t, X, Y, V, glow) => {
        const lines = [];
        for (let i = 0; i < pairs; i++) {
          const a = Math.PI / 2 + .5 - i / pairs * Math.PI * 2 - t * .38, b = a + .3, j = start + i * 2;
          X[j] = Math.cos(a) * R; Y[j] = Math.sin(a) * R;
          X[j + 1] = Math.cos(b) * (R - .24); Y[j + 1] = Math.sin(b) * (R - .24);
          lines.push([X[j], Y[j], X[j + 1], Y[j + 1]]);
          glow[f.g[j]] = clamp((Math.cos(a - Math.PI / 2) - .95) * 20, 0, 1);
          glow[f.g[j + 1]] = clamp((Math.cos(b - Math.PI / 2) - .95) * 20, 0, 1);
        }
        glow[gate] = Math.max(...Array.from({ length: pairs * 2 }, (_, i) => glow[f.g[start + i]]));
        return lines;
      };
      return f;
    },
    channels() { // tea leaves a mountain by two roads; the online road fills (100 → 116.6) as the offline road thins (100 → 84.5)
      const f = new Figure(), hill = f.groups++;
      for (let r = 0; r < 9; r++) for (let c = 0; c <= 8 - r; c++) f.pt(-.98 + c * .085 + r * .0425, -.55 + r * .1, 0, hill, 1.8); // the tea mountain
      const foot = [-.18, -.5], shop = [.86, -.55], web = [.86, .5];
      const road = (u, up) => up
        ? [(1 - u) ** 2 * foot[0] + 2 * (1 - u) * u * .3 + u * u * web[0], (1 - u) ** 2 * foot[1] + 2 * (1 - u) * u * .75 + u * u * web[1]]
        : [foot[0] + (shop[0] - foot[0]) * u, foot[1] + (shop[1] - foot[1]) * u + Math.sin(Math.PI * u) * .06];
      for (const up of [false, true]) for (let i = 1; i <= 24; i++) f.lines.push([...road((i - 1) / 24, up), ...road(i / 24, up)]);
      const stall = f.groups++;
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) f.pt(shop[0] + (i - 1) * .07, shop[1] + .1 + j * .07, 0, stall, 2); // the market stall
      const node = f.groups++;
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; f.pt(web[0] + Math.cos(a) * .1, web[1] + Math.sin(a) * .1, 2, node, 1.5); } // the online market
      f.pt(web[0], web[1], 2, node, 3.4);
      const base = 24, roads = [[false, 0, 84.5], [true, 2, 116.6]].map(([up, k, end]) => {
        const at = f.x.length, n = Math.ceil(base * Math.max(end, 100) / 100);
        for (let i = 0; i < n; i++) f.pt(0, 0, k, f.groups, 1.9);
        f.groups++;
        return { up, at, n, end };
      });
      f.still = 5.5;
      f.move = (t, X, Y, V, glow) => {
        const q = t % 9 / 9, m = easeInOut(clamp((q - .12) / .5, 0, 1)) * (q < .95 ? 1 : 0);
        for (const r of roads) {
          const live = Math.round(base * (100 + (r.end - 100) * m) / 100);
          for (let i = 0; i < r.n; i++) {
            const u = (t * .16 + i / r.n) % 1, [px, py] = road(u, r.up);
            X[r.at + i] = px; Y[r.at + i] = py; V[r.at + i] = (i * .618) % 1 < live / r.n ? 1 : 0; // thin evenly, not in a block
          }
        }
        glow[node] = clamp(Math.sin(t * 3) * .5 + m * .2, 0, .3);
      };
      return f;
    },
    subjects() { // an online class feeds two subjects: dots split 12.3 : 3.8, and the gains stand at 12.3 and 3.8 points
      const f = new Figure(), s = .075, base = -.72, unit = 1.3 / 12.3, cols = 4, frame = f.groups++;
      const sx0 = -.98, sx1 = -.34, sy0 = -.22, sy1 = .3, screen = [(sx0 + sx1) / 2, (sy0 + sy1) / 2];
      for (let x = sx0; x <= sx1 + 1e-6; x += .08) { f.pt(x, sy0, 3, frame, 1.4); f.pt(x, sy1, 3, frame, 1.4); }
      for (let y = sy0 + .08; y < sy1 - 1e-6; y += .08) { f.pt(sx0, y, 3, frame, 1.4); f.pt(sx1, y, 3, frame, 1.4); }
      f.lines.push([sx0 - .08, sy0 - .1, sx1 + .08, sy0 - .1], [sx0, sy0, sx0 - .08, sy0 - .1], [sx1, sy0, sx1 + .08, sy0 - .1]);
      const cols3 = [[.2, 12.3, 2], [.72, 3.8, 0]].map(([cx, v, k]) => {
        const g = f.groups++, rows = Math.floor(v * unit / s) + 1;
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) f.pt(cx + (c - (cols - 1) / 2) * s, base + r * s, k, g, 1.9);
        return { cx, top: base + (rows - 1) * s + .07, g };
      });
      f.lines.push([0, base - s * .6, .95, base - s * .6]);
      const flow = f.x.length, n = 54, share = 12.3 / (12.3 + 3.8), fg = f.groups++;
      for (let i = 0; i < n; i++) f.pt(0, 0, 1, fg, 1.6);
      f.still = 1;
      f.move = (t, X, Y) => {
        for (let i = 0; i < n; i++) {
          const to = (i * .618) % 1 < share ? cols3[0] : cols3[1]; // golden-ratio spacing keeps the split even in time
          const u = (t * .3 + i / n) % 1, cx = (screen[0] + to.cx) / 2, cy = Math.max(sy1, to.top) + .55;
          X[flow + i] = (1 - u) ** 2 * screen[0] + 2 * (1 - u) * u * cx + u * u * to.cx;
          Y[flow + i] = (1 - u) ** 2 * screen[1] + 2 * (1 - u) * u * cy + u * u * to.top;
        }
      };
      return f;
    },
    classmates() { // a running track: classmates join one after another and the pack grows
      const f = new Figure(), lane = (u, k) => { const a = u * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a); return [.88 * k * Math.sign(c) * Math.abs(c) ** .5, .52 * k * Math.sign(sn) * Math.abs(sn) ** .5]; };
      const track = f.groups++;
      for (const k of [1, .76]) for (let i = 0; i < 64; i++) { const [px, py] = lane(i / 64, k); f.pt(px, py, 3, track, 1.4); }
      const start = f.x.length, runners = 18;
      for (let j = 0; j < runners; j++) f.pt(0, 0, j ? 2 : 0, f.groups++, j ? 3.2 : 4);
      f.still = 6.5;
      f.move = (t, X, Y, V) => {
        const q = t % 10 / 10, joined = 1 + Math.floor(clamp(q / .62, 0, 1) * (runners - 1));
        for (let j = 0; j < runners; j++) {
          const [px, py] = lane((t * .075 - j * .028) % 1 + 1, .88);
          X[start + j] = px; Y[start + j] = py; V[start + j] = j < joined && q < .94 ? 1 : 0;
        }
      };
      return f;
    },
    tariffs() { // a probe searches 100 tariff plans; three combine a welfare gain with little change in use
      const f = new Figure(), s = .175, cell = (j, i) => [(i - 4.5) * s, (4.5 - j) * s];
      const snake = k => { const j = Math.floor(k / 10), i = j % 2 ? 9 - k % 10 : k % 10; return [j, i]; };
      for (let j = 0; j < 10; j++) for (let i = 0; i < 10; i++) f.dot(...cell(j, i), 2, 3, j * 10 + i); // groups 0–99: the plans
      f.groups = 100;
      const wins = [[0, 7], [1, 4], [2, 1]].map(([j, i]) => {
        const at = f.x.length, g = f.groups++;
        f.pt(...cell(j, i), 2, g, 4.6);
        for (let a = 0; a < 12; a++) f.pt(0, 0, 2, g, 1.2);
        let k = 0; while (snake(k)[0] !== j || snake(k)[1] !== i) k++;
        return { at, k, xy: cell(j, i) };
      });
      const probe = f.x.length, pg = f.groups++;
      for (let a = 0; a < 12; a++) f.pt(0, 0, 1, pg, 1.3);
      f.still = 9;
      f.move = (t, X, Y, V, glow) => {
        const T = 11, q = t % T, pos = Math.min(99, q * 11), k0 = Math.floor(pos), frac = pos - k0;
        const [ja, ia] = snake(k0), [jb, ib] = snake(Math.min(99, k0 + 1)), a = cell(ja, ia), b = cell(jb, ib);
        const px = a[0] + (b[0] - a[0]) * frac, py = a[1] + (b[1] - a[1]) * frac, scanning = q * 11 < 100;
        for (let k = 0; k <= k0; k++) { const [j, i] = snake(k); glow[j * 10 + i] = clamp(1 - (pos - k) / 4, 0, 1) * (scanning ? 1 : 0); }
        for (let m = 0; m < 12; m++) { const ang = m / 12 * Math.PI * 2 + t * 2; X[probe + m] = px + Math.cos(ang) * .07; Y[probe + m] = py + Math.sin(ang) * .07; V[probe + m] = scanning ? 1 : 0; }
        const found = [];
        for (const w of wins) {
          const age = pos - w.k, shown = age >= 0 && q < T - .4 ? 1 : 0, r = .05 + .05 * clamp(age / 3, 0, 1);
          V[w.at] = shown;
          for (let m = 0; m < 12; m++) { const ang = m / 12 * Math.PI * 2 - t * .6; X[w.at + 1 + m] = w.xy[0] + Math.cos(ang) * r; Y[w.at + 1 + m] = w.xy[1] + Math.sin(ang) * r; V[w.at + 1 + m] = shown; }
          if (shown) found.push(w.xy);
        }
        const lines = [];
        for (let m = 1; m < found.length; m++) lines.push([...found[m - 1], ...found[m]]); // larger cuts pair with narrower tiers
        return lines;
      };
      return f;
    },
    badges() { // votes strike two contributors and each strike sends out an answer; the one with a badge sends fewer
      const f = new Figure(), hubs = [[-.48, 0, 14, 1], [.48, 0, 7, .5]], R = .34, per = 8;
      const parts = hubs.map(([hx, hy, max, rate]) => {
        const g = f.groups++; f.dot(hx, hy, 5, 0, g);
        const orbit = f.groups++;
        for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; f.pt(hx + Math.cos(a) * R, hy + Math.sin(a) * R, 3, orbit, 1); }
        const answers = f.x.length, ag = f.groups++;
        for (let i = 0; i < max; i++) f.pt(0, 0, 1, ag, 2.4);
        const votes = f.x.length, vg = f.groups++;
        for (let i = 0; i < per; i++) f.pt(0, 0, 2, vg, 1.7);
        return { hx, hy, max, rate, g, answers, votes };
      });
      const badge = f.x.length, bg = f.groups++;
      for (let i = 0; i < 16; i++) f.pt(0, 0, 2, bg, 1.5);
      f.still = 8;
      f.move = (t, X, Y, V, glow) => {
        const T = 10, q = t % T, speed = .32;
        for (const h of parts) {
          for (let i = 0; i < per; i++) { // votes fly in from all sides
            const u = (q * speed + i / per) % 1, ang = i * 2.4 + Math.floor(q * speed + i / per) * 1.3, d = 1.05 * (1 - u) + .06;
            X[h.votes + i] = h.hx + Math.cos(ang) * d; Y[h.votes + i] = h.hy + Math.sin(ang) * d; V[h.votes + i] = u < .94 && q < T - .6 ? 1 : 0;
          }
          const hits = Math.floor(q * speed * per), shown = Math.min(h.max, Math.floor(hits * h.rate));
          glow[h.g] = clamp(1 - ((q * speed * per) % 1) * 3, 0, 1);
          for (let i = 0; i < h.max; i++) { // answers circle their author, like a growing orbit
            const ang = i / h.max * Math.PI * 2 + t * .45;
            X[h.answers + i] = h.hx + Math.cos(ang) * R; Y[h.answers + i] = h.hy + Math.sin(ang) * R;
            V[h.answers + i] = i < shown && q < T - .6 ? 1 : 0;
          }
        }
        for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 - t * 1.1; X[badge + i] = .48 + Math.cos(a) * .13; Y[badge + i] = Math.sin(a) * .13; }
      };
      return f;
    },
  };
  const built = {};
  const figureOf = name => built[name] || (built[name] = figures[name] ? figures[name]() : figures.hetu());

  /* ================= particles ================= */
  let W = 0, H = 0, DPR = 1, small = false, SP = 22;
  let P = 0, hx, hy, x, y, vx, vy, spring, thr, pool, F = 0;
  function build() {
    W = root.clientWidth; H = window.innerHeight; DPR = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    small = W < 700; SP = small ? 20 : 22;
    const cols = Math.ceil(W / SP), rows = Math.ceil(H / SP);
    P = cols * rows;
    hx = new Float32Array(P); hy = new Float32Array(P); x = new Float32Array(P); y = new Float32Array(P);
    vx = new Float32Array(P); vy = new Float32Array(P); spring = new Float32Array(P); thr = new Float32Array(P);
    const r = rand(7);
    for (let j = 0, i = 0; j < rows; j++) for (let c = 0; c < cols; c++, i++) {
      hx[i] = x[i] = c * SP + SP / 2; hy[i] = y[i] = j * SP + SP / 2;
      spring[i] = .03 + r() * .05; thr[i] = r();
    }
    F = Math.min(P - 1, 900);
    const order = Array.from({ length: P }, (_, i) => i); // figure dots come from across the whole grid
    for (let i = P - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    pool = Int32Array.from(order.slice(0, F));
  }

  /* ================= input ================= */
  const pointer = { x: -1e4, y: -1e4, on: false };
  let hovered = null, focused = null, lastInput = 0, scrollV = 0, lastScroll = window.scrollY;
  addEventListener("pointermove", e => {
    if (e.pointerType === "touch") return;
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.on = true; lastInput = performance.now() / 1000; wake();
  }, { passive: true });
  doc.addEventListener("mouseout", e => { if (!e.relatedTarget) pointer.on = false; });
  addEventListener("scroll", () => { lastInput = performance.now() / 1000; wake(); }, { passive: true });
  addEventListener("resize", () => { build(); wake(); });
  for (const card of cards) {
    card.addEventListener("pointerenter", e => { if (e.pointerType !== "touch") { hovered = card; wake(); } });
    card.addEventListener("pointerleave", () => { if (hovered === card) hovered = null; wake(); });
    card.addEventListener("focusin", () => { focused = card; wake(); });
    card.addEventListener("focusout", () => { if (focused === card) focused = null; wake(); });
  }
  motion.addEventListener?.("change", e => { still = e.matches; wake(); });

  /* ================= placement and choice of figure ================= */
  const place = { x: 0, y: 0, r: 100, alpha: 1 };
  let gather = 0, readingCard = null, lastCard = null, introStart = -1, current = "hetu", changedAt = 0;
  function layout(now) {
    const hero = heroSlot.getBoundingClientRect();
    const top = hero.top + window.scrollY;
    const start = Math.max(0, top + hero.height / 2 - H * .5), end = top + hero.height * .9;
    const raw = clamp((window.scrollY - start) / Math.max(1, end - start), 0, 1);
    const p = still ? (raw > .5 ? 1 : 0) : easeInOut(raw);
    const heroR = Math.min(hero.width * .56, hero.height * .58);
    const paperX = small ? W * .68 : W * .83, paperY = small ? H * .32 : H * .5;
    const paperR = small ? W * .28 : Math.min(W * .155, H * .31);
    place.x = hero.left + hero.width / 2 + (paperX - hero.left - hero.width / 2) * p;
    place.y = hero.top + hero.height / 2 + (paperY - hero.top - hero.height / 2) * p;
    place.r = heroR + (paperR - heroR) * p;
    place.alpha = 1 - p * (small ? .45 : .3);
    let want = 1;
    if (cards.length && p > .5) { const last = cards[cards.length - 1].getBoundingClientRect(); if (last.bottom < H * .3) want = 0; }
    const intro = still ? 1 : clamp((now - introStart - .15) / 1.4, 0, 1);
    gather += (Math.min(want, intro) - gather) * (still ? 1 : .05);
    // The He Tu turns into the Luo Shu when the pointer reaches it or the reader starts to scroll.
    const overHero = pointer.on && pointer.x > hero.left - 40 && pointer.x < hero.right + 40 && pointer.y > hero.top && pointer.y < hero.bottom;
    let next = overHero || raw > .1 ? "luoshu" : heroSlot.dataset.figure || "hetu";
    if (hovered || focused) { lastCard = hovered || focused; next = lastCard.dataset.figure; }
    else if (p < .45) lastCard = null;
    else {
      let card = null;
      for (const c of cards) { const r = c.getBoundingClientRect(); if (r.top <= H * .45 && r.bottom >= H * .45) { card = c; break; } }
      if (card !== readingCard) { readingCard = card; if (card) lastCard = card; }
      if (lastCard) next = lastCard.dataset.figure;
    }
    if (next !== current) { current = next; changedAt = now; }
  }

  /* ================= the figure in space ================= */
  const view = { yaw: -.12, pitch: .1 };
  const D = 4.2;
  let TX = new Float32Array(1024), TY = new Float32Array(1024), LX = new Float32Array(1024), LY = new Float32Array(1024), VIS = new Uint8Array(1024), glow = new Float32Array(256), liveLines = [];
  function project(lx, ly, cy, sy, cp, sp) {
    const z1 = ly * sp, y1 = ly * cp, x2 = lx * cy + z1 * sy, z2 = -lx * sy + z1 * cy, s = D / (D - z2);
    return [place.x + x2 * s * place.r, place.y - y1 * s * place.r];
  }
  function targets(fig, now) {
    const n = fig.x.length;
    if (TX.length < n) { TX = new Float32Array(n); TY = new Float32Array(n); LX = new Float32Array(n); LY = new Float32Array(n); VIS = new Uint8Array(n); }
    for (let i = 0; i < n; i++) { LX[i] = fig.x[i]; LY[i] = fig.y[i]; VIS[i] = 1; }
    const t = still ? (fig.still ?? 0) : now;
    glow.fill(0);
    liveLines = fig.move ? fig.move(t, LX, LY, VIS, glow) || [] : [];
    if (fig.tick && !still) fig.tick(t, glow);
    const cy = Math.cos(view.yaw), sy = Math.sin(view.yaw), cp = Math.cos(view.pitch), sp = Math.sin(view.pitch);
    for (let i = 0; i < n; i++) {
      const breathe = still ? 0 : Math.sin(t * 1.3 + i * .37) * .006; // a slight shimmer, so the figure is never frozen
      [TX[i], TY[i]] = project(LX[i] + breathe, LY[i] + breathe * .6, cy, sy, cp, sp);
    }
    return { n, cy, sy, cp, sp };
  }

  /* ================= drawing ================= */
  const GRID = rgba(EARTH, .22), GRID_LIT = rgba(TERRA, .55);
  const KIND = [TERRA, GOLD, PALE, EARTH];
  function draw(fig, info) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const used = new Uint8Array(P), active = gather > 0;
    if (active) for (let n = 0; n < Math.min(info.n, F); n++) if (VIS[n] && gather > thr[pool[n]] * .9) used[pool[n]] = 1;
    ctx.fillStyle = GRID; ctx.beginPath();
    const lit = [];
    for (let i = 0; i < P; i++) {
      if (used[i]) continue;
      if (Math.abs(x[i] - hx[i]) + Math.abs(y[i] - hy[i]) > 3) { lit.push(i); continue; }
      ctx.rect(x[i] - .85, y[i] - .85, 1.7, 1.7);
    }
    ctx.fill();
    ctx.fillStyle = GRID_LIT; ctx.beginPath();
    for (const i of lit) ctx.rect(x[i] - 1, y[i] - 1, 2, 2);
    ctx.fill();
    if (!active) return;
    const a = place.alpha * clamp(gather * 1.4 - .2, 0, 1) * (still ? 1 : clamp((performance.now() / 1000 - changedAt) / .5, .25, 1));
    ctx.lineWidth = 1.1; ctx.strokeStyle = rgba(CLAY, .5 * a); ctx.beginPath();
    for (const [x1, y1, x2, y2] of fig.lines.concat(liveLines)) {
      const [a1, b1] = project(x1, y1, info.cy, info.sy, info.cp, info.sp), [a2, b2] = project(x2, y2, info.cy, info.sy, info.cp, info.sp);
      ctx.moveTo(a1, b1); ctx.lineTo(a2, b2);
    }
    ctx.stroke();
    // Dots: dark (yin) filled, light (yang) as open rings, accents filled gold.
    const zoom = clamp(place.r / 210, .62, 1.25), alphaAll = place.alpha;
    for (let n = 0; n < Math.min(info.n, F); n++) {
      const i = pool[n]; if (!used[i]) continue;
      const kind = fig.k[n], lift = glow[fig.g[n]], d = 2.6 * fig.s[n] * zoom * (1 + lift * .35), r = d / 2;
      const color = lift > .35 ? PALE : KIND[kind], alpha = (kind === 3 ? .6 : .95) * alphaAll;
      ctx.beginPath(); ctx.arc(x[i], y[i], r, 0, Math.PI * 2);
      if (kind === 1 && fig.s[n] > 2.5) { // an open circle, as in the old diagrams
        ctx.fillStyle = rgba([250, 247, 240], alphaAll); ctx.fill();
        ctx.lineWidth = Math.max(1, r * .32); ctx.strokeStyle = rgba(color, alpha); ctx.stroke();
      } else { ctx.fillStyle = rgba(color, alpha); ctx.fill(); }
    }
  }

  /* ================= frame loop ================= */
  let raf = 0, timer = 0;
  function wake() { if (!raf && !doc.hidden) { clearTimeout(timer); raf = requestAnimationFrame(frame); } }
  function frame(ms) {
    raf = 0;
    const now = ms / 1000;
    if (introStart < 0) { introStart = now; changedAt = now; }
    const sy = window.scrollY; scrollV += ((sy - lastScroll) - scrollV) * .25; lastScroll = sy;
    layout(now);
    const nx = pointer.on ? (pointer.x / W - .5) * 2 : Math.sin(now * .2) * .35;
    const ny = pointer.on ? (pointer.y / H - .5) * 2 : 0;
    view.yaw += ((still ? -.1 : -.1 + nx * .18) - view.yaw) * (still ? 1 : .05);
    view.pitch += ((still ? .08 : .08 + ny * .14) - view.pitch) * (still ? 1 : .05);
    const fig = figureOf(current), info = targets(fig, now);
    const R = small ? 90 : 120, R2 = R * R, push = pointer.on && !still;
    const slotOf = new Int32Array(P).fill(-1);
    for (let n = 0; n < Math.min(info.n, F); n++) slotOf[pool[n]] = n;
    let moving = 0;
    for (let i = 0; i < P; i++) {
      const n = slotOf[i], onFig = n >= 0 && VIS[n] && gather > thr[i] * .9;
      const gx = onFig ? TX[n] : hx[i], gy = onFig ? TY[n] : hy[i];
      if (still) { x[i] = gx; y[i] = gy; continue; }
      vx[i] = (vx[i] + (gx - x[i]) * spring[i]) * .8;
      vy[i] = (vy[i] + (gy - y[i]) * spring[i]) * .8 + (onFig ? 0 : scrollV * .012);
      if (push) {
        const dx = x[i] - pointer.x, dy = y[i] - pointer.y, d2 = dx * dx + dy * dy;
        if (d2 < R2 && d2 > 1) { const d = Math.sqrt(d2), f = (1 - d / R) ** 2 * (onFig ? .45 : 1.6); vx[i] += dx / d * f; vy[i] += dy / d * f; }
      }
      x[i] += vx[i]; y[i] += vy[i];
      moving += Math.abs(vx[i]) + Math.abs(vy[i]);
    }
    draw(fig, info);
    if (still && moving === 0 && now - introStart > 1) return;
    const busy = moving > P * .02 || now - lastInput < 1.2 || fig.move || fig.tick;
    if (busy || still) wake();
    else timer = setTimeout(wake, 1000 / 30);
  }
  doc.addEventListener("visibilitychange", () => { if (!doc.hidden) wake(); });
  build();
  wake();
})();

/* Local gold on the homepage's ink-colored text. Colored credits and links keep their own styles. */
(() => {
  "use strict";
  const hero = document.querySelector(".hero");
  if (!hero || hero.hasAttribute("data-ink-ready")) return;
  if (!CSS.supports("background-clip", "text") && !CSS.supports("-webkit-background-clip", "text")) return;
  const enabled = matchMedia("screen and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)");
  const fields = document.querySelectorAll([
    ".site-header .wordmark", ".hero h1", ".hero-intro p", ".hero .profile-links a", "main h2",
    ".publication-main h3 a", ".publication-main .authors strong", ".publication-main .takeaway",
    ".working-paper h3", ".working-paper > p:not(.authors)", ".brief-about p"
  ].join(","));
  let active = null;
  function clear() {
    if (!active) return;
    active.removeAttribute("data-ink-spot");
    active.style.removeProperty("--ink-x");
    active.style.removeProperty("--ink-y");
    active = null;
  }
  function follow(event) {
    const target = event.currentTarget;
    const field = target.closest(".publication-main h3") || target;
    if (!enabled.matches || event.pointerType !== "mouse" || event.buttons) {
      clear();
      return;
    }
    if (active !== field) {
      clear();
      active = field;
      field.setAttribute("data-ink-spot", "");
    }
    const box = field.matches(".authors strong") ? null : field.getBoundingClientRect();
    field.style.setProperty("--ink-x", (event.clientX - (box?.left ?? 0)) + "px");
    field.style.setProperty("--ink-y", (event.clientY - (box?.top ?? 0)) + "px");
  }
  hero.setAttribute("data-ink-ready", "");
  for (const field of fields) {
    field.addEventListener("pointermove", follow, { passive: true });
    for (const event of ["pointerleave", "pointerdown", "pointercancel"]) field.addEventListener(event, clear);
  }
  window.addEventListener("blur", clear);
  window.addEventListener("scroll", clear, { passive: true });
  enabled.addEventListener("change", clear);
})();
