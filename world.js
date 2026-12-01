// Background: a chalk globe, on fire, slowly spinning.
// Drawn like hand animation: ~12 drawings a second, flames re-drawn "on twos" in a looping set of 6 different drawings,
// every line is redrawn with fresh wobble and broken chalk pressure each frame.
(() => {
  const cv = document.getElementById("world");
  if (!cv) return;
  const ctx = cv.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const INK = "239,236,228";
  const D = Math.PI / 180;
  const TILT = 14 * D, cosT = Math.cos(TILT), sinT = Math.sin(TILT);

  let W, H, R, cx0, cy0, cx, cy, theta = 0, r = Math.random;

  const prng = s => () => {
    s |= 0; s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };

  const hero = cv.parentElement;
  let onScreen = true;

  function size() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = hero.clientWidth; H = hero.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    R = Math.min(W * 0.36, H * 0.33);
    cx0 = W / 2; cy0 = H * 0.53;
  }

  // Rough hand-sketched coastlines as [lon, lat]
  const lands = [
    { n: 44, p: [[-165,64],[-140,70],[-110,72],[-85,70],[-62,58],[-55,48],[-70,42],[-76,35],[-81,25],[-90,29],[-97,22],[-92,16],[-83,9],[-78,8],[-86,14],[-105,20],[-117,32],[-124,40],[-125,49],[-140,60]] },
    { n: 7, p: [[-55,60],[-45,60],[-20,70],[-22,82],[-50,82],[-60,76]] },
    { n: 28, p: [[-78,8],[-62,10],[-50,0],[-35,-6],[-40,-22],[-48,-28],[-58,-38],[-66,-46],[-70,-54],[-75,-48],[-73,-36],[-71,-18],[-81,-6]] },
    { n: 36, p: [[-17,21],[-10,32],[10,37],[32,31],[43,12],[51,12],[40,-5],[40,-16],[33,-26],[20,-35],[12,-17],[9,-1],[8,4],[-8,4],[-17,14]] },
    { n: 16, p: [[-10,36],[-9,43],[-2,48],[5,52],[10,56],[20,60],[30,70],[40,66],[40,55],[30,46],[28,41],[22,37],[12,38],[3,43]] },
    { n: 60, p: [[40,66],[70,73],[110,77],[140,72],[170,68],[160,58],[142,48],[130,35],[122,30],[120,22],[108,10],[100,2],[98,16],[88,22],[77,8],[70,22],[57,25],[50,30],[35,36],[28,41],[30,46],[40,55]] },
    { n: 14, p: [[114,-22],[122,-18],[136,-12],[142,-11],[153,-26],[150,-37],[140,-38],[130,-32],[115,-34]] }
  ];

  const inside = (pt, poly) => {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  };

  // Round off the coastlines (Chaikin corner cutting) so they read as hand-drawn curves rather than polygons
  const smooth = (pts, rounds) => {
    for (let k = 0; k < rounds; k++) {
      const o = [];
      pts.forEach((a, i) => {
        const b = pts[(i + 1) % pts.length];
        o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]);
      });
      pts = o;
    }
    return pts;
  };

  // Subdivide edges so coastlines curve around the sphere, and scatter stipple dots inside each landmass
  const rs = prng(42);
  lands.forEach(l => {
    const out = [], sm = smooth(l.p, 2);
    for (let i = 0; i < sm.length; i++) {
      const a = sm[i], b = sm[(i + 1) % sm.length];
      const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4));
      for (let s = 0; s < steps; s++) out.push([a[0] + (b[0] - a[0]) * s / steps, a[1] + (b[1] - a[1]) * s / steps]);
    }
    out.push(out[0]);
    l.line = out;
    const xs = l.p.map(q => q[0]), ys = l.p.map(q => q[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    l.dots = [];
    for (let tries = 0; l.dots.length < l.n && tries < 4000; tries++) {
      const pt = [x0 + rs() * (x1 - x0), y0 + rs() * (y1 - y0)];
      if (inside(pt, l.p)) l.dots.push(pt);
    }
  });

  function proj(lat, lon) {
    const p = lat * D, l = (lon + theta) * D;
    const x0 = Math.cos(p) * Math.sin(l), y0 = Math.sin(p), z0 = Math.cos(p) * Math.cos(l);
    return [cx + R * x0, cy - R * (y0 * cosT - z0 * sinT), y0 * sinT + z0 * cosT];
  }

  // A chalk stroke: short pieces with uneven pressure, width and a little wobble
  function chalk(pts, a, w, jit) {
    const n = pts.length;
    for (let i = 0; i < n - 1;) {
      const end = Math.min(i + 4, n - 1);
      ctx.beginPath();
      ctx.moveTo(pts[i][0] + (r() - .5) * jit, pts[i][1] + (r() - .5) * jit);
      for (let k = i + 1; k <= end; k++) ctx.lineTo(pts[k][0] + (r() - .5) * jit, pts[k][1] + (r() - .5) * jit);
      ctx.strokeStyle = "rgba(" + INK + "," + (a * (0.35 + 0.65 * r())).toFixed(3) + ")";
      ctx.lineWidth = w * (0.7 + 0.6 * r());
      ctx.stroke();
      i = end;
    }
  }

  // Draw only the front-facing runs of a lat/lon polyline
  function onGlobe(coords, a, w, jit) {
    let run = [];
    const flush = () => { if (run.length > 1) chalk(run, a, w, jit); run = []; };
    coords.forEach(c => {
      const q = proj(c[1], c[0]);
      if (q[2] > 0) run.push(q); else flush();
    });
    flush();
  }

  const bez = (p0, c1, c2, p1, n) => {
    const o = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t;
      o.push([
        u*u*u*p0[0] + 3*u*u*t*c1[0] + 3*u*t*t*c2[0] + t*t*t*p1[0],
        u*u*u*p0[1] + 3*u*u*t*c1[1] + 3*u*t*t*c2[1] + t*t*t*p1[1]
      ]);
    }
    return o;
  };

  // One flame tongue growing out of the globe's edge at angle a
  function tongue(a, hgt, half, sway, a0, lw) {
    const bx = Math.cos(a), by = Math.sin(a);
    let dx = bx, dy = by - 1;
    const m = Math.hypot(dx, dy); dx /= m; dy /= m;
    const px = -dy, py = dx;
    const mx = cx + R * 0.985 * bx, my = cy + R * 0.985 * by;
    const sw = sway * hgt;
    const P = (x, y, ox, oy) => [x + dx * ox + px * oy, y + dy * ox + py * oy];
    const b1 = P(mx, my, 0, -half), b2 = P(mx, my, 0, half);
    const tip = P(mx, my, hgt, sw * 0.35);
    const l1 = P(b1[0], b1[1], hgt * 0.5, -half * 0.6 + sw * 0.2), l2 = P(tip[0], tip[1], -hgt * 0.3, -half * 0.1 + sw * 0.2);
    const r1 = P(tip[0], tip[1], -hgt * 0.25, half * 0.3 + sw * 0.25), r2 = P(b2[0], b2[1], hgt * 0.4, half * 0.4 + sw * 0.1);
    const left = bez(b1, l1, l2, tip, 9), right = bez(tip, r1, r2, b2, 9);
    chalk(left.concat(right.slice(1)), a0, lw, 1.1);
    // inner flames, nested, each a little shorter and thinner
    [0.62, 0.3].forEach((s, k) => {
      const t2 = P(mx, my, hgt * s, sw * 0.3 * s);
      const c = bez(P(mx, my, 0, -half * s * 0.8), P(mx, my, hgt * s * 0.55, -half * s * 0.4 + sw * 0.15 * s),
                    P(t2[0], t2[1], -hgt * s * 0.3, sway * 0.1), t2, 7);
      const d = bez(t2, P(t2[0], t2[1], -hgt * s * 0.25, half * s * 0.2), P(mx, my, hgt * s * 0.5, half * s * 0.4), P(mx, my, 0, half * s * 0.8), 7);
      chalk(c.concat(d.slice(1)), a0 * (0.85 - k * 0.2), lw * 0.8, 0.9);
    });
  }

  const N = 46, N2 = 13;
  const tg = prng(7);
  const base = Array.from({ length: N }, (_, i) => ({ a: i / N * 2 * Math.PI + (tg() - .5) * .08, k: tg() }));
  const lick = Array.from({ length: N2 }, (_, i) => ({ a: (i + .5) / N2 * 2 * Math.PI + (tg() - .5) * .25, k: tg() }));
  const embers = Array.from({ length: 26 }, () => ({ a: tg() * 2 * Math.PI, ph: Math.floor(tg() * 20), life: 14 + Math.floor(tg() * 10), far: .25 + tg() * .55, sw: tg() * 6.28 }));

  function flames(f) {
    base.forEach((b, i) => {
      if (Math.sin(b.a) > .72) return;
      r = prng(f * 977 + i * 13 + 1);
      const up = Math.max(0, -Math.sin(b.a)), hs = .45 + .55 * up;
      tongue(b.a, R * (.07 + .15 * b.k) * hs * (.8 + .4 * r()), R * .052, (r() - .5) * 1.4, .5, 1.6);
    });
    lick.forEach((b, i) => {
      if (Math.sin(b.a) > .5) return;
      r = prng(f * 631 + i * 29 + 5);
      const up = Math.max(0, -Math.sin(b.a)), hs = .4 + .6 * up;
      tongue(b.a, R * (.2 + .2 * b.k) * hs * (.75 + .5 * r()), R * .045, (r() - .5) * 2.2, .4, 1.3);
    });
  }

  function sparks(tick) {
    embers.forEach(e => {
      r = prng(e.ph * 101 + tick);
      const age = (tick + e.ph) % e.life, t = age / e.life;
      const bx = Math.cos(e.a), by = Math.sin(e.a);
      if (by > .6) return;
      const x = cx + R * (1.04 * bx + Math.sin(e.sw + t * 5) * .05), y = cy + R * 1.04 * by - t * R * e.far;
      const len = 2 + r() * 3, ang = -1.3 + (r() - .5);
      chalk([[x, y], [x + Math.cos(ang) * len, y + Math.sin(ang) * len]], .55 * (1 - t), 1.4, .6);
    });
  }

  function globe(tick) {
    const g = (tick >> 1) % 3;
    r = prng(g * 7919 + 3);
    // limb: two loose passes, the second only partly drawn
    const ring = (rad, from, to, a) => {
      const pts = [];
      for (let t = from; t <= to; t += 4 * D) pts.push([cx + (rad + (r() - .5) * 2.4) * Math.cos(t), cy + (rad + (r() - .5) * 2.4) * Math.sin(t)]);
      chalk(pts, a, 1.8, .6);
    };
    ring(R, 0, 2 * Math.PI, .55);
    const s0 = r() * 6.28;
    ring(R + 4, s0, s0 + 3.6 + r() * 1.6, .35);

    for (let lon = -180; lon < 180; lon += 30) {
      const c = []; for (let lat = -90; lat <= 90; lat += 6) c.push([lon, lat]);
      onGlobe(c, .3, 1.1, .8);
    }
    for (let lat = -60; lat <= 60; lat += 30) {
      const c = []; for (let lon = -180; lon <= 180; lon += 6) c.push([lon, lat]);
      onGlobe(c, lat === 0 ? .42 : .3, lat === 0 ? 1.5 : 1.1, .8);
    }
    lands.forEach(l => {
      onGlobe(l.line, .75, 1.7, 1);
      l.dots.forEach(d => {
        const q = proj(d[1], d[0]);
        if (q[2] < .08) return;
        ctx.fillStyle = "rgba(" + INK + "," + (.18 + .35 * r() * q[2]).toFixed(2) + ")";
        ctx.fillRect(q[0] + (r() - .5), q[1] + (r() - .5), 1.5, 1.5);
      });
    });
  }

  function draw(tick) {
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    theta = tick * 1.5;
    // tiny camera shake, like a hand-drawn background that never sits perfectly still
    r = prng(tick + 99);
    cx = cx0 + (r() - .5) * 2; cy = cy0 + (r() - .5) * 2;
    globe(tick);
    flames(Math.floor(tick / 2) % 6);
    sparks(tick);
  }

  size();
  addEventListener("resize", () => { size(); draw(tick); });
  let tick = 0, last = 0;
  draw(0);
  if (reduce) return;

  const modal = document.getElementById("modal");
  new IntersectionObserver(e => { onScreen = e[0].isIntersecting; }).observe(hero);
  (function loop(t) {
    requestAnimationFrame(loop);
    if (document.hidden || !onScreen || (modal && modal.classList.contains("open")) || t - last < 83) return;
    last = t;
    draw(++tick);
  })(0);
})();
