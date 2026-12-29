(function () {
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var MONTH_GLOW = {
    7: "#ff1e2d",
    8: "#ff3b46",
    10: "#e10600",
    11: "#ff1e2d",
    12: "#ff4d57"
  };
  var AVATARS = {
    Mamdoh: "img/avatars/mamdoh.png?v=20261229perf2",
    Nawaf: "img/avatars/nawaf.png?v=20261229perf2"
  };
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var desktop = window.matchMedia("(min-width: 900px) and (pointer: fine)").matches;
  var reelBody = document.getElementById("reel-body");
  var spine = document.getElementById("spine");
  var spineFill = document.getElementById("spine-fill");
  var comet = document.getElementById("comet");
  var ending = document.getElementById("ending");
  var endingLine = document.getElementById("ending-line");
  var lightbox = document.getElementById("lightbox");
  var stage = document.getElementById("lightbox-stage");
  var cursor = document.getElementById("cursor");
  var entries = [];
  var moments = [];
  var lightboxIndex = 0;
  var lenis = null;
  var refreshTimer = 0;
  var spineQueued = false;
  var spineBox = { start: 0, height: 1 };
  var ambient = [255, 30, 45];
  var cursorX = window.innerWidth / 2;
  var cursorY = window.innerHeight / 2;
  var pointerX = cursorX;
  var pointerY = cursorY;

  var ICONS = {
    video: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="12" height="12" rx="2"/><path d="M15 10l6-3v10l-6-3z"/></svg>',
    voice: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 10v4M9 7v10M13 9v6M17 5v14"/></svg>',
    movie: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 9h18M8 5v4M16 5v4"/></svg>',
    anime: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18c4-8 12-8 16 0"/><circle cx="9" cy="10" r="1.2"/><circle cx="15" cy="10" r="1.2"/></svg>',
    gartic: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16c3-7 6-9 8-4 2 5 4 6 8 1"/><path d="M14 6l4 2"/></svg>',
    football: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 4l2.4 4.2L12 12 9.6 8.2 12 4zM4.8 9.5l4.2.8L12 12l-1.6 4.4-4.2.4"/></svg>',
    roblox: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="2" transform="rotate(12 12 12)"/></svg>',
    rocket: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c3 3 4 7 4 10l-4 3-4-3c0-3 1-7 4-10z"/><path d="M9 16l-2 5 5-2M15 16l2 5-5-2"/></svg>',
    stream: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M10 10l5 2-5 2z"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0V4z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M10 17h4M12 13v4M9 20h6"/></svg>',
    house: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8-7 8 7"/><path d="M6 10v9h12v-9"/></svg>'
  };

  function splitTitle(node, text) {
    node.textContent = "";
    text.split("").forEach(function (ch) {
      var span = document.createElement("span");
      span.className = "glyph";
      span.textContent = ch === " " ? "\u00a0" : ch;
      node.appendChild(span);
    });
  }

  function personRow(name) {
    var li = document.createElement("li");
    li.className = "person";
    li.dataset.person = name;
    if (AVATARS[name]) {
      var img = document.createElement("img");
      img.className = "avatar";
      img.src = AVATARS[name];
      img.alt = "";
      img.width = 48;
      img.height = 48;
      li.appendChild(img);
    } else {
      var mono = document.createElement("span");
      mono.className = "monogram";
      mono.textContent = name.charAt(0);
      mono.setAttribute("aria-hidden", "true");
      li.appendChild(mono);
    }
    var label = document.createElement("span");
    label.className = "person-name";
    label.textContent = name;
    li.appendChild(label);
    return li;
  }

  function dateMarkup(day, month, time) {
    var wrap = document.createElement("div");
    wrap.className = "date-block";
    var date = document.createElement("p");
    date.className = "date";
    var roll = document.createElement("span");
    roll.className = "date-roll";
    String(day).split("").forEach(function (digit) {
      var d = document.createElement("span");
      d.className = "date-digit";
      d.dataset.digit = digit;
      d.textContent = digit;
      roll.appendChild(d);
    });
    date.appendChild(roll);
    date.appendChild(document.createTextNode(" " + month));
    var osd = document.createElement("p");
    osd.className = "osd";
    osd.textContent = "REC  " + (day < 10 ? "0" + day : String(day)) + " " + month.toUpperCase() + (time ? "  " + time : "");
    wrap.appendChild(date);
    wrap.appendChild(osd);
    return wrap;
  }

  function build(data) {
    entries = data.entries || [];
    var currentMonth = "";
    var monthSection = null;
    entries.forEach(function (entry, index) {
      var parts = entry.date.split("-");
      var monthNum = Number(parts[1]);
      var day = Number(parts[2]);
      if (entry.date.slice(0, 7) !== currentMonth) {
        currentMonth = entry.date.slice(0, 7);
        monthSection = document.createElement("section");
        monthSection.className = "month";
        monthSection.dataset.month = String(monthNum);
        var stageEl = document.createElement("div");
        stageEl.className = "month-stage";
        var track = document.createElement("div");
        track.className = "month-track";
        var title = document.createElement("h2");
        title.className = "month-name";
        title.textContent = MONTHS[monthNum - 1];
        var thumbs = document.createElement("div");
        thumbs.className = "month-thumbs";
        track.appendChild(title);
        track.appendChild(thumbs);
        stageEl.appendChild(track);
        monthSection.appendChild(stageEl);
        reelBody.appendChild(monthSection);
      }

      var article = document.createElement("article");
      article.className = "moment " + (index % 2 === 0 ? "is-left" : "is-right");
      article.dataset.index = String(index);
      article.style.setProperty("--ambient", (entry.palette && entry.palette[0] ? entry.palette[0].join(",") : "255,30,45"));
      var thumb = document.createElement("img");
      thumb.className = "month-thumb";
      thumb.src = entry.img;
      thumb.alt = "";
      thumb.loading = "lazy";
      thumb.decoding = "async";
      monthSection.querySelector(".month-thumbs").appendChild(thumb);

      var node = document.createElement("span");
      node.className = "node";
      node.innerHTML = '<span class="node-ring"></span><span class="node-ring-2"></span>';
      article.appendChild(node);

      var shot = document.createElement("figure");
      shot.className = "shot" + (entry.crop ? " is-crop" : "");
      shot.tabIndex = 0;
      shot.setAttribute("role", "button");
      shot.setAttribute("aria-label", "Open photo from " + day + " " + SHORT[monthNum - 1]);
      var glow = document.createElement("span");
      glow.className = "shot-glow";
      glow.setAttribute("aria-hidden", "true");
      var frame = document.createElement("span");
      frame.className = "shot-frame";
      var img = document.createElement("img");
      img.alt = "";
      img.loading = index < 3 ? "eager" : "lazy";
      img.decoding = "async";
      img.width = entry.width || 800;
      img.height = entry.height || 450;
      if (entry.srcset) img.srcset = entry.srcset;
      img.sizes = "(max-width: 899px) 68vw, 50vw";
      img.src = entry.img;
      img.addEventListener("load", function () {
        placeNodes();
        scheduleRefresh();
      });
      var sheen = document.createElement("span");
      sheen.className = "sheen";
      sheen.setAttribute("aria-hidden", "true");
      frame.appendChild(img);
      frame.appendChild(sheen);
      shot.appendChild(glow);
      shot.appendChild(frame);
      article.appendChild(shot);

      var side = document.createElement("div");
      side.className = "side";
      var people = document.createElement("ul");
      people.className = "people";
      (entry.people || []).forEach(function (name) {
        if (name === "Boogie") return;
        people.appendChild(personRow(name));
      });
      side.appendChild(people);

      var meta = document.createElement("div");
      meta.className = "meta";
      meta.appendChild(dateMarkup(day, SHORT[monthNum - 1], entry.time));

      var activity = document.createElement("p");
      activity.className = "activity";
      activity.innerHTML = (ICONS[entry.icon] || ICONS.voice) + "<span></span>";
      activity.querySelector("span").textContent = entry.activity || "";
      meta.appendChild(activity);

      if (entry.callTime) {
        var call = document.createElement("p");
        call.className = "call";
        call.textContent = entry.callTime + " on call";
        meta.appendChild(call);
      }
      if (entry.nowPlaying) {
        var song = document.createElement("p");
        song.className = "song";
        song.textContent = entry.nowPlaying;
        meta.appendChild(song);
      }
      side.appendChild(meta);
      article.appendChild(side);
      monthSection.appendChild(article);
      moments.push({ entry: entry, article: article, node: node, shot: shot, frame: frame, glow: glow, lit: false });

      shot.addEventListener("click", function () { openLightbox(index); });
      shot.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openLightbox(index);
        }
      });
    });
  }

  function paintHeroGlow() {
    var title = document.querySelector(".hero-title");
    if (!title || title.querySelector(".hero-glow-text")) return;
    var glow = document.createElement("div");
    glow.className = "hero-glow-text";
    glow.setAttribute("aria-hidden", "true");
    var name = document.querySelector(".hero-name");
    var year = document.querySelector(".hero-year");
    var nameLine = document.createElement("span");
    var yearLine = document.createElement("span");
    nameLine.className = "hero-glow-name";
    yearLine.className = "hero-glow-year";
    name.querySelectorAll(".glyph").forEach(function (glyph) { nameLine.appendChild(glyph.cloneNode(true)); });
    year.querySelectorAll(".glyph").forEach(function (glyph) { yearLine.appendChild(glyph.cloneNode(true)); });
    glow.appendChild(nameLine);
    glow.appendChild(document.createElement("span")).className = "hero-glow-rule";
    glow.appendChild(yearLine);
    title.insertBefore(glow, title.firstChild);
  }

  function heroIntro() {
    var name = document.querySelector(".hero-name");
    var year = document.querySelector(".hero-year");
    splitTitle(name, "f3osi");
    splitTitle(year, "2026");
    paintHeroGlow();
    if (!desktop) startHeroDust();
    if (reduceMotion || !window.gsap) return;
    var glyphs = document.querySelectorAll(".hero-title .glyph");
    gsap.set(glyphs, { y: 70, rotateX: -70, opacity: 0, transformOrigin: "50% 100%" });
    gsap.set(".hero-title", { filter: "blur(14px)" });
    gsap.set(".hero-rule", { scaleX: 0 });
    gsap.set(".hero-kicker, .hero-sub, .hero-cue", { opacity: 0, y: 16 });
    gsap.set(".hero-ghost", { opacity: 0, scale: 1.12 });
    var tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    tl.to(".hero-kicker", { opacity: 1, y: 0, duration: 0.7 })
      .to(".hero-ghost", { opacity: document.documentElement.dataset.theme === "light" ? 0.14 : 0.28, scale: 1, duration: 1.2 }, "-=0.4")
      .to(glyphs, { y: 0, rotateX: 0, opacity: 1, duration: 1.05, stagger: 0.05 }, "-=0.9")
      .to(".hero-title", { filter: "blur(0px)", duration: 1.05, clearProps: "filter" }, "-=1.05")
      .fromTo(".hero-name", { fontWeight: 280 }, { fontWeight: 820, duration: 1.1, ease: "power2.out" }, "-=1")
      .to(".hero-rule", { scaleX: 1, duration: 0.8 }, "-=0.45")
      .to(".hero-sub", { opacity: 1, y: 0, duration: 0.55 }, "-=0.35")
      .to(".hero-cue", { opacity: 1, y: 0, duration: 0.55 }, "-=0.28");
  }

  function startHeroDust() {
    var canvas = document.getElementById("hero-dust");
    if (!canvas || reduceMotion) return;
    var ctx = canvas.getContext("2d");
    var bits = [];
    function resize() {
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
    }
    resize();
    window.addEventListener("resize", resize);
    for (var i = 0; i < (desktop ? 70 : 28); i++) {
      bits.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.6 + Math.random() * 1.8,
        s: 0.08 + Math.random() * 0.22,
        a: 0.18 + Math.random() * 0.45
      });
    }
    function frame() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      bits.forEach(function (bit) {
        bit.y -= bit.s / 400;
        if (bit.y < -0.02) bit.y = 1.02;
        ctx.beginPath();
        ctx.fillStyle = "rgba(255,30,45," + bit.a + ")";
        ctx.arc(bit.x * canvas.width, bit.y * canvas.height, bit.r, 0, Math.PI * 2);
        ctx.fill();
      });
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function setAmbient(rgb) {
    if (!rgb) return;
    if (ambient[0] === rgb[0] && ambient[1] === rgb[1] && ambient[2] === rgb[2]) return;
    ambient = rgb;
    document.documentElement.style.setProperty("--ambient", rgb.join(","));
    if (window.TimelineGL && window.TimelineGL.markAmbient) window.TimelineGL.markAmbient();
  }

  function scheduleRefresh() {
    if (!window.ScrollTrigger) return;
    window.clearTimeout(refreshTimer);
    refreshTimer = window.setTimeout(function () {
      placeNodes();
      cacheSpine();
      ScrollTrigger.refresh();
    }, 180);
  }

  function cacheSpine() {
    var reel = document.getElementById("reel");
    if (!reel) return spineBox;
    var rect = reel.getBoundingClientRect();
    spineBox.start = window.scrollY + rect.top;
    spineBox.height = Math.max(1, ending.offsetTop + 8);
    spine.style.height = spineBox.height + "px";
    spine.style.bottom = "auto";
    moments.forEach(function (moment) {
      var articleRect = moment.article.getBoundingClientRect();
      moment.docTop = window.scrollY + articleRect.top;
      moment.docHeight = articleRect.height;
      moment.nodeDoc = window.scrollY + moment.node.getBoundingClientRect().top;
    });
    spineBox.endingTop = window.scrollY + ending.getBoundingClientRect().top;
    return spineBox;
  }

  function updateSpine() {
    var view = window.scrollY + window.innerHeight * 0.52;
    var progress = (view - spineBox.start) / Math.max(1, spineBox.height);
    progress = Math.max(0, Math.min(1, progress));
    var y = progress * spineBox.height;
    spineFill.style.height = y + "px";
    comet.style.top = y + "px";

    var head = spineBox.start + y;
    var active = null;
    moments.forEach(function (moment) {
      if (!moment.lit) {
        var nodeTop = moment.nodeDoc || 0;
        var articleTop = moment.docTop || 0;
        var onScreen = articleTop < window.scrollY + window.innerHeight * 0.88
          && articleTop + (moment.docHeight || 0) > window.scrollY + window.innerHeight * 0.08;
        if (onScreen || head >= nodeTop - 12) ignite(moment);
      }
      var top = moment.docTop || 0;
      var bottom = top + (moment.docHeight || 0);
      if (top < window.scrollY + window.innerHeight * 0.62 && bottom > window.scrollY + window.innerHeight * 0.28) active = moment;
    });
    if (active && active.entry.palette && active.entry.palette[0]) setAmbient(active.entry.palette[0]);

    if (!endingDone && (spineBox.endingTop || 0) < window.scrollY + window.innerHeight * 0.72) {
      revealEnding();
    }
    comet.style.opacity = endingDone ? "0" : "1";
  }

  function queueSpine() {
    if (spineQueued) return;
    spineQueued = true;
    requestAnimationFrame(function () {
      spineQueued = false;
      updateSpine();
    });
  }

  function rollDate(article) {
    article.querySelectorAll(".date-digit").forEach(function (digit, i) {
      var target = Number(digit.dataset.digit);
      if (reduceMotion || !window.gsap) {
        digit.textContent = String(target);
        return;
      }
      var state = { n: 0 };
      gsap.to(state, {
        n: target + 20,
        duration: 0.42 + i * 0.06,
        ease: "power3.out",
        onUpdate: function () { digit.textContent = String(Math.floor(state.n) % 10); },
        onComplete: function () { digit.textContent = String(target); }
      });
    });
  }

  function ignite(moment) {
    if (moment.lit) return;
    moment.lit = true;
    moment.node.classList.add("is-lit");
    var article = moment.article;
    if (reduceMotion || !window.gsap) {
      article.querySelectorAll(".date-digit").forEach(function (digit) {
        digit.textContent = digit.dataset.digit;
      });
      return;
    }
    var fromRight = article.classList.contains("is-right");
    gsap.fromTo(moment.node, { scale: 0.3 }, { scale: 1, duration: 0.5, ease: "back.out(2.4)" });
    gsap.fromTo(moment.node.querySelector(".node-ring"), { scale: 0.4, opacity: 0.95 }, { scale: 2.8, opacity: 0, duration: 0.8, ease: "power2.out" });
    gsap.fromTo(moment.node.querySelector(".node-ring-2"), { scale: 0.3, opacity: 0.7 }, { scale: 4.2, opacity: 0, duration: 1.05, ease: "power2.out" });
    gsap.fromTo(moment.shot, {
      x: fromRight ? 90 : -90,
      y: 36,
      rotateY: fromRight ? 26 : -26,
      rotateX: 10,
      scale: 0.84,
      opacity: 0,
      clipPath: fromRight ? "inset(8% 0 8% 100%)" : "inset(8% 100% 8% 0)"
    }, {
      x: 0,
      y: 0,
      rotateY: 0,
      rotateX: 0,
      scale: 1,
      opacity: 1,
      clipPath: "inset(0% 0% 0% 0%)",
      duration: 1.15,
      ease: "power3.out"
    });
    gsap.fromTo(moment.glow, { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 1.1, ease: "power2.out" });
    var rows = article.querySelectorAll(".person");
    rows.forEach(function (row, i) {
      var avatar = row.querySelector(".avatar, .monogram");
      var label = row.querySelector(".person-name");
      gsap.fromTo(row, { opacity: 0 }, { opacity: 1, duration: 0.01, delay: 0.18 + i * 0.12 });
      gsap.fromTo(avatar, { scale: 0.15, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.52, delay: 0.22 + i * 0.12, ease: "back.out(2.6)" });
      gsap.fromTo(label, { x: fromRight ? -22 : 22, opacity: 0 }, { x: 0, opacity: 1, duration: 0.46, delay: 0.3 + i * 0.12, ease: "power3.out" });
    });
    gsap.fromTo(article.querySelector(".date"), { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, delay: 0.12, ease: "power3.out" });
    gsap.fromTo(article.querySelector(".osd"), { opacity: 0 }, { opacity: 1, duration: 0.4, delay: 0.28 });
    gsap.fromTo(article.querySelectorAll(".activity, .call, .song"), { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.08, delay: 0.38, ease: "power2.out" });
    var icon = article.querySelector(".activity svg");
    if (icon) {
      icon.querySelectorAll("path, rect, circle").forEach(function (shape) {
        var len = 48;
        try { len = shape.getTotalLength ? shape.getTotalLength() : 48; } catch (err) {}
        shape.style.strokeDasharray = String(len);
        shape.style.strokeDashoffset = String(len);
        gsap.to(shape, { strokeDashoffset: 0, duration: 0.75, delay: 0.48, ease: "power2.out" });
      });
    }
    rollDate(article);
    burst(moment.node);
  }

  function setupSequences() {
    if (reduceMotion || !window.gsap || !window.ScrollTrigger) {
      document.querySelectorAll(".month-name").forEach(function (node) { node.style.opacity = "1"; });
      return;
    }
    if (desktop) {
      var hero = document.getElementById("hero");
      gsap.timeline({
        scrollTrigger: {
          trigger: hero,
          start: "top top",
          end: "+=115%",
          pin: true,
          scrub: 0.7,
          fastScrollEnd: true
        }
      })
        .to("#hero-stage", { scale: 1.55, opacity: 0, ease: "none" }, 0)
        .to("#hero-depth", { scale: 1.8, opacity: 0, ease: "none" }, 0)
        .to("#hero-dust", { opacity: 0, ease: "none" }, 0);
    }

    document.querySelectorAll(".month").forEach(function (month, index) {
      var stageEl = month.querySelector(".month-stage");
      var name = month.querySelector(".month-name");
      var glow = MONTH_GLOW[Number(month.dataset.month)] || "#ff1e2d";
      var track = month.querySelector(".month-track");
      if (!desktop) {
        gsap.fromTo(name, { y: 30, opacity: 0 }, {
          y: 0, opacity: 1, duration: 0.8, ease: "power3.out",
          scrollTrigger: { trigger: stageEl, start: "top 80%" }
        });
        return;
      }
      var distance = function () { return Math.max(window.innerWidth * 0.35, track.scrollWidth - window.innerWidth + 120); };
      gsap.fromTo(track, { x: 80 }, {
        x: function () { return -distance(); },
        ease: "none",
        scrollTrigger: {
          trigger: stageEl,
          start: "top top",
          end: function () { return "+=" + Math.max(window.innerHeight * 0.9, distance()); },
          pin: true,
          scrub: 0.65,
          fastScrollEnd: true,
          invalidateOnRefresh: true,
          onEnter: function () { document.documentElement.style.setProperty("--month", glow); },
          onEnterBack: function () { document.documentElement.style.setProperty("--month", glow); }
        }
      });
    });

  }

  var endingDone = false;
  function revealEnding() {
    if (endingDone) return;
    endingDone = true;
    ending.classList.add("is-lit");
    if (reduceMotion || !window.gsap) return;
    gsap.set(endingLine, { opacity: 0 });
    reformEnding();
  }

  function reformEnding() {
    var canvas = document.getElementById("ending-dust");
    if (!canvas || reduceMotion) {
      endingLine.style.opacity = "1";
      return;
    }
    var ctx = canvas.getContext("2d");
    var rect = ending.getBoundingClientRect();
    canvas.width = Math.floor(rect.width);
    canvas.height = Math.floor(rect.height);
    var fontSize = Math.max(40, Math.min(84, Math.floor(canvas.width * 0.06)));
    ctx.font = "800 " + fontSize + "px Inter Tight, sans-serif";
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("see u in 2027", canvas.width / 2, canvas.height / 2);
    var pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    var targets = [];
    var step = canvas.width > 900 ? 8 : 6;
    for (var y = 0; y < canvas.height; y += step) {
      for (var x = 0; x < canvas.width; x += step) {
        if (pixels[(y * canvas.width + x) * 4 + 3] > 80) targets.push({ x: x, y: y });
      }
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    var particles = targets.map(function (target) {
      return {
        x: canvas.width / 2 + (Math.random() - 0.5) * 18,
        y: 8,
        tx: target.x,
        ty: target.y
      };
    });
    var start = performance.now();
    function frame(now) {
      var t = Math.min(1, (now - start) / 1600);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "rgba(255,40,52,0.95)";
      particles.forEach(function (p) {
        p.x += (p.tx - p.x) * 0.07;
        p.y += (p.ty - p.y) * 0.07;
        ctx.fillRect(p.x, p.y, 2.2, 2.2);
      });
      if (t < 1) requestAnimationFrame(frame);
      else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        canvas.style.opacity = "0";
        if (window.gsap) gsap.to(endingLine, { opacity: 1, duration: 0.45, ease: "power2.out" });
        else endingLine.style.opacity = "1";
      }
    }
    requestAnimationFrame(frame);
  }

  var sparks = [];
  function burst(node) {
    if (reduceMotion) return;
    var rect = node.getBoundingClientRect();
    for (var i = 0; i < 8; i++) {
      sparks.push({
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
        vx: (Math.random() - 0.5) * 4.4,
        vy: (Math.random() - 0.5) * 4.4,
        life: 1
      });
    }
  }

  function startMotes() {
    var canvas = document.getElementById("motes");
    if (!canvas || reduceMotion || desktop || window.TimelineGL) {
      if (canvas) canvas.style.display = "none";
      return;
    }
    var ctx = canvas.getContext("2d");
    var motes = [];
    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);
    var count = desktop ? 120 : 28;
    for (var i = 0; i < count; i++) {
      var ash = Math.random() > 0.62;
      motes.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: ash ? 1.1 + Math.random() * 2.4 : 0.45 + Math.random() * 1.4,
        s: ash ? 0.04 + Math.random() * 0.1 : 0.08 + Math.random() * 0.2,
        drift: (Math.random() - 0.5) * (ash ? 0.42 : 0.22),
        a: ash ? 0.16 + Math.random() * 0.28 : 0.18 + Math.random() * 0.34,
        ash: ash
      });
    }
    function frame() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      motes.forEach(function (mote) {
        mote.y += mote.s;
        mote.x += mote.drift + Math.sin(mote.y * 0.012 + mote.r) * 0.16;
        if (mote.y > canvas.height + 6) {
          mote.y = -6;
          mote.x = Math.random() * canvas.width;
        }
        if (mote.x < -6) mote.x = canvas.width + 4;
        if (mote.x > canvas.width + 6) mote.x = -4;
        ctx.beginPath();
        ctx.fillStyle = mote.ash
          ? "rgba(210, 176, 176," + mote.a + ")"
          : "rgba(255, 214, 214," + mote.a + ")";
        ctx.arc(mote.x, mote.y, mote.r, 0, Math.PI * 2);
        ctx.fill();
      });
      sparks = sparks.filter(function (spark) { return spark.life > 0; });
      sparks.forEach(function (spark) {
        spark.x += spark.vx;
        spark.y += spark.vy;
        spark.vy += 0.02;
        spark.life -= 0.025;
        ctx.fillStyle = "rgba(255,236,200," + Math.max(0, spark.life) + ")";
        ctx.fillRect(spark.x, spark.y, 2, 2);
      });
      if (comet) {
        var c = comet.getBoundingClientRect();
        for (var n = 0; n < 2; n++) {
          sparks.push({
            x: c.left + 8 + (Math.random() - 0.5) * 4,
            y: c.top + 4,
            vx: (Math.random() - 0.5) * 0.8,
            vy: -0.4 - Math.random() * 1.3,
            life: 0.7 + Math.random() * 0.3
          });
        }
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function bindPointer() {
    if (!desktop || reduceMotion) return;
    document.body.classList.add("has-cursor");
    var hotShot = null;
    var pointerDirty = false;
    window.addEventListener("pointermove", function (event) {
      pointerX = event.clientX;
      pointerY = event.clientY;
      pointerDirty = true;
      var shot = event.target.closest && event.target.closest(".shot");
      cursor.classList.toggle("is-hot", Boolean(shot));
    }, { passive: true });

    function follow() {
      cursorX += (pointerX - cursorX) * 0.28;
      cursorY += (pointerY - cursorY) * 0.28;
      cursor.style.transform = "translate3d(" + cursorX.toFixed(1) + "px," + cursorY.toFixed(1) + "px,0)";
      if (!pointerDirty) return;
      pointerDirty = false;
      var depth = document.getElementById("hero-depth");
      if (depth && window.scrollY < window.innerHeight) {
        var nx = (pointerX / window.innerWidth - 0.5);
        var ny = (pointerY / window.innerHeight - 0.5);
        depth.style.transform = "translate3d(" + (nx * -28).toFixed(1) + "px," + (ny * -18).toFixed(1) + "px,0)";
      }
      var nextHot = null;
      moments.forEach(function (moment) {
        if (!moment.lit) return;
        var top = (moment.docTop || 0) - window.scrollY;
        if (top + (moment.docHeight || 0) < 0 || top > window.innerHeight) return;
        var rect = moment.frameRect;
        if (!rect) {
          var box = moment.frame.getBoundingClientRect();
          rect = { left: box.left, top: box.top, right: box.right, bottom: box.bottom, width: box.width, height: box.height };
          moment.frameRect = rect;
        }
        var inside = pointerX >= rect.left && pointerX <= rect.right && pointerY >= rect.top && pointerY <= rect.bottom;
        if (!inside) return;
        nextHot = moment;
        var dx = (pointerX - (rect.left + rect.width / 2)) / rect.width;
        var dy = (pointerY - (rect.top + rect.height / 2)) / rect.height;
        moment.frame.style.setProperty("--tilt-y", (dx * 8).toFixed(2) + "deg");
        moment.frame.style.setProperty("--tilt-x", (-dy * 6).toFixed(2) + "deg");
        moment.frame.style.setProperty("--sheen-x", ((pointerX - rect.left) / rect.width * 100).toFixed(1) + "%");
        moment.frame.style.setProperty("--sheen-y", ((pointerY - rect.top) / rect.height * 100).toFixed(1) + "%");
      });
      if (hotShot && hotShot !== nextHot) {
        hotShot.shot.classList.remove("is-hot");
        hotShot.frame.style.setProperty("--tilt-x", "0deg");
        hotShot.frame.style.setProperty("--tilt-y", "0deg");
      }
      if (nextHot) nextHot.shot.classList.add("is-hot");
      hotShot = nextHot;
    }

    if (window.gsap) gsap.ticker.add(follow);
    else requestAnimationFrame(function loop() { follow(); requestAnimationFrame(loop); });
  }

  function bindVelocity() {
    if (reduceMotion || !window.gsap) return;
    var last = window.scrollY;
    var skew = 0;
    var frames = 0;
    gsap.ticker.add(function () {
      frames += 1;
      if (frames % 2) return;
      if (document.documentElement.dataset.quality === "3") return;
      var y = window.scrollY;
      var target = Math.max(-2.2, Math.min(2.2, (y - last) * 0.03));
      last = y;
      skew += (target - skew) * 0.18;
      if (Math.abs(target) < 0.01 && Math.abs(skew) < 0.03) skew = 0;
      var skewText = skew.toFixed(2) + "deg";
      moments.forEach(function (moment) {
        var top = (moment.docTop || 0) - window.scrollY;
        if (top + (moment.docHeight || 0) < 0 || top > window.innerHeight) return;
        moment.frame.style.setProperty("--skew", skewText);
      });
    });
  }

  function openLightbox(index) {
    lightboxIndex = index;
    renderLightbox();
    lightbox.hidden = false;
    document.getElementById("lightbox-close").focus();
  }

  function renderLightbox() {
    var entry = entries[lightboxIndex];
    stage.innerHTML = "";
    var img = document.createElement("img");
    img.src = entry.img;
    img.alt = (entry.people || []).join(", ") + " · " + (entry.activity || "");
    stage.appendChild(img);
  }

  function closeLightbox() { lightbox.hidden = true; }

  function stepLightbox(dir) {
    lightboxIndex = (lightboxIndex + dir + entries.length) % entries.length;
    renderLightbox();
  }

  function bindLightbox() {
    document.getElementById("lightbox-close").addEventListener("click", closeLightbox);
    document.getElementById("lightbox-prev").addEventListener("click", function () { stepLightbox(-1); });
    document.getElementById("lightbox-next").addEventListener("click", function () { stepLightbox(1); });
    lightbox.addEventListener("click", function (event) {
      if (event.target === lightbox) closeLightbox();
    });
    window.addEventListener("keydown", function (event) {
      if (lightbox.hidden) return;
      if (event.key === "Escape") closeLightbox();
      if (event.key === "ArrowRight") stepLightbox(1);
      if (event.key === "ArrowLeft") stepLightbox(-1);
    });
  }

  function bindTheme() {
    var button = document.getElementById("theme-toggle");
    function sync() {
      var light = document.documentElement.dataset.theme === "light";
      button.setAttribute("aria-label", light ? "Switch to night" : "Switch to day");
    }
    button.addEventListener("click", function () {
      var next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
      document.documentElement.dataset.theme = next;
      document.documentElement.style.colorScheme = next;
      try { localStorage.setItem("f3osi-theme", next); } catch (err) {}
      sync();
    });
    sync();
  }

  function placeNodes() {
    moments.forEach(function (moment) {
      var shot = moment.shot;
      var y = shot.offsetTop + shot.offsetHeight / 2;
      moment.node.style.top = Math.max(28, y) + "px";
    });
  }

  function startScroll() {
    if (!reduceMotion && window.Lenis) {
      lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
      if (window.gsap) {
        gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
        gsap.ticker.lagSmoothing(0);
      } else {
        function raf(time) { lenis.raf(time); requestAnimationFrame(raf); }
        requestAnimationFrame(raf);
      }
      lenis.on("scroll", function () {
        moments.forEach(function (moment) { moment.frameRect = null; });
        if (window.ScrollTrigger) ScrollTrigger.update();
        queueSpine();
      });
    }
    window.addEventListener("scroll", function () {
      moments.forEach(function (moment) { moment.frameRect = null; });
      queueSpine();
    }, { passive: true });
    var cue = document.querySelector(".hero-cue");
    if (cue) {
      cue.addEventListener("click", function (event) {
        var reel = document.getElementById("reel");
        if (!reel) return;
        event.preventDefault();
        if (lenis) lenis.scrollTo(reel, { offset: 0 });
        else reel.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
      });
    }
    window.addEventListener("resize", function () {
      placeNodes();
      cacheSpine();
      updateSpine();
      scheduleRefresh();
    });
    placeNodes();
    cacheSpine();
    window.addEventListener("load", function () {
      placeNodes();
      cacheSpine();
      updateSpine();
      scheduleRefresh();
    });
    updateSpine();
  }

  function prepareHidden() {
    if (reduceMotion || !window.gsap) return;
    moments.forEach(function (moment) {
      gsap.set(moment.shot, { opacity: 0 });
      gsap.set(moment.glow, { opacity: 0 });
      gsap.set(moment.article.querySelectorAll(".date, .osd, .person, .activity, .call, .song"), { opacity: 0 });
    });
  }

  function runLoader(done) {
    var loader = document.getElementById("loader");
    var count = document.getElementById("loader-count");
    if (!loader || reduceMotion || !window.gsap) {
      document.documentElement.classList.remove("is-loading");
      if (loader) loader.style.display = "none";
      done();
      return;
    }
    var state = { n: 0 };
    gsap.to(state, {
      n: 100,
      duration: 1.45,
      ease: "power2.inOut",
      onUpdate: function () { count.textContent = String(Math.round(state.n)); },
      onComplete: function () {
        count.textContent = "100";
        gsap.timeline({
          onComplete: function () {
            document.documentElement.classList.remove("is-loading");
            loader.style.display = "none";
            done();
          }
        })
          .to(".loader-count", { opacity: 0, y: -24, duration: 0.28, ease: "power2.in" })
          .to(".loader-shutters span", { scaleY: 0, duration: 0.7, stagger: 0.06, ease: "power3.inOut" }, "-=0.05");
      }
    });
  }

  function bindSound() {
    var button = document.getElementById("sound-toggle");
    if (!button) return;
    var ctx = null;
    var master = null;
    var on = false;
    function start() {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      ctx = new AudioCtx();
      master = ctx.createGain();
      master.gain.value = 0.0001;
      master.connect(ctx.destination);
      var filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 280;
      filter.Q.value = 0.7;
      var low = ctx.createOscillator();
      low.type = "sine";
      low.frequency.value = 46;
      var fifth = ctx.createOscillator();
      fifth.type = "triangle";
      fifth.frequency.value = 69.3;
      var fifthGain = ctx.createGain();
      fifthGain.gain.value = 0.22;
      var lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 0.07;
      var lfoGain = ctx.createGain();
      lfoGain.gain.value = 40;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      low.connect(filter);
      fifth.connect(fifthGain);
      fifthGain.connect(filter);
      filter.connect(master);
      low.start();
      fifth.start();
      lfo.start();
      master.gain.exponentialRampToValueAtTime(0.038, ctx.currentTime + 0.8);
    }
    button.addEventListener("click", function () {
      on = !on;
      button.setAttribute("aria-pressed", on ? "true" : "false");
      button.setAttribute("aria-label", on ? "Turn ambient sound off" : "Turn ambient sound on");
      button.textContent = on ? "Sound on" : "Sound off";
      if (on) {
        if (!ctx) start();
        else {
          if (ctx.state === "suspended") ctx.resume();
          master.gain.cancelScheduledValues(ctx.currentTime);
          master.gain.exponentialRampToValueAtTime(0.045, ctx.currentTime + 0.4);
        }
      } else if (master && ctx) {
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.3);
      }
    });
  }

  function startFlicker() {
    if (reduceMotion) return;
    window.setInterval(function () {
      if (Math.random() > 0.72) return;
      var nodes = document.querySelectorAll(".node.is-lit");
      if (!nodes.length) return;
      var node = nodes[Math.floor(Math.random() * nodes.length)];
      node.classList.add("is-flicker");
      if (comet) comet.classList.add("is-flicker");
      window.setTimeout(function () {
        node.classList.remove("is-flicker");
        if (comet) comet.classList.remove("is-flicker");
      }, 70 + Math.random() * 90);
    }, 1600);
  }

  bindTheme();
  bindLightbox();
  bindSound();
  startFlicker();
  runLoader(function () { heroIntro(); });
  fetch("data.json?v=20261229perf2")
    .then(function (res) { return res.json(); })
    .then(function (data) {
      build(data);
      prepareHidden();
      placeNodes();
      if (window.gsap && window.ScrollTrigger) {
        gsap.registerPlugin(ScrollTrigger);
        ScrollTrigger.config({ limitCallbacks: true, ignoreMobileResize: true });
      }
      setupSequences();
      startScroll();
      startMotes();
      bindPointer();
      bindVelocity();
    });
})();
