(function () {
  var USER_ID = "795078144196870174";
  var REST_URL = "https://api.lanyard.rest/v1/users/" + USER_ID;
  var SOCKET_URL = "wss://api.lanyard.rest/socket";
  var POLL_MS = 30000;
  var IMAGE_HOSTS = {
    "cdn.discordapp.com": true,
    "media.discordapp.net": true,
    "i.scdn.co": true,
  };
  var STATUS_LABEL = {
    online: "Online",
    idle: "Idle",
    dnd: "Do not disturb",
    offline: "Offline",
  };

  var reduceMotion = false;
  try {
    reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch (err) {}

  var discordPage = document.getElementById("discord");
  var spotifyPage = document.getElementById("spotify");
  var heroCopy = document.querySelector(".hero-copy");
  if (!discordPage || !spotifyPage || !heroCopy) return;

  var ui;
  try {
    ui = mount();
  } catch (err) {
    return;
  }

  var state = {
    hidden: true,
    presence: null,
    socket: null,
    heartbeat: 0,
    reconnect: 0,
    reconnectWait: 1000,
    poll: 0,
    tick: 0,
    fetching: false,
  };

  start();

  function mount() {
    var hero = el("button", "presence-hero");
    hero.type = "button";
    setHidden(hero, true);
    hero.setAttribute("aria-live", "polite");
    var heroDot = el("i", "presence-dot");
    heroDot.setAttribute("aria-hidden", "true");
    var heroText = el("span", "presence-hero-text");
    hero.appendChild(heroDot);
    hero.appendChild(heroText);
    hero.addEventListener("click", function () {
      if (state.presence && state.presence.spotify) openNowPlaying(hero);
    });
    heroCopy.appendChild(hero);

    var gameBadge = el("div", "game-badge");
    setHidden(gameBadge, true);
    gameBadge.setAttribute("aria-live", "polite");
    var heroSection = document.getElementById("hero");
    (heroSection || heroCopy).appendChild(gameBadge);

    var discordRing = discordPage.querySelector(".avatar-ring");
    var discordDot = el("i", "presence-dot presence-avatar-dot");
    setHidden(discordDot, true);
    discordDot.setAttribute("aria-hidden", "true");
    if (discordRing) discordRing.appendChild(discordDot);

    var discordStack = el("div", "presence-stack");
    setHidden(discordStack, true);
    discordPage.appendChild(discordStack);

    var spotifyStack = el("div", "presence-stack");
    setHidden(spotifyStack, true);
    spotifyPage.appendChild(spotifyStack);

    return {
      hero: hero,
      heroDot: heroDot,
      heroText: heroText,
      gameBadge: gameBadge,
      discordDot: discordDot,
      discordStack: discordStack,
      spotifyStack: spotifyStack,
    };
  }

  function start() {
    try {
      if (useMock()) {
        applyPayload(mockPayload());
        startTicker();
        return;
      }
      fetchPresence();
      connectSocket();
      state.poll = window.setInterval(fetchPresence, POLL_MS);
      startTicker();
      document.addEventListener("visibilitychange", onVisible);
      window.addEventListener("pageshow", onPageShow);
      window.addEventListener("focus", onVisible);
    } catch (err) {
      try {
        fetchPresence();
      } catch (inner) {}
    }
  }

  function onVisible() {
    if (document.hidden) return;
    fetchPresence();
    if (!state.socket) connectSocket();
  }

  function onPageShow() {
    fetchPresence();
    if (!state.socket) connectSocket();
  }

  function useMock() {
    var host = location.hostname;
    if (host !== "localhost" && host !== "127.0.0.1") return false;
    return /(?:\?|&)presence=mock(?:&|$)/.test(location.search);
  }

  function mockPayload() {
    var now = Date.now();
    return {
      success: true,
      data: {
        discord_status: "online",
        listening_to_spotify: true,
        activities: [
          { type: 4, name: "Custom Status", state: "night drive", emoji: { name: "🌙" } },
          {
            type: 0,
            name: "Horizon Zero Dawn Remastered",
            application_id: "1302316534445637695",
            assets: {
              large_image:
                "mp:external/Fba2pLE6kGHdc763lO9hY23bdBeifFjrNIhg7WoUlvw/https/image.api.playstation.com/vulcan/ap/rnd/202010/0221/vC7trMorHJgbImp8PCQvpI0p.png",
            },
            timestamps: { start: now - 12 * 60 * 1000 },
          },
        ],
        spotify: {
          track_id: "6RktYGSRnCIss0xc9vy2Eo",
          song: "Lover",
          artist: "Taylor Swift",
          album: "Lover",
          album_art_url: "https://i.scdn.co/image/ab67616d0000b273e787cffec20aa2a396a61647",
          timestamps: { start: now - 52000, end: now + 148000 },
        },
      },
    };
  }

  function fetchPresence() {
    if (state.fetching) return;
    state.fetching = true;
    requestJson(REST_URL, function (err, body) {
      state.fetching = false;
      if (err) return;
      applyPayload(body);
    });
  }

  function requestJson(url, done) {
    var finished = false;
    function finish(err, body) {
      if (finished) return;
      finished = true;
      done(err, body);
    }
    if (window.fetch) {
      try {
        window
          .fetch(url, { cache: "no-store", credentials: "omit" })
          .then(function (res) {
            return res.json();
          })
          .then(function (body) {
            finish(null, body);
          })
          .catch(function () {
            xhrJson(url, finish);
          });
        return;
      } catch (err) {}
    }
    xhrJson(url, finish);
  }

  function xhrJson(url, done) {
    try {
      var xhr = new XMLHttpRequest();
      xhr.open("GET", url, true);
      xhr.onreadystatechange = function () {
        if (xhr.readyState !== 4) return;
        if (xhr.status < 200 || xhr.status >= 300) {
          try {
            done(null, JSON.parse(xhr.responseText));
          } catch (err) {
            done(true);
          }
          return;
        }
        try {
          done(null, JSON.parse(xhr.responseText));
        } catch (err) {
          done(true);
        }
      };
      xhr.onerror = function () {
        done(true);
      };
      xhr.send();
    } catch (err) {
      done(true);
    }
  }

  function connectSocket() {
    if (state.socket) return;
    if (typeof WebSocket === "undefined") return;
    var socket;
    try {
      socket = new WebSocket(SOCKET_URL);
    } catch (err) {
      scheduleReconnect();
      return;
    }
    state.socket = socket;
    socket.addEventListener("message", function (event) {
      var msg;
      try {
        msg = JSON.parse(event.data);
      } catch (err) {
        return;
      }
      try {
        onSocketMessage(msg);
      } catch (err) {}
    });
    socket.addEventListener("close", function () {
      cleanupSocket();
      scheduleReconnect();
    });
    socket.addEventListener("error", function () {
      try {
        socket.close();
      } catch (err) {}
    });
  }

  function onSocketMessage(msg) {
    if (!msg || typeof msg !== "object") return;
    if (msg.op === 1) {
      var interval = Number(msg.d && msg.d.heartbeat_interval);
      var wait = isFiniteNumber(interval) ? Math.max(5000, interval) : 30000;
      window.clearInterval(state.heartbeat);
      state.heartbeat = window.setInterval(function () {
        sendSocket({ op: 3 });
      }, wait);
      sendSocket({ op: 2, d: { subscribe_to_id: USER_ID } });
      state.reconnectWait = 1000;
      return;
    }
    if (msg.op !== 0) return;
    if (msg.t === "INIT_STATE" || msg.t === "PRESENCE_UPDATE") {
      var presence = unwrapPresence(msg.d);
      if (!presence) return;
      applyPayload({ success: true, data: presence });
    }
  }

  function unwrapPresence(data) {
    if (!data || typeof data !== "object") return null;
    if (data.discord_status || data.discord_user || data.activities) return data;
    if (data[USER_ID] && typeof data[USER_ID] === "object") return data[USER_ID];
    return null;
  }

  function sendSocket(payload) {
    if (!state.socket || state.socket.readyState !== 1) return;
    try {
      state.socket.send(JSON.stringify(payload));
    } catch (err) {}
  }

  function cleanupSocket() {
    window.clearInterval(state.heartbeat);
    state.heartbeat = 0;
    state.socket = null;
  }

  function scheduleReconnect() {
    window.clearTimeout(state.reconnect);
    var wait = state.reconnectWait;
    state.reconnectWait = Math.min(30000, Math.round(state.reconnectWait * 1.8));
    state.reconnect = window.setTimeout(function () {
      state.socket = null;
      connectSocket();
    }, wait);
  }

  function applyPayload(payload) {
    try {
      if (!payload || typeof payload !== "object") return;
      if (payload.success !== true || !payload.data || typeof payload.data !== "object") {
        if (isNotMonitored(payload) || payload.success === false) hideAll();
        return;
      }
      var parsed = parsePresence(payload.data);
      if (!parsed) {
        hideAll();
        return;
      }
      state.hidden = false;
      state.presence = parsed;
      render(parsed);
    } catch (err) {}
  }

  function isNotMonitored(payload) {
    return Boolean(
      payload &&
        payload.error &&
        (payload.error.code === "user_not_monitored" || payload.error.code === "not_found")
    );
  }

  function parsePresence(data) {
    var status = STATUS_LABEL[data.discord_status] ? data.discord_status : "";
    if (!status) return null;
    var activities = Array.isArray(data.activities) ? data.activities : [];
    return {
      status: status,
      custom: parseCustom(activities),
      game: parseGame(activities),
      spotify: parseSpotify(data),
    };
  }

  function parseCustom(activities) {
    for (var i = 0; i < activities.length; i += 1) {
      var item = activities[i];
      if (!item || item.type !== 4) continue;
      var text = cleanText(item.state, 80);
      var emoji = parseEmoji(item.emoji);
      if (!text && !emoji) return null;
      return { text: text, emoji: emoji };
    }
    return null;
  }

  function parseEmoji(emoji) {
    if (!emoji || typeof emoji !== "object") return null;
    var name = cleanText(emoji.name, 32);
    var id = typeof emoji.id === "string" && /^\d{5,32}$/.test(emoji.id) ? emoji.id : "";
    if (id) {
      var ext = emoji.animated ? "gif" : "png";
      var src = safeImageUrl("https://cdn.discordapp.com/emojis/" + id + "." + ext);
      if (src) return { src: src, name: name || "emoji" };
    }
    if (name) return { text: name };
    return null;
  }

  function parseGame(activities) {
    for (var i = 0; i < activities.length; i += 1) {
      var item = activities[i];
      if (!item || Number(item.type) !== 0) continue;
      var name = cleanText(item.name, 80);
      if (!name) continue;
      var applicationId =
        typeof item.application_id === "string" && /^\d{5,32}$/.test(item.application_id)
          ? item.application_id
          : typeof item.application_id === "number"
            ? String(item.application_id)
            : "";
      var large = item.assets && typeof item.assets === "object" ? item.assets.large_image : "";
      return {
        name: name,
        details: cleanText(item.details, 80),
        state: cleanText(item.state, 80),
        image: resolveAsset(large, applicationId),
        start: timestamp(item.timestamps && item.timestamps.start),
      };
    }
    return null;
  }

  function parseSpotify(data) {
    var track = data.spotify && typeof data.spotify === "object" ? data.spotify : null;
    if (!track) {
      var activities = Array.isArray(data.activities) ? data.activities : [];
      for (var i = 0; i < activities.length; i += 1) {
        var item = activities[i];
        if (!item || Number(item.type) !== 2) continue;
        track = {
          song: item.details,
          artist: item.state,
          album: item.assets && item.assets.large_text,
          track_id: item.sync_id,
          album_art_url: spotifyArt(item.assets && item.assets.large_image),
          timestamps: item.timestamps,
        };
        break;
      }
    }
    if (!track) return null;
    if (data.listening_to_spotify === false && !data.spotify) return null;
    var song = cleanText(track.song, 80);
    var artist = cleanText(track.artist, 80);
    var trackId =
      typeof track.track_id === "string" && /^[A-Za-z0-9]{8,32}$/.test(track.track_id) ? track.track_id : "";
    if (!song || !trackId) return null;
    var start = timestamp(track.timestamps && track.timestamps.start);
    var end = timestamp(track.timestamps && track.timestamps.end);
    return {
      song: song,
      artist: artist,
      album: cleanText(track.album, 80),
      id: trackId,
      image: safeImageUrl(track.album_art_url) || safeImageUrl(spotifyArt(track.album_art_url)),
      href: "https://open.spotify.com/track/" + trackId,
      start: start,
      end: end > start ? end : 0,
    };
  }

  function spotifyArt(value) {
    if (typeof value !== "string") return "";
    if (value.indexOf("spotify:") === 0) {
      return "https://i.scdn.co/image/" + value.slice(8);
    }
    return value;
  }

  function resolveAsset(image, applicationId) {
    if (typeof image !== "string" || !image) return "";
    if (image.indexOf("mp:external/") === 0) {
      return safeImageUrl("https://media.discordapp.net/external/" + image.slice(12));
    }
    if (/^\d{5,32}$/.test(image) && applicationId) {
      return safeImageUrl("https://cdn.discordapp.com/app-assets/" + applicationId + "/" + image + ".png");
    }
    return safeImageUrl(image);
  }

  function safeImageUrl(raw) {
    if (typeof raw !== "string" || !raw) return "";
    try {
      var url = new URL(raw);
      if (url.protocol !== "https:") return "";
      if (!IMAGE_HOSTS[url.hostname]) return "";
      return url.href;
    } catch (err) {
      return "";
    }
  }

  function cleanText(value, max) {
    if (typeof value !== "string") return "";
    return value.replace(/[\u0000-\u001F\u007F]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
  }

  function timestamp(value) {
    var num = Number(value);
    if (!isFiniteNumber(num) || num <= 0) return 0;
    return num;
  }

  function isFiniteNumber(value) {
    return typeof value === "number" && isFinite(value);
  }

  function hideAll() {
    state.hidden = true;
    state.presence = null;
    setHidden(ui.hero, true);
    setHidden(ui.gameBadge, true);
    setHidden(ui.discordDot, true);
    setHidden(ui.discordStack, true);
    setHidden(ui.spotifyStack, true);
    clearNode(ui.discordStack);
    clearNode(ui.spotifyStack);
    discordPage.classList.remove("has-presence");
    spotifyPage.classList.remove("has-presence");
    document.body.classList.remove("has-presence");
    window.F3OSI_PRESENCE = null;
    window.dispatchEvent(new CustomEvent("f3osi-presence", { detail: null }));
  }

  function render(presence) {
    document.body.classList.add("has-presence");
    discordPage.classList.add("has-presence");
    setDot(ui.heroDot, presence.status);
    setDot(ui.discordDot, presence.status);
    setHidden(ui.hero, false);
    setHidden(ui.discordDot, false);
    ui.hero.setAttribute("data-status", presence.status);
    ui.heroText.textContent = heroLabel(presence);
    ui.hero.setAttribute(
      "aria-label",
      presence.spotify ? "Open now playing: " + presence.spotify.song : "Discord " + STATUS_LABEL[presence.status]
    );
    ui.hero.classList.toggle("is-listening", Boolean(presence.spotify));
    renderGameBadge(presence.game);

    setHidden(ui.discordStack, false);
    clearNode(ui.discordStack);
    ui.discordStack.appendChild(statusRow(presence));
    if (presence.custom) ui.discordStack.appendChild(customRow(presence.custom));
    if (presence.game) ui.discordStack.appendChild(gameCard(presence.game));
    if (presence.spotify) ui.discordStack.appendChild(spotifyCard(presence.spotify));
    if (presence.status === "offline" && !presence.custom && !presence.game && !presence.spotify) {
      ui.discordStack.appendChild(quietOffline());
    }
    reveal(ui.discordStack);
    reveal(ui.hero);

    clearNode(ui.spotifyStack);
    if (presence.spotify) {
      spotifyPage.classList.add("has-presence");
      setHidden(ui.spotifyStack, false);
      ui.spotifyStack.appendChild(spotifyCard(presence.spotify));
      reveal(ui.spotifyStack);
    } else {
      spotifyPage.classList.remove("has-presence");
      setHidden(ui.spotifyStack, true);
    }
    tick();
    window.F3OSI_PRESENCE = presence;
    window.dispatchEvent(new CustomEvent("f3osi-presence", { detail: presence }));
  }

  function reveal(node) {
    if (!node) return;
    node.style.opacity = "1";
    node.style.visibility = "visible";
    node.style.transform = "none";
  }

  function heroLabel(presence) {
    if (presence.spotify) return presence.spotify.song;
    if (presence.game) return presence.game.name;
    if (presence.custom && presence.custom.text) return presence.custom.text;
    return STATUS_LABEL[presence.status];
  }

  function statusRow(presence) {
    var row = el("p", "presence-status");
    var dot = el("i", "presence-dot");
    setDot(dot, presence.status);
    var label = el("span", "presence-status-label");
    label.textContent = STATUS_LABEL[presence.status];
    row.appendChild(dot);
    row.appendChild(label);
    return row;
  }

  function customRow(custom) {
    var row = el("p", "presence-custom");
    if (custom.emoji && custom.emoji.src) {
      var img = document.createElement("img");
      img.className = "presence-emoji";
      img.src = custom.emoji.src;
      img.alt = "";
      img.width = 18;
      img.height = 18;
      row.appendChild(img);
    } else if (custom.emoji && custom.emoji.text) {
      var mark = el("span", "presence-emoji-text");
      mark.textContent = custom.emoji.text;
      row.appendChild(mark);
    }
    if (custom.text) {
      var text = el("span", "presence-custom-text");
      text.textContent = custom.text;
      row.appendChild(text);
    }
    return row;
  }

  function gameCard(game) {
    var card = el("div", "presence-card presence-game");
    if (game.image) card.appendChild(art(game.image));
    else card.className += " presence-no-art";
    var meta = el("div", "presence-meta");
    var kicker = el("p", "presence-kicker");
    kicker.textContent = "Playing";
    var title = el("p", "presence-title");
    title.textContent = game.name;
    meta.appendChild(kicker);
    meta.appendChild(title);
    if (game.details) meta.appendChild(sub(game.details));
    if (game.state) meta.appendChild(sub(game.state));
    if (game.start) {
      var elapsed = el("p", "presence-time");
      elapsed.setAttribute("data-elapsed", String(game.start));
      elapsed.textContent = formatElapsed(Date.now() - game.start);
      meta.appendChild(elapsed);
    }
    card.appendChild(meta);
    return card;
  }

  function spotifyCard(track) {
    var card = document.createElement("button");
    card.type = "button";
    card.className = "presence-card presence-spotify";
    card.setAttribute("aria-label", "Open now playing: " + track.song + (track.artist ? " by " + track.artist : ""));
    card.addEventListener("click", function () {
      openNowPlaying(card);
    });
    if (track.image) card.appendChild(art(track.image));
    else card.className += " presence-no-art";
    var meta = el("div", "presence-meta");
    var kicker = el("p", "presence-kicker");
    kicker.textContent = "Listening on Spotify";
    var title = el("p", "presence-title");
    title.textContent = track.song;
    meta.appendChild(kicker);
    meta.appendChild(title);
    if (track.artist) meta.appendChild(sub(track.artist));
    var bar = el("span", "presence-bar");
    var fill = el("i", "presence-bar-fill");
    bar.appendChild(fill);
    meta.appendChild(bar);
    if (track.start && track.end) {
      var times = el("div", "presence-times");
      var elapsed = el("span", "presence-elapsed");
      var duration = el("span", "presence-duration");
      elapsed.textContent = formatClock(0);
      duration.textContent = formatClock(track.end - track.start);
      times.appendChild(elapsed);
      times.appendChild(duration);
      meta.appendChild(times);
    }
    card.appendChild(meta);
    card._spotify = track;
    return card;
  }

  function art(src) {
    var img = document.createElement("img");
    img.className = "presence-art";
    if (
      typeof src === "string" &&
      (src.indexOf("https://i.scdn.co/") === 0 ||
        src.indexOf("https://media.discordapp.net/") === 0 ||
        src.indexOf("https://cdn.discordapp.com/") === 0)
    ) {
      img.crossOrigin = "anonymous";
    }
    img.src = src;
    img.alt = "";
    img.width = 56;
    img.height = 56;
    return img;
  }

  function sub(text) {
    var node = el("p", "presence-sub");
    node.textContent = text;
    return node;
  }

  function quietOffline() {
    var note = el("p", "presence-offline");
    note.textContent = "Offline";
    return note;
  }

  function renderGameBadge(game) {
    if (!ui.gameBadge) return;
    clearNode(ui.gameBadge);
    if (!game) {
      setHidden(ui.gameBadge, true);
      ui.gameBadge.classList.remove("is-on");
      return;
    }
    if (game.image) {
      var img = document.createElement("img");
      img.className = "game-badge-art";
      img.crossOrigin = "anonymous";
      img.src = game.image;
      img.alt = "";
      img.width = 28;
      img.height = 28;
      ui.gameBadge.appendChild(img);
    }
    var copy = el("span", "game-badge-copy");
    var kicker = el("span", "game-badge-kicker");
    kicker.textContent = "Playing";
    var name = el("span", "game-badge-name");
    name.textContent = game.name;
    copy.appendChild(kicker);
    copy.appendChild(name);
    ui.gameBadge.appendChild(copy);
    if (game.start) {
      var elapsed = el("time", "game-badge-time");
      elapsed.setAttribute("data-elapsed", String(game.start));
      elapsed.textContent = formatBadgeElapsed(Date.now() - game.start);
      ui.gameBadge.appendChild(elapsed);
    }
    setHidden(ui.gameBadge, false);
    ui.gameBadge.classList.add("is-on");
  }

  function openNowPlaying(source) {
    window.dispatchEvent(
      new CustomEvent("f3osi-nowplaying-open", {
        detail: { source: source || null },
      })
    );
  }

  function setDot(node, status) {
    node.setAttribute("data-status", status);
  }

  function startTicker() {
    window.clearInterval(state.tick);
    state.tick = window.setInterval(tick, reduceMotion ? 1000 : 250);
  }

  function tick() {
    if (state.hidden || !state.presence) return;
    var now = Date.now();
    each(document.querySelectorAll("[data-elapsed]"), function (node) {
      var start = Number(node.getAttribute("data-elapsed"));
      if (!start) return;
      node.textContent = node.classList.contains("game-badge-time")
        ? formatBadgeElapsed(now - start)
        : formatElapsed(now - start);
    });
    each(document.querySelectorAll(".presence-spotify"), function (card) {
      var track = card._spotify;
      var fill = card.querySelector(".presence-bar-fill");
      if (!track || !fill || !track.start || !track.end) return;
      var span = track.end - track.start;
      var played = Math.max(0, Math.min(span, now - track.start));
      var p = span ? played / span : 0;
      fill.style.transform = "scaleX(" + p.toFixed(4) + ")";
      var elapsed = card.querySelector(".presence-elapsed");
      var duration = card.querySelector(".presence-duration");
      if (elapsed) elapsed.textContent = formatClock(played);
      if (duration) duration.textContent = formatClock(span);
    });
  }

  function formatClock(ms) {
    var total = Math.max(0, Math.floor(ms / 1000));
    var minutes = Math.floor(total / 60);
    var seconds = total % 60;
    return minutes + ":" + pad(seconds);
  }

  function formatBadgeElapsed(ms) {
    var total = Math.max(0, Math.floor(ms / 1000));
    var hours = Math.floor(total / 3600);
    var minutes = Math.floor((total % 3600) / 60);
    var seconds = total % 60;
    if (hours) return hours + ":" + pad(minutes) + ":" + pad(seconds);
    return minutes + ":" + pad(seconds);
  }

  function formatElapsed(ms) {
    var total = Math.max(0, Math.floor(ms / 1000));
    var hours = Math.floor(total / 3600);
    var minutes = Math.floor((total % 3600) / 60);
    var seconds = total % 60;
    if (hours) return hours + ":" + pad(minutes) + ":" + pad(seconds) + " elapsed";
    return minutes + ":" + pad(seconds) + " elapsed";
  }

  function pad(value) {
    return value < 10 ? "0" + value : String(value);
  }

  function setHidden(node, hidden) {
    if (!node) return;
    node.hidden = hidden;
    if (hidden) node.setAttribute("hidden", "");
    else node.removeAttribute("hidden");
  }

  function clearNode(node) {
    if (!node) return;
    if (node.replaceChildren) {
      node.replaceChildren();
      return;
    }
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function each(list, fn) {
    for (var i = 0; i < list.length; i += 1) fn(list[i], i);
  }

  function el(tag, className) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    return node;
  }
})();
