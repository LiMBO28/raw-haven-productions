// Hero backdrop: a dark arena at entrance time. Two spotlights sweep through drifting haze, a silhouetted crowd fills
// the bottom, and camera flashes pop in the stands. Monochrome to match the badge. Canvas 2D, cheap, pauses off-screen.
(() => {
  const cv = document.getElementById("world");
  if (!cv) return;
  const ctx = cv.getContext("2d");
  const hero = cv.parentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let W = 0, H = 0, dpr = 1, onScreen = true;
  let crowd = [], flashes = [], haze = null;

  const rnd = (a, b) => a + Math.random() * (b - a);

  function build() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = hero.clientWidth; H = hero.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // crowd: three rows of heads and shoulders, back rows smaller and lighter (further into the haze)
    crowd = [];
    const rows = [
      { y: H * .88, s: 9, tone: 16 },
      { y: H * .93, s: 13, tone: 10 },
      { y: H * .99, s: 18, tone: 4 }
    ];
    for (const r of rows) {
      for (let x = -20; x < W + 20; x += r.s * rnd(1.5, 2.2)) {
        crowd.push({ x, y: r.y + rnd(-r.s * .35, r.s * .35), s: r.s * rnd(.85, 1.15), tone: r.tone,
          arm: Math.random() < .09 ? rnd(-.5, .5) : null, ph: rnd(0, 6.28) });
      }
    }

    // a pre-rendered haze texture, scrolled slowly each frame (much cheaper than per-frame noise)
    haze = document.createElement("canvas");
    const hw = 256, hh = 128;
    haze.width = hw; haze.height = hh;
    const h = haze.getContext("2d");
    for (let i = 0; i < 90; i++) {
      const x = rnd(0, hw), y = rnd(hh * .3, hh * .7), r = rnd(14, 34);   // keep blobs off the top/bottom so tiles have no hard edges
      for (const ox of [-hw, 0, hw]) {
        const g = h.createRadialGradient(x + ox, y, 0, x + ox, y, r);
        g.addColorStop(0, "rgba(255,255,255," + rnd(.05, .12).toFixed(3) + ")");
        g.addColorStop(1, "rgba(255,255,255,0)");
        h.fillStyle = g;
        h.fillRect(x + ox - r, y - r, r * 2, r * 2);
      }
    }
  }

  function beam(t, originX, phase, speed) {
    const ang = Math.sin(t * speed + phase) * .42 + Math.PI / 2;     // swing around straight down
    const len = H * 1.25, spread = .13;
    const ox = originX, oy = -20;
    const x1 = ox + Math.cos(ang - spread) * len, y1 = oy + Math.sin(ang - spread) * len;
    const x2 = ox + Math.cos(ang + spread) * len, y2 = oy + Math.sin(ang + spread) * len;
    const g = ctx.createLinearGradient(ox, oy, ox + Math.cos(ang) * len, oy + Math.sin(ang) * len);
    g.addColorStop(0, "rgba(239,236,228,.20)");
    g.addColorStop(.6, "rgba(239,236,228,.06)");
    g.addColorStop(1, "rgba(239,236,228,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2); ctx.closePath(); ctx.fill();
    // where the beam hits the floor, a soft pool of light on the crowd
    const fx = ox + Math.cos(ang) * (H * .9 / Math.sin(ang));
    const pool = ctx.createRadialGradient(fx, H * .9, 0, fx, H * .9, W * .18);
    pool.addColorStop(0, "rgba(239,236,228,.10)");
    pool.addColorStop(1, "rgba(239,236,228,0)");
    ctx.fillStyle = pool;
    ctx.fillRect(fx - W * .2, H * .6, W * .4, H * .5);
    // the lamp itself
    const lamp = ctx.createRadialGradient(ox, 0, 0, ox, 0, 60);
    lamp.addColorStop(0, "rgba(255,255,255,.5)");
    lamp.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = lamp;
    ctx.fillRect(ox - 60, -60, 120, 120);
  }

  function person(p, t) {
    const s = p.s, bob = Math.sin(t * 2.2 + p.ph) * s * .05;
    ctx.fillStyle = "rgb(" + p.tone + "," + p.tone + "," + p.tone + ")";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - s * .95 + bob, s * .42, s * .5, 0, 0, 6.29);                 // head
    ctx.fill();
    ctx.beginPath();                                                                     // shoulders
    ctx.moveTo(p.x - s * 1.05, p.y + s * 1.6);
    ctx.quadraticCurveTo(p.x - s * 1.0, p.y - s * .35 + bob, p.x, p.y - s * .4 + bob);
    ctx.quadraticCurveTo(p.x + s * 1.0, p.y - s * .35 + bob, p.x + s * 1.05, p.y + s * 1.6);
    ctx.fill();
    if (p.arm !== null) {                                                                // a raised fist or phone
      const sway = Math.sin(t * 1.6 + p.ph) * .15;
      ctx.lineWidth = s * .32; ctx.lineCap = "round";
      ctx.strokeStyle = ctx.fillStyle;
      ctx.beginPath();
      ctx.moveTo(p.x + s * .55, p.y - s * .1 + bob);
      ctx.lineTo(p.x + s * (.8 + p.arm + sway), p.y - s * 2.3 + bob);
      ctx.stroke();
    }
  }

  function frame(t) {
    ctx.globalCompositeOperation = "source-over";
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#070707"); bg.addColorStop(.7, "#0d0d0d"); bg.addColorStop(1, "#050505");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    // haze: two layers drifting at different speeds
    ctx.globalAlpha = .55;
    const hs = Math.max(W, H) / 256 * 1.4;
    for (const [sp, yoff, sc] of [[8, -.05, 1], [-5, .3, 1.6]]) {
      const tw = 256 * hs * sc, x = ((t * sp) % tw + tw) % tw;
      for (let k = -1; k < Math.ceil(W / tw) + 1; k++) ctx.drawImage(haze, k * tw + x - tw, H * yoff, tw, 128 * hs * sc);
    }
    ctx.globalAlpha = 1;

    // spotlights add light
    ctx.globalCompositeOperation = "lighter";
    beam(t, W * .18, 0, .23);
    beam(t, W * .82, 2.1, .19);
    ctx.globalCompositeOperation = "source-over";

    // crowd: a dark mass at the bottom
    const floor = ctx.createLinearGradient(0, H * .84, 0, H);
    floor.addColorStop(0, "rgba(4,4,4,0)"); floor.addColorStop(.35, "rgba(4,4,4,.9)"); floor.addColorStop(1, "#030303");
    ctx.fillStyle = floor; ctx.fillRect(0, H * .84, W, H * .16);
    for (const p of crowd) person(p, t);

    // camera flashes going off in the stands
    if (Math.random() < .06) flashes.push({ x: rnd(0, W), y: rnd(H * .84, H * .96), life: 1, r: rnd(2, 4) });
    ctx.globalCompositeOperation = "lighter";
    for (const f of flashes) {
      const a = f.life * f.life;
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 9);
      g.addColorStop(0, "rgba(255,255,255," + (.9 * a).toFixed(3) + ")");
      g.addColorStop(.15, "rgba(255,255,255," + (.25 * a).toFixed(3) + ")");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(f.x - f.r * 9, f.y - f.r * 9, f.r * 18, f.r * 18);
      f.life -= .09;
    }
    flashes = flashes.filter(f => f.life > 0);
    ctx.globalCompositeOperation = "source-over";

    // keep the top of the badge area darker so the logo stays the focus
    const v = ctx.createRadialGradient(W / 2, H * .45, Math.min(W, H) * .15, W / 2, H * .45, Math.max(W, H) * .75);
    v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.65)");
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }

  build();
  addEventListener("resize", () => { build(); frame(performance.now() / 1000); });
  new IntersectionObserver(e => { onScreen = e[0].isIntersecting; }).observe(hero);
  frame(0);
  if (reduce) return;
  let last = 0;
  (function loop(now) {
    requestAnimationFrame(loop);
    if (document.hidden || !onScreen || now - last < 33) return;   // ~30 fps is plenty for a backdrop
    last = now;
    frame(now / 1000);
  })(0);
})();
