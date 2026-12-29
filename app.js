(function () {
  const site = window.SITE;
  if (!site) return;

  const PROFILE_URLS = {
    instagram: "https://instagram.com/if3osi",
    x: "https://x.com/if3osi",
    tiktok: "https://www.tiktok.com/@f3osi",
    snapchat: "https://www.snapchat.com/add/f3osi",
    discord: "https://discord.com/users/795078144196870174",
    spotify: "https://open.spotify.com/user/3142u3ak5qr7hzywdkg64awwv2bm",
  };
  const AVATAR_PATH = /^assets\/avatar(?:-[a-z]+)?\.jpg$/;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const softMotion = reduceMotion;
  const name = site.displayName || "f3osi";
  const links = (site.links || []).filter(function (item) {
    return item && PROFILE_URLS[item.id] && item.href === PROFILE_URLS[item.id];
  });
  const main = document.getElementById("main");
  const nav = document.getElementById("pill-nav");
  const ink = document.getElementById("nav-ink");
  const orbit = document.getElementById("orbit");
  const intro = document.getElementById("intro");
  const scrollCue = document.getElementById("scroll-cue");
  const hero = document.getElementById("hero");

  const BRAND = {
    hero: "#9ccfff",
    instagram: "#e1306c",
    x: "#f5f5f5",
    tiktok: "#25f4ee",
    snapchat: "#fffc00",
    discord: "#5865f2",
    spotify: "#1DB954",
  };

  document.title = name;
  setMeta('meta[property="og:title"]', name);
  setMeta('meta[name="twitter:title"]', name);
  setMeta('meta[name="description"]', name + " on Instagram, X, TikTok, Snapchat, Discord, and Spotify.");
  setMeta('meta[property="og:description"]', name + " on Instagram, X, TikTok, Snapchat, Discord, and Spotify.");
  setMeta('meta[name="twitter:description"]', name + " on Instagram, X, TikTok, Snapchat, Discord, and Spotify.");

  const logoName = document.getElementById("logo-name");
  if (logoName) logoName.textContent = name;

  const heroTitle = document.getElementById("hero-title");
  if (heroTitle) {
    heroTitle.textContent = "";
    name.split("").forEach(function (ch, index) {
      const glyph = document.createElement("span");
      glyph.className = "glyph";
      glyph.style.setProperty("--i", String(index));
      glyph.textContent = ch;
      heroTitle.appendChild(glyph);
    });
  }

  const orbitSlots = [];
  let orbitAngle = -Math.PI / 2;
  let orbitRaf = 0;
  let orbitLast = 0;
  links.forEach(function (item, index) {
    if (orbit) {
      const slot = document.createElement("span");
      slot.className = "orbit-slot";
      slot.dataset.platform = item.id;
      slot.style.setProperty("--i", String(index));
      const glow = document.createElement("i");
      glow.className = "orbit-glow";
      const img = document.createElement("img");
      img.src = "icons/" + item.id + ".svg";
      img.alt = "";
      img.width = 40;
      img.height = 40;
      img.decoding = "async";
      slot.appendChild(glow);
      slot.appendChild(img);
      orbit.appendChild(slot);
      orbitSlots.push(slot);
    }
    if (nav) {
      const a = document.createElement("a");
      a.href = "#" + item.id;
      a.dataset.index = String(index);
      a.setAttribute("aria-label", item.platform);
      const icon = document.createElement("img");
      icon.className = "nav-icon";
      icon.src = "icons/" + item.id + ".svg";
      icon.alt = "";
      icon.width = 18;
      icon.height = 18;
      icon.decoding = "async";
      const label = document.createElement("span");
      label.className = "nav-label";
      label.textContent = item.platform;
      a.appendChild(icon);
      a.appendChild(label);
      a.addEventListener("click", function (event) {
        event.preventDefault();
        tapNav(a, item.id);
      });
      a.addEventListener("pointerdown", function (event) {
        ripple(a, event);
      });
      nav.appendChild(a);
    }
    if (main) main.appendChild(renderPage(item));
  });

  let introDone = false;
  let introSkipReady = false;
  let forming = false;
  let activeId = "hero";
  let userScrolled = false;
  document.body.classList.add("will-animate");
  if (softMotion) document.body.classList.add("soft-motion");
  pinScrollRestoration();
  applyTheme(localStorage.getItem("f3osi-theme") === "light" ? "light" : "dark");
  bindTheme();
  bindClock();
  bindNav();
  bindHash();
  bindScroll();
  bindTilt();
  bindOrbit();
  bindHero();
  bindMobileChrome();
  bindPointerChrome();
  bindScrollChoreography();
  startIntro();

  function avatarFor(item) {
    const map = site.avatars || {};
    if (Object.prototype.hasOwnProperty.call(map, item.id)) {
      const photo = map[item.id];
      if (!photo) return null;
      return AVATAR_PATH.test(photo) ? photo : null;
    }
    const fallback = item.avatar || site.avatar || "assets/avatar.jpg";
    return AVATAR_PATH.test(fallback) ? fallback : "assets/avatar.jpg";
  }

  function svgNode(name, attrs) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", name);
    Object.keys(attrs).forEach(function (key) {
      node.setAttribute(key, attrs[key]);
    });
    return node;
  }

  function snapAvatar() {
    const tile = document.createElement("span");
    tile.className = "snap-avatar";
    tile.setAttribute("aria-hidden", "true");
    const svg = svgNode("svg", { viewBox: "0 0 24 24", focusable: "false" });
    svg.appendChild(
      svgNode("path", {
        fill: "none",
        stroke: "#fff",
        "stroke-width": "1.15",
        "stroke-linejoin": "round",
        "stroke-linecap": "round",
        d: "M12.206.793c.99 0 4.347.276 5.93 3.821.529 1.193.403 3.219.299 4.847l-.003.06c-.012.18-.022.345-.03.51.075.045.203.09.401.09.3-.016.659-.12 1.033-.301.165-.088.344-.104.464-.104.182 0 .359.029.509.09.45.149.734.479.734.838.015.449-.39.839-1.213 1.168-.089.029-.209.075-.344.119-.45.135-1.139.36-1.333.81-.09.224-.061.524.12.868l.015.015c.06.136 1.526 3.475 4.791 4.014.255.044.435.27.42.509 0 .075-.015.149-.045.225-.24.569-1.273.988-3.146 1.271-.059.091-.12.375-.164.57-.029.179-.074.36-.134.553-.076.271-.27.405-.555.405h-.03c-.135 0-.313-.031-.538-.074-.36-.075-.765-.135-1.273-.135-.3 0-.599.015-.913.074-.6.104-1.123.464-1.723.884-.853.599-1.826 1.288-3.294 1.288-.06 0-.119-.015-.18-.015h-.149c-1.468 0-2.427-.675-3.279-1.288-.599-.42-1.107-.779-1.707-.884-.314-.045-.629-.074-.928-.074-.54 0-.958.089-1.272.149-.211.043-.391.074-.54.074-.374 0-.523-.224-.583-.42-.061-.192-.09-.389-.135-.567-.046-.181-.105-.494-.166-.57-1.918-.222-2.95-.642-3.189-1.226-.031-.063-.052-.15-.055-.225-.015-.243.165-.465.42-.509 3.264-.54 4.73-3.879 4.791-4.02l.016-.029c.18-.345.224-.645.119-.869-.195-.434-.884-.658-1.332-.809-.121-.029-.24-.074-.346-.119-1.107-.435-1.257-.93-1.197-1.273.09-.479.674-.793 1.168-.793.146 0 .27.029.383.074.42.194.789.3 1.104.3.234 0 .384-.06.465-.105l-.046-.569c-.098-1.626-.225-3.651.307-4.837C7.392 1.077 10.739.807 11.727.807l.419-.015h.06z",
      })
    );
    tile.appendChild(svg);
    return tile;
  }

  function displayNameFor(item) {
    const map = site.names || {};
    if (Object.prototype.hasOwnProperty.call(map, item.id) && map[item.id]) return map[item.id];
    return item.displayName || item.username;
  }

  function renderPage(item) {
    const section = document.createElement("section");
    section.className = "page platform";
    section.id = item.id;
    section.dataset.mood = item.id;

    const card = document.createElement("a");
    card.className = "platform-card";
    card.href = PROFILE_URLS[item.id];
    card.target = "_blank";
    card.rel = "noopener noreferrer";
    const accountName = displayNameFor(item);
    card.setAttribute("aria-label", item.platform + " " + accountName + " @" + item.username);

    const wrap = document.createElement("span");
    wrap.className = "logo-wrap";
    const stage = document.createElement("span");
    stage.className = "logo-stage";
    const aura = document.createElement("i");
    aura.className = "logo-aura";
    aura.setAttribute("aria-hidden", "true");
    const pulse = document.createElement("i");
    pulse.className = "logo-pulse";
    pulse.setAttribute("aria-hidden", "true");
    const echoA = document.createElement("img");
    echoA.className = "logo-echo logo-echo-a";
    echoA.src = "icons/" + item.id + ".svg";
    echoA.alt = "";
    echoA.setAttribute("aria-hidden", "true");
    const echoB = document.createElement("img");
    echoB.className = "logo-echo logo-echo-b";
    echoB.src = "icons/" + item.id + ".svg";
    echoB.alt = "";
    echoB.setAttribute("aria-hidden", "true");
    const mask = document.createElement("span");
    mask.className = "logo-mask";
    const logo = document.createElement("img");
    logo.className = "platform-logo";
    logo.src = "icons/" + item.id + ".svg";
    logo.alt = "";
    logo.width = 168;
    logo.height = 168;
    logo.decoding = "async";
    const shine = document.createElement("i");
    shine.className = "logo-shine";
    shine.setAttribute("aria-hidden", "true");
    mask.appendChild(logo);
    mask.appendChild(shine);
    stage.appendChild(aura);
    stage.appendChild(pulse);
    stage.appendChild(echoA);
    stage.appendChild(echoB);
    stage.appendChild(mask);
    wrap.appendChild(stage);

    const platform = document.createElement("p");
    platform.className = "platform-name";
    platform.textContent = item.platform;

    const profile = document.createElement("span");
    profile.className = "profile-card";

    const photo = avatarFor(item);
    const ring = document.createElement("span");
    ring.className = "avatar-ring";
    ring.dataset.platform = item.id;
    if (!photo || item.id === "snapchat") {
      ring.classList.add("is-snap");
      ring.appendChild(snapAvatar());
    } else {
      const avatar = document.createElement("img");
      avatar.className = "avatar";
      avatar.src = photo;
      avatar.alt = "";
      avatar.width = 88;
      avatar.height = 88;
      avatar.decoding = "async";
      ring.appendChild(avatar);
    }

    const meta = document.createElement("span");
    meta.className = "profile-meta";

    const account = document.createElement("h2");
    account.className = "profile-name";
    account.textContent = accountName;
    if (item.verified || item.id === "x") {
      const badge = document.createElement("span");
      badge.className = "verified";
      badge.title = "Verified";
      badge.setAttribute("aria-label", "Verified");
      const badgeSvg = svgNode("svg", { viewBox: "0 0 22 22", "aria-hidden": "true" });
      badgeSvg.appendChild(svgNode("circle", { cx: "11", cy: "11", r: "10", fill: "#1d9bf0" }));
      badgeSvg.appendChild(
        svgNode("path", {
          d: "M6.4 11.2 9.3 14l6.3-6.6",
          fill: "none",
          stroke: "#fff",
          "stroke-width": "1.8",
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        })
      );
      badge.appendChild(badgeSvg);
      account.appendChild(badge);
    }

    const handle = document.createElement("p");
    handle.className = "platform-handle";
    const mark = document.createElement("img");
    mark.className = "card-mark";
    mark.src = "icons/" + item.id + ".svg";
    mark.alt = "";
    mark.width = 18;
    mark.height = 18;
    mark.decoding = "async";
    handle.appendChild(mark);
    handle.appendChild(document.createTextNode("@" + item.username));

    meta.appendChild(account);
    meta.appendChild(handle);
    profile.appendChild(ring);
    profile.appendChild(meta);

    const action = document.createElement("span");
    action.className = "btn";
    action.appendChild(document.createTextNode("Open " + item.platform));
    const arrow = document.createElement("span");
    arrow.className = "btn-arrow";
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "→";
    action.appendChild(arrow);
    profile.appendChild(action);

    card.appendChild(wrap);
    card.appendChild(platform);
    card.appendChild(profile);
    card.addEventListener("pointerdown", function (event) {
      ripple(action, event);
      card.classList.add("is-press");
      if (event.pointerType !== "mouse" && navigator.vibrate) navigator.vibrate(8);
    });
    card.addEventListener("pointerup", function () {
      card.classList.remove("is-press");
    });
    card.addEventListener("pointerleave", function () {
      card.classList.remove("is-press");
    });
    section.appendChild(card);

    return section;
  }

  function startIntro() {
    const ids = links.map(function (item) {
      return item.id;
    });
    if (window.Field) window.Field.prepare(name, ids);
    if (window.Field) window.Field.setScene("hero");
    let seen = false;
    try {
      seen = sessionStorage.getItem("f3osi-intro") === "1";
    } catch (err) {}
    if (seen || !intro) {
      finishIntro();
      return;
    }
    intro.classList.add("is-playing");
    playIntroTimeline();
    window.setTimeout(finishIntro, 5200);
    window.setTimeout(function () {
      introSkipReady = true;
    }, 520);
    intro.addEventListener("click", skipIntro);
    window.addEventListener("keydown", function (event) {
      if (event.key === "Escape" || event.key === "Enter" || event.key === " ") skipIntro();
    });
  }

  function skipIntro() {
    if (introDone || !introSkipReady) return;
    if (intro) {
      window.clearTimeout(intro._revealTimer);
      window.clearTimeout(intro._leaveTimer);
      window.clearTimeout(intro._doneTimer);
    }
    beginReveal();
    finishIntro();
  }

  function whenStage(cb) {
    const started = performance.now();
    (function poll() {
      if (window.Stage && window.Stage.ready) {
        window.Stage.ready.then(function (ok) {
          cb(Boolean(ok));
        });
        return;
      }
      if (performance.now() - started > 4200) {
        cb(false);
        return;
      }
      window.setTimeout(poll, 40);
    })();
  }

  function playIntroTimeline() {
    intro.classList.remove("is-leaving");
    intro.classList.add("is-playing");
    window.requestAnimationFrame(function () {
      intro.classList.add("is-revealed");
    });
    intro._revealTimer = window.setTimeout(beginReveal, 1520);
    intro._leaveTimer = window.setTimeout(function () {
      intro.classList.add("is-leaving");
    }, 1520);
    intro._doneTimer = window.setTimeout(finishIntro, 2400);
    const leave = function (event) {
      if (event.target === intro && event.animationName === "intro-leave") finishIntro();
    };
    intro.addEventListener("animationend", leave);
    intro._leaveEnd = leave;
  }

  function beginReveal() {
    if (introDone) return;
    document.body.classList.add("is-revealing");
    window.dispatchEvent(new Event("f3osi-reveal"));
    whenStage(function (ok) {
      if (introDone) return;
      if (ok && window.Stage.playIntro) window.Stage.playIntro();
    });
  }

  function finishIntro() {
    if (introDone) return;
    introDone = true;
    forming = false;
    try {
      sessionStorage.setItem("f3osi-intro", "1");
    } catch (err) {}
    document.body.classList.remove("is-intro", "is-revealing");
    document.body.classList.add("is-ready");
    window.dispatchEvent(new Event("f3osi-reveal"));
    if (intro) {
      window.clearTimeout(intro._revealTimer);
      window.clearTimeout(intro._leaveTimer);
      window.clearTimeout(intro._doneTimer);
      if (intro._leaveEnd) intro.removeEventListener("animationend", intro._leaveEnd);
      intro.classList.add("is-done");
    }
    if (window.Field) window.Field.setScene("hero");
    if (window.Stage && window.Stage.finishIntro) window.Stage.finishIntro();
    setActive("hero");
    moveInk(null);
    syncOrbit();
    const id = hashId();
    if (id && id !== "hero") goTo(id);
    else holdTop();
    syncVisibleSection();
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    pinScrollRestoration();
  }

  function hashId() {
    const raw = (location.hash || "").replace(/^#/, "");
    if (!raw) return "";
    if (raw === "socials") return "instagram";
    if (raw === "hero" || PROFILE_URLS[raw]) return raw;
    return "";
  }

  function goTo(id) {
    const page = document.getElementById(id);
    if (!page) return;
    const top = page.offsetTop;
    if (window.Field) window.Field.setScene(id === "hero" ? "hero" : id);
    setActive(id);
    if (softMotion) {
      window.scrollTo(0, top);
      syncVisibleSection();
      return;
    }
    document.documentElement.classList.add("is-traveling");
    const start = window.scrollY;
    const gsap = window.gsap;
    if (gsap) {
      const travel = { y: start };
      gsap.to(travel, {
        y: top,
        duration: 0.92,
        ease: "power3.inOut",
        overwrite: true,
        onUpdate: function () {
          window.scrollTo(0, travel.y);
        },
        onComplete: function () {
          document.documentElement.classList.remove("is-traveling");
        },
      });
      return;
    }
    const delta = top - start;
    const began = performance.now();
    const duration = 860;
    function tick(now) {
      const t = Math.min(1, (now - began) / duration);
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      window.scrollTo(0, start + delta * eased);
      if (t < 1) requestAnimationFrame(tick);
      else document.documentElement.classList.remove("is-traveling");
    }
    requestAnimationFrame(tick);
  }

  function bindHash() {
    window.addEventListener("hashchange", function () {
      pinScrollRestoration();
      if (!introDone) return;
      const id = hashId();
      if (id) goTo(id);
    });
    const skip = document.querySelector(".skip");
    if (skip) {
      skip.addEventListener("click", function () {
        finishIntro();
      });
    }
  }

  function bindHero() {
    function enter() {
      if (!introDone) return;
      goTo("instagram");
    }
    if (scrollCue) scrollCue.addEventListener("click", enter);
    if (hero) {
      hero.addEventListener("click", function (event) {
        if (event.target.closest("a, button")) return;
        enter();
      });
    }
  }

  function playSection(page) {
    const gsap = window.gsap;
    if (!gsap || !page) return;
    const bits = page.querySelectorAll(".logo-stage, .platform-name, .profile-card");
    gsap.fromTo(
      bits,
      { y: 28, opacity: 0.35 },
      { y: 0, opacity: 1, duration: 0.95, stagger: 0.08, ease: "power3.out", overwrite: true }
    );
  }

  function bindScrollChoreography() {
    if (!window.gsap || !window.ScrollTrigger) return;
    window.gsap.registerPlugin(window.ScrollTrigger);
    document.querySelectorAll(".platform").forEach(function (page) {
      window.ScrollTrigger.create({
        trigger: page,
        start: "top 70%",
        onEnter: function () {
          playSection(page);
        },
      });
    });
  }

  function bindNav() {
    const pages = Array.from(document.querySelectorAll(".page"));
    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting || entry.intersectionRatio < 0.55) return;
          setActive(entry.target.id);
        });
      },
      { threshold: [0.55] }
    );
    pages.forEach(function (page) {
      observer.observe(page);
    });
  }

  function setActive(id) {
    if (id === activeId && document.body.dataset.mood && !forming) return;
    activeId = id;
    const mood = id === "hero" ? "hero" : id;
    document.body.dataset.mood = mood;
    document.documentElement.style.setProperty("--brand", BRAND[mood] || BRAND.hero);
    if (window.Field && introDone) {
      if (id === "hero") {
        if (!forming) window.Field.setScene("hero");
      } else {
        forming = false;
        window.Field.setScene(id);
      }
    }
    document.querySelectorAll(".platform").forEach(function (page) {
      const on = page.id === id;
      page.classList.toggle("is-active", on);
      if (on) {
        page.classList.remove("is-entering");
        void page.offsetWidth;
        page.classList.add("is-entering");
        playSection(page);
      }
    });
    if (id === "hero") syncOrbit();
    if (window.Stage && window.Stage.setActive) window.Stage.setActive(id);
    if (window.Stage && window.Stage.setTheme) window.Stage.setTheme(document.documentElement.dataset.theme);
    if (!nav) return;
    let current = null;
    Array.from(nav.querySelectorAll("a")).forEach(function (a) {
      const on = a.getAttribute("href") === "#" + id;
      if (on) {
        a.setAttribute("aria-current", "true");
        current = a;
      } else a.removeAttribute("aria-current");
    });
    moveInk(current);
  }

  function moveInk(link) {
    if (!ink || !nav) return;
    if (!link) {
      ink.style.opacity = "0";
      return;
    }
    const nr = nav.getBoundingClientRect();
    const lr = link.getBoundingClientRect();
    ink.style.opacity = "1";
    ink.style.width = lr.width + "px";
    ink.style.transform = "translateX(" + (lr.left - nr.left) + "px)";
  }

  function tapNav(link, id) {
    link.classList.remove("is-tap");
    void link.offsetWidth;
    link.classList.add("is-tap");
    goTo(id);
  }

  function ripple(host, event) {
    const rect = host.getBoundingClientRect();
    const dot = document.createElement("i");
    dot.className = "ripple";
    dot.style.left = event.clientX - rect.left + "px";
    dot.style.top = event.clientY - rect.top + "px";
    host.appendChild(dot);
    window.setTimeout(function () {
      dot.remove();
    }, 520);
  }

  function bindScroll() {
    const bar = document.getElementById("progress-bar");
    let lastY = window.scrollY;
    let scrollTick = 0;
    function onScroll() {
      if (window.ScrollTrigger) window.ScrollTrigger.update();
      const y = window.scrollY;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.max(0, Math.min(1, y / max));
      if (bar) bar.style.transform = "scaleX(" + p + ")";
      document.documentElement.style.setProperty("--scroll", p.toFixed(4));
      document.querySelectorAll(".platform").forEach(function (page) {
        const local = (y - page.offsetTop) / window.innerHeight;
        const lift = Math.max(-1, Math.min(1, local)) * (softMotion ? 0.35 : 1);
        page.style.setProperty("--lift", lift.toFixed(3));
      });
      if (window.Field && window.Field.nudgeScroll) window.Field.nudgeScroll(y - lastY);
      lastY = y;
      scrollTick = 0;
    }
    window.addEventListener(
      "scroll",
      function () {
        if (scrollTick) return;
        scrollTick = requestAnimationFrame(onScroll);
      },
      { passive: true }
    );
    window.addEventListener("resize", function () {
      const current = nav && nav.querySelector("a[aria-current='true']");
      moveInk(current || null);
      onScroll();
      placeOrbit(orbitAngle);
    });
    onScroll();
  }

  const tilt = { x: 0, y: 0, tx: 0, ty: 0, cx: 0, cy: 0, tcx: 0, tcy: 0 };
  let tiltRaf = 0;
  function bindTilt() {
    function tick() {
      tilt.x += (tilt.tx - tilt.x) * 0.12;
      tilt.y += (tilt.ty - tilt.y) * 0.12;
      tilt.cx += (tilt.tcx - tilt.cx) * 0.1;
      tilt.cy += (tilt.tcy - tilt.cy) * 0.1;
      const stage = document.querySelector(".platform.is-active .logo-mask");
      if (stage) {
        const rx = Math.max(-8, Math.min(8, -tilt.y * 8));
        const ry = Math.max(-8, Math.min(8, tilt.x * 8));
        stage.style.transform =
          "rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg) translateZ(0)";
      }
      const card = document.querySelector(".platform.is-active .profile-card");
      if (card) {
        card.style.setProperty("--px", tilt.cx.toFixed(3));
        card.style.setProperty("--py", tilt.cy.toFixed(3));
      }
      const settled =
        Math.abs(tilt.tx - tilt.x) < 0.001 &&
        Math.abs(tilt.ty - tilt.y) < 0.001 &&
        Math.abs(tilt.tcx - tilt.cx) < 0.001 &&
        Math.abs(tilt.tcy - tilt.cy) < 0.001;
      tiltRaf = settled ? 0 : requestAnimationFrame(tick);
    }
    function kick() {
      if (!tiltRaf) tiltRaf = requestAnimationFrame(tick);
    }
    window.addEventListener("pointerleave", function () {
      tilt.tx = 0;
      tilt.ty = 0;
      tilt.tcx = 0;
      tilt.tcy = 0;
      kick();
      const title = document.getElementById("hero-title");
      if (title) title.style.translate = "";
    });
    window.addEventListener(
      "pointermove",
      function (event) {
        const page = document.querySelector(".platform.is-active");
        if (page) {
          const logo = page.querySelector(".platform-logo");
          const card = page.querySelector(".profile-card");
          if (logo) {
            const r = logo.getBoundingClientRect();
            tilt.tx = clamp((event.clientX - (r.left + r.width / 2)) / Math.max(r.width, 1), -1, 1);
            tilt.ty = clamp((event.clientY - (r.top + r.height / 2)) / Math.max(r.height, 1), -1, 1);
          }
          if (card) {
            const cr = card.getBoundingClientRect();
            tilt.tcx = tilt.tx;
            tilt.tcy = tilt.ty;
            card.style.setProperty("--sx", (((event.clientX - cr.left) / cr.width) * 100).toFixed(1) + "%");
            card.style.setProperty("--sy", (((event.clientY - cr.top) / cr.height) * 100).toFixed(1) + "%");
          }
          kick();
        }
        const title = document.getElementById("hero-title");
        if (title && activeId === "hero") {
          const hx = (event.clientX / window.innerWidth - 0.5) * 8;
          const hy = (event.clientY / window.innerHeight - 0.5) * 6;
          title.style.translate = hx.toFixed(2) + "px " + hy.toFixed(2) + "px";
        }
        if (orbit && activeId === "hero") {
          const ox = (event.clientX / window.innerWidth - 0.5) * 10;
          const oy = (event.clientY / window.innerHeight - 0.5) * 8;
          orbit.style.transform = "translate3d(" + ox.toFixed(2) + "px, " + oy.toFixed(2) + "px, 0)";
        }
      },
      { passive: true }
    );
  }

  function orbitRadii() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (w <= 860 && h <= 760) return { rx: w / 2 - 30, ry: Math.min(h * 0.24, 168) };
    if (w <= 860) return { rx: w / 2 - 30, ry: Math.min(h * 0.26, 200) };
    return { rx: Math.min(w * 0.42, 390), ry: Math.min(h * 0.3, 268) };
  }
  function placeOrbit(angle) {
    if (!orbitSlots.length) return;
    const radii = orbitRadii();
    const count = orbitSlots.length;
    orbitSlots.forEach(function (slot, index) {
      const a = angle + (index * Math.PI * 2) / count;
      const depth = (Math.sin(a) + 1) / 2;
      const x = Math.cos(a) * radii.rx;
      const y = Math.sin(a) * radii.ry;
      const scale = 0.78 + depth * 0.28;
      slot.style.opacity = (0.42 + depth * 0.58).toFixed(3);
      slot.style.zIndex = String(Math.round(depth * 10));
      slot.style.transform =
        "translate3d(" + x.toFixed(2) + "px, " + y.toFixed(2) + "px, 0) scale(" + scale.toFixed(3) + ")";
    });
  }
  function bindOrbit() {
    placeOrbit(orbitAngle);
    if (!orbitSlots.length) return;
    function tick(now) {
      orbitRaf = 0;
      if (document.hidden || activeId !== "hero" || !introDone) {
        orbitLast = 0;
        return;
      }
      if (!orbitLast) orbitLast = now;
      const dt = Math.min(0.032, (now - orbitLast) / 1000);
      orbitLast = now;
      orbitAngle += dt * 0.22;
      placeOrbit(orbitAngle);
      orbitRaf = requestAnimationFrame(tick);
    }
    function startOrbit() {
      if (orbitRaf) return;
      orbitLast = 0;
      orbitRaf = requestAnimationFrame(tick);
    }
    window.addEventListener("orbit-sync", startOrbit);
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && activeId === "hero") startOrbit();
    });
    startOrbit();
  }
  function syncOrbit() {
    window.dispatchEvent(new Event("orbit-sync"));
  }
  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function bindPointerChrome() {
    const fine = window.matchMedia("(pointer: fine) and (hover: hover)").matches;
    if (!fine) return;
    const spot = document.getElementById("spotlight");
    window.addEventListener(
      "pointermove",
      function (event) {
        if (spot) {
          spot.style.transform = "translate3d(" + event.clientX + "px, " + event.clientY + "px, 0)";
          spot.classList.add("is-on");
        }
        const btn = event.target.closest && event.target.closest(".btn");
        document.querySelectorAll(".btn.is-magnet").forEach(function (node) {
          if (node !== btn) {
            node.classList.remove("is-magnet");
            node.style.translate = "";
          }
        });
        if (!btn) return;
        const rect = btn.getBoundingClientRect();
        const mx = event.clientX - (rect.left + rect.width / 2);
        const my = event.clientY - (rect.top + rect.height / 2);
        btn.classList.add("is-magnet");
        btn.style.translate = (mx * 0.14).toFixed(2) + "px " + (my * 0.18).toFixed(2) + "px";
      },
      { passive: true }
    );
  }

  function bindMobileChrome() {
    const navPill = document.getElementById("pill-nav");
    if (!navPill) return;
    function sync() {
      if (window.innerWidth > 860) {
        navPill.style.bottom = "";
        return;
      }
      const visual = window.visualViewport;
      const visualHeight = visual ? visual.height : document.documentElement.clientHeight;
      const clientHeight = document.documentElement.clientHeight;
      const extra = Math.max(
        0,
        window.innerHeight - visualHeight,
        window.innerHeight - clientHeight
      );
      navPill.style.bottom = "calc(max(14px, env(safe-area-inset-bottom)) + " + extra + "px)";
      document.documentElement.style.setProperty("--chrome-lift", extra + "px");
    }
    sync();
    window.addEventListener("resize", sync);
    window.addEventListener("load", sync);
    window.setTimeout(sync, 400);
    window.setTimeout(sync, 1800);
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", sync);
      window.visualViewport.addEventListener("scroll", sync);
    }
  }

  function bindTheme() {
    const toggle = document.getElementById("theme-toggle");
    if (!toggle) return;
    toggle.addEventListener("click", function (event) {
      const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
      revealTheme(next, event);
    });
  }

  function revealTheme(next, event) {
    const toggle = document.getElementById("theme-toggle");
    const rect = toggle ? toggle.getBoundingClientRect() : { left: window.innerWidth - 36, top: 28, width: 40, height: 40 };
    const x = event && event.clientX ? event.clientX : rect.left + rect.width / 2;
    const y = event && event.clientY ? event.clientY : rect.top + rect.height / 2;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    const apply = function () {
      applyTheme(next);
      try {
        localStorage.setItem("f3osi-theme", next);
      } catch (err) {}
    };
    if (softMotion) {
      apply();
      return;
    }
    if (document.startViewTransition) {
      const transition = document.startViewTransition(apply);
      transition.ready
        .then(function () {
          document.documentElement.animate(
            {
              clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + radius + "px at " + x + "px " + y + "px)"],
            },
            { duration: 720, easing: "cubic-bezier(0.16, 1, 0.3, 1)", pseudoElement: "::view-transition-new(root)" }
          );
        })
        .catch(function () {});
      return;
    }
    const veil = document.createElement("div");
    veil.className = "theme-veil";
    veil.style.setProperty("--veil", next === "light" ? "#eff5fe" : "#010103");
    veil.style.clipPath = "circle(0px at " + x + "px " + y + "px)";
    document.body.appendChild(veil);
    window.requestAnimationFrame(function () {
      veil.classList.add("is-on");
      veil.style.clipPath = "circle(" + radius + "px at " + x + "px " + y + "px)";
    });
    window.setTimeout(apply, 620);
    window.setTimeout(function () {
      veil.remove();
    }, 780);
  }

  function applyTheme(theme) {
    theme = theme === "light" ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "light" ? "#EFF5FE" : "#010103");
    const toggle = document.getElementById("theme-toggle");
    if (toggle) {
      toggle.setAttribute("aria-label", theme === "light" ? "Switch to black theme" : "Switch to white theme");
      toggle.setAttribute("aria-pressed", theme === "light" ? "true" : "false");
    }
    if (window.Field) window.Field.setTheme(theme);
    if (window.Stage && window.Stage.setTheme) window.Stage.setTheme(theme);
    window.dispatchEvent(new Event("f3osi-theme"));
  }

  function bindClock() {
    function tick() {
      const now = new Date();
      const text = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Riyadh",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(now);
      const clock = document.getElementById("clock-time");
      if (clock) clock.textContent = text;
    }
    tick();
    window.setInterval(tick, 30000);
  }

  function setMeta(selector, value) {
    const node = document.querySelector(selector);
    if (node) node.setAttribute("content", value);
  }

  if (softMotion) document.documentElement.classList.add("reduce-motion");
  bindLoadSync();

  function pinScrollRestoration() {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  }

  function holdTop() {
    if (hashId() || userScrolled) return;
    pinScrollRestoration();
    window.scrollTo(0, 0);
  }

  function visibleSectionId() {
    const mid = window.scrollY + window.innerHeight * 0.5;
    let current = "hero";
    document.querySelectorAll(".page").forEach(function (page) {
      if (mid >= page.offsetTop && mid < page.offsetTop + page.offsetHeight) current = page.id;
    });
    return current;
  }

  function syncVisibleSection() {
    const id = visibleSectionId();
    if (id !== activeId) setActive(id);
    else if (window.Stage && window.Stage.setActive) window.Stage.setActive(id);
  }

  function bindLoadSync() {
    pinScrollRestoration();
    holdTop();
    window.addEventListener("pageshow", function () {
      pinScrollRestoration();
      if (!hashId()) {
        userScrolled = false;
        holdTop();
      }
      syncVisibleSection();
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    });
    window.addEventListener(
      "wheel",
      function () {
        userScrolled = true;
      },
      { passive: true }
    );
    window.addEventListener(
      "touchmove",
      function () {
        userScrolled = true;
      },
      { passive: true }
    );
    window.addEventListener("keydown", function (event) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "PageDown" || event.key === "PageUp" || event.key === " " || event.key === "Home" || event.key === "End") {
        userScrolled = true;
      }
    });
    window.addEventListener("load", function () {
      pinScrollRestoration();
      holdTop();
      syncVisibleSection();
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    });
    [0, 80, 240, 600].forEach(function (delay) {
      window.setTimeout(function () {
        pinScrollRestoration();
        holdTop();
        if (introDone) syncVisibleSection();
      }, delay);
    });
  }
})();
