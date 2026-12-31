(function () {
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var AVATARS = {
    F3osi: "img/avatars/f3osi.webp",
    Nawaf: "img/avatars/nawaf.webp",
    Faisal: "img/avatars/faisal.webp",
    Jassim: "img/avatars/jassim.webp"
  };
  var reduce = false;
  try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (err) {}

  var main = document.getElementById("timeline");
  var intro = document.getElementById("intro");
  var spine = document.getElementById("spine-fill");
  var progress = document.getElementById("progress");
  var glow = document.getElementById("cursor-glow");
  var entries = [];
  var photos = [];
  var viewerIndex = 0;
  var zoom = { scale: 1, x: 0, y: 0 };
  var drag = null;
  var pointers = new Map();
  var pinchStart = 0;
  var viewerVideo = null;

  fetch("data.json").then(function (res) { return res.json(); }).then(start).catch(function () {});

  function start(data) {
    entries = (data.entries || []).filter(function (entry) {
      var stems = [];
      if (entry.stem) stems.push(entry.stem);
      if (entry.photos) stems = stems.concat(entry.photos);
      if (entry.clip) stems.push(entry.clip);
      return !stems.some(function (stem) { return String(stem).indexOf("223148") !== -1; });
    });
    render();
    bind();
    playIntro();
  }

  function render() {
    var hero = document.createElement("section");
    hero.className = "hero";
    hero.innerHTML = '<h1 aria-label="F3osi Recap"><span>F3osi</span><span>Recap</span></h1>';
    main.appendChild(hero);

    var lastMonth = "";
    photos = [];
    entries.forEach(function (entry, index) {
      var month = entry.date.slice(0, 7);
      if (month !== lastMonth) {
        lastMonth = month;
        var card = document.createElement("section");
        card.className = "month";
        card.innerHTML = "<h2>" + MONTHS[Number(entry.date.slice(5, 7)) - 1] + "</h2>";
        main.appendChild(card);
      }
      var article = document.createElement("article");
      var date = new Date(entry.date + "T00:00:00");
      var label = date.getDate() + " " + MONTHS[date.getMonth()];
      var people = (entry.people || []).filter(function (name) { return name !== "Boogie" && AVATARS[name]; });
      if (entry.clip) {
        var clipIndex = photos.length;
        photos.push({
          kind: "clip",
          src: "media/" + entry.clip + ".mp4",
          poster: "media/" + entry.clip + "-poster.webp",
          label: label,
          people: people,
          audio: entry.audio !== false
        });
        article.className = "entry is-clip" + (people.length ? "" : " is-plain") + (entry.birthday ? " is-birthday" : "");
        var caption = entry.caption
          ? '<p class="caption" lang="ar" dir="rtl"><bdi>' + entry.caption + "</bdi></p>"
          : "";
        var burst = entry.birthday
          ? '<span class="burst" aria-hidden="true">' + "<i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>" + "</span>"
          : "";
        var withPeople = people.length ? " with " + people.join(", ") : "";
        article.innerHTML =
          '<div><p class="date"><strong>' + label + "</strong></p>" +
          '<div class="clip-wrap">' + burst +
          '<button class="clip" type="button" data-index="' + clipIndex + '" aria-label="Play clip from ' + label + withPeople + '">' +
          '<span class="clip-frame" aria-hidden="true"></span>' +
          '<video playsinline webkit-playsinline muted loop preload="none" width="' + (entry.width || 720) + '" height="' + (entry.height || 1276) + '" poster="media/' + entry.clip + '-poster.webp" data-src="media/' + entry.clip + '.mp4"></video>' +
          '<span class="clip-mask" aria-hidden="true"></span>' +
          '<span class="clip-badge">clip</span>' +
          '<span class="clip-progress" aria-hidden="true"><i></i></span>' +
          "</button>" + caption + "</div></div>" +
          (people.length
            ? '<div class="people">' + people.map(function (name) {
              return '<div class="person"><img src="' + AVATARS[name] + '" alt="" width="48" height="48" loading="lazy" decoding="async" /><span>' + name + "</span></div>";
            }).join("") + "</div>"
            : "");
        main.appendChild(article);
        return;
      }
      var stems = entry.photos && entry.photos.length ? entry.photos : [entry.stem];
      var pair = stems.length === 2;
      var group = stems.length > 2;
      var clustered = pair || group;
      article.className = "entry" + (people.length ? "" : " is-plain") + (pair ? " is-pair" : "") + (group ? " is-group" : "");
      var shots = stems.map(function (stem, shotIndex) {
        var photoIndex = photos.length;
        photos.push({ kind: "photo", stem: stem, label: label, people: people });
        var withPeople = people.length ? " with " + people.join(", ") : "";
        var eager = index < 2 && shotIndex === 0 ? "eager" : "lazy";
        var sizes = group ? "(max-width: 800px) 46vw, 32vw" : pair ? "(max-width: 800px) 92vw, 36vw" : "(max-width: 800px) 92vw, 70vw";
        return '<button class="shot" type="button" data-index="' + photoIndex + '" aria-label="Open photo from ' + label + withPeople + '">' +
          '<picture><source type="image/avif" srcset="img/' + stem + '-800.avif 800w, img/' + stem + '-1440.avif 1440w" sizes="' + sizes + '" />' +
          '<img src="img/' + stem + '-800.webp" srcset="img/' + stem + '-800.webp 800w, img/' + stem + '-1440.webp 1440w" sizes="' + sizes + '" alt="Photo from ' + label + withPeople + '" loading="' + eager + '" decoding="async" /></picture>' +
          '<i class="mask" aria-hidden="true"></i></button>';
      }).join("");
      var caption = entry.caption
        ? '<p class="caption" lang="ar" dir="rtl"><bdi>' + entry.caption + "</bdi></p>"
        : "";
      article.innerHTML =
        '<div><p class="date"><strong>' + label + "</strong>" + (entry.time ? "<span>" + entry.time + "</span>" : "") + "</p>" +
        (clustered ? '<div class="' + (group ? "group" : "pair") + '">' + shots + "</div>" : shots) +
        caption + "</div>" +
        (people.length
          ? '<div class="people">' + people.map(function (name) {
            return '<div class="person"><img src="' + AVATARS[name] + '" alt="" width="48" height="48" loading="lazy" decoding="async" /><span>' + name + "</span></div>";
          }).join("") + "</div>"
          : "");
      main.appendChild(article);
    });

    main.appendChild(buildGuestbook());

    var ending = document.createElement("section");
    ending.className = "ending";
    ending.id = "ending";
    var line = "see u in 2027 🤍";
    ending.innerHTML = "<p>" + Array.from(line).map(function (ch) {
      return "<span>" + (ch === " " ? "&nbsp;" : ch) + "</span>";
    }).join("") + "</p>";
    main.appendChild(ending);
  }

  function playIntro() {
    if (reduce) {
      intro.hidden = true;
      return;
    }
    document.body.classList.add("is-intro");
    window.setTimeout(function () {
      intro.classList.add("is-done");
      window.setTimeout(function () {
        intro.hidden = true;
        intro.setAttribute("aria-hidden", "true");
        document.body.classList.remove("is-intro");
      }, 820);
    }, 1680);
  }

  function bind() {
    var nodes = document.querySelectorAll(".entry, .month, .ending, .guestbook");
    bindGuestbook();
    var observer = new IntersectionObserver(function (items) {
      items.forEach(function (item) {
        if (item.isIntersecting) item.target.classList.add("is-in");
      });
    }, { threshold: 0.28 });
    nodes.forEach(function (node) { observer.observe(node); });

    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var max = document.documentElement.scrollHeight - window.innerHeight;
        var p = max > 0 ? window.scrollY / max : 0;
        spine.style.transform = "scaleY(" + p + ")";
        progress.style.transform = "scaleX(" + p + ")";
        if (!reduce && window.innerWidth > 800) {
          document.querySelectorAll(".month.is-in h2").forEach(function (title) {
            var rect = title.getBoundingClientRect();
            var shift = Math.max(-18, Math.min(18, (window.innerHeight / 2 - rect.top) * 0.03));
            title.style.transform = "translate3d(" + shift.toFixed(1) + "px, 0, 0)";
          });
        }
        ticking = false;
      });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if (window.matchMedia("(pointer: fine)").matches) {
      glow.classList.add("is-on");
      window.addEventListener("pointermove", function (event) {
        glow.style.transform = "translate3d(" + event.clientX + "px, " + event.clientY + "px, 0)";
      }, { passive: true });
      document.querySelectorAll(".shot").forEach(function (shot) {
        shot.addEventListener("pointermove", function (event) {
          if (reduce) return;
          var rect = shot.getBoundingClientRect();
          var dx = (event.clientX - rect.left - rect.width / 2) / rect.width;
          var dy = (event.clientY - rect.top - rect.height / 2) / rect.height;
          shot.style.transform = "translate3d(" + (dx * 8).toFixed(1) + "px, " + (dy * 8).toFixed(1) + "px, 0)";
        });
        shot.addEventListener("pointerleave", function () { shot.style.transform = ""; });
      });
    }

    document.querySelectorAll(".shot").forEach(function (shot) {
      shot.addEventListener("click", function () { openViewer(Number(shot.dataset.index)); });
    });
    document.querySelectorAll(".clip").forEach(function (clip) {
      clip.addEventListener("click", function () { openViewer(Number(clip.dataset.index)); });
    });
    bindClips();

    document.getElementById("viewer-close").addEventListener("click", closeViewer);
    document.getElementById("viewer-dim").addEventListener("click", closeViewer);
    document.getElementById("zoom-in").addEventListener("click", function () { setZoom(zoom.scale + 0.4); });
    document.getElementById("zoom-out").addEventListener("click", function () { setZoom(zoom.scale - 0.4); });
    document.getElementById("zoom-reset").addEventListener("click", resetZoom);
    bindViewer();

    document.addEventListener("keydown", function (event) {
      var viewer = document.getElementById("viewer");
      if (viewer.hidden) return;
      if (event.key === "Escape") closeViewer();
      if (event.key === "ArrowRight") openViewer(Math.min(photos.length - 1, viewerIndex + 1));
      if (event.key === "ArrowLeft") openViewer(Math.max(0, viewerIndex - 1));
    });
  }

  function bindClips() {
    var clips = document.querySelectorAll(".clip");
    if (!clips.length) return;
    var near = new IntersectionObserver(function (items) {
      items.forEach(function (item) {
        if (!item.isIntersecting) return;
        var video = item.target.querySelector("video");
        if (!video.getAttribute("src") && video.dataset.src) {
          video.src = video.dataset.src;
          video.load();
          var rect = item.target.getBoundingClientRect();
          var viewer = document.getElementById("viewer");
          if (viewer.hidden && rect.top < window.innerHeight && rect.bottom > 0) {
            video.muted = true;
            var play = video.play();
            if (play && play.catch) play.catch(function () {});
          }
        }
      });
    }, { rootMargin: "280px 0px" });
    var view = new IntersectionObserver(function (items) {
      items.forEach(function (item) {
        var video = item.target.querySelector("video");
        var viewer = document.getElementById("viewer");
        if (item.isIntersecting && viewer.hidden) {
          video.muted = true;
          var play = video.play();
          if (play && play.catch) play.catch(function () {});
        } else {
          video.pause();
        }
      });
    }, { threshold: 0.45 });
    clips.forEach(function (clip) {
      near.observe(clip);
      view.observe(clip);
      var video = clip.querySelector("video");
      var bar = clip.querySelector(".clip-progress i");
      video.addEventListener("timeupdate", function () {
        if (!video.duration) return;
        bar.style.transform = "scaleX(" + (video.currentTime / video.duration) + ")";
      });
    });
  }

  function openViewer(index) {
    viewerIndex = index;
    var item = photos[index];
    var img = document.getElementById("viewer-img");
    var video = document.getElementById("viewer-video");
    var bar = document.querySelector(".viewer-bar");
    var viewer = document.getElementById("viewer");
    viewerVideo = video;
    if (item.kind === "clip") {
      document.querySelectorAll(".clip video").forEach(function (preview) { preview.pause(); });
      img.hidden = true;
      video.hidden = false;
      bar.hidden = true;
      video.setAttribute("aria-label", "Clip from " + item.label);
      video.poster = item.poster;
      video.src = item.src;
      video.muted = item.audio === false;
      video.playsInline = true;
      viewer.classList.toggle("is-silent", item.audio === false);
      var play = video.play();
      if (play && play.catch) play.catch(function () {});
    } else {
      video.pause();
      video.removeAttribute("src");
      video.hidden = true;
      img.hidden = false;
      bar.hidden = false;
      var people = item.people || [];
      img.alt = people.length ? "Photo from " + item.label + " with " + people.join(", ") : "Photo from " + item.label;
      img.src = "img/" + item.stem + "-zoom.webp";
      resetZoom();
    }
    viewer.hidden = false;
    requestAnimationFrame(function () { viewer.classList.add("is-open"); });
  }

  function closeViewer() {
    var viewer = document.getElementById("viewer");
    var video = document.getElementById("viewer-video");
    video.pause();
    viewer.classList.remove("is-open");
    viewer.classList.remove("is-silent");
    window.setTimeout(function () {
      viewer.hidden = true;
      document.querySelectorAll(".clip").forEach(function (clip) {
        var rect = clip.getBoundingClientRect();
        var preview = clip.querySelector("video");
        if (rect.top < window.innerHeight && rect.bottom > 0) {
          preview.muted = true;
          var play = preview.play();
          if (play && play.catch) play.catch(function () {});
        }
      });
    }, 240);
  }

  function resetZoom() {
    zoom.scale = 1;
    zoom.x = 0;
    zoom.y = 0;
    paintZoom();
  }

  function setZoom(next, cx, cy) {
    var stage = document.getElementById("viewer-stage");
    var rect = stage.getBoundingClientRect();
    var prev = zoom.scale;
    zoom.scale = Math.max(1, Math.min(4, next));
    if (cx != null && cy != null && prev !== zoom.scale) {
      var px = cx - rect.left - rect.width / 2;
      var py = cy - rect.top - rect.height / 2;
      zoom.x = px - ((px - zoom.x) * zoom.scale) / prev;
      zoom.y = py - ((py - zoom.y) * zoom.scale) / prev;
    }
    clampPan();
    paintZoom();
  }

  function clampPan() {
    var stage = document.getElementById("viewer-stage");
    var img = document.getElementById("viewer-img");
    var sw = stage.clientWidth;
    var sh = stage.clientHeight;
    var iw = img.clientWidth * zoom.scale;
    var ih = img.clientHeight * zoom.scale;
    var maxX = Math.max(0, (iw - sw) / 2);
    var maxY = Math.max(0, (ih - sh) / 2);
    zoom.x = Math.max(-maxX, Math.min(maxX, zoom.x));
    zoom.y = Math.max(-maxY, Math.min(maxY, zoom.y));
    if (zoom.scale === 1) { zoom.x = 0; zoom.y = 0; }
  }

  function paintZoom() {
    var img = document.getElementById("viewer-img");
    img.style.transform = "translate(-50%, -50%) translate(" + zoom.x + "px, " + zoom.y + "px) scale(" + zoom.scale + ")";
  }

  function bindViewer() {
    var stage = document.getElementById("viewer-stage");
    var img = document.getElementById("viewer-img");
    img.addEventListener("load", function () {
      img.style.width = "100%";
      resetZoom();
    });
    stage.addEventListener("wheel", function (event) {
      event.preventDefault();
      setZoom(zoom.scale + (event.deltaY < 0 ? 0.18 : -0.18), event.clientX, event.clientY);
    }, { passive: false });
    stage.addEventListener("dblclick", function (event) {
      if (zoom.scale > 1.05) resetZoom();
      else setZoom(2.5, event.clientX, event.clientY);
    });
    stage.addEventListener("pointerdown", function (event) {
      stage.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 1) drag = { x: event.clientX, y: event.clientY, sx: zoom.x, sy: zoom.y, t: Date.now(), moved: false };
      if (pointers.size === 2) pinchStart = pinchDistance();
    });
    stage.addEventListener("pointermove", function (event) {
      if (!pointers.has(event.pointerId)) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 2 && pinchStart) {
        setZoom(zoom.scale * (pinchDistance() / pinchStart));
        pinchStart = pinchDistance();
        return;
      }
      if (!drag) return;
      var dx = event.clientX - drag.x;
      var dy = event.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) drag.moved = true;
      if (zoom.scale > 1) {
        zoom.x = drag.sx + dx;
        zoom.y = drag.sy + dy;
        clampPan();
        paintZoom();
      }
    });
    function endPointer(event) {
      if (drag && !drag.moved && zoom.scale === 1 && event.clientY - drag.y > 80 && Date.now() - drag.t < 500) closeViewer();
      pointers.delete(event.pointerId);
      if (pointers.size < 2) pinchStart = 0;
      if (pointers.size === 0) drag = null;
    }
    stage.addEventListener("pointerup", endPointer);
    stage.addEventListener("pointercancel", endPointer);
  }

  function pinchDistance() {
    var pts = Array.from(pointers.values());
    var dx = pts[0].x - pts[1].x;
    var dy = pts[0].y - pts[1].y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  var GUEST = {
    endpoint: "https://nyc.cloud.appwrite.io/v1",
    project: "6b36d3c0002d11ae615f",
    database: "6b36d3fd0002fc70ded6",
    table: "6b36d4130004e892c948"
  };
  var BLOCKED = ["fuck", "shit", "bitch", "asshole", "slut", "nigger", "faggot", "كس", "كسمك", "شرموط", "عرص", "متناك", "خول", "زب"];
  var pendingMark = null;
  var lastSubmit = 0;

  function buildGuestbook() {
    var section = document.createElement("section");
    section.className = "guestbook";
    section.id = "guestbook";
    section.lang = "ar";
    section.innerHTML =
      '<div class="guest-card">' +
      '<h2 lang="ar" dir="rtl"><bdi>اترك بصمتك</bdi></h2>' +
      '<p class="guest-lead" lang="ar" dir="rtl"><bdi>اختياري. اكتب اسمك ورسالة قصيرة، أو كمّل التصفح.</bdi></p>' +
      '<form class="guest-form" id="guest-form">' +
      '<label for="guest-name" lang="ar" dir="rtl">الاسم</label>' +
      '<input id="guest-name" name="name" maxlength="24" required autocomplete="nickname" dir="auto" />' +
      '<label for="guest-message" lang="ar" dir="rtl">رسالة (اختياري)</label>' +
      '<textarea id="guest-message" name="message" maxlength="80" rows="3" dir="auto"></textarea>' +
      '<div class="guest-actions"><button class="guest-primary" type="submit" lang="ar">اترك بصمتك</button></div>' +
      "</form>" +
      '<div class="guest-confirm" id="guest-confirm" hidden>' +
      '<p lang="ar" dir="rtl"><bdi>متأكد؟ بصمتك ما تتعدل ولا تنحذف بعد الحفظ</bdi></p>' +
      '<div class="guest-actions">' +
      '<button class="guest-primary" type="button" id="guest-yes" lang="ar">حفظ</button>' +
      '<button type="button" id="guest-no" lang="ar">إلغاء</button>' +
      "</div></div>" +
      '<p class="guest-status" id="guest-status" role="status" dir="auto"></p>' +
      "</div>" +
      '<p class="guest-empty" id="guest-empty" lang="ar" dir="rtl" hidden><bdi>ما فيه بصمات للحين. كن أول واحد.</bdi></p>' +
      '<div class="marks" id="guest-marks"></div>';
    return section;
  }

  function guestUrl(path) {
    return GUEST.endpoint + "/tablesdb/" + GUEST.database + "/tables/" + GUEST.table + path;
  }

  function guestHeaders() {
    return { "Content-Type": "application/json", "X-Appwrite-Project": GUEST.project };
  }

  function cleanText(value, max) {
    return String(value || "").replace(/\s+/g, " ").trim().slice(0, max);
  }

  function blocked(value) {
    var hay = value.toLowerCase();
    return BLOCKED.some(function (word) { return hay.indexOf(word) !== -1; });
  }

  function setGuestStatus(text) {
    var status = document.getElementById("guest-status");
    if (status) status.textContent = text;
  }

  function renderMarks(rows, freshId) {
    var box = document.getElementById("guest-marks");
    var empty = document.getElementById("guest-empty");
    if (!box) return;
    box.textContent = "";
    if (empty) empty.hidden = rows.length > 0;
    rows.forEach(function (row, index) {
      var item = document.createElement("article");
      item.className = "mark" + (row.$id === freshId ? " is-new" : "");
      item.style.setProperty("--i", String(index));
      var name = document.createElement("strong");
      var message = document.createElement("p");
      name.textContent = row.name || "";
      message.textContent = row.message || "";
      item.dir = "auto";
      name.dir = "auto";
      message.dir = "auto";
      item.appendChild(name);
      if (row.message) item.appendChild(message);
      box.appendChild(item);
    });
  }

  function loadMarks(freshId) {
    return fetch(guestUrl("/rows?queries[]=" + encodeURIComponent(JSON.stringify({ method: "orderDesc", attribute: "$createdAt" })) + "&queries[]=" + encodeURIComponent(JSON.stringify({ method: "limit", values: [40] }))), {
      headers: guestHeaders()
    }).then(function (res) {
      if (!res.ok) throw new Error("load");
      return res.json();
    }).then(function (data) {
      renderMarks(data.rows || [], freshId);
    }).catch(function () {
      setGuestStatus("تعذر تحميل البصمات الآن. باقي الصفحة تعمل.");
    });
  }

  function bindGuestbook() {
    var form = document.getElementById("guest-form");
    var confirm = document.getElementById("guest-confirm");
    if (!form || !confirm) return;
    loadMarks();
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var name = cleanText(document.getElementById("guest-name").value, 24);
      var message = cleanText(document.getElementById("guest-message").value, 80);
      if (!name) {
        setGuestStatus("الاسم مطلوب.");
        return;
      }
      if (blocked(name + " " + message)) {
        setGuestStatus("ما نقدر نحفظ هالبصمة.");
        return;
      }
      if (Date.now() - lastSubmit < 30000) {
        setGuestStatus("انتظر شوي قبل ما تترك بصمة ثانية.");
        return;
      }
      pendingMark = { name: name, message: message };
      confirm.hidden = false;
      setGuestStatus("");
    });
    document.getElementById("guest-no").addEventListener("click", function () {
      pendingMark = null;
      confirm.hidden = true;
    });
    document.getElementById("guest-yes").addEventListener("click", function () {
      if (!pendingMark) return;
      var payload = pendingMark;
      pendingMark = null;
      confirm.hidden = true;
      setGuestStatus("جاري الحفظ…");
      fetch(guestUrl("/rows"), {
        method: "POST",
        headers: guestHeaders(),
        body: JSON.stringify({ rowId: "unique()", data: payload })
      }).then(function (res) {
        if (!res.ok) throw new Error("save");
        return res.json();
      }).then(function (row) {
        lastSubmit = Date.now();
        form.reset();
        setGuestStatus("تم حفظ بصمتك.");
        return loadMarks(row.$id);
      }).catch(function () {
        setGuestStatus("تعذر حفظ البصمة. حاول مرة ثانية بعدين.");
      });
    });
  }
})();
