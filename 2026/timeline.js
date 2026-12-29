(function () {
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var MONTH_ACCENT = {
    7: "#e2b15a",
    8: "#3ecfbf",
    10: "#e08a4a",
    11: "#b48cff",
    12: "#7eb6ff",
  };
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
    clock: ["M12 4.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15Z", "M12 8v4.2l2.6 1.6"],
  };
  var SVG = "http://www.w3.org/2000/svg";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var entriesRoot = document.getElementById("entries");
  var finale = document.getElementById("finale");
  var rail = document.getElementById("rail");
  var railFill = document.getElementById("rail-fill");
  var railDot = document.getElementById("rail-dot");
  var lightbox = document.getElementById("lightbox");
  var lightboxImg = document.getElementById("lightbox-img");
  var lightboxClose = document.getElementById("lightbox-close");
  var auroraLayers = document.querySelectorAll(".aurora-layer");
  var lastFocus = null;
  var touchY = 0;
  var entries = [];
  var activeIndex = -1;
  var auroraSide = "a";
  var ticking = false;
  var finePointer = window.matchMedia("(pointer: fine)").matches;

  function safeText(value, max) {
    var text = String(value == null ? "" : value).replace(/\s+/g, " ").trim();
    if (text.length > max) text = text.slice(0, max);
    return text;
  }

  function safeImg(path) {
    var value = String(path || "");
    return /^img\/[A-Za-z0-9._-]+\.webp$/.test(value) ? value : "";
  }

  function safeSrcset(value) {
    var raw = String(value || "");
    if (!raw) return "";
    var parts = raw.split(",");
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var match = /^(img\/[A-Za-z0-9._-]+\.webp) (\d{2,4})w$/.exec(parts[i].trim());
      if (!match) return "";
      out.push(match[1] + " " + match[2] + "w");
    }
    return out.join(", ");
  }

  function formatDate(iso) {
    var parts = String(iso || "").split("-");
    var month = Number(parts[1] || 0);
    var day = Number(parts[2] || 0);
    if (!parts[0] || month < 1 || month > 12 || day < 1) return "";
    return String(day) + " " + SHORT[month - 1] + " " + parts[0];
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

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b);
    var min = Math.min(r, g, b);
    var h = 0;
    var s = 0;
    var l = (max + min) / 2;
    var d = max - min;
    if (d) {
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
    }
    return { h: h, s: s, l: l };
  }

  function hslToRgb(h, s, l) {
    function hue(p, q, t) {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    }
    var r, g, b;
    if (!s) {
      r = g = b = l;
    } else {
      var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      var p = 2 * l - q;
      r = hue(p, q, h + 1 / 3);
      g = hue(p, q, h);
      b = hue(p, q, h - 1 / 3);
    }
    return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) };
  }

  function mixRgb(a, b, t) {
    return {
      r: Math.round(a.r + (b.r - a.r) * t),
      g: Math.round(a.g + (b.g - a.g) * t),
      b: Math.round(a.b + (b.b - a.b) * t),
    };
  }

  function lum(c) {
    function f(v) {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    }
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  }

  function contrast(a, b) {
    var l1 = lum(a);
    var l2 = lum(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }

  function score(color) {
    var hsl = rgbToHsl(color.r, color.g, color.b);
    return hsl.s * 1.4 + (1 - Math.abs(hsl.l - 0.5)) * 0.5;
  }

  function harmonize(color) {
    var light = document.documentElement.dataset.theme === "light";
    var hsl = rgbToHsl(color.r, color.g, color.b);
    hsl.s = Math.min(0.58, Math.max(0.26, hsl.s || 0.26));
    hsl.l = light ? Math.min(0.82, Math.max(0.68, hsl.l)) : Math.min(0.52, Math.max(0.28, hsl.l));
    return hslToRgb(hsl.h, hsl.s, hsl.l);
  }

  function accentFrom(colors) {
    var light = document.documentElement.dataset.theme === "light";
    var floor = light ? [239, 245, 254] : [1, 1, 3];
    var best = colors[0];
    for (var i = 1; i < colors.length; i++) {
      if (score(colors[i]) > score(best)) best = colors[i];
    }
    var hsl = rgbToHsl(best.r, best.g, best.b);
    hsl.s = Math.min(0.62, Math.max(0.34, hsl.s || 0.34));
    hsl.l = light ? 0.38 : 0.68;
    var rgb = hslToRgb(hsl.h, hsl.s, hsl.l);
    var guard = 0;
    while (contrast([rgb.r, rgb.g, rgb.b], floor) < (light ? 3.1 : 3.4) && guard < 10) {
      rgb = light ? mixRgb(rgb, { r: 12, g: 16, b: 24 }, 0.16) : mixRgb(rgb, { r: 255, g: 255, b: 255 }, 0.14);
      guard += 1;
    }
    return rgb;
  }

  function cssRgb(color) {
    return "rgb(" + color.r + "," + color.g + "," + color.b + ")";
  }

  function paintPalette(entry) {
    var raw = entry.palette;
    var colors = raw.map(harmonize);
    var accent = accentFrom(raw);
    return { colors: colors, accent: accent };
  }

  function setAurora(entry) {
    var painted = paintPalette(entry);
    var next = auroraSide === "a" ? "b" : "a";
    var layer = document.querySelector('.aurora-layer.is-' + next);
    if (!layer) return;
    layer.style.setProperty("--a1", cssRgb(painted.colors[0]));
    layer.style.setProperty("--a2", cssRgb(painted.colors[1] || painted.colors[0]));
    layer.style.setProperty("--a3", cssRgb(painted.colors[2] || painted.colors[0]));
    for (var i = 0; i < auroraLayers.length; i++) auroraLayers[i].classList.remove("is-on");
    layer.classList.add("is-on");
    auroraSide = next;
    document.documentElement.style.setProperty("--accent", cssRgb(painted.accent));
  }

  function applyTheme(theme) {
    theme = theme === "light" ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "light" ? "#EFF5FE" : "#010103");
    var toggle = document.getElementById("theme-toggle");
    if (toggle) {
      toggle.setAttribute("aria-label", theme === "light" ? "Switch to black theme" : "Switch to white theme");
      toggle.setAttribute("aria-pressed", theme === "light" ? "true" : "false");
    }
    if (activeIndex >= 0 && entries[activeIndex]) {
      var painted = paintPalette(entries[activeIndex]);
      entries[activeIndex].node.style.setProperty("--entry", cssRgb(painted.accent));
      setAurora(entries[activeIndex]);
    }
  }

  function bindTheme() {
    applyTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");
    var toggle = document.getElementById("theme-toggle");
    if (!toggle) return;
    toggle.addEventListener("click", function () {
      var next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
      applyTheme(next);
      try { localStorage.setItem("f3osi-theme", next); } catch (err) {}
    });
  }

  function openLightbox(src, alt, crop, nativeWidth) {
    if (!src) return;
    lastFocus = document.activeElement;
    lightboxImg.src = src;
    lightboxImg.alt = alt;
    lightboxImg.classList.toggle("is-crop", !!crop);
    if (crop && nativeWidth) lightboxImg.style.setProperty("--native", nativeWidth + "px");
    else lightboxImg.style.removeProperty("--native");
    lightbox.hidden = false;
    document.body.classList.add("lightbox-open");
    lightboxClose.focus();
  }

  function closeLightbox() {
    if (lightbox.hidden) return;
    lightbox.hidden = true;
    lightboxImg.removeAttribute("src");
    lightboxImg.alt = "";
    document.body.classList.remove("lightbox-open");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function bindLightbox() {
    lightboxClose.addEventListener("click", closeLightbox);
    lightbox.addEventListener("click", function (event) {
      if (event.target === lightbox) closeLightbox();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeLightbox();
    });
    lightbox.addEventListener("touchstart", function (event) {
      touchY = event.changedTouches[0] ? event.changedTouches[0].clientY : 0;
    }, { passive: true });
    lightbox.addEventListener("touchend", function (event) {
      var y = event.changedTouches[0] ? event.changedTouches[0].clientY : 0;
      if (y - touchY > 70) closeLightbox();
    }, { passive: true });
  }

  function rollText(text) {
    var wrap = document.createElement("span");
    wrap.className = "meta-date";
    var chars = String(text).split("");
    for (var i = 0; i < chars.length; i++) {
      var ch = chars[i];
      if (ch >= "0" && ch <= "9") {
        var roll = document.createElement("span");
        roll.className = "roll";
        var strip = document.createElement("span");
        strip.className = "roll-strip";
        strip.dataset.digit = ch;
        for (var d = 0; d <= 9; d++) {
          var n = document.createElement("span");
          n.textContent = String(d);
          strip.appendChild(n);
        }
        if (reduceMotion) strip.style.setProperty("--digit", ch);
        roll.appendChild(strip);
        wrap.appendChild(roll);
      } else {
        var plain = document.createElement("span");
        plain.textContent = ch === " " ? "\u00a0" : ch;
        wrap.appendChild(plain);
      }
    }
    return wrap;
  }

  function parseCall(value) {
    var parts = String(value || "").split(":");
    var nums = [];
    for (var i = 0; i < parts.length; i++) nums.push(Number(parts[i]) || 0);
    if (nums.length === 3) return nums[0] * 3600 + nums[1] * 60 + nums[2];
    if (nums.length === 2) return nums[0] * 60 + nums[1];
    return 0;
  }

  function formatCall(total, withHours) {
    var h = Math.floor(total / 3600);
    var m = Math.floor((total % 3600) / 60);
    var s = total % 60;
    function pad(n) { return n < 10 ? "0" + n : String(n); }
    if (withHours || h > 0) return h + ":" + pad(m) + ":" + pad(s);
    return m + ":" + pad(s);
  }

  function addMonth(monthIndex) {
    var item = document.createElement("li");
    item.className = "month";
    item.style.setProperty("--month", MONTH_ACCENT[monthIndex + 1] || "#9ccfff");
    var mark = document.createElement("span");
    mark.className = "month-mark";
    mark.setAttribute("aria-hidden", "true");
    var kicker = document.createElement("p");
    kicker.className = "month-kicker";
    kicker.textContent = MONTHS[monthIndex];
    var word = document.createElement("p");
    word.className = "month-word";
    word.setAttribute("aria-hidden", "true");
    word.textContent = MONTHS[monthIndex];
    item.appendChild(mark);
    item.appendChild(word);
    item.appendChild(kicker);
    entriesRoot.appendChild(item);
  }

  function bindTilt(card) {
    if (!finePointer || reduceMotion) return;
    card.addEventListener("pointermove", function (event) {
      var rect = card.getBoundingClientRect();
      var x = (event.clientX - rect.left) / rect.width - 0.5;
      var y = (event.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = "rotateY(" + (x * 8).toFixed(2) + "deg) rotateX(" + (-y * 8).toFixed(2) + "deg)";
    });
    card.addEventListener("pointerleave", function () {
      card.style.transform = "";
    });
  }

  function addEntry(entry, index) {
    var item = document.createElement("li");
    item.className = "entry" + (index % 2 === 1 ? " is-flip" : "");
    var painted = paintPalette(entry);
    item.style.setProperty("--entry", cssRgb(painted.accent));
    entry.node = item;
    entry.accent = painted.accent;

    var dot = document.createElement("span");
    dot.className = "dot";
    dot.setAttribute("aria-hidden", "true");

    var card = document.createElement("div");
    card.className = "card";
    var button = document.createElement("button");
    button.className = "shot" + (entry.crop ? " is-crop" : "");
    button.type = "button";
    if (entry.crop) button.style.setProperty("--native", entry.width + "px");
    var img = document.createElement("img");
    img.src = entry.img;
    if (entry.srcset) {
      img.srcset = entry.srcset;
      img.sizes = entry.crop ? entry.width + "px" : "(min-width: 860px) 42vw, calc(100vw - 72px)";
    }
    img.alt = formatDate(entry.date) + " " + entry.time;
    img.width = entry.width;
    img.height = entry.height;
    img.decoding = "async";
    img.loading = index < 2 ? "eager" : "lazy";
    button.appendChild(img);
    button.setAttribute("aria-label", "Open screenshot from " + img.alt);
    button.addEventListener("click", function () {
      openLightbox(entry.img, img.alt, entry.crop, entry.width);
    });
    card.appendChild(button);
    bindTilt(card);

    var meta = document.createElement("div");
    meta.className = "meta";

    var activity = document.createElement("p");
    activity.className = "activity";
    activity.appendChild(icon(entry.icon));
    var label = document.createElement("span");
    label.textContent = entry.activity;
    activity.appendChild(label);
    if (entry.live) {
      var live = document.createElement("span");
      live.className = "live";
      var pulse = document.createElement("i");
      pulse.setAttribute("aria-hidden", "true");
      live.appendChild(pulse);
      live.appendChild(document.createTextNode("LIVE"));
      activity.appendChild(live);
    }

    var date = rollText(formatDate(entry.date));
    date.setAttribute("aria-label", formatDate(entry.date));
    var kids = date.children;
    for (var k = 0; k < kids.length; k++) kids[k].setAttribute("aria-hidden", "true");
    var time = document.createElement("p");
    time.className = "meta-time";
    time.textContent = entry.time;
    meta.appendChild(activity);
    meta.appendChild(date);
    meta.appendChild(time);

    if (entry.nowPlaying) {
      var playing = document.createElement("p");
      playing.className = "meta-playing";
      playing.appendChild(icon("music"));
      var song = document.createElement("span");
      song.textContent = entry.nowPlaying;
      playing.appendChild(song);
      meta.appendChild(playing);
    }

    if (entry.people.length) {
      var people = document.createElement("p");
      people.className = "meta-people";
      for (var n = 0; n < entry.people.length; n++) {
        var chip = document.createElement("span");
        chip.className = "chip";
        chip.dataset.person = entry.people[n];
        var mono = document.createElement("span");
        mono.className = "mono";
        mono.setAttribute("aria-hidden", "true");
        mono.textContent = entry.people[n].charAt(0);
        var name = document.createElement("span");
        name.textContent = entry.people[n];
        chip.appendChild(mono);
        chip.appendChild(name);
        people.appendChild(chip);
      }
      meta.appendChild(people);
    }

    if (entry.callTime) {
      var call = document.createElement("p");
      call.className = "meta-call";
      call.appendChild(icon("clock"));
      var callText = document.createElement("span");
      callText.className = "call-value";
      callText.dataset.seconds = String(parseCall(entry.callTime));
      callText.dataset.hours = entry.callTime.split(":").length === 3 ? "1" : "0";
      callText.textContent = reduceMotion ? entry.callTime : formatCall(0, entry.callTime.split(":").length === 3);
      call.appendChild(callText);
      meta.appendChild(call);
    }

    item.appendChild(dot);
    item.appendChild(card);
    item.appendChild(meta);
    entriesRoot.appendChild(item);
  }

  function addStat(value, label) {
    var box = document.createElement("div");
    box.className = "stat";
    var num = document.createElement("b");
    num.textContent = value;
    var cap = document.createElement("span");
    cap.textContent = label;
    box.appendChild(num);
    box.appendChild(cap);
    return box;
  }

  function renderFinale(list) {
    finale.textContent = "";
    var kicker = document.createElement("p");
    kicker.className = "finale-kicker";
    kicker.textContent = "The year, kept";
    var title = document.createElement("h2");
    title.textContent = "What 2026 held";
    var stats = document.createElement("div");
    stats.className = "stats";
    var days = {};
    var seconds = 0;
    var counts = {};
    for (var i = 0; i < list.length; i++) {
      days[list[i].date] = true;
      seconds += parseCall(list[i].callTime);
      for (var p = 0; p < list[i].people.length; p++) {
        counts[list[i].people[p]] = (counts[list[i].people[p]] || 0) + 1;
      }
    }
    var hours = Math.floor(seconds / 3600);
    var mins = Math.floor((seconds % 3600) / 60);
    stats.appendChild(addStat(String(Object.keys(days).length), "Days captured"));
    stats.appendChild(addStat(String(list.length), "Moments"));
    stats.appendChild(addStat(hours + "h " + mins + "m", "In calls"));
    var appears = document.createElement("div");
    appears.className = "appears";
    var names = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; });
    for (var n = 0; n < names.length; n++) {
      var row = document.createElement("div");
      row.className = "appear";
      var chip = document.createElement("span");
      chip.className = "chip";
      chip.dataset.person = names[n];
      var mono = document.createElement("span");
      mono.className = "mono";
      mono.textContent = names[n].charAt(0);
      var label = document.createElement("span");
      label.textContent = names[n];
      chip.appendChild(mono);
      chip.appendChild(label);
      var count = document.createElement("b");
      count.textContent = String(counts[names[n]]);
      var cap = document.createElement("span");
      cap.textContent = "Appearances";
      var text = document.createElement("div");
      text.appendChild(count);
      text.appendChild(cap);
      row.appendChild(chip);
      row.appendChild(text);
      appears.appendChild(row);
    }
    finale.appendChild(kicker);
    finale.appendChild(title);
    finale.appendChild(stats);
    finale.appendChild(appears);
  }

  function drawLine() {
    ticking = false;
    if (!rail || !railFill) return;
    var rect = rail.getBoundingClientRect();
    var start = window.innerHeight * 0.58;
    var progress = reduceMotion ? 1 : (start - rect.top) / Math.max(rect.height, 1);
    if (progress < 0) progress = 0;
    if (progress > 1) progress = 1;
    railFill.style.setProperty("--draw", String(progress));
    if (railDot) railDot.style.setProperty("--draw", String(progress));

    var best = 0;
    var bestDist = Infinity;
    var mid = window.innerHeight * 0.46;
    for (var i = 0; i < entries.length; i++) {
      var box = entries[i].node.getBoundingClientRect();
      var dist = Math.abs(box.top + box.height / 2 - mid);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    }
    if (best !== activeIndex && entries[best]) {
      activeIndex = best;
      var painted = paintPalette(entries[best]);
      entries[best].node.style.setProperty("--entry", cssRgb(painted.accent));
      setAurora(entries[best]);
    }
  }

  function requestDraw() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(drawLine);
  }

  function bindCallCounter(gsap, node, call) {
    var target = Number(call.dataset.seconds) || 0;
    var hours = call.dataset.hours === "1";
    var state = { n: 0 };
    gsap.to(state, {
      n: target,
      duration: 1.15,
      ease: "power2.out",
      scrollTrigger: { trigger: node, start: "top 80%" },
      onUpdate: function () {
        call.textContent = formatCall(Math.round(state.n), hours);
      },
      onComplete: function () {
        call.textContent = formatCall(target, hours);
      },
    });
  }

  function animateIn() {
    var gsap = window.gsap;
    if (!gsap || reduceMotion) {
      var strips = document.querySelectorAll(".roll-strip");
      for (var s = 0; s < strips.length; s++) strips[s].style.setProperty("--digit", strips[s].dataset.digit || "0");
      var calls = document.querySelectorAll(".call-value");
      for (var c = 0; c < calls.length; c++) {
        calls[c].textContent = formatCall(Number(calls[c].dataset.seconds) || 0, calls[c].dataset.hours === "1");
      }
      return;
    }
    if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);

    gsap.from(".hero-kicker, .hero-range, .hero-cue", { y: 16, opacity: 0, duration: 0.9, stagger: 0.08, ease: "power3.out" });
    gsap.from(".hero-year span", { y: 48, opacity: 0, duration: 1.15, stagger: 0.08, ease: "power4.out" });

    var months = document.querySelectorAll(".month");
    for (var m = 0; m < months.length; m++) {
      gsap.from(months[m].querySelector(".month-word"), {
        y: 40,
        opacity: 0,
        duration: 1,
        ease: "power3.out",
        scrollTrigger: { trigger: months[m], start: "top 82%" },
      });
    }

    var nodes = document.querySelectorAll(".entry");
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      var img = node.querySelector("img");
      var bits = node.querySelectorAll(".activity, .meta-date, .meta-time, .meta-playing, .meta-people, .meta-call");
      gsap.from(node.querySelector(".card"), {
        y: 36,
        opacity: 0,
        scale: 0.96,
        rotateX: 8,
        duration: 1,
        ease: "power3.out",
        scrollTrigger: { trigger: node, start: "top 84%" },
      });
      gsap.from(img, {
        scale: 1.08,
        filter: "blur(10px)",
        duration: 1.05,
        ease: "power2.out",
        scrollTrigger: { trigger: node, start: "top 84%" },
        onComplete: function () { this.targets()[0].style.filter = ""; },
      });
      gsap.from(bits, {
        y: 18,
        opacity: 0,
        duration: 0.7,
        stagger: 0.06,
        ease: "power3.out",
        scrollTrigger: { trigger: node, start: "top 82%" },
      });
      var rolls = node.querySelectorAll(".roll-strip");
      for (var r = 0; r < rolls.length; r++) {
        gsap.to(rolls[r], {
          "--digit": rolls[r].dataset.digit,
          duration: 0.9,
          delay: r * 0.04,
          ease: "power3.out",
          scrollTrigger: { trigger: node, start: "top 80%" },
        });
      }
      var call = node.querySelector(".call-value");
      if (call) bindCallCounter(gsap, node, call);
    }

    gsap.from(".finale-kicker, .finale h2, .stat, .appear", {
      y: 24,
      opacity: 0,
      duration: 0.8,
      stagger: 0.06,
      ease: "power3.out",
      scrollTrigger: { trigger: finale, start: "top 84%" },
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
      var callTime = item.callTime == null ? "" : safeText(item.callTime, 16);
      if (callTime && !/^\d{1,3}:\d{2}(?::\d{2})?$/.test(callTime)) callTime = "";
      var nowPlaying = item.nowPlaying == null ? "" : safeText(item.nowPlaying, 80);
      var palette = [];
      if (Array.isArray(item.palette)) {
        for (var c = 0; c < item.palette.length && palette.length < 4; c++) {
          var rgb = item.palette[c];
          if (!Array.isArray(rgb) || rgb.length < 3) continue;
          palette.push({
            r: Math.max(0, Math.min(255, Number(rgb[0]) || 0)),
            g: Math.max(0, Math.min(255, Number(rgb[1]) || 0)),
            b: Math.max(0, Math.min(255, Number(rgb[2]) || 0)),
          });
        }
      }
      if (!palette.length) palette.push({ r: 156, g: 207, b: 255 });
      var width = Number(item.width) || 0;
      var height = Number(item.height) || 0;
      var iconName = safeText(item.icon, 16);
      out.push({
        date: date,
        time: time,
        img: img,
        srcset: safeSrcset(item.srcset),
        people: people,
        callTime: callTime,
        width: width > 0 && width < 4000 ? width : 800,
        height: height > 0 && height < 4000 ? height : 450,
        crop: item.crop === true,
        activity: safeText(item.activity, 40) || "Moment",
        icon: icons[iconName] ? iconName : "voice",
        live: item.live === true,
        nowPlaying: nowPlaying,
        palette: palette,
      });
    }
    return out;
  }

  function render(list) {
    entries = list;
    var lastMonth = -1;
    entriesRoot.textContent = "";
    for (var i = 0; i < list.length; i++) {
      var month = Number(list[i].date.slice(5, 7)) - 1;
      if (month !== lastMonth) {
        addMonth(month);
        lastMonth = month;
      }
      addEntry(list[i], i);
    }
    renderFinale(list);
    if (list[0]) setAurora(list[0]);
    animateIn();
    drawLine();
  }

  bindTheme();
  bindLightbox();
  window.addEventListener("scroll", requestDraw, { passive: true });
  window.addEventListener("resize", requestDraw);

  fetch("data.json?v=20261229s", { credentials: "same-origin" })
    .then(function (response) {
      if (!response.ok) throw new Error("bad status");
      return response.json();
    })
    .then(function (data) { render(normalize(data)); })
    .catch(function () {
      var note = document.createElement("p");
      note.className = "meta-time";
      note.textContent = "The timeline could not be loaded.";
      entriesRoot.appendChild(note);
    });
})();
