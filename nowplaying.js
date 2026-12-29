(function () {
  var reduceMotion = false;
  try {
    reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch (err) {}

  var track = null;
  var open = false;
  var root = null;
  var art = null;
  var title = null;
  var artist = null;
  var fill = null;
  var elapsed = null;
  var duration = null;
  var openLink = null;
  var wash = null;
  var tick = 0;
  var lastFocus = null;
  var scrollY = 0;
  var drag = null;

  window.addEventListener("f3osi-nowplaying-open", function (event) {
    var source = event.detail && event.detail.source;
    if (!track) return;
    show(source);
  });

  function onPresence(presence) {
    var next = presence && presence.spotify ? presence.spotify : null;
    track = next;
    if (!open) return;
    if (!track) {
      hide();
      return;
    }
    paint(track);
  }

  window.addEventListener("f3osi-presence", function (event) {
    onPresence(event.detail);
  });
  if (window.F3OSI_PRESENCE) onPresence(window.F3OSI_PRESENCE);

  window.addEventListener("keydown", function (event) {
    if (!open) return;
    if (event.key === "Escape") {
      event.preventDefault();
      hide();
    }
  });

  function ensure() {
    if (root) return root;
    root = document.createElement("div");
    root.className = "now-playing";
    root.hidden = true;
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-label", "Now playing");

    wash = document.createElement("img");
    wash.className = "now-wash";
    wash.alt = "";
    wash.decoding = "async";
    wash.crossOrigin = "anonymous";
    root.appendChild(wash);

    var shade = document.createElement("div");
    shade.className = "now-shade";
    root.appendChild(shade);

    var close = document.createElement("button");
    close.type = "button";
    close.className = "now-close";
    close.setAttribute("aria-label", "Close now playing");
    close.textContent = "\u00d7";
    close.addEventListener("click", hide);
    root.appendChild(close);

    var stage = document.createElement("div");
    stage.className = "now-stage";

    var artWrap = document.createElement("div");
    artWrap.className = "now-art-wrap";
    art = document.createElement("img");
    art.className = "now-art";
    art.alt = "";
    art.decoding = "async";
    artWrap.appendChild(art);
    stage.appendChild(artWrap);

    title = document.createElement("h2");
    title.className = "now-title";
    stage.appendChild(title);

    artist = document.createElement("p");
    artist.className = "now-artist";
    stage.appendChild(artist);

    var bar = document.createElement("div");
    bar.className = "now-bar";
    fill = document.createElement("i");
    fill.className = "now-bar-fill";
    bar.appendChild(fill);
    stage.appendChild(bar);

    var times = document.createElement("div");
    times.className = "now-times";
    elapsed = document.createElement("span");
    duration = document.createElement("span");
    times.appendChild(elapsed);
    times.appendChild(duration);
    stage.appendChild(times);

    openLink = document.createElement("a");
    openLink.className = "now-spotify";
    openLink.target = "_blank";
    openLink.rel = "noopener noreferrer";
    openLink.textContent = "Open in Spotify";
    stage.appendChild(openLink);

    root.appendChild(stage);
    document.body.appendChild(root);

    root.addEventListener("click", function (event) {
      if (event.target === root || event.target === shade) hide();
    });
    root.addEventListener("touchstart", onDragStart, { passive: true });
    root.addEventListener("touchmove", onDragMove, { passive: true });
    root.addEventListener("touchend", onDragEnd);
    return root;
  }

  function show(source) {
    ensure();
    paint(track);
    lastFocus = document.activeElement;
    scrollY = window.scrollY || window.pageYOffset || 0;
    document.documentElement.classList.add("now-open");
    document.body.classList.add("now-open");
    document.body.style.top = "-" + scrollY + "px";
    root.hidden = false;
    open = true;
    startTick();
    var from = sourceArt(source);
    if (!reduceMotion && from) flyFrom(from);
    else root.classList.add("is-on");
    var close = root.querySelector(".now-close");
    if (close) close.focus();
  }

  function hide() {
    if (!open || !root) return;
    open = false;
    root.classList.remove("is-on");
    root.classList.remove("is-flying");
    window.clearInterval(tick);
    tick = 0;
    window.setTimeout(
      function () {
        if (open) return;
        root.hidden = true;
        document.documentElement.classList.remove("now-open");
        document.body.classList.remove("now-open");
        document.body.style.top = "";
        window.scrollTo(0, scrollY);
        if (lastFocus && lastFocus.focus) lastFocus.focus();
      },
      reduceMotion ? 0 : 280
    );
  }

  function paint(next) {
    if (!next || !root) return;
    title.textContent = next.song || "";
    artist.textContent = next.artist || "";
    openLink.href = next.href || "https://open.spotify.com";
    if (next.image) {
      art.crossOrigin = "anonymous";
      art.src = next.image;
      wash.crossOrigin = "anonymous";
      wash.src = next.image;
    }
    updateProgress();
  }

  function startTick() {
    window.clearInterval(tick);
    updateProgress();
    tick = window.setInterval(updateProgress, 250);
  }

  function updateProgress() {
    if (!track || !fill) return;
    var now = Date.now();
    var span = track.start && track.end ? track.end - track.start : 0;
    var played = span ? Math.max(0, Math.min(span, now - track.start)) : 0;
    var p = span ? played / span : 0;
    fill.style.transform = "scaleX(" + p.toFixed(4) + ")";
    elapsed.textContent = formatClock(played);
    duration.textContent = formatClock(span);
  }

  function formatClock(ms) {
    var total = Math.max(0, Math.floor(ms / 1000));
    var minutes = Math.floor(total / 60);
    var seconds = total % 60;
    return minutes + ":" + (seconds < 10 ? "0" : "") + seconds;
  }

  function sourceArt(source) {
    if (!source || !source.querySelector) return null;
    return source.querySelector(".presence-art") || source;
  }

  function flyFrom(from) {
    var start = from.getBoundingClientRect();
    var dest = art.getBoundingClientRect();
    if (!start.width || !dest.width) {
      root.classList.add("is-on");
      return;
    }
    root.classList.add("is-flying");
    var dx = start.left + start.width / 2 - (dest.left + dest.width / 2);
    var dy = start.top + start.height / 2 - (dest.top + dest.height / 2);
    var sx = start.width / dest.width;
    var sy = start.height / dest.height;
    art.style.transition = "none";
    art.style.transform = "translate3d(" + dx + "px," + dy + "px,0) scale(" + sx + "," + sy + ")";
    void art.offsetWidth;
    art.style.transition = "";
    requestAnimationFrame(function () {
      root.classList.add("is-on");
      art.style.transform = "translate3d(0,0,0) scale(1)";
    });
    window.setTimeout(function () {
      root.classList.remove("is-flying");
      art.style.transform = "";
    }, 620);
  }

  function onDragStart(event) {
    if (!open || !event.touches || !event.touches[0]) return;
    drag = { y: event.touches[0].clientY, dy: 0 };
  }

  function onDragMove(event) {
    if (!drag || !event.touches || !event.touches[0] || !root) return;
    drag.dy = event.touches[0].clientY - drag.y;
    if (drag.dy < 0) drag.dy = 0;
    root.style.setProperty("--now-drag", drag.dy + "px");
  }

  function onDragEnd() {
    if (!drag || !root) return;
    var dy = drag.dy;
    drag = null;
    root.style.setProperty("--now-drag", "0px");
    if (dy > 88) hide();
  }
})();
