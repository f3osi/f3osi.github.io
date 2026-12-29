(function () {
  var currentUrl = "";
  var album = null;
  var tween = 0;
  var from = null;
  var to = null;
  var started = 0;
  var DURATION = 2000;

  window.addEventListener("f3osi-presence", function (event) {
    var presence = event.detail;
    var url = presence && presence.spotify && presence.spotify.image ? presence.spotify.image : "";
    if (!url) {
      currentUrl = "";
      album = null;
      easeTo(defaultPalette());
      return;
    }
    if (url === currentUrl && album) {
      easeTo(buildPalette(album));
      return;
    }
    currentUrl = url;
    extract(url, function (colors) {
      if (url !== currentUrl) return;
      if (!colors) {
        album = null;
        easeTo(defaultPalette());
        return;
      }
      album = colors;
      easeTo(buildPalette(colors));
    });
  });

  window.addEventListener("f3osi-theme", function () {
    easeTo(album ? buildPalette(album) : defaultPalette());
  });

  function extract(url, done) {
    try {
      var img = new Image();
      img.crossOrigin = "anonymous";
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
    canvas.width = 28;
    canvas.height = 28;
    var ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, 28, 28);
    var data = ctx.getImageData(0, 0, 28, 28).data;
    var buckets = {};
    for (var i = 0; i < data.length; i += 4) {
      var r = data[i];
      var g = data[i + 1];
      var b = data[i + 2];
      var a = data[i + 3];
      if (a < 180) continue;
      var max = Math.max(r, g, b);
      var min = Math.min(r, g, b);
      var sat = max === 0 ? 0 : (max - min) / max;
      var lum = (r * 0.2126 + g * 0.7152 + b * 0.0722) / 255;
      if (lum < 0.08 || lum > 0.94) continue;
      var key = (r >> 4) + "," + (g >> 4) + "," + (b >> 4);
      if (!buckets[key]) buckets[key] = { r: 0, g: 0, b: 0, n: 0, score: 0 };
      buckets[key].r += r;
      buckets[key].g += g;
      buckets[key].b += b;
      buckets[key].n += 1;
      buckets[key].score += sat * 1.6 + (1 - Math.abs(lum - 0.5)) * 0.4;
    }
    var ranked = Object.keys(buckets)
      .map(function (key) {
        var item = buckets[key];
        return {
          r: Math.round(item.r / item.n),
          g: Math.round(item.g / item.n),
          b: Math.round(item.b / item.n),
          score: item.score,
        };
      })
      .sort(function (a, b) {
        return b.score - a.score;
      });
    if (!ranked.length) return null;
    return {
      a: ranked[0],
      b: ranked[1] || ranked[0],
      c: ranked[2] || ranked[0],
    };
  }

  function defaultPalette() {
    var light = document.documentElement.dataset.theme === "light";
    if (light) {
      return {
        glow: [213, 230, 255],
        ice: [22, 70, 210],
        brand: [22, 70, 210],
        moodA: [21, 75, 206],
        moodB: [156, 207, 255],
        floor: [239, 245, 254],
      };
    }
    return {
      glow: [6, 21, 47],
      ice: [156, 207, 255],
      brand: [156, 207, 255],
      moodA: [21, 75, 206],
      moodB: [156, 207, 255],
      floor: [1, 1, 3],
    };
  }

  function buildPalette(colors) {
    var light = document.documentElement.dataset.theme === "light";
    var floor = light ? [239, 245, 254] : [1, 1, 3];
    var vibrant = ensureContrast(colors.a, floor, light ? 3.2 : 3.4, light);
    var second = ensureContrast(colors.b, floor, light ? 2.6 : 2.8, light);
    var primary = [colors.a.r, colors.a.g, colors.a.b];
    var glow = light ? mix(primary, [255, 255, 255], 0.62) : mix(primary, [0, 0, 0], 0.72);
    return {
      glow: glow,
      ice: vibrant,
      brand: vibrant,
      moodA: primary,
      moodB: second,
      floor: floor,
    };
  }

  function ensureContrast(color, floor, minRatio, light) {
    var rgb = [color.r, color.g, color.b];
    var guard = 0;
    while (contrast(rgb, floor) < minRatio && guard < 12) {
      rgb = light ? mix(rgb, [8, 10, 16], 0.18) : mix(rgb, [255, 255, 255], 0.16);
      guard += 1;
    }
    return rgb;
  }

  function easeTo(next) {
    from = readCurrent();
    to = next;
    started = performance.now();
    if (tween) cancelAnimationFrame(tween);
    step();
  }

  function step() {
    var t = Math.min(1, (performance.now() - started) / DURATION);
    var e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    apply(lerpPalette(from, to, e));
    if (t < 1) tween = requestAnimationFrame(step);
    else {
      tween = 0;
      if (!album) {
        clearPaint(document.documentElement);
        clearPaint(document.body);
        if (window.Field && window.Field.setPalette) window.Field.setPalette(null);
        if (window.Stage && window.Stage.setPalette) window.Stage.setPalette(null);
      }
    }
  }

  function readCurrent() {
    var styles = getComputedStyle(document.body);
    return {
      glow: parseColor(styles.getPropertyValue("--glow")) || defaultPalette().glow,
      ice: parseColor(styles.getPropertyValue("--ice")) || defaultPalette().ice,
      brand: parseColor(styles.getPropertyValue("--brand")) || defaultPalette().brand,
      moodA: parseColor(styles.getPropertyValue("--mood-a")) || defaultPalette().moodA,
      moodB: parseColor(styles.getPropertyValue("--mood-b")) || defaultPalette().moodB,
      floor: parseColor(styles.getPropertyValue("--floor")) || defaultPalette().floor,
    };
  }

  function paint(node, palette) {
    node.style.setProperty("--glow", rgb(palette.glow));
    node.style.setProperty("--ice", rgb(palette.ice));
    node.style.setProperty("--mood-a", rgb(palette.moodA));
    node.style.setProperty("--mood-b", rgb(palette.moodB));
    node.style.setProperty("--brand", rgb(palette.brand));
  }

  function clearPaint(node) {
    node.style.removeProperty("--glow");
    node.style.removeProperty("--ice");
    node.style.removeProperty("--mood-a");
    node.style.removeProperty("--mood-b");
    node.style.removeProperty("--brand");
  }

  function apply(palette) {
    paint(document.documentElement, palette);
    paint(document.body, palette);
    var tinted = Boolean(album) || Boolean(tween);
    if (window.Field && window.Field.setPalette) {
      window.Field.setPalette(tinted ? { a: palette.moodA, b: palette.moodB } : null);
    }
    if (window.Stage && window.Stage.setPalette) {
      window.Stage.setPalette(tinted ? palette : null);
    }
  }

  function lerpPalette(a, b, t) {
    return {
      glow: mix(a.glow, b.glow, t),
      ice: mix(a.ice, b.ice, t),
      brand: mix(a.brand, b.brand, t),
      moodA: mix(a.moodA, b.moodA, t),
      moodB: mix(a.moodB, b.moodB, t),
      floor: b.floor,
    };
  }

  function parseColor(value) {
    if (!value) return null;
    value = value.trim();
    if (value.charAt(0) === "#") {
      var hex = value.slice(1);
      if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
      if (hex.length !== 6) return null;
      return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
    }
    var m = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (!m) return null;
    return [Number(m[1]), Number(m[2]), Number(m[3])];
  }

  function mix(a, b, t) {
    return [
      Math.round(a[0] + (b[0] - a[0]) * t),
      Math.round(a[1] + (b[1] - a[1]) * t),
      Math.round(a[2] + (b[2] - a[2]) * t),
    ];
  }

  function rgb(c) {
    return "rgb(" + c[0] + ", " + c[1] + ", " + c[2] + ")";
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
