(function () {
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var TAPES = ["#e7d3a1", "#d7c4b0", "#c9d7c2", "#e4c3c0", "#d5d0e4", "#cfe0ea"];
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var wall = document.getElementById("wall");
  var pile = document.getElementById("pile");
  var gather = document.getElementById("gather");
  var endingNote = document.getElementById("ending-note");
  var themeToggle = document.getElementById("theme-toggle");
  var lightbox = document.getElementById("lightbox");
  var lightboxStage = document.getElementById("lightbox-stage");
  var lightboxClose = document.getElementById("lightbox-close");
  var preloader = document.getElementById("preloader");
  var flash = document.getElementById("flash");
  var developPhoto = document.getElementById("develop-photo");
  var lamp = document.getElementById("lamp");
  var dust = document.getElementById("dust");
  var lastFocus = null;
  var touchY = 0;
  var entriesCache = [];
  var light = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.18 };
  var tilt = { x: 0, y: 0 };
  var raf = 0;
  var drag = null;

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

  function hash(text) {
    var h = 2166136261;
    for (var i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function unit(seed) {
    var x = Math.sin(seed * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  }

  function joinNames(people) {
    if (!people.length) return "";
    if (people.length === 1) return people[0];
    if (people.length === 2) return people[0] + " & " + people[1];
    return people.slice(0, -1).join(", ") + " & " + people[people.length - 1];
  }

  function activityLabel(entry) {
    var activity = (entry.activity || "").toLowerCase();
    if (!activity) return "";
    if (activity.indexOf("voice") === 0) return "voice call";
    return activity;
  }

  function noteFor(entry) {
    var bits = [];
    var activity = activityLabel(entry);
    if (activity && activity !== "voice call") bits.push(activity);
    if (entry.callTime) bits.push(entry.callTime + " on call");
    return bits.join(" · ");
  }

  function glowOf(entry) {
    var color = entry.palette && entry.palette[0];
    if (!color) return "#d8c4a4";
    return "rgb(" + color[0] + "," + color[1] + "," + color[2] + ")";
  }

  function makePhoto(entry, eager) {
    var photo = document.createElement("span");
    photo.className = entry.crop ? "photo is-crop" : "photo";
    photo.style.setProperty("--ratio", entry.width + " / " + entry.height);
    var img = document.createElement("img");
    img.src = entry.img;
    if (entry.srcset) {
      img.srcset = entry.srcset;
      img.sizes = entry.crop ? "(max-width: 719px) 42vw, 240px" : "(max-width: 719px) 70vw, 260px";
    }
    img.alt = "";
    img.width = entry.width;
    img.height = entry.height;
    img.loading = eager ? "eager" : "lazy";
    img.decoding = "async";
    photo.appendChild(img);
    return photo;
  }

  function makeCaption(entry) {
    var caption = document.createElement("span");
    caption.className = "caption";
    var date = document.createElement("span");
    date.className = "date";
    date.textContent = String(Number(entry.date.slice(8, 10))) + " " + SHORT[Number(entry.date.slice(5, 7)) - 1];
    caption.appendChild(date);
    var names = joinNames(entry.people);
    if (names) {
      var nameEl = document.createElement("span");
      nameEl.className = "names";
      nameEl.textContent = names;
      caption.appendChild(nameEl);
    }
    var note = noteFor(entry);
    if (note) {
      var noteEl = document.createElement("span");
      noteEl.className = "note";
      noteEl.textContent = note;
      caption.appendChild(noteEl);
    }
    if (entry.nowPlaying) {
      var song = document.createElement("span");
      song.className = "note";
      song.textContent = entry.nowPlaying;
      caption.appendChild(song);
    }
    return caption;
  }

  function decorate(polaroid, seed) {
    var usePin = unit(seed + 3) > 0.58;
    if (usePin) {
      var pin = document.createElement("i");
      pin.className = "pin";
      pin.setAttribute("aria-hidden", "true");
      polaroid.appendChild(pin);
    } else {
      var tape = document.createElement("i");
      tape.className = "tape";
      tape.setAttribute("aria-hidden", "true");
      tape.style.setProperty("--tape", TAPES[seed % TAPES.length]);
      tape.style.setProperty("--tape-rot", (unit(seed + 5) * 22 - 11).toFixed(2) + "deg");
      var place = seed % 3;
      tape.classList.add(place === 1 ? "tape-left" : place === 2 ? "tape-right" : "tape-mid");
      polaroid.appendChild(tape);
    }
  }

  function scatterSeed(entry, index) {
    var seed = hash(entry.date + entry.time + index);
    var narrow = window.innerWidth < 720;
    var rot = unit(seed) * (narrow ? 8 : 14) - (narrow ? 4 : 7);
    var dx = unit(seed + 1) * (narrow ? 8 : 16) - (narrow ? 4 : 8);
    var dy = unit(seed + 2) * (narrow ? 8 : 12) - (narrow ? 3 : 5);
    var lift = narrow ? unit(seed + 7) * 14 : (index % 2) * 28 + unit(seed + 7) * 34;
    var depth = narrow ? (unit(seed + 9) * 16 - 4) : (unit(seed + 9) * 42 - 12);
    return { seed: seed, rot: rot, dx: dx, dy: dy, lift: lift, depth: depth };
  }

  function applyScatter(polaroid, scatter) {
    polaroid.style.setProperty("--rot", scatter.rot.toFixed(2) + "deg");
    polaroid.style.setProperty("--dx", scatter.dx.toFixed(1) + "px");
    polaroid.style.setProperty("--dy", scatter.dy.toFixed(1) + "px");
    polaroid.style.setProperty("--lift", scatter.lift.toFixed(1) + "px");
    polaroid.style.setProperty("--depth", scatter.depth.toFixed(1) + "px");
    polaroid.dataset.rot = scatter.rot.toFixed(2);
    polaroid.dataset.seedRot = scatter.rot.toFixed(2);
    polaroid.dataset.seedDx = scatter.dx.toFixed(1);
    polaroid.dataset.seedDy = scatter.dy.toFixed(1);
    polaroid.dataset.seedLift = scatter.lift.toFixed(1);
  }

  function makePolaroid(entry, index, interactive) {
    var scatter = scatterSeed(entry, index);
    var seed = scatter.seed;
    var polaroid = document.createElement("figure");
    polaroid.className = "polaroid";
    polaroid.dataset.index = String(index);
    polaroid.style.setProperty("--z", String(2 + (seed % 6)));
    polaroid.style.setProperty("--delay", ((index % 4) * 40) + "ms");
    polaroid.style.setProperty("--from-x", (index % 2 === 0 ? -42 : 46) + "vw");
    polaroid.style.setProperty("--from-rot", (index % 2 === 0 ? -16 : 18) + "deg");
    polaroid.style.setProperty("--glow", glowOf(entry));
    applyScatter(polaroid, scatter);

    var shadow = document.createElement("span");
    shadow.className = "shadow";
    shadow.setAttribute("aria-hidden", "true");
    polaroid.appendChild(shadow);

    var card = document.createElement(interactive ? "button" : "span");
    card.className = "card";
    card.style.setProperty("--glow", glowOf(entry));
    if (interactive) {
      card.type = "button";
      card.setAttribute("aria-label", "Open photo from " + entry.date);
      card.addEventListener("click", function (event) {
        if (polaroid.dataset.dragged === "1") {
          polaroid.dataset.dragged = "0";
          event.preventDefault();
          return;
        }
        openLightbox(entry, card);
      });
    }
    card.appendChild(makePhoto(entry, index < 2));
    var sheen = document.createElement("span");
    sheen.className = "sheen";
    sheen.setAttribute("aria-hidden", "true");
    card.appendChild(sheen);
    card.appendChild(makeCaption(entry));
    polaroid.appendChild(card);
    decorate(polaroid, seed);
    polaroid._entry = entry;
    if (interactive && !reduceMotion) polaroid.classList.add("is-waiting");
    if (interactive) bindDrag(polaroid);
    return polaroid;
  }

  function makeBack(entry) {
    var back = document.createElement("div");
    back.className = "flip-face flip-back";
    var date = document.createElement("span");
    date.className = "date";
    date.textContent = String(Number(entry.date.slice(8, 10))) + " " + SHORT[Number(entry.date.slice(5, 7)) - 1];
    back.appendChild(date);
    var names = document.createElement("span");
    names.className = "names";
    names.textContent = joinNames(entry.people);
    back.appendChild(names);
    var activity = document.createElement("span");
    activity.className = "note";
    activity.textContent = activityLabel(entry) || "photo";
    back.appendChild(activity);
    if (entry.callTime) {
      var call = document.createElement("span");
      call.className = "note";
      call.textContent = entry.callTime + " on call";
      back.appendChild(call);
    }
    if (entry.nowPlaying) {
      var song = document.createElement("span");
      song.className = "note";
      song.textContent = entry.nowPlaying;
      back.appendChild(song);
    }
    return back;
  }

  function openLightbox(entry, opener) {
    lastFocus = opener;
    lightboxStage.textContent = "";
    var flip = document.createElement("div");
    flip.className = "flip";
    var polaroid = makePolaroid(entry, 0, false);
    polaroid.classList.add("flip-face");
    polaroid.style.setProperty("--rot", "0deg");
    polaroid.style.setProperty("--dx", "0px");
    polaroid.style.setProperty("--dy", "0px");
    polaroid.style.transform = "none";
    var img = polaroid.querySelector("img");
    if (img) {
      img.alt = (activityLabel(entry) || "photo") + " on " + entry.date;
      img.loading = "eager";
    }
    flip.appendChild(polaroid);
    flip.appendChild(makeBack(entry));
    lightboxStage.appendChild(flip);
    lightbox.hidden = false;
    document.body.classList.add("lightbox-open");
    lightboxClose.focus();
    window.setTimeout(function () {
      flip.classList.add("is-back");
    }, reduceMotion ? 0 : 280);
  }

  function closeLightbox() {
    if (lightbox.hidden) return;
    lightbox.hidden = true;
    lightboxStage.textContent = "";
    document.body.classList.remove("lightbox-open");
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }

  function buildPile(entries) {
    pile.textContent = "";
    var picks = [0, 4, 8, 12, 16];
    for (var i = 0; i < picks.length; i++) {
      var entry = entries[picks[i]] || entries[i];
      if (!entry) continue;
      var polaroid = makePolaroid(entry, 40 + i, false);
      var spread = (i - 2) * (window.innerWidth < 700 ? 10 : 18);
      polaroid.style.setProperty("--rot", spread * 0.35 + "deg");
      polaroid.style.marginLeft = ((window.innerWidth < 700 ? -80 : -130) + spread) + "px";
      polaroid.style.zIndex = String(i + 1);
      polaroid.dataset.spread = String(spread);
      pile.appendChild(polaroid);
    }
  }

  function buildGather(entries) {
    gather.textContent = "";
    var picks = [entries.length - 5, entries.length - 4, entries.length - 3, entries.length - 2, entries.length - 1];
    for (var i = 0; i < picks.length; i++) {
      var entry = entries[Math.max(0, picks[i])];
      if (!entry) continue;
      var polaroid = makePolaroid(entry, 80 + i, false);
      polaroid.style.setProperty("--rot", ((i - 2) * 5) + "deg");
      polaroid.style.zIndex = String(i + 1);
      gather.appendChild(polaroid);
    }
  }

  function drawDoodles(section) {
    var old = section.querySelector(".doodles");
    if (old) old.remove();
    var cards = section.querySelectorAll(".scatter .polaroid");
    if (cards.length < 2) return;
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "doodles");
    svg.setAttribute("aria-hidden", "true");
    var box = section.getBoundingClientRect();
    svg.setAttribute("viewBox", "0 0 " + Math.round(box.width) + " " + Math.round(box.height));
    for (var i = 0; i < cards.length - 1; i++) {
      var a = cards[i].getBoundingClientRect();
      var b = cards[i + 1].getBoundingClientRect();
      var x1 = a.left + a.width * 0.72 - box.left;
      var y1 = a.top + a.height * 0.18 - box.top;
      var x2 = b.left + b.width * 0.28 - box.left;
      var y2 = b.top + b.height * 0.16 - box.top;
      var mx = (x1 + x2) / 2;
      var my = Math.min(y1, y2) - 18;
      var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", "M" + x1.toFixed(1) + " " + y1.toFixed(1) + " Q " + mx.toFixed(1) + " " + my.toFixed(1) + " " + x2.toFixed(1) + " " + y2.toFixed(1));
      svg.appendChild(path);
      if (i % 3 === 0) {
        var heart = document.createElementNS("http://www.w3.org/2000/svg", "path");
        var hx = mx;
        var hy = my - 8;
        heart.setAttribute("d", "M" + hx + " " + (hy + 6) + " c -8 -10 -18 2 0 12 c 18 -10 8 -22 0 -12");
        svg.appendChild(heart);
      } else if (i % 3 === 1) {
        var star = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
        star.setAttribute("points", (mx - 7) + "," + my + " " + mx + "," + (my - 8) + " " + (mx + 7) + "," + my + " " + (mx - 5) + "," + (my - 5) + " " + (mx + 5) + "," + (my - 5) + " " + (mx - 7) + "," + my);
        svg.appendChild(star);
      } else {
        var circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        circle.setAttribute("cx", mx.toFixed(1));
        circle.setAttribute("cy", my.toFixed(1));
        circle.setAttribute("r", "9");
        svg.appendChild(circle);
      }
    }
    section.appendChild(svg);
  }

  function render(entries) {
    wall.textContent = "";
    var current = "";
    var scatter = null;
    var section = null;
    for (var i = 0; i < entries.length; i++) {
      var entry = entries[i];
      var monthIndex = Number(entry.date.slice(5, 7)) - 1;
      var monthName = MONTHS[monthIndex];
      if (monthName !== current) {
        current = monthName;
        section = document.createElement("section");
        section.className = "month";
        section.dataset.month = monthName;
        var label = document.createElement("div");
        label.className = "month-note";
        var seed = hash(monthName);
        label.style.setProperty("--note-rot", (unit(seed) * 6 - 3).toFixed(2) + "deg");
        var heading = document.createElement("h2");
        heading.textContent = monthName;
        label.appendChild(heading);
        section.appendChild(label);
        scatter = document.createElement("div");
        scatter.className = "scatter";
        section.appendChild(scatter);
        wall.appendChild(section);
      }
      scatter.appendChild(makePolaroid(entry, i, true));
    }
    buildPile(entries);
    buildGather(entries);
  }

  function hidePreloader() {
    document.body.classList.remove("is-loading");
    if (!preloader) return;
    preloader.classList.add("is-done");
    window.setTimeout(function () {
      preloader.hidden = true;
    }, reduceMotion ? 0 : 480);
  }

  function runPreloader(first) {
    if (reduceMotion) {
      hidePreloader();
      return Promise.resolve();
    }
    var imageReady = Promise.resolve();
    if (first && developPhoto) {
      developPhoto.style.backgroundImage = "url('" + first.img + "')";
      imageReady = new Promise(function (resolve) {
        var probe = new Image();
        probe.onload = function () {
          developPhoto.style.backgroundImage = "url('" + first.img + "')";
          resolve();
        };
        probe.onerror = resolve;
        probe.src = first.img;
        window.setTimeout(resolve, 900);
      });
    }
    return imageReady.then(function () {
      flash.classList.add("is-pop");
      return new Promise(function (resolve) {
        window.setTimeout(function () {
          if (developPhoto) developPhoto.classList.add("is-ready");
        }, 180);
        window.setTimeout(function () {
          hidePreloader();
          resolve();
        }, 1280);
      });
    });
  }

  function tossHero() {
    var write = document.querySelector(".hero-write");
    if (write) write.classList.add("is-drawn");
    if (reduceMotion || !window.gsap) return;
    var cards = pile.querySelectorAll(".polaroid");
    var shadows = pile.querySelectorAll(".shadow");
    var spreadScale = window.innerWidth < 700 ? 1.35 : 2.2;
    var tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    gsap.set(cards, { y: -80, rotate: 0, scale: 0.8, opacity: 0 });
    gsap.set(shadows, { opacity: 0, y: 28 });
    tl.to(cards, {
      y: 10,
      scale: 1,
      opacity: 1,
      duration: 0.38,
      stagger: 0.05,
      ease: "power2.in",
    });
    tl.to(cards, {
      y: 0,
      x: function (i, el) { return Number(el.dataset.spread || 0) * spreadScale; },
      rotate: function (i, el) { return Number(el.dataset.spread || 0) * 0.58; },
      duration: 0.78,
      stagger: 0.04,
      ease: "back.out(1.7)",
    }, 0.28);
    tl.to(shadows, { opacity: 1, y: 10, duration: 0.5, stagger: 0.04 }, 0.34);
  }

  function overlaps(a, b) {
    return a.left < b.right - 4 && a.right > b.left + 4 && a.top < b.bottom - 4 && a.bottom > b.top + 4;
  }

  function textRects(card) {
    return Array.prototype.map.call(card.querySelectorAll(".date, .names, .note"), function (node) {
      return node.getBoundingClientRect();
    });
  }

  function captionCovered(card, cards) {
    var texts = textRects(card);
    if (!texts.length) return false;
    for (var t = 0; t < texts.length; t++) {
      var rect = texts[t];
      var padded = {
        left: rect.left - 8,
        right: rect.right + 8,
        top: rect.top - 6,
        bottom: rect.bottom + 6,
      };
      for (var i = 0; i < cards.length; i++) {
        if (cards[i] === card) continue;
        if (overlaps(padded, cards[i].getBoundingClientRect())) return cards[i];
      }
      var note = card.closest(".month") && card.closest(".month").querySelector(".month-note");
      if (note && overlaps(padded, note.getBoundingClientRect())) return note;
    }
    return null;
  }

  function setRot(card, value) {
    card.dataset.rot = value.toFixed(2);
    card.style.setProperty("--rot", value.toFixed(2) + "deg");
  }

  function clampToViewport(card) {
    var pad = window.innerWidth < 720 ? 20 : 22;
    for (var i = 0; i < 4; i++) {
      var rect = card.getBoundingClientRect();
      var dx = parseFloat(card.style.getPropertyValue("--dx") || "0");
      var shift = 0;
      if (rect.left < pad) shift += pad - rect.left;
      if (rect.right > window.innerWidth - pad) shift -= rect.right - (window.innerWidth - pad);
      if (!shift) break;
      card.style.setProperty("--dx", (dx + shift).toFixed(1) + "px");
    }
  }

  function restoreScatter(card) {
    if (!card._entry) return;
    applyScatter(card, scatterSeed(card._entry, Number(card.dataset.index || "0")));
    card.style.setProperty("--dragx", "0px");
    card.style.setProperty("--dragy", "0px");
  }

  function nudgeApart(card, cover) {
    var cardRect = card.getBoundingClientRect();
    var coverRect = cover.getBoundingClientRect();
    var sameRow = Math.abs((cardRect.top + cardRect.height / 2) - (coverRect.top + coverRect.height / 2)) < 120;
    if (cover.classList.contains("month-note")) {
      var liftOnly = parseFloat(card.style.getPropertyValue("--lift") || "0");
      card.style.setProperty("--lift", (liftOnly + 12).toFixed(1) + "px");
      return;
    }
    setRot(card, parseFloat(card.dataset.rot || "0") * 0.86);
    if (cover.classList.contains("polaroid")) setRot(cover, parseFloat(cover.dataset.rot || "0") * 0.86);
    if (sameRow) {
      var lift = parseFloat(card.style.getPropertyValue("--lift") || "0");
      var coverLift = parseFloat(cover.style.getPropertyValue("--lift") || "0");
      if (cardRect.top <= coverRect.top) {
        cover.style.setProperty("--lift", (coverLift + 14).toFixed(1) + "px");
      } else {
        card.style.setProperty("--lift", (lift + 14).toFixed(1) + "px");
      }
      var dir = cardRect.left + cardRect.width / 2 < coverRect.left + coverRect.width / 2 ? -1 : 1;
      var dx = parseFloat(card.style.getPropertyValue("--dx") || "0");
      var coverDx = parseFloat(cover.style.getPropertyValue("--dx") || "0");
      var nextDx = dx + dir * 4;
      var nextCover = coverDx - dir * 4;
      if (Math.abs(nextDx) <= 28) card.style.setProperty("--dx", nextDx.toFixed(1) + "px");
      if (Math.abs(nextCover) <= 28) cover.style.setProperty("--dx", nextCover.toFixed(1) + "px");
      return;
    }
    var downLift = parseFloat(card.style.getPropertyValue("--lift") || "0");
    var coverDown = parseFloat(cover.style.getPropertyValue("--lift") || "0");
    if (coverRect.top <= cardRect.top) {
      card.style.setProperty("--lift", (downLift + 12).toFixed(1) + "px");
    } else {
      cover.style.setProperty("--lift", (coverDown + 12).toFixed(1) + "px");
    }
  }

  function raiseReadable(cards) {
    for (var i = 0; i < cards.length; i++) {
      var cover = captionCovered(cards[i], cards);
      if (!cover) continue;
      var z = parseFloat(cards[i].style.getPropertyValue("--z") || "2");
      var coverZ = cover.classList.contains("polaroid") ? parseFloat(cover.style.getPropertyValue("--z") || "2") : z;
      cards[i].style.setProperty("--z", String(Math.max(z, coverZ) + 2));
    }
  }

  function settleCaptions() {
    var cards = wall.querySelectorAll(".scatter .polaroid");
    wall.classList.add("is-settling");
    for (var r = 0; r < cards.length; r++) restoreScatter(cards[r]);
    void wall.offsetWidth;
    for (var c0 = 0; c0 < cards.length; c0++) clampToViewport(cards[c0]);
    for (var pass = 0; pass < 16; pass++) {
      var moved = false;
      for (var i = 0; i < cards.length; i++) {
        var cover = captionCovered(cards[i], cards);
        if (!cover) continue;
        nudgeApart(cards[i], cover);
        moved = true;
      }
      for (var c = 0; c < cards.length; c++) clampToViewport(cards[c]);
      if (!moved) break;
    }
    for (var n = 0; n < cards.length; n++) {
      var still = captionCovered(cards[n], cards);
      if (!still) continue;
      setRot(cards[n], parseFloat(cards[n].dataset.rot || "0") * 0.45);
      if (still.classList.contains("polaroid")) setRot(still, parseFloat(still.dataset.rot || "0") * 0.45);
      nudgeApart(cards[n], still);
      clampToViewport(cards[n]);
      if (still.classList.contains("polaroid")) clampToViewport(still);
    }
    for (var z = 0; z < cards.length; z++) clampToViewport(cards[z]);
    raiseReadable(cards);
    wall.classList.remove("is-settling");
    var months = wall.querySelectorAll(".month");
    for (var m = 0; m < months.length; m++) drawDoodles(months[m]);
  }

  function imagesReady() {
    var imgs = wall.querySelectorAll("img");
    var waits = [];
    for (var i = 0; i < imgs.length; i++) {
      if (imgs[i].complete || imgs[i].loading === "lazy") continue;
      waits.push(new Promise(function (resolve) {
        imgs[i].addEventListener("load", resolve, { once: true });
        imgs[i].addEventListener("error", resolve, { once: true });
      }));
    }
    return Promise.race([
      Promise.all(waits),
      new Promise(function (resolve) { window.setTimeout(resolve, 900); }),
    ]);
  }

  function tossWall() {
    if (!window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    if (reduceMotion) {
      var notesReady = wall.querySelectorAll(".month-note");
      for (var r = 0; r < notesReady.length; r++) notesReady[r].classList.add("is-in");
      var monthsReady = wall.querySelectorAll(".month");
      for (var q = 0; q < monthsReady.length; q++) monthsReady[q].classList.add("is-drawn");
      var endingWrite = document.querySelector(".ending-write");
      if (endingWrite) endingWrite.classList.add("is-drawn");
      return;
    }
    var cards = wall.querySelectorAll(".polaroid");
    for (var i = 0; i < cards.length; i++) {
      (function (polaroid) {
        ScrollTrigger.create({
          trigger: polaroid,
          start: "top 92%",
          once: true,
          onEnter: function () {
            polaroid.classList.remove("is-waiting");
            polaroid.classList.add("is-in");
          },
        });
      })(cards[i]);
    }
    var notes = wall.querySelectorAll(".month-note");
    for (var n = 0; n < notes.length; n++) {
      (function (note) {
        note.classList.add("is-waiting");
        ScrollTrigger.create({
          trigger: note,
          start: "top 88%",
          once: true,
          onEnter: function () {
            note.classList.remove("is-waiting");
            note.classList.add("is-in");
            var month = note.closest(".month");
            if (month) month.classList.add("is-drawn");
          },
        });
      })(notes[n]);
    }
    if (endingNote) {
      endingNote.classList.add("is-waiting");
      ScrollTrigger.create({
        trigger: ".ending",
        start: "top 75%",
        once: true,
        onEnter: function () {
          endingNote.classList.remove("is-waiting");
          endingNote.classList.add("is-in");
          var write = document.querySelector(".ending-write");
          if (write) write.classList.add("is-drawn");
          gatherStack();
        },
      });
    }
  }

  function gatherStack() {
    if (reduceMotion || !window.gsap) return;
    var cards = gather.querySelectorAll(".polaroid");
    gsap.fromTo(cards, {
      y: 80,
      x: function (i) { return (i - 2) * 70; },
      rotate: function (i) { return (i - 2) * 16; },
      opacity: 0,
    }, {
      y: function (i) { return i * -3; },
      x: 0,
      rotate: function (i) { return (i - 2) * 4; },
      opacity: 1,
      duration: 0.7,
      stagger: 0.06,
      ease: "back.out(1.4)",
    });
  }

  function bindDrag(polaroid) {
    if (window.matchMedia("(pointer: coarse)").matches) return;
    polaroid.addEventListener("pointerdown", function (event) {
      if (event.button !== 0) return;
      drag = {
        polaroid: polaroid,
        x: event.clientX,
        y: event.clientY,
        dx: parseFloat(polaroid.style.getPropertyValue("--dragx") || "0"),
        dy: parseFloat(polaroid.style.getPropertyValue("--dragy") || "0"),
        moved: false,
      };
      polaroid.setPointerCapture(event.pointerId);
    });
    polaroid.addEventListener("pointermove", function (event) {
      if (!drag || drag.polaroid !== polaroid) return;
      var mx = event.clientX - drag.x;
      var my = event.clientY - drag.y;
      if (Math.abs(mx) + Math.abs(my) > 6) {
        drag.moved = true;
        polaroid.classList.add("is-dragging");
        polaroid.dataset.dragged = "1";
      }
      if (!drag.moved) return;
      polaroid.style.setProperty("--dragx", (drag.dx + mx).toFixed(1) + "px");
      polaroid.style.setProperty("--dragy", (drag.dy + my).toFixed(1) + "px");
    });
    function endDrag() {
      if (!drag || drag.polaroid !== polaroid) return;
      polaroid.classList.remove("is-dragging");
      drag = null;
    }
    polaroid.addEventListener("pointerup", endDrag);
    polaroid.addEventListener("pointercancel", endDrag);
  }

  function applyLight() {
    document.documentElement.style.setProperty("--lx", light.x + "px");
    document.documentElement.style.setProperty("--ly", light.y + "px");
    document.documentElement.style.setProperty("--sheen", (110 + tilt.y * 18) + "deg");
    document.documentElement.style.setProperty("--tilt-x", (tilt.x * 6).toFixed(2) + "deg");
    document.documentElement.style.setProperty("--tilt-y", (tilt.y * 8).toFixed(2) + "deg");
    var cards = document.querySelectorAll(".scatter .polaroid, .pile .polaroid");
    for (var i = 0; i < cards.length; i++) {
      var rect = cards[i].getBoundingClientRect();
      var cx = rect.left + rect.width / 2;
      var cy = rect.top + rect.height / 2;
      var sx = Math.max(-22, Math.min(22, (cx - light.x) / 22));
      var sy = Math.max(-12, Math.min(24, (cy - light.y) / 26));
      cards[i].style.setProperty("--sx", sx.toFixed(1) + "px");
      cards[i].style.setProperty("--sy", sy.toFixed(1) + "px");
      var pin = cards[i].querySelector(".pin");
      if (pin) {
        pin.style.setProperty("--psx", (sx * 0.35).toFixed(1) + "px");
        pin.style.setProperty("--psy", (Math.max(3, sy * 0.4)).toFixed(1) + "px");
      }
    }
  }

  function queueLight() {
    if (raf) return;
    raf = window.requestAnimationFrame(function () {
      raf = 0;
      applyLight();
      applyParallax();
    });
  }

  function applyParallax() {
    if (reduceMotion) return;
    var cards = wall.querySelectorAll(".scatter .polaroid");
    var mid = window.innerHeight / 2;
    var scale = window.innerWidth < 720 ? 1400 : 780;
    for (var i = 0; i < cards.length; i++) {
      var rect = cards[i].getBoundingClientRect();
      var depth = parseFloat(cards[i].style.getPropertyValue("--depth") || "0");
      var py = ((rect.top + rect.height / 2) - mid) * (depth / scale);
      cards[i].style.setProperty("--py", py.toFixed(2) + "px");
    }
  }

  function startDust() {
    if (reduceMotion || !dust) return;
    var ctx = dust.getContext("2d");
    var particles = [];
    var count = window.innerWidth < 720 ? 18 : 36;
    function resize() {
      dust.width = window.innerWidth;
      dust.height = window.innerHeight;
    }
    resize();
    for (var i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * dust.width,
        y: Math.random() * dust.height,
        r: 0.7 + Math.random() * 1.7,
        v: 0.12 + Math.random() * 0.28,
        a: 0.16 + Math.random() * 0.28,
      });
    }
    function tick() {
      if (document.hidden) {
        window.requestAnimationFrame(tick);
        return;
      }
      ctx.clearRect(0, 0, dust.width, dust.height);
      for (var p = 0; p < particles.length; p++) {
        var dot = particles[p];
        var dx = dot.x - light.x;
        var dy = dot.y - light.y;
        var dist = Math.sqrt(dx * dx + dy * dy);
        var glow = Math.max(0, 1 - dist / 260);
        dot.y += dot.v;
        dot.x += Math.sin((dot.y + p) * 0.01) * 0.18;
        if (dot.y > dust.height + 4) {
          dot.y = -4;
          dot.x = Math.random() * dust.width;
        }
        ctx.beginPath();
        ctx.fillStyle = "rgba(255, 232, 196," + (dot.a * (0.18 + glow * 1.15)).toFixed(3) + ")";
        ctx.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2);
        ctx.fill();
      }
      window.requestAnimationFrame(tick);
    }
    window.addEventListener("resize", resize);
    tick();
  }

  function bindAtmosphere() {
    if (reduceMotion) return;
    window.addEventListener("pointermove", function (event) {
      light.x = event.clientX;
      light.y = event.clientY;
      tilt.y = (event.clientX / window.innerWidth) * 2 - 1;
      tilt.x = (event.clientY / window.innerHeight) * 2 - 1;
      queueLight();
    }, { passive: true });
    window.addEventListener("touchmove", function (event) {
      if (!event.touches[0]) return;
      light.x = event.touches[0].clientX;
      light.y = event.touches[0].clientY;
      queueLight();
    }, { passive: true });
    window.addEventListener("scroll", queueLight, { passive: true });
    function onOrient(event) {
      if (event.gamma == null || event.beta == null) return;
      tilt.y = Math.max(-1, Math.min(1, event.gamma / 28));
      tilt.x = Math.max(-1, Math.min(1, (event.beta - 45) / 36));
      light.x = window.innerWidth * (0.5 + tilt.y * 0.28);
      light.y = window.innerHeight * (0.22 + tilt.x * 0.18);
      queueLight();
    }
    window.addEventListener("deviceorientation", onOrient);
    window.addEventListener("touchend", function requestGyro() {
      if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") {
        DeviceOrientationEvent.requestPermission().catch(function () {});
      }
      window.removeEventListener("touchend", requestGyro);
    }, { once: true });
    startDust();
    applyLight();
  }

  function readEntry(raw) {
    if (!raw || typeof raw !== "object") return null;
    var date = safeText(raw.date, 10);
    var time = safeText(raw.time, 5);
    var img = safeImg(raw.img);
    if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date) || !/^[0-9]{2}:[0-9]{2}$/.test(time) || !img) return null;
    var people = [];
    if (Array.isArray(raw.people)) {
      for (var i = 0; i < raw.people.length && people.length < 6; i++) {
        var name = safeText(raw.people[i], 24);
        if (name && people.indexOf(name) === -1) people.push(name);
      }
    }
    var width = Number(raw.width);
    var height = Number(raw.height);
    if (!isFinite(width) || !isFinite(height) || width < 1 || height < 1) return null;
    var palette = [];
    if (Array.isArray(raw.palette)) {
      for (var p = 0; p < raw.palette.length && palette.length < 4; p++) {
        var swatch = raw.palette[p];
        if (!Array.isArray(swatch) || swatch.length < 3) continue;
        palette.push([
          Math.max(0, Math.min(255, Number(swatch[0]) || 0)),
          Math.max(0, Math.min(255, Number(swatch[1]) || 0)),
          Math.max(0, Math.min(255, Number(swatch[2]) || 0)),
        ]);
      }
    }
    return {
      date: date,
      time: time,
      img: img,
      srcset: safeSrcset(raw.srcset || ""),
      people: people,
      callTime: raw.callTime ? safeText(String(raw.callTime), 16) : "",
      activity: safeText(raw.activity || "", 40),
      nowPlaying: raw.nowPlaying ? safeText(raw.nowPlaying, 80) : "",
      crop: raw.crop === true,
      width: width,
      height: height,
      palette: palette,
    };
  }

  function syncThemeButton() {
    var lightTheme = document.documentElement.dataset.theme === "light";
    themeToggle.setAttribute("aria-label", lightTheme ? "Switch to dark wall" : "Switch to light wall");
  }

  themeToggle.addEventListener("click", function () {
    var next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    document.documentElement.style.colorScheme = next;
    try { localStorage.setItem("f3osi-theme", next); } catch (err) {}
    syncThemeButton();
  });
  syncThemeButton();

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
  }, { passive: true });

  fetch("data.json", { credentials: "same-origin" })
    .then(function (res) { return res.ok ? res.json() : null; })
    .then(function (data) {
      if (!data || !Array.isArray(data.entries)) return;
      var entries = [];
      for (var i = 0; i < data.entries.length; i++) {
        var entry = readEntry(data.entries[i]);
        if (entry) entries.push(entry);
      }
      entriesCache = entries;
      render(entries);
      bindAtmosphere();
      var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
      Promise.all([ready, imagesReady(), runPreloader(entries[0])]).then(function () {
        settleCaptions();
        tossHero();
        tossWall();
      });
      var resizeTimer = 0;
      window.addEventListener("resize", function () {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(function () {
          settleCaptions();
        }, 120);
      });
    })
    .catch(function () {
      document.body.classList.remove("is-loading");
      hidePreloader();
    });
})();
