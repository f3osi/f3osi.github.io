(function () {
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var ICONS = {
    video: ["M4 8.5h9.5A1.5 1.5 0 0 1 15 10v6a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 16v-6A1.5 1.5 0 0 1 4 8.5Z", "m15 11.2 5-2.4v8.4l-5-2.4"],
    movie: ["M4 7.5h16v11H4z", "M4 7.5 7 4.5h3L7 7.5", "M10 7.5 13 4.5h3l-3 3", "M16 7.5 19 4.5"],
    anime: ["M5 6.5h14v11H5z", "m10 9.5 5 2.5-5 2.5z"],
    gartic: ["M4 16.5 14.5 6l3.5 3.5L7.5 20H4z", "m13.2 7.3 3.5 3.5"],
    voice: ["M5 13a7 7 0 0 1 14 0", "M5 13v3.5A1.5 1.5 0 0 0 6.5 18H8v-5H6.5A1.5 1.5 0 0 0 5 14.5", "M19 13v3.5a1.5 1.5 0 0 1-1.5 1.5H16v-5h1.5A1.5 1.5 0 0 1 19 14.5", "M9 19.5c.8 1 1.8 1.5 3 1.5s2.2-.5 3-1.5"],
    roblox: ["M12 3.5 20 8v8l-8 4.5L4 16V8z", "M12 12.5 20 8", "M12 12.5 4 8", "M12 12.5V21"],
    trophy: ["M8 4.5h8v4.2a4 4 0 0 1-8 0z", "M8 6.5H5.5A2.5 2.5 0 0 0 8 10", "M16 6.5h2.5A2.5 2.5 0 0 1 16 10", "M12 12.7V16", "M8.5 19.5h7", "M10 16h4v3.5h-4z"],
    football: ["M12 4.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15Z", "m12 8 2.4 1.7-.9 2.8h-3l-.9-2.8z", "M12 8V4.8", "m14.4 9.7 3.2-1.4", "m13.5 12.5 2.2 2.8", "m10.5 12.5-2.2 2.8", "M9.6 9.7 6.4 8.3"],
    stream: ["M4 12a8 8 0 0 1 8-8", "M4 12a8 8 0 0 0 8 8", "M8 12a4 4 0 0 1 4-4", "M8 12a4 4 0 0 0 4 4", "M12 12h.01"],
    house: ["m4 11 8-6.5 8 6.5", "M6.5 10.5V19h11v-8.5", "M10 19v-5h4v5"],
    rocket: ["M5.2 15.2c1.4-3.6 4.2-6.6 8.4-8.6 1.6 2.2 2.4 4.6 2.2 7.2-2.8.4-5.4-.2-7.4-1.6", "M8.2 16.4 6 19.2", "M14.8 8.2c1.6-.2 3.2.4 4.4 1.6", "M16.6 12.4a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6Z", "M7.4 13.6c-1.5.2-2.8 1-3.6 2.2 1.4.2 2.6-.2 3.6-1.1"],
    music: ["M9 18.2a2.2 2.2 0 1 1-2.2-2.2", "M9 16V6.4l9-1.8v9.2", "M18 13.8a2.2 2.2 0 1 1-2.2-2.2"],
  };
  var SVG = "http://www.w3.org/2000/svg";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var story = document.getElementById("story");
  var ending = document.getElementById("ending");
  var progressFill = document.getElementById("progress-fill");
  var progressMonth = document.getElementById("progress-month");
  var themeToggle = document.getElementById("theme-toggle");
  var lightbox = document.getElementById("lightbox");
  var lightboxImg = document.getElementById("lightbox-img");
  var lightboxClose = document.getElementById("lightbox-close");
  var auroraLayers = document.querySelectorAll(".aurora-layer");
  var lastFocus = null;
  var touchY = 0;
  var auroraFlip = false;
  var chapters = [];

  function safeText(value, max) {
    if (typeof value !== "string") return "";
    var text = value.replace(/[\u0000-\u001f\u007f]/g, "").trim();
    return text.length > max ? text.slice(0, max) : text;
  }

  function safeImg(value) {
    var text = safeText(value, 80);
    return /^img\/[0-9]{4}-[0-9]{2}-[0-9]{2}_[0-9]{6}(?:-[0-9]+)?\.webp$/.test(text) ? text : "";
  }

  function safeSrcset(value) {
    var text = safeText(value, 180);
    if (!text) return "";
    var parts = text.split(",");
    for (var i = 0; i < parts.length; i++) {
      if (!/^img\/[0-9]{4}-[0-9]{2}-[0-9]{2}_[0-9]{6}(?:-[0-9]+)?\.webp [0-9]+w$/.test(parts[i].trim())) return "";
    }
    return text;
  }

  function safePalette(value) {
    if (!Array.isArray(value) || value.length < 3) return null;
    var out = [];
    for (var i = 0; i < 4 && i < value.length; i++) {
      var c = value[i];
      if (!Array.isArray(c) || c.length < 3) return null;
      out.push([
        Math.max(0, Math.min(255, Number(c[0]) || 0)),
        Math.max(0, Math.min(255, Number(c[1]) || 0)),
        Math.max(0, Math.min(255, Number(c[2]) || 0)),
      ]);
    }
    return out;
  }

  function icon(name) {
    var svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.classList.add("icon");
    var paths = ICONS[name] || ICONS.voice;
    for (var i = 0; i < paths.length; i++) {
      var path = document.createElementNS(SVG, "path");
      path.setAttribute("d", paths[i]);
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", "currentColor");
      path.setAttribute("stroke-width", "1.6");
      path.setAttribute("stroke-linecap", "round");
      path.setAttribute("stroke-linejoin", "round");
      svg.appendChild(path);
    }
    return svg;
  }

  function parseCall(value) {
    if (typeof value !== "string") return 0;
    var parts = value.split(":");
    if (parts.length < 2 || parts.length > 3) return 0;
    var seconds = 0;
    for (var i = 0; i < parts.length; i++) {
      if (!/^\d+$/.test(parts[i])) return 0;
      seconds = seconds * 60 + Number(parts[i]);
    }
    return seconds;
  }

  function formatCall(total, hours) {
    var h = Math.floor(total / 3600);
    var m = Math.floor((total % 3600) / 60);
    var s = total % 60;
    var mm = m < 10 && (hours || h) ? "0" + m : String(m);
    var ss = s < 10 ? "0" + s : String(s);
    if (hours || h) return h + ":" + mm + ":" + ss;
    return m + ":" + ss;
  }

  function weekday(iso) {
    var date = new Date(iso + "T12:00:00");
    if (isNaN(date.getTime())) return "";
    return WEEKDAYS[date.getDay()];
  }

  function setAurora(palette) {
    if (!palette) return;
    var next = auroraFlip ? auroraLayers[1] : auroraLayers[0];
    var prev = auroraFlip ? auroraLayers[0] : auroraLayers[1];
    auroraFlip = !auroraFlip;
    next.style.setProperty("--a1", "rgb(" + palette[0].join(",") + ")");
    next.style.setProperty("--a2", "rgb(" + palette[1].join(",") + ")");
    next.style.setProperty("--a3", "rgb(" + (palette[2] || palette[1]).join(",") + ")");
    next.classList.add("is-on");
    if (prev) prev.classList.remove("is-on");
  }

  function addMonth(monthIndex) {
    var section = document.createElement("section");
    section.className = "month";
    section.dataset.month = MONTHS[monthIndex];
    var name = document.createElement("h2");
    name.className = "month-name";
    name.setAttribute("aria-label", MONTHS[monthIndex]);
    var word = MONTHS[monthIndex];
    for (var i = 0; i < word.length; i++) {
      var glyph = document.createElement("span");
      glyph.setAttribute("aria-hidden", "true");
      glyph.textContent = word.charAt(i);
      name.appendChild(glyph);
    }
    section.appendChild(name);
    story.appendChild(section);
  }

  function addChapter(entry) {
    var chapter = document.createElement("article");
    chapter.className = "chapter";
    chapter.dataset.month = MONTHS[Number(entry.date.slice(5, 7)) - 1];
    var stage = document.createElement("div");
    stage.className = "chapter-stage";

    var figure = document.createElement("figure");
    figure.className = entry.crop ? "shot is-crop" : "shot";
    if (entry.crop) {
      var back = document.createElement("img");
      back.className = "shot-back";
      back.src = entry.img;
      back.alt = "";
      back.setAttribute("aria-hidden", "true");
      figure.appendChild(back);
    }
    var open = document.createElement("button");
    open.className = "shot-open";
    open.type = "button";
    open.setAttribute("aria-label", "Open screenshot");
    var img = document.createElement("img");
    img.className = "shot-img";
    img.src = entry.img;
    if (entry.srcset) {
      img.srcset = entry.srcset;
      img.sizes = entry.crop ? "(max-width: 899px) 86vw, 42vw" : "(max-width: 899px) 92vw, 58vw";
    }
    img.alt = entry.activity + " on " + entry.date;
    img.width = entry.width;
    img.height = entry.height;
    img.loading = "lazy";
    img.decoding = "async";
    if (entry.crop) {
      img.style.width = entry.width + "px";
      img.style.maxWidth = "100%";
    }
    open.appendChild(img);
    open.addEventListener("click", function () { openLightbox(entry, open); });
    figure.appendChild(open);
    stage.appendChild(figure);

    var copy = document.createElement("div");
    copy.className = "copy";

    var activity = document.createElement("div");
    activity.className = "activity";
    activity.appendChild(icon(entry.icon));
    var title = document.createElement("h2");
    title.textContent = entry.activity;
    activity.appendChild(title);
    if (entry.live) {
      var live = document.createElement("span");
      live.className = "live";
      var pulse = document.createElement("i");
      pulse.setAttribute("aria-hidden", "true");
      live.appendChild(pulse);
      live.appendChild(document.createTextNode("Live"));
      activity.appendChild(live);
    }
    copy.appendChild(activity);

    var day = document.createElement("p");
    day.className = "day";
    day.textContent = String(Number(entry.date.slice(8, 10)));
    copy.appendChild(day);

    var when = document.createElement("p");
    when.className = "when";
    when.textContent = MONTHS[Number(entry.date.slice(5, 7)) - 1] + " · " + weekday(entry.date);
    copy.appendChild(when);

    var clock = document.createElement("p");
    clock.className = "clock";
    clock.textContent = entry.time;
    copy.appendChild(clock);

    if (entry.callTime) {
      var call = document.createElement("p");
      call.className = "call";
      var callLabel = document.createElement("span");
      callLabel.className = "call-label";
      callLabel.textContent = "Call time";
      var callValue = document.createElement("span");
      callValue.className = "call-value";
      callValue.dataset.seconds = String(parseCall(entry.callTime));
      callValue.dataset.hours = parseCall(entry.callTime) >= 3600 ? "1" : "0";
      callValue.textContent = formatCall(0, callValue.dataset.hours === "1");
      call.appendChild(callLabel);
      call.appendChild(callValue);
      copy.appendChild(call);
    }

    if (entry.nowPlaying) {
      var song = document.createElement("p");
      song.className = "song";
      var songLabel = document.createElement("span");
      songLabel.className = "song-label";
      songLabel.textContent = "Playing";
      var songName = document.createElement("span");
      songName.className = "song-name";
      songName.textContent = entry.nowPlaying;
      song.appendChild(songLabel);
      song.appendChild(songName);
      copy.appendChild(song);
    }

    var people = document.createElement("ul");
    people.className = "people";
    for (var p = 0; p < entry.people.length; p++) {
      var item = document.createElement("li");
      var chip = document.createElement("span");
      chip.className = "chip";
      chip.dataset.person = entry.people[p];
      var avatar = document.createElement("span");
      avatar.className = "avatar";
      avatar.setAttribute("aria-hidden", "true");
      avatar.textContent = entry.people[p].charAt(0);
      var name = document.createElement("span");
      name.className = "chip-name";
      name.textContent = entry.people[p];
      chip.appendChild(avatar);
      chip.appendChild(name);
      item.appendChild(chip);
      people.appendChild(item);
    }
    copy.appendChild(people);
    stage.appendChild(copy);
    chapter.appendChild(stage);
    story.appendChild(chapter);
    chapters.push({ chapter: chapter, stage: stage, entry: entry, counted: false });
  }

  function renderEnding() {
    ending.textContent = "";
    var line = document.createElement("p");
    line.className = "ending-line";
    line.setAttribute("aria-label", "see u in 2027 🤍");
    var phrase = "see u in 2027 ";
    for (var i = 0; i < phrase.length; i++) {
      var glyph = document.createElement("span");
      glyph.setAttribute("aria-hidden", "true");
      glyph.textContent = phrase.charAt(i) === " " ? "\u00a0" : phrase.charAt(i);
      line.appendChild(glyph);
    }
    var heart = document.createElement("span");
    heart.className = "ending-heart";
    heart.setAttribute("aria-hidden", "true");
    var svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    var path = document.createElementNS(SVG, "path");
    path.setAttribute("d", "M12 20.2S4.6 15.4 4.6 10.2A3.9 3.9 0 0 1 12 8.1a3.9 3.9 0 0 1 7.4 2.1c0 5.2-7.4 10-7.4 10Z");
    svg.appendChild(path);
    heart.appendChild(svg);
    line.appendChild(heart);
    ending.appendChild(line);
  }

  function countCall(node) {
    var value = node.querySelector(".call-value");
    if (!value || node.dataset.counted === "1") return;
    node.dataset.counted = "1";
    var target = Number(value.dataset.seconds) || 0;
    var hours = value.dataset.hours === "1";
    if (reduceMotion || !window.gsap) {
      value.textContent = formatCall(target, hours);
      return;
    }
    var state = { n: 0 };
    window.gsap.to(state, {
      n: target,
      duration: 1.15,
      ease: "power3.out",
      onUpdate: function () { value.textContent = formatCall(Math.round(state.n), hours); },
      onComplete: function () { value.textContent = formatCall(target, hours); },
    });
  }

  function updateProgress() {
    var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    var draw = Math.max(0, Math.min(1, window.scrollY / max));
    if (progressFill) progressFill.style.setProperty("--draw", String(draw));
    var current = "July";
    var nodes = document.querySelectorAll("[data-month]");
    var mid = window.innerHeight * 0.45;
    for (var i = 0; i < nodes.length; i++) {
      var rect = nodes[i].getBoundingClientRect();
      if (rect.top <= mid) current = nodes[i].dataset.month || current;
    }
    if (progressMonth) progressMonth.textContent = current;
    for (var c = 0; c < chapters.length; c++) {
      var box = chapters[c].stage.getBoundingClientRect();
      if (box.top < window.innerHeight * 0.72 && box.bottom > window.innerHeight * 0.28) {
        setAurora(chapters[c].entry.palette);
        countCall(chapters[c].chapter);
        break;
      }
    }
  }

  function animate() {
    var gsap = window.gsap;
    if (!gsap || reduceMotion) {
      var calls = document.querySelectorAll(".call-value");
      for (var i = 0; i < calls.length; i++) {
        calls[i].textContent = formatCall(Number(calls[i].dataset.seconds) || 0, calls[i].dataset.hours === "1");
      }
      return;
    }
    if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);

    gsap.from(".hero-kicker, .hero-range, .hero-cue", {
      y: 16,
      opacity: 0,
      duration: 0.9,
      stagger: 0.08,
      delay: 0.15,
      ease: "power3.out",
    });
    gsap.from(".hero-mask span", {
      yPercent: 110,
      opacity: 0,
      filter: "blur(12px)",
      duration: 1.15,
      stagger: 0.08,
      ease: "power4.out",
    });

    var months = document.querySelectorAll(".month");
    for (var m = 0; m < months.length; m++) {
      gsap.from(months[m].querySelectorAll(".month-name span"), {
        y: 56,
        opacity: 0,
        duration: 0.95,
        stagger: 0.045,
        ease: "power4.out",
        scrollTrigger: { trigger: months[m], start: "top 68%" },
      });
    }

    for (var c = 0; c < chapters.length; c++) {
      (function (item) {
        var shot = item.stage.querySelector(".shot");
        var bits = item.stage.querySelectorAll(".activity, .day, .when, .clock, .call, .song, .people");
        var tl = gsap.timeline({
          scrollTrigger: {
            trigger: item.chapter,
            start: "top top",
            end: "+=120%",
            pin: item.stage,
            scrub: 0.7,
            anticipatePin: 1,
          },
        });
        tl.fromTo(shot, { scale: 0.78, y: 28 }, { scale: 1, y: 0, ease: "none", duration: 0.55 }, 0);
        tl.fromTo(bits, { y: 24, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.06, ease: "none", duration: 0.4 }, 0.42);
      })(chapters[c]);
    }

    gsap.from(".ending-line span", {
      y: 36,
      opacity: 0,
      duration: 0.8,
      stagger: 0.04,
      ease: "power4.out",
      scrollTrigger: { trigger: ending, start: "top 70%" },
    });
  }

  function normalize(raw) {
    if (!raw || !Array.isArray(raw.entries)) return [];
    var out = [];
    var icons = { video: 1, movie: 1, anime: 1, gartic: 1, voice: 1, roblox: 1, trophy: 1, football: 1, stream: 1, house: 1, rocket: 1 };
    for (var i = 0; i < raw.entries.length; i++) {
      var item = raw.entries[i] || {};
      var img = safeImg(item.img);
      var date = safeText(item.date, 10);
      var time = safeText(item.time, 5);
      if (!img || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) continue;
      var people = [];
      if (Array.isArray(item.people)) {
        for (var p = 0; p < item.people.length; p++) {
          var name = safeText(item.people[p], 40);
          if (name && people.indexOf(name) === -1) people.push(name);
        }
      }
      var width = Number(item.width) || 0;
      var height = Number(item.height) || 0;
      var iconName = safeText(item.icon, 16);
      out.push({
        date: date,
        time: time,
        img: img,
        srcset: safeSrcset(item.srcset),
        people: people,
        callTime: typeof item.callTime === "string" && /^\d{1,3}:\d{2}(?::\d{2})?$/.test(item.callTime) ? item.callTime : "",
        width: width > 0 && width < 4000 ? width : 800,
        height: height > 0 && height < 4000 ? height : 450,
        crop: item.crop === true,
        activity: safeText(item.activity, 40) || "Moment",
        icon: icons[iconName] ? iconName : "voice",
        live: item.live === true,
        nowPlaying: safeText(item.nowPlaying, 80),
        palette: safePalette(item.palette),
      });
    }
    return out;
  }

  function render(list) {
    story.textContent = "";
    chapters = [];
    var lastMonth = -1;
    for (var i = 0; i < list.length; i++) {
      var month = Number(list[i].date.slice(5, 7)) - 1;
      if (month !== lastMonth) {
        addMonth(month);
        lastMonth = month;
      }
      addChapter(list[i]);
    }
    renderEnding();
    if (list[0]) setAurora(list[0].palette);
    animate();
    updateProgress();
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  }

  function openLightbox(entry, opener) {
    lastFocus = opener;
    lightboxImg.src = entry.img;
    lightboxImg.alt = entry.activity + " on " + entry.date;
    lightbox.hidden = false;
    document.body.classList.add("lightbox-open");
    lightboxClose.focus();
  }

  function closeLightbox() {
    if (lightbox.hidden) return;
    lightbox.hidden = true;
    lightboxImg.removeAttribute("src");
    document.body.classList.remove("lightbox-open");
    if (lastFocus) lastFocus.focus();
  }

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    themeToggle.setAttribute("aria-label", theme === "light" ? "Switch to black theme" : "Switch to white theme");
    try { localStorage.setItem("f3osi-theme", theme); } catch (err) {}
  }

  themeToggle.addEventListener("click", function () {
    applyTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light");
  });
  applyTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");

  lightboxClose.addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", function (event) {
    if (event.target === lightbox) closeLightbox();
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeLightbox();
  });
  lightbox.addEventListener("touchstart", function (event) {
    touchY = event.changedTouches[0].clientY;
  }, { passive: true });
  lightbox.addEventListener("touchend", function (event) {
    if (event.changedTouches[0].clientY - touchY > 70) closeLightbox();
  });

  var ticking = false;
  window.addEventListener("scroll", function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      updateProgress();
    });
  }, { passive: true });
  window.addEventListener("resize", updateProgress);

  fetch("data.json?v=20261229u", { credentials: "same-origin" })
    .then(function (response) {
      if (!response.ok) throw new Error("bad status");
      return response.json();
    })
    .then(function (data) { render(normalize(data)); })
    .catch(function () {
      var note = document.createElement("p");
      note.className = "when";
      note.textContent = "The timeline could not be loaded.";
      story.appendChild(note);
    });
})();
