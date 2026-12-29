(function () {
  var HISTORY_URL = "https://raw.githubusercontent.com/f3osi/f3osi.github.io/data/history.json";
  var TRACK_ID = /^[A-Za-z0-9]{8,32}$/;
  var spotifyPage = document.getElementById("spotify");
  if (!spotifyPage) return;

  var root = null;
  var remote = { tracks: [], week: [] };
  var live = null;
  var fetched = false;

  function onPresence(presence) {
    live = presence && presence.spotify ? presence.spotify : null;
    render();
  }

  window.addEventListener("f3osi-presence", function (event) {
    onPresence(event.detail);
  });
  if (window.F3OSI_PRESENCE) onPresence(window.F3OSI_PRESENCE);

  fetchHistory();
  window.setInterval(fetchHistory, 60000);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) fetchHistory();
  });

  function fetchHistory() {
    var url = HISTORY_URL + "?t=" + String(Math.floor(Date.now() / 60000));
    requestJson(url, function (err, body) {
      fetched = true;
      if (err || !body || typeof body !== "object") {
        render();
        return;
      }
      remote = {
        tracks: parseTracks(body.tracks),
        week: parseWeek(body.week),
      };
      render();
    });
  }

  function requestJson(url, done) {
    if (window.fetch) {
      window
        .fetch(url, { cache: "no-store", credentials: "omit" })
        .then(function (res) {
          if (!res.ok) throw new Error("history");
          return res.json();
        })
        .then(function (body) {
          done(null, body);
        })
        .catch(function () {
          done(true);
        });
      return;
    }
    done(true);
  }

  function parseTracks(list) {
    if (!Array.isArray(list)) return [];
    var out = [];
    for (var i = 0; i < list.length && out.length < 50; i += 1) {
      var item = parseTrack(list[i]);
      if (item) out.push(item);
    }
    return out;
  }

  function parseWeek(list) {
    if (!Array.isArray(list)) return [];
    var out = [];
    for (var i = 0; i < list.length && out.length < 20; i += 1) {
      var item = parseTrack(list[i]);
      if (!item) continue;
      var count = Number(list[i] && list[i].count);
      item.count = isFinite(count) && count > 0 ? Math.min(99, Math.floor(count)) : 1;
      out.push(item);
    }
    out.sort(function (a, b) {
      return b.count - a.count;
    });
    return out;
  }

  function parseTrack(item) {
    if (!item || typeof item !== "object") return null;
    var id = typeof item.track_id === "string" && TRACK_ID.test(item.track_id) ? item.track_id : "";
    var song = cleanText(item.song, 80);
    if (!id || !song) return null;
    var started = Number(item.started_at);
    return {
      id: id,
      song: song,
      artist: cleanText(item.artist, 80),
      album: cleanText(item.album, 80),
      image: safeArt(item.album_art_url),
      href: "https://open.spotify.com/track/" + id,
      started: isFinite(started) && started > 0 ? started : 0,
    };
  }

  function safeArt(raw) {
    if (typeof raw !== "string" || !raw) return "";
    try {
      var url = new URL(raw);
      if (url.protocol !== "https:" || url.hostname !== "i.scdn.co") return "";
      return url.href;
    } catch (err) {
      return "";
    }
  }

  function cleanText(value, max) {
    if (typeof value !== "string") return "";
    return value.replace(/[\u0000-\u001F\u007F]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
  }

  function mergedTracks() {
    var tracks = remote.tracks.slice();
    if (live && live.id) {
      if (!tracks.length || tracks[0].id !== live.id) {
        tracks.unshift({
          id: live.id,
          song: live.song,
          artist: live.artist || "",
          album: live.album || "",
          image: live.image || "",
          href: live.href,
          started: live.start || Date.now(),
        });
      }
    }
    return tracks.slice(0, 3);
  }

  function topWeek() {
    var week = remote.week.slice();
    if (live && live.id) {
      var found = false;
      for (var i = 0; i < week.length; i += 1) {
        if (week[i].id === live.id) {
          found = true;
          break;
        }
      }
      if (!found && (!remote.tracks.length || remote.tracks[0].id !== live.id)) {
        week.push({
          id: live.id,
          song: live.song,
          artist: live.artist || "",
          image: live.image || "",
          href: live.href,
          count: 1,
        });
        week.sort(function (a, b) {
          return b.count - a.count;
        });
      }
    }
    return week[0] || null;
  }

  function ensureRoot() {
    if (root) return root;
    root = document.createElement("div");
    root.className = "listen-history";
    root.hidden = true;
    spotifyPage.appendChild(root);
    return root;
  }

  function render() {
    var tracks = mergedTracks();
    var top = topWeek();
    if (!tracks.length && !top) {
      if (root) {
        root.hidden = true;
        clearNode(root);
      }
      spotifyPage.classList.remove("has-history");
      return;
    }
    ensureRoot();
    clearNode(root);
    if (top) root.appendChild(weekCard(top));
    if (tracks.length) root.appendChild(recentList(tracks));
    root.hidden = false;
    spotifyPage.classList.add("has-history");
  }

  function weekCard(item) {
    var card = document.createElement("a");
    card.className = "history-week";
    card.href = item.href;
    card.target = "_blank";
    card.rel = "noopener noreferrer";
    card.setAttribute("aria-label", "Most played this week: " + item.song);
    if (item.image) card.appendChild(art(item.image));
    var meta = document.createElement("div");
    meta.className = "history-meta";
    var kicker = document.createElement("p");
    kicker.className = "history-kicker";
    kicker.textContent = "Most played this week";
    var title = document.createElement("p");
    title.className = "history-title";
    title.textContent = item.song;
    var sub = document.createElement("p");
    sub.className = "history-sub";
    sub.textContent = (item.artist || "Spotify") + " · " + item.count + (item.count === 1 ? " play" : " plays");
    meta.appendChild(kicker);
    meta.appendChild(title);
    meta.appendChild(sub);
    card.appendChild(meta);
    return card;
  }

  function recentList(tracks) {
    var wrap = document.createElement("div");
    wrap.className = "history-recent";
    var heading = document.createElement("p");
    heading.className = "history-kicker";
    heading.textContent = "Recently played";
    wrap.appendChild(heading);
    var list = document.createElement("div");
    list.className = "history-list";
    for (var i = 0; i < tracks.length; i += 1) {
      list.appendChild(recentRow(tracks[i]));
    }
    wrap.appendChild(list);
    return wrap;
  }

  function recentRow(item) {
    var row = document.createElement("a");
    row.className = "history-row";
    row.href = item.href;
    row.target = "_blank";
    row.rel = "noopener noreferrer";
    row.setAttribute("aria-label", item.song + (item.artist ? " by " + item.artist : ""));
    if (item.image) row.appendChild(art(item.image));
    var meta = document.createElement("div");
    meta.className = "history-meta";
    var title = document.createElement("p");
    title.className = "history-title";
    title.textContent = item.song;
    var sub = document.createElement("p");
    sub.className = "history-sub";
    sub.textContent = item.artist || "Spotify";
    meta.appendChild(title);
    meta.appendChild(sub);
    row.appendChild(meta);
    var when = document.createElement("time");
    when.className = "history-when";
    if (item.started) when.dateTime = new Date(item.started).toISOString();
    when.textContent = relativeTime(item.started);
    row.appendChild(when);
    return row;
  }

  function art(src) {
    var img = document.createElement("img");
    img.className = "history-art";
    img.crossOrigin = "anonymous";
    img.src = src;
    img.alt = "";
    img.width = 40;
    img.height = 40;
    img.decoding = "async";
    return img;
  }

  function relativeTime(started) {
    if (!started) return "";
    var delta = Math.max(0, Date.now() - started);
    var minutes = Math.floor(delta / 60000);
    if (minutes < 1) return "just now";
    if (minutes < 60) return minutes + "m ago";
    var hours = Math.floor(minutes / 60);
    if (hours < 24) return hours + "h ago";
    var days = Math.floor(hours / 24);
    return days + "d ago";
  }

  function clearNode(node) {
    if (!node) return;
    if (node.replaceChildren) {
      node.replaceChildren();
      return;
    }
    while (node.firstChild) node.removeChild(node.firstChild);
  }
})();
