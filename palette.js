(function () {
  var albumKey = "";
  var albumLoading = "";
  var album = null;
  var albumUrl = "";
  var gameKey = "";
  var gameLoading = "";
  var game = null;
  var gameUrl = "";
  var shownKey = "";
  var active = "a";
  var root = null;
  var fadeTimer = 0;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  window.addEventListener("f3osi-presence", function (event) {
    var presence = event.detail;
    syncAlbum(presence && presence.spotify ? presence.spotify : null);
    syncGame(presence && presence.game ? presence.game : null);
  });

  window.addEventListener("f3osi-theme", function () {
    refreshShown(true);
  });

  if (window.MutationObserver) {
    var moodWatch = new MutationObserver(function () {
      refreshShown(true);
    });
    moodWatch.observe(document.body, { attributes: true, attributeFilter: ["data-mood"] });
  }

  function syncAlbum(track) {
    var url = track && track.image ? track.image : "";
    var key = track && (track.id || url) ? String(track.id || url) + "|" + url : "";
    if (!url) {
      albumKey = "";
      albumLoading = "";
      album = null;
      albumUrl = "";
      refreshShown(true);
      return;
    }
    if (key === albumKey && (album || albumLoading === key)) {
      refreshShown(false);
      return;
    }
    albumKey = key;
    albumLoading = key;
    albumUrl = url;
    extract(url, function (colors) {
      if (key !== albumKey) return;
      albumLoading = "";
      album = colors;
      albumUrl = url;
      refreshShown(Boolean(shownKey));
    });
  }

  function syncGame(gameInfo) {
    var url = gameInfo && gameInfo.image ? gameInfo.image : "";
    var key = gameInfo && (gameInfo.name || url) ? String(gameInfo.name || "") + "|" + url : "";
    if (!url) {
      gameKey = "";
      gameLoading = "";
      game = null;
      gameUrl = "";
      document.body.classList.remove("has-game");
      refreshShown(true);
      return;
    }
    document.body.classList.add("has-game");
    if (key === gameKey && (game || gameLoading === key)) {
      refreshShown(false);
      return;
    }
    gameKey = key;
    gameLoading = key;
    gameUrl = url;
    extract(url, function (colors) {
      if (key !== gameKey) return;
      gameLoading = "";
      game = colors;
      gameUrl = url;
      refreshShown(Boolean(shownKey));
    });
  }

  function activeSource() {
    var mood = document.body.dataset.mood || "hero";
    var albumReady = Boolean(albumUrl);
    var gameReady = Boolean(gameUrl);
    if (gameReady && mood !== "spotify") return { kind: "game", palette: game, url: gameUrl };
    if (albumReady) return { kind: "album", palette: album, url: albumUrl };
    if (gameReady) return { kind: "game", palette: game, url: gameUrl };
    return null;
  }

  function refreshShown(crossfade) {
    var source = activeSource();
    if (!source) {
      shownKey = "";
      hideAurora();
      return;
    }
    var key = source.kind + "|" + source.url;
    var palette = source.palette || fallbackPalette();
    var shouldFade = Boolean(crossfade && shownKey && shownKey !== key);
    showAurora(palette, source.url, shouldFade, source.kind);
    shownKey = key;
  }

  function fallbackPalette() {
    var light = document.documentElement.dataset.theme === "light";
    var base = light
      ? [
          { r: 186, g: 198, b: 214 },
          { r: 168, g: 184, b: 204 },
          { r: 204, g: 196, b: 184 },
          { r: 176, g: 190, b: 206 },
        ]
      : [
          { r: 62, g: 84, b: 112 },
          { r: 48, g: 62, b: 86 },
          { r: 92, g: 78, b: 64 },
          { r: 54, g: 72, b: 96 },
        ];
    return { colors: base, accent: light ? { r: 48, g: 72, b: 104 } : { r: 176, g: 198, b: 220 } };
  }

  function extract(url, done) {
    fetchColors(url, function (colors) {
      if (colors) {
        done(colors);
        return;
      }
      loadColors(corsUrl(url), done);
    });
  }

  function corsUrl(url) {
    return url + (url.indexOf("?") >= 0 ? "&" : "?") + "cors=1";
  }

  function fetchColors(url, done) {
    if (!window.fetch || !window.URL || !URL.createObjectURL) {
      done(null);
      return;
    }
    window
      .fetch(url, { mode: "cors", credentials: "omit", cache: "reload" })
      .then(function (res) {
        if (!res.ok) throw new Error("album");
        return res.blob();
      })
      .then(function (blob) {
        var obj = URL.createObjectURL(blob);
        loadColors(obj, function (colors) {
          URL.revokeObjectURL(obj);
          done(colors);
        });
      })
      .catch(function () {
        done(null);
      });
  }

  function loadColors(url, done) {
    try {
      var img = new Image();
      if (url.indexOf("blob:") !== 0) img.crossOrigin = "anonymous";
      img.onload = function () {
        try {
          done(readColors(img));
        } catch (err) {
          done(null);
        }
      };
      img.onerror = function () {
        done(null);
      };
      img.src = url;
    } catch (err) {
      done(null);
    }
  }

  function readColors(img) {
    var canvas = document.createElement("canvas");
    canvas.width = 36;
    canvas.height = 36;
    var ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, 36, 36);
    var data = ctx.getImageData(0, 0, 36, 36).data;
    var pixels = [];
    for (var i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 180) continue;
      pixels.push([data[i], data[i + 1], data[i + 2]]);
    }
    if (pixels.length < 8) return null;
    var centers = kmeans(pixels, 4);
    centers.sort(function (a, b) {
      return score(b) - score(a);
    });
    return {
      colors: centers.map(harmonize),
      accent: accentFrom(centers),
    };
  }

  function kmeans(pixels, k) {
    var centers = [pixels[Math.floor(pixels.length * 0.18)].slice()];
    while (centers.length < k) {
      var best = pixels[0];
      var bestDist = -1;
      for (var i = 0; i < pixels.length; i += 1) {
        var dist = 0;
        for (var c = 0; c < centers.length; c += 1) {
          dist += colorDist(pixels[i], centers[c]);
        }
        if (dist > bestDist) {
          bestDist = dist;
          best = pixels[i];
        }
      }
      centers.push(best.slice());
    }
    for (var iter = 0; iter < 7; iter += 1) {
      var sums = [];
      var counts = [];
      for (var s = 0; s < k; s += 1) {
        sums.push([0, 0, 0]);
        counts.push(0);
      }
      for (var p = 0; p < pixels.length; p += 1) {
        var nearest = 0;
        var nearestDist = colorDist(pixels[p], centers[0]);
        for (var n = 1; n < k; n += 1) {
          var d = colorDist(pixels[p], centers[n]);
          if (d < nearestDist) {
            nearest = n;
            nearestDist = d;
          }
        }
        sums[nearest][0] += pixels[p][0];
        sums[nearest][1] += pixels[p][1];
        sums[nearest][2] += pixels[p][2];
        counts[nearest] += 1;
      }
      for (var u = 0; u < k; u += 1) {
        if (!counts[u]) continue;
        centers[u] = [
          Math.round(sums[u][0] / counts[u]),
          Math.round(sums[u][1] / counts[u]),
          Math.round(sums[u][2] / counts[u]),
        ];
      }
    }
    return centers.map(function (rgb) {
      return { r: rgb[0], g: rgb[1], b: rgb[2] };
    });
  }

  function colorDist(a, b) {
    var dr = a[0] - b[0];
    var dg = a[1] - b[1];
    var db = a[2] - b[2];
    return dr * dr + dg * dg + db * db;
  }

  function score(color) {
    var hsl = rgbToHsl(color.r, color.g, color.b);
    return hsl.s * 1.4 + (1 - Math.abs(hsl.l - 0.5)) * 0.5;
  }

  function harmonize(color) {
    var light = document.documentElement.dataset.theme === "light";
    var hsl = rgbToHsl(color.r, color.g, color.b);
    hsl.s = Math.min(0.58, Math.max(0.26, hsl.s));
    hsl.l = light ? Math.min(0.82, Math.max(0.68, hsl.l)) : Math.min(0.52, Math.max(0.28, hsl.l));
    return hslToRgb(hsl.h, hsl.s, hsl.l);
  }

  function accentFrom(colors) {
    var light = document.documentElement.dataset.theme === "light";
    var floor = light ? [239, 245, 254] : [1, 1, 3];
    var best = colors[0];
    for (var i = 1; i < colors.length; i += 1) {
      if (score(colors[i]) > score(best)) best = colors[i];
    }
    var hsl = rgbToHsl(best.r, best.g, best.b);
    hsl.s = Math.min(0.62, Math.max(0.34, hsl.s));
    hsl.l = light ? 0.38 : 0.68;
    var rgb = hslToRgb(hsl.h, hsl.s, hsl.l);
    var guard = 0;
    while (contrast([rgb.r, rgb.g, rgb.b], floor) < (light ? 3.1 : 3.4) && guard < 10) {
      rgb = light
        ? mixRgb(rgb, { r: 12, g: 16, b: 24 }, 0.16)
        : mixRgb(rgb, { r: 255, g: 255, b: 255 }, 0.14);
      guard += 1;
    }
    return rgb;
  }

  function ensureRoot() {
    if (root) return root;
    root = document.createElement("div");
    root.className = "album-aurora";
    root.setAttribute("aria-hidden", "true");
    root.appendChild(makeArt("a"));
    root.appendChild(makeArt("b"));
    root.appendChild(makeLayer("a"));
    root.appendChild(makeLayer("b"));
    var grain = document.createElement("div");
    grain.className = "album-grain";
    root.appendChild(grain);
    var glow = document.querySelector(".glow");
    if (glow && glow.parentNode) glow.parentNode.insertBefore(root, glow);
    else document.body.insertBefore(root, document.body.firstChild);
    return root;
  }

  function makeArt(id) {
    var img = document.createElement("img");
    img.className = "album-wash";
    img.dataset.layer = id;
    img.alt = "";
    img.decoding = "async";
    return img;
  }

  function makeLayer(id) {
    var layer = document.createElement("div");
    layer.className = "album-layer";
    layer.dataset.layer = id;
    for (var i = 0; i < 4; i += 1) {
      var blob = document.createElement("i");
      blob.className = "album-blob";
      blob.style.setProperty("--i", String(i));
      layer.appendChild(blob);
    }
    return layer;
  }

  function showAurora(palette, url, crossfade, kind) {
    ensureRoot();
    var next = active === "a" ? "b" : "a";
    if (!crossfade || !document.body.classList.contains("has-album")) next = active;
    paintLayer(next, palette, url);
    document.body.classList.add("has-album");
    document.body.classList.toggle("has-game-theme", kind === "game");
    document.body.classList.toggle("has-album-theme", kind === "album");
    setAccent(palette.accent);
    if (window.Field && window.Field.setPalette) {
      window.Field.setPalette({
        a: [palette.colors[0].r, palette.colors[0].g, palette.colors[0].b],
        b: [palette.colors[1].r, palette.colors[1].g, palette.colors[1].b],
      });
    }
    if (window.Stage && window.Stage.setPalette) {
      window.Stage.setPalette({
        ice: [palette.accent.r, palette.accent.g, palette.accent.b],
        moodA: [palette.colors[0].r, palette.colors[0].g, palette.colors[0].b],
        moodB: [palette.colors[1].r, palette.colors[1].g, palette.colors[1].b],
        glow: [palette.colors[2].r, palette.colors[2].g, palette.colors[2].b],
      });
    }
    if (next === active) {
      setLayerState(active, true);
      setLayerState(active === "a" ? "b" : "a", false);
      root.classList.add("is-on");
      return;
    }
    setLayerState(next, true);
    window.clearTimeout(fadeTimer);
    fadeTimer = window.setTimeout(function () {
      setLayerState(active, false);
      active = next;
    }, reduceMotion ? 0 : 2500);
    root.classList.add("is-on");
  }

  function paintLayer(id, palette, url) {
    var layer = root.querySelector('.album-layer[data-layer="' + id + '"]');
    var wash = root.querySelector('.album-wash[data-layer="' + id + '"]');
    var blobs = layer.querySelectorAll(".album-blob");
    for (var i = 0; i < blobs.length; i += 1) {
      var color = palette.colors[i] || palette.colors[0];
      blobs[i].style.background = "rgb(" + color.r + "," + color.g + "," + color.b + ")";
    }
    if (wash && url) {
      wash.crossOrigin = "anonymous";
      wash.src = corsUrl(url);
    }
  }

  function setLayerState(id, on) {
    var layer = root.querySelector('.album-layer[data-layer="' + id + '"]');
    var wash = root.querySelector('.album-wash[data-layer="' + id + '"]');
    if (layer) layer.classList.toggle("is-on", on);
    if (wash) wash.classList.toggle("is-on", on);
  }

  function setAccent(accent) {
    var value = "rgb(" + accent.r + "," + accent.g + "," + accent.b + ")";
    document.documentElement.style.setProperty("--album-accent", value);
    document.body.style.setProperty("--album-accent", value);
  }

  function hideAurora() {
    document.body.classList.remove("has-album");
    document.body.classList.remove("has-game-theme");
    document.body.classList.remove("has-album-theme");
    document.documentElement.style.removeProperty("--album-accent");
    document.body.style.removeProperty("--album-accent");
    if (root) {
      root.classList.remove("is-on");
      setLayerState("a", false);
      setLayerState("b", false);
    }
    if (window.Field && window.Field.setPalette) window.Field.setPalette(null);
    if (window.Stage && window.Stage.setPalette) window.Stage.setPalette(null);
  }

  function rgbToHsl(r, g, b) {
    r /= 255;
    g /= 255;
    b /= 255;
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
    var r;
    var g;
    var b;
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

  function contrast(a, b) {
    var l1 = lum(a);
    var l2 = lum(b);
    var hi = Math.max(l1, l2);
    var lo = Math.min(l1, l2);
    return (hi + 0.05) / (lo + 0.05);
  }

  function lum(c) {
    function f(v) {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    }
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  }
})();
