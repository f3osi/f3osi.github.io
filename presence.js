(function () {
  const USER_ID = "795078144196870174";
  const REST_URL = "https://api.lanyard.rest/v1/users/" + USER_ID;
  const SOCKET_URL = "wss://api.lanyard.rest/socket";
  const POLL_MS = 30000;
  const IMAGE_HOSTS = {
    "cdn.discordapp.com": true,
    "media.discordapp.net": true,
    "i.scdn.co": true,
  };
  const STATUS_LABEL = {
    online: "Online",
    idle: "Idle",
    dnd: "Do not disturb",
    offline: "Offline",
  };

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const discordPage = document.getElementById("discord");
  const spotifyPage = document.getElementById("spotify");
  const heroCopy = document.querySelector(".hero-copy");
  if (!discordPage || !spotifyPage || !heroCopy) return;

  const ui = mount();
  const state = {
    hidden: true,
    presence: null,
    socket: null,
    heartbeat: 0,
    reconnect: 0,
    reconnectWait: 1000,
    poll: 0,
    tick: 0,
    hello: false,
  };

  start();

  function mount() {
    const hero = el("p", "presence-hero");
    hero.hidden = true;
    hero.setAttribute("aria-live", "polite");
    const heroDot = el("i", "presence-dot");
    heroDot.setAttribute("aria-hidden", "true");
    const heroText = el("span", "presence-hero-text");
    hero.appendChild(heroDot);
    hero.appendChild(heroText);
    heroCopy.appendChild(hero);

    const discordRing = discordPage.querySelector(".avatar-ring");
    const discordDot = el("i", "presence-dot presence-avatar-dot");
    discordDot.hidden = true;
    discordDot.setAttribute("aria-hidden", "true");
    if (discordRing) discordRing.appendChild(discordDot);

    const discordStack = el("div", "presence-stack");
    discordStack.hidden = true;
    discordPage.appendChild(discordStack);

    const spotifyStack = el("div", "presence-stack");
    spotifyStack.hidden = true;
    spotifyPage.appendChild(spotifyStack);

    return {
      hero: hero,
      heroDot: heroDot,
      heroText: heroText,
      discordDot: discordDot,
      discordStack: discordStack,
      spotifyStack: spotifyStack,
    };
  }

  function start() {
    if (useMock()) {
      applyPayload(mockPayload());
      startTicker();
      return;
    }
    fetchPresence();
    connectSocket();
    state.poll = window.setInterval(fetchPresence, POLL_MS);
    startTicker();
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) fetchPresence();
    });
  }

  function useMock() {
    const host = location.hostname;
    if (host !== "localhost" && host !== "127.0.0.1") return false;
    return /(?:\?|&)presence=mock(?:&|$)/.test(location.search);
  }

  function mockPayload() {
    const now = Date.now();
    return {
      success: true,
      data: {
        discord_status: "online",
        listening_to_spotify: true,
        activities: [
          {
            type: 4,
            name: "Custom Status",
            state: "night drive",
            emoji: { name: "🌙" },
          },
          {
            type: 0,
            name: "Rocket League",
            details: "Competitive",
            state: "In a match",
            application_id: "356877880938070016",
            assets: {
              large_image:
                "mp:external/7vv6mfVSadfFXv-zXa0Yrgl3BlIPQiom2gtdkYrd_og/https/image.api.playstation.com/vulcan/ap/rnd/202612/0721/3396610d185c84a0c0f78a36579ca1666cca9542da4cb988.png",
            },
            timestamps: { start: now - 47 * 60 * 1000 },
          },
        ],
        spotify: {
          track_id: "3kdlVcMVsSkbsUy8eQcBjI",
          song: "Let Go",
          artist: "Ark Patrol; Veronika Redd",
          album: "Let Go",
          album_art_url: "https://i.scdn.co/image/ab67616d0000b27364840995fe43bb2ec73a241d",
          timestamps: { start: now - 52000, end: now + 148000 },
        },
      },
    };
  }

  function fetchPresence() {
    fetch(REST_URL, { cache: "no-store" })
      .then(function (res) {
        return res.json().then(function (body) {
          return { ok: res.ok, body: body };
        });
      })
      .then(function (result) {
        applyPayload(result.body);
      })
      .catch(function () {
        hideAll();
      });
  }

  function connectSocket() {
    if (state.socket) return;
    let socket;
    try {
      socket = new WebSocket(SOCKET_URL);
    } catch (err) {
      scheduleReconnect();
      return;
    }
    state.socket = socket;
    state.hello = false;
    socket.addEventListener("message", function (event) {
      let msg;
      try {
        msg = JSON.parse(event.data);
      } catch (err) {
        return;
      }
      onSocketMessage(msg);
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
      const interval = Number(msg.d && msg.d.heartbeat_interval);
      const wait = Number.isFinite(interval) ? Math.max(5000, interval) : 30000;
      window.clearInterval(state.heartbeat);
      state.heartbeat = window.setInterval(function () {
        sendSocket({ op: 3 });
      }, wait);
      sendSocket({ op: 2, d: { subscribe_to_id: USER_ID } });
      state.hello = true;
      state.reconnectWait = 1000;
      return;
    }
    if (msg.op !== 0) return;
    if (msg.t === "INIT_STATE" || msg.t === "PRESENCE_UPDATE") {
      const presence = unwrapPresence(msg.d);
      if (!presence) {
        hideAll();
        return;
      }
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
    state.hello = false;
  }

  function scheduleReconnect() {
    window.clearTimeout(state.reconnect);
    const wait = state.reconnectWait;
    state.reconnectWait = Math.min(30000, Math.round(state.reconnectWait * 1.8));
    state.reconnect = window.setTimeout(connectSocket, wait);
  }

  function applyPayload(payload) {
    if (!payload || payload.success !== true || !payload.data || typeof payload.data !== "object") {
      hideAll();
      return;
    }
    const parsed = parsePresence(payload.data);
    if (!parsed) {
      hideAll();
      return;
    }
    state.hidden = false;
    state.presence = parsed;
    render(parsed);
  }

  function parsePresence(data) {
    const status = STATUS_LABEL[data.discord_status] ? data.discord_status : "";
    if (!status) return null;
    const activities = Array.isArray(data.activities) ? data.activities : [];
    return {
      status: status,
      custom: parseCustom(activities),
      game: parseGame(activities),
      spotify: parseSpotify(data),
    };
  }

  function parseCustom(activities) {
    for (let i = 0; i < activities.length; i += 1) {
      const item = activities[i];
      if (!item || item.type !== 4) continue;
      const text = cleanText(item.state, 80);
      const emoji = parseEmoji(item.emoji);
      if (!text && !emoji) return null;
      return { text: text, emoji: emoji };
    }
    return null;
  }

  function parseEmoji(emoji) {
    if (!emoji || typeof emoji !== "object") return null;
    const name = cleanText(emoji.name, 32);
    const id = typeof emoji.id === "string" && /^\d{5,32}$/.test(emoji.id) ? emoji.id : "";
    if (id) {
      const ext = emoji.animated ? "gif" : "png";
      const src = safeImageUrl("https://cdn.discordapp.com/emojis/" + id + "." + ext);
      if (src) return { src: src, name: name || "emoji" };
    }
    if (name) return { text: name };
    return null;
  }

  function parseGame(activities) {
    for (let i = 0; i < activities.length; i += 1) {
      const item = activities[i];
      if (!item || item.type !== 0) continue;
      const name = cleanText(item.name, 64);
      if (!name) continue;
      const applicationId =
        typeof item.application_id === "string" && /^\d{5,32}$/.test(item.application_id)
          ? item.application_id
          : "";
      const large = item.assets && typeof item.assets === "object" ? item.assets.large_image : "";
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
    if (!data.listening_to_spotify || !data.spotify || typeof data.spotify !== "object") return null;
    const track = data.spotify;
    const song = cleanText(track.song, 80);
    const artist = cleanText(track.artist, 80);
    const trackId = typeof track.track_id === "string" && /^[A-Za-z0-9]{8,32}$/.test(track.track_id) ? track.track_id : "";
    if (!song || !trackId) return null;
    const start = timestamp(track.timestamps && track.timestamps.start);
    const end = timestamp(track.timestamps && track.timestamps.end);
    return {
      song: song,
      artist: artist,
      album: cleanText(track.album, 80),
      image: safeImageUrl(track.album_art_url),
      href: "https://open.spotify.com/track/" + trackId,
      start: start,
      end: end > start ? end : 0,
    };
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
    let url;
    try {
      url = new URL(raw);
    } catch (err) {
      return "";
    }
    if (url.protocol !== "https:") return "";
    if (!IMAGE_HOSTS[url.hostname]) return "";
    return url.href;
  }

  function cleanText(value, max) {
    if (typeof value !== "string") return "";
    return value.replace(/[\u0000-\u001F\u007F]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
  }

  function timestamp(value) {
    const num = Number(value);
    if (!Number.isFinite(num) || num <= 0) return 0;
    return num;
  }

  function hideAll() {
    state.hidden = true;
    state.presence = null;
    ui.hero.hidden = true;
    ui.discordDot.hidden = true;
    ui.discordStack.hidden = true;
    ui.spotifyStack.hidden = true;
    ui.discordStack.replaceChildren();
    ui.spotifyStack.replaceChildren();
    discordPage.classList.remove("has-presence");
    spotifyPage.classList.remove("has-presence");
    document.body.classList.remove("has-presence");
  }

  function render(presence) {
    document.body.classList.add("has-presence");
    discordPage.classList.add("has-presence");
    setDot(ui.heroDot, presence.status);
    setDot(ui.discordDot, presence.status);
    ui.hero.hidden = false;
    ui.discordDot.hidden = false;
    ui.hero.dataset.status = presence.status;
    ui.heroText.textContent = heroLabel(presence);
    ui.hero.setAttribute("aria-label", "Discord " + STATUS_LABEL[presence.status]);

    ui.discordStack.hidden = false;
    ui.discordStack.replaceChildren();
    ui.discordStack.appendChild(statusRow(presence));
    if (presence.custom) ui.discordStack.appendChild(customRow(presence.custom));
    if (presence.game) ui.discordStack.appendChild(gameCard(presence.game));
    if (presence.spotify) ui.discordStack.appendChild(spotifyCard(presence.spotify));
    if (presence.status === "offline" && !presence.custom && !presence.game && !presence.spotify) {
      ui.discordStack.appendChild(quietOffline());
    }

    ui.spotifyStack.replaceChildren();
    if (presence.spotify) {
      spotifyPage.classList.add("has-presence");
      ui.spotifyStack.hidden = false;
      ui.spotifyStack.appendChild(spotifyCard(presence.spotify));
    } else {
      spotifyPage.classList.remove("has-presence");
      ui.spotifyStack.hidden = true;
    }
    tick();
  }

  function heroLabel(presence) {
    if (presence.spotify) return presence.spotify.song;
    if (presence.game) return presence.game.name;
    if (presence.custom && presence.custom.text) return presence.custom.text;
    return STATUS_LABEL[presence.status];
  }

  function statusRow(presence) {
    const row = el("p", "presence-status");
    const dot = el("i", "presence-dot");
    setDot(dot, presence.status);
    const label = el("span", "presence-status-label");
    label.textContent = STATUS_LABEL[presence.status];
    row.appendChild(dot);
    row.appendChild(label);
    return row;
  }

  function customRow(custom) {
    const row = el("p", "presence-custom");
    if (custom.emoji && custom.emoji.src) {
      const img = document.createElement("img");
      img.className = "presence-emoji";
      img.src = custom.emoji.src;
      img.alt = "";
      img.width = 18;
      img.height = 18;
      img.decoding = "async";
      row.appendChild(img);
    } else if (custom.emoji && custom.emoji.text) {
      const mark = el("span", "presence-emoji-text");
      mark.textContent = custom.emoji.text;
      row.appendChild(mark);
    }
    if (custom.text) {
      const text = el("span", "presence-custom-text");
      text.textContent = custom.text;
      row.appendChild(text);
    }
    return row;
  }

  function gameCard(game) {
    const card = el("div", "presence-card presence-game");
    if (game.image) {
      const img = document.createElement("img");
      img.className = "presence-art";
      img.src = game.image;
      img.alt = "";
      img.width = 56;
      img.height = 56;
      img.decoding = "async";
      card.appendChild(img);
    }
    const meta = el("div", "presence-meta");
    const kicker = el("p", "presence-kicker");
    kicker.textContent = "Playing";
    const title = el("p", "presence-title");
    title.textContent = game.name;
    meta.appendChild(kicker);
    meta.appendChild(title);
    if (game.details) {
      const details = el("p", "presence-sub");
      details.textContent = game.details;
      meta.appendChild(details);
    }
    if (game.state) {
      const line = el("p", "presence-sub");
      line.textContent = game.state;
      meta.appendChild(line);
    }
    if (game.start) {
      const elapsed = el("p", "presence-time");
      elapsed.dataset.elapsed = String(game.start);
      elapsed.textContent = formatElapsed(Date.now() - game.start);
      meta.appendChild(elapsed);
    }
    card.appendChild(meta);
    return card;
  }

  function spotifyCard(track) {
    const card = document.createElement("a");
    card.className = "presence-card presence-spotify";
    card.href = track.href;
    card.target = "_blank";
    card.rel = "noopener noreferrer";
    card.setAttribute("aria-label", track.song + (track.artist ? " by " + track.artist : ""));
    if (track.image) {
      const img = document.createElement("img");
      img.className = "presence-art";
      img.src = track.image;
      img.alt = "";
      img.width = 56;
      img.height = 56;
      img.decoding = "async";
      card.appendChild(img);
    }
    const meta = el("div", "presence-meta");
    const kicker = el("p", "presence-kicker");
    kicker.textContent = "Listening on Spotify";
    const title = el("p", "presence-title");
    title.textContent = track.song;
    meta.appendChild(kicker);
    meta.appendChild(title);
    if (track.artist) {
      const artist = el("p", "presence-sub");
      artist.textContent = track.artist;
      meta.appendChild(artist);
    }
    const bar = el("span", "presence-bar");
    const fill = el("i", "presence-bar-fill");
    bar.appendChild(fill);
    meta.appendChild(bar);
    card.appendChild(meta);
    card._spotify = track;
    return card;
  }

  function quietOffline() {
    const note = el("p", "presence-offline");
    note.textContent = "Offline";
    return note;
  }

  function setDot(node, status) {
    node.dataset.status = status;
  }

  function startTicker() {
    window.clearInterval(state.tick);
    state.tick = window.setInterval(tick, reduceMotion ? 1000 : 250);
  }

  function tick() {
    if (state.hidden || !state.presence) return;
    const now = Date.now();
    document.querySelectorAll("[data-elapsed]").forEach(function (node) {
      const start = Number(node.dataset.elapsed);
      if (start) node.textContent = formatElapsed(now - start);
    });
    document.querySelectorAll(".presence-spotify").forEach(function (card) {
      const track = card._spotify;
      const fill = card.querySelector(".presence-bar-fill");
      if (!track || !fill || !track.start || !track.end) return;
      const span = track.end - track.start;
      const p = Math.max(0, Math.min(1, (now - track.start) / span));
      fill.style.transform = "scaleX(" + p.toFixed(4) + ")";
    });
  }

  function formatElapsed(ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = total % 60;
    if (hours) return hours + ":" + pad(minutes) + ":" + pad(seconds) + " elapsed";
    return minutes + ":" + pad(seconds) + " elapsed";
  }

  function pad(value) {
    return value < 10 ? "0" + value : String(value);
  }

  function el(tag, className) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    return node;
  }
})();
