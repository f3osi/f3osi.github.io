(function () {
  const canvas = document.getElementById("field");
  if (!canvas) return;

  const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const coarse = window.matchMedia("(pointer: coarse)");
  const ctx = canvas.getContext("2d", { alpha: true, desynchronized: true });

  const mobile = coarse.matches || window.innerWidth < 760;
  const COUNT = mobile ? 240 : 480;
  const DPR_CAP = mobile ? 2 : 2;
  const LINE_COUNT = mobile ? 12 : 22;
  const LINE_STEP = mobile ? 12 : 8;

  const x = new Float32Array(COUNT);
  const y = new Float32Array(COUNT);
  const vx = new Float32Array(COUNT);
  const vy = new Float32Array(COUNT);
  const tx = new Float32Array(COUNT);
  const ty = new Float32Array(COUNT);
  const seed = new Float32Array(COUNT);
  const sz = new Float32Array(COUNT);

  let width = 0;
  let height = 0;
  let dpr = 1;
  let raf = 0;
  let time = 0;
  let theme = "dark";
  let albumPalette = null;
  let visible = true;
  let running = false;
  let mode = "intro";
  let logoId = "";
  let burst = 0;
  let scrollPush = 0;

  const pointer = { x: 0, y: 0, active: false, down: false };
  const shapes = { word: null, logos: {} };
  const mood = {
    a: [21, 75, 206],
    b: [156, 207, 255],
    ta: [21, 75, 206],
    tb: [156, 207, 255],
  };

  const MOODS = {
    hero: { a: [21, 75, 206], b: [156, 207, 255] },
    intro: { a: [21, 75, 206], b: [198, 228, 255] },
    instagram: { a: [131, 58, 180], b: [253, 126, 60] },
    x: { a: [220, 220, 220], b: [255, 255, 255] },
    tiktok: { a: [37, 244, 238], b: [254, 44, 85] },
    snapchat: { a: [255, 252, 0], b: [255, 214, 64] },
    discord: { a: [88, 101, 242], b: [168, 176, 255] },
    spotify: { a: [29, 185, 84], b: [120, 230, 160] },
  };

  function reduced() {
    return reduceQuery.matches;
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
    width = Math.max(1, Math.round(window.innerWidth));
    height = Math.max(1, Math.round(window.innerHeight));
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function rand(i, salt) {
    const n = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
    return n - Math.floor(n);
  }

  function seedParticles() {
    for (let i = 0; i < COUNT; i += 1) {
      x[i] = rand(i, 1) * width;
      y[i] = rand(i, 2) * height;
      vx[i] = 0;
      vy[i] = 0;
      tx[i] = x[i];
      ty[i] = y[i];
      seed[i] = rand(i, 4);
      sz[i] = 0.9 + rand(i, 3) * 1.15;
    }
  }

  function sampleWord(text) {
    const widthPx = mobile ? 520 : 920;
    const heightPx = mobile ? 180 : 280;
    const off = document.createElement("canvas");
    off.width = widthPx;
    off.height = heightPx;
    const octx = off.getContext("2d", { willReadFrequently: true });
    octx.fillStyle = "#000";
    octx.fillRect(0, 0, widthPx, heightPx);
    octx.fillStyle = "#fff";
    octx.font = "650 " + Math.floor(heightPx * 0.62) + "px 'Inter Tight', sans-serif";
    octx.textAlign = "center";
    octx.textBaseline = "middle";
    octx.fillText(text, widthPx / 2, heightPx / 2);
    const data = octx.getImageData(0, 0, widthPx, heightPx).data;
    const pts = [];
    for (let py = 0; py < heightPx; py += 2) {
      for (let px = 0; px < widthPx; px += 2) {
        const idx = (py * widthPx + px) * 4;
        if (data[idx] < 48) continue;
        pts.push(px / widthPx, py / heightPx);
      }
    }
    return pts;
  }

  function keepGlyph(id, r, g, b, a) {
    if (a < 40) return false;
    if (id === "tiktok") return Math.max(r, g, b) > 56;
    if (id === "snapchat") return r > 180 && g > 180;
    return Math.min(r, g, b) > 150 || (id === "instagram" && Math.max(r, g, b) > 180);
  }

  function sampleLogo(img, id) {
    const size = mobile ? 180 : 240;
    const off = document.createElement("canvas");
    off.width = size;
    off.height = size;
    const octx = off.getContext("2d", { willReadFrequently: true });
    octx.clearRect(0, 0, size, size);
    octx.drawImage(img, size * 0.08, size * 0.08, size * 0.84, size * 0.84);
    const data = octx.getImageData(0, 0, size, size).data;
    const pts = [];
    const step = mobile ? 2 : 1;
    for (let py = 0; py < size; py += step) {
      for (let px = 0; px < size; px += step) {
        const idx = (py * size + px) * 4;
        if (!keepGlyph(id, data[idx], data[idx + 1], data[idx + 2], data[idx + 3])) continue;
        pts.push(px / size, py / size);
      }
    }
    return pts;
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      const img = new Image();
      img.onload = function () {
        resolve(img);
      };
      img.onerror = reject;
      img.src = src;
    });
  }

  function pointOffset(i, count) {
    if (count <= 1) return 0;
    return Math.min(count - 1, Math.floor((i * count) / COUNT)) * 2;
  }

  function placeShape(pts, cx, cy, scale, aspect) {
    if (!pts || pts.length < 4) return false;
    const count = pts.length / 2;
    const ratio = aspect || 1;
    for (let i = 0; i < COUNT; i += 1) {
      const p = pointOffset(i, count);
      const jitter = (seed[i] - 0.5) * (mode === "logo" ? 0.7 : 1.2);
      tx[i] = cx + (pts[p] - 0.5) * scale + jitter;
      ty[i] = cy + (pts[p + 1] - 0.5) * scale * ratio + jitter;
    }
    return true;
  }

  function waveY(px, lane) {
    const u = px / Math.max(1, width);
    const spine =
      height * 0.7 +
      Math.sin(px * 0.006 + time * 0.9) * (mobile ? 26 : 42) +
      Math.sin(px * 0.0026 - time * 0.38) * (mobile ? 12 : 20);
    const half = height * (mobile ? 0.055 : 0.075);
    return spine + (lane - 0.5) * 2 * half * (0.72 + 0.28 * Math.sin(u * Math.PI));
  }

  function logoAnchor() {
    const img = logoId ? document.querySelector("#" + logoId + " .platform-logo") : null;
    if (img) {
      const r = img.getBoundingClientRect();
      if (r.width > 8) {
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, scale: Math.max(r.width, 120) * 1.08 };
      }
    }
    return { x: width * 0.5, y: height * 0.36, scale: Math.min(width * 0.42, 220) };
  }

  function updateTargets() {
    if (mode === "intro") {
      const scale = Math.min(width * 0.92, mobile ? 460 : 980);
      if (!placeShape(shapes.word, width * 0.5, height * 0.46, scale, 0.34)) {
        for (let i = 0; i < COUNT; i += 1) {
          tx[i] = width * 0.5;
          ty[i] = height * 0.46;
        }
      }
      return;
    }

    if (mode === "logo") {
      const anchor = logoAnchor();
      if (!placeShape(shapes.logos[logoId], anchor.x, anchor.y, anchor.scale, 1)) {
        for (let i = 0; i < COUNT; i += 1) {
          tx[i] = anchor.x;
          ty[i] = anchor.y;
        }
      }
      return;
    }

    for (let i = 0; i < COUNT; i += 1) {
      const px = ((seed[i] * 1.7 + time * 0.035) % 1) * width;
      tx[i] = px;
      ty[i] = waveY(px, seed[i]);
    }
  }

  function drawLines() {
    if (mode === "intro" || mode === "logo") return;
    const light = theme === "light";
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    const cr = Math.round(mood.b[0]);
    const cg = Math.round(mood.b[1]);
    const cb = Math.round(mood.b[2]);
    for (let i = 0; i < LINE_COUNT; i += 1) {
      const lane = LINE_COUNT === 1 ? 0.5 : i / (LINE_COUNT - 1);
      const core = 1 - Math.abs(lane - 0.5) * 2;
      ctx.beginPath();
      ctx.lineWidth = core > 0.75 ? 1.35 : 0.85;
      for (let px = 0; px <= width; px += LINE_STEP) {
        let yDraw = waveY(px, lane);
        if (pointer.active && pointer.y > 80) {
          const dx = px - pointer.x;
          const dy = yDraw - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 150 && dist > 1) {
            const fall = 1 - dist / 150;
            yDraw += (dy / dist) * fall * fall * 16;
          }
        }
        if (px === 0) ctx.moveTo(px, yDraw);
        else ctx.lineTo(px, yDraw);
      }
      const alpha = (light ? 0.16 : 0.1) + core * 0.34;
      ctx.strokeStyle = "rgba(" + cr + "," + cg + "," + cb + "," + alpha.toFixed(3) + ")";
      ctx.stroke();
    }
  }

  function drawParticles() {
    const shaped = mode === "intro" || mode === "logo";
    const cr = Math.round(mood.b[0]);
    const cg = Math.round(mood.b[1]);
    const cb = Math.round(mood.b[2]);
    if (shaped) {
      ctx.fillStyle = "rgba(" + cr + "," + cg + "," + cb + ",0.2)";
      for (let i = 0; i < COUNT; i += 1) {
        const s = sz[i] + 2.4;
        ctx.fillRect(x[i] - 0.6, y[i] - 0.6, s, s);
      }
    }
    const alpha = shaped ? 0.98 : 0.78;
    ctx.fillStyle = "rgba(" + cr + "," + cg + "," + cb + "," + alpha + ")";
    for (let i = 0; i < COUNT; i += 1) {
      if (mode === "logo" && i % 4 === 0) continue;
      const s = shaped ? sz[i] + 0.85 : sz[i];
      ctx.fillRect(x[i], y[i], s, s);
    }
    if (mode === "logo") {
      ctx.fillStyle =
        "rgba(" +
        Math.round(mood.a[0]) +
        "," +
        Math.round(mood.a[1]) +
        "," +
        Math.round(mood.a[2]) +
        "," +
        alpha +
        ")";
      for (let i = 0; i < COUNT; i += 4) {
        const s = sz[i] + 0.85;
        ctx.fillRect(x[i], y[i], s, s);
      }
    }
  }

  function lerpMood() {
    for (let i = 0; i < 3; i += 1) {
      mood.a[i] += (mood.ta[i] - mood.a[i]) * 0.06;
      mood.b[i] += (mood.tb[i] - mood.b[i]) * 0.06;
    }
  }

  function step() {
    raf = 0;
    if (!running || !visible || document.hidden) return;
    time += reduced() ? 0.006 : 0.016;
    lerpMood();
    updateTargets();

    const spring = mode === "ribbon" ? 0.045 : 0.07;
    const radius = mobile ? 110 : 150;
    const r2 = radius * radius;
    const maxShift = mode === "logo" || mode === "intro" ? 7 : 18;

    if (burst > 0) burst -= 0.045;
    if (scrollPush) scrollPush *= 0.86;

    for (let i = 0; i < COUNT; i += 1) {
      vx[i] += (tx[i] - x[i]) * spring;
      vy[i] += (ty[i] - y[i]) * spring;

      if (!reduced()) {
        vx[i] += Math.sin(time * 1.6 + seed[i] * 10) * 0.03;
        vy[i] += Math.cos(time * 1.3 + seed[i] * 8) * 0.03;
        if (scrollPush) vy[i] += scrollPush * (0.35 + seed[i] * 0.4);
      }

      if (burst > 0) {
        const ang = seed[i] * Math.PI * 2;
        vx[i] += Math.cos(ang) * burst * 1.8;
        vy[i] += Math.sin(ang) * burst * 1.8;
      }

      if (pointer.active && pointer.y > 80 && mode !== "intro") {
        const dx = x[i] - pointer.x;
        const dy = y[i] - pointer.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < r2 && d2 > 0.4) {
          const dist = Math.sqrt(d2);
          const push = (1 - dist / radius) * (pointer.down ? 1.15 : 0.85);
          vx[i] += (dx / dist) * push;
          vy[i] += (dy / dist) * push;
        }
      }

      vx[i] *= 0.86;
      vy[i] *= 0.86;
      x[i] += vx[i];
      y[i] += vy[i];

      const ox = x[i] - tx[i];
      const oy = y[i] - ty[i];
      const shift = Math.hypot(ox, oy);
      if (shift > maxShift && mode !== "ribbon") {
        x[i] = tx[i] + (ox / shift) * maxShift;
        y[i] = ty[i] + (oy / shift) * maxShift;
      }
    }

    ctx.clearRect(0, 0, width, height);
    drawLines();
    drawParticles();
    raf = window.requestAnimationFrame(step);
  }

  function introBlocking() {
    return document.body.classList.contains("is-intro") && !document.body.classList.contains("is-revealing");
  }

  function start() {
    if (raf || !visible || document.hidden || introBlocking()) return;
    running = true;
    raf = window.requestAnimationFrame(step);
  }

  function stop() {
    running = false;
    if (raf) {
      window.cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  function setMood(name) {
    const next = albumPalette || MOODS[name] || MOODS.hero;
    mood.ta = next.a.slice();
    mood.tb = next.b.slice();
  }

  window.addEventListener(
    "pointermove",
    function (event) {
      pointer.active = true;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.down = event.buttons > 0;
    },
    { passive: true }
  );

  window.addEventListener(
    "pointerleave",
    function () {
      pointer.active = false;
      pointer.down = false;
    },
    { passive: true }
  );

  window.addEventListener(
    "touchmove",
    function (event) {
      const touch = event.touches[0];
      if (!touch) return;
      pointer.active = true;
      pointer.down = true;
      pointer.x = touch.clientX;
      pointer.y = touch.clientY;
    },
    { passive: true }
  );

  window.addEventListener(
    "touchend",
    function () {
      pointer.active = false;
      pointer.down = false;
    },
    { passive: true }
  );

  const observer = new IntersectionObserver(
    function (entries) {
      visible = entries.some(function (entry) {
        return entry.isIntersecting;
      });
      if (visible) start();
      else stop();
    },
    { threshold: 0.01 }
  );
  observer.observe(canvas);

  async function prepare(name, ids) {
    try {
      await document.fonts.ready;
    } catch (err) {}
    shapes.word = sampleWord(name);
    for (let i = 0; i < ids.length; i += 1) {
      const id = ids[i];
      try {
        const img = await loadImage("icons/" + id + ".svg");
        shapes.logos[id] = sampleLogo(img, id);
      } catch (err) {
        shapes.logos[id] = null;
      }
    }
    updateTargets();
    return shapes;
  }

  window.Field = {
    prepare: prepare,
    setScene: function (next) {
      if (next === "intro" || next === "form") {
        mode = "intro";
        logoId = "";
        setMood(next === "form" ? "hero" : "intro");
        return;
      }
      if (next === "hero" || next === "ribbon") {
        mode = "ribbon";
        logoId = "";
        setMood("hero");
        return;
      }
      mode = "ribbon";
      logoId = "";
      setMood(next);
    },
    setTheme: function (next) {
      theme = next;
    },
    setPalette: function (next) {
      albumPalette = next && next.a && next.b ? { a: next.a.slice(), b: next.b.slice() } : null;
      setMood(document.body.dataset.mood || "hero");
    },
    nudgeScroll: function (delta) {
      if (reduced() || !delta) return;
      scrollPush = Math.max(-1.4, Math.min(1.4, scrollPush + delta * 0.012));
    },
    reduced: reduced,
    debug: function () {
      let moved = 0;
      for (let i = 0; i < COUNT; i += 8) {
        moved += Math.abs(vx[i]) + Math.abs(vy[i]);
      }
      return {
        count: COUNT,
        dpr: dpr,
        mode: mode,
        logoId: logoId,
        running: running && Boolean(raf),
        reduced: reduced(),
        mobile: mobile,
        moved: Number(moved.toFixed(2)),
        sample: { x: x[0], y: y[0] },
      };
    },
  };

  resize();
  seedParticles();
  window.addEventListener("resize", resize);
  window.addEventListener("orientationchange", function () {
    window.setTimeout(resize, 80);
  });
  if (window.visualViewport) window.visualViewport.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop();
    else start();
  });
  reduceQuery.addEventListener("change", function () {
    start();
  });
  window.addEventListener("f3osi-reveal", start);
  start();
})();
