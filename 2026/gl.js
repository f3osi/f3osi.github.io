import * as THREE from "../vendor/three/three.module.js";

(function () {
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var desktop = window.matchMedia("(min-width: 900px)").matches;
  if (!desktop || reduceMotion) return;

  var canvas = document.getElementById("gl");
  if (!canvas) return;

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      alpha: false,
      antialias: false,
      powerPreference: "high-performance",
      stencil: false,
      depth: false
    });
  } catch (err) {
    return;
  }
  if (!renderer.getContext()) return;

  renderer.setPixelRatio(1);
  renderer.setClearColor(0x0a0506, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  var quality = 0;
  var fogScale = 0.5;
  var fogFrame = 0;
  var fogDirty = true;
  var rgbSplit = true;
  var particlesOn = true;
  var bgScene = new THREE.Scene();
  var bgCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  var photoScene = new THREE.Scene();
  var photoCamera = new THREE.OrthographicCamera(0, 1, 0, -1, -160, 160);
  var copyScene = new THREE.Scene();
  var copyCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  var fogTarget = new THREE.WebGLRenderTarget(2, 2, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
    stencilBuffer: false
  });

  var bgUniforms = {
    uTime: { value: 0 },
    uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    uScroll: { value: 0 },
    uColor: { value: new THREE.Color("#ff1e2d") },
    uColor2: { value: new THREE.Color("#6a040c") },
    uLight: { value: 0 }
  };

  var bgMat = new THREE.ShaderMaterial({
    uniforms: bgUniforms,
    depthWrite: false,
    depthTest: false,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: [
      "precision mediump float;",
      "varying vec2 vUv;",
      "uniform float uTime;",
      "uniform vec2 uMouse;",
      "uniform float uScroll;",
      "uniform vec3 uColor;",
      "uniform vec3 uColor2;",
      "uniform float uLight;",
      "float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }",
      "float noise(vec2 p){",
      "  vec2 i = floor(p); vec2 f = fract(p);",
      "  float a = hash(i); float b = hash(i + vec2(1.0, 0.0));",
      "  float c = hash(i + vec2(0.0, 1.0)); float d = hash(i + vec2(1.0, 1.0));",
      "  vec2 u = f * f * (3.0 - 2.0 * f);",
      "  return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;",
      "}",
      "float fbm(vec2 p){",
      "  float v = 0.0; float a = 0.5;",
      "  for(int i = 0; i < 2; i++){ v += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; }",
      "  return v;",
      "}",
      "void main(){",
      "  vec2 uv = vUv;",
      "  vec2 m = (uMouse - 0.5) * 0.18;",
      "  float t = uTime * 0.045;",
      "  float n = fbm(uv * 2.4 + vec2(t, -t * 0.6) + m + uScroll * 0.15);",
      "  float n2 = fbm(uv * 3.6 - vec2(t * 0.7, t) - m);",
      "  float band = smoothstep(0.22, 0.88, n) * smoothstep(0.12, 0.92, n2);",
      "  vec3 base = mix(vec3(0.028, 0.012, 0.016), vec3(0.965, 0.945, 0.945), uLight);",
      "  vec3 aurora = mix(uColor, uColor2, n2);",
      "  vec3 col = mix(base, aurora, band * mix(0.28, 0.16, uLight));",
      "  col += aurora * n * mix(0.10, 0.05, uLight);",
      "  float fogBand = fbm(vec2(uv.x * 1.6 + t * 0.8, uv.y * 2.6 - t * 0.35));",
      "  col += vec3(0.62, 0.05, 0.07) * smoothstep(0.42, 0.9, fogBand) * mix(0.24, 0.05, uLight);",
      "  float hazeBands = 0.5 + 0.5 * sin(uv.y * 22.0 + t * 1.6 + fogBand * 4.0);",
      "  col += vec3(0.42, 0.03, 0.05) * hazeBands * smoothstep(0.18, 0.78, fogBand) * mix(0.07, 0.02, uLight);",
      "  float horizon = smoothstep(0.16, 0.0, abs(uv.y - 0.36 - sin(uv.x * 2.4 + t) * 0.04));",
      "  col += vec3(0.55, 0.04, 0.06) * horizon * mix(0.18, 0.04, uLight);",
      "  float vig = smoothstep(1.2, 0.22, length(uv - 0.5));",
      "  col *= mix(0.34, 1.0, vig);",
      "  gl_FragColor = vec4(col, 1.0);",
      "}"
    ].join("\n")
  });
  bgScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat));

  var copyMat = new THREE.MeshBasicMaterial({ map: fogTarget.texture, depthTest: false, depthWrite: false });
  copyScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), copyMat));

  var beamUniforms = {
    uTime: { value: 0 },
    uProgress: { value: 0 },
    uColor: { value: new THREE.Color("#ff1e2d") }
  };
  var beamMat = new THREE.ShaderMaterial({
    uniforms: beamUniforms,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: [
      "precision mediump float;",
      "varying vec2 vUv;",
      "uniform float uTime;",
      "uniform float uProgress;",
      "uniform vec3 uColor;",
      "void main(){",
      "  float x = abs(vUv.x - 0.5) * 2.0;",
      "  float core = smoothstep(0.22, 0.0, x);",
      "  float glow = smoothstep(1.0, 0.15, x);",
      "  float head = smoothstep(0.08, 0.0, abs(vUv.y - uProgress));",
      "  float pulse = 0.75 + 0.25 * sin(uTime * 3.0 + vUv.y * 18.0);",
      "  float lit = step(vUv.y, uProgress);",
      "  vec3 col = uColor * (glow * 0.7 + core * 1.15) * pulse;",
      "  col += vec3(1.0, 0.72, 0.74) * head * 0.9;",
      "  float alpha = (glow * 0.28 + core * 0.85) * lit + head * 0.8;",
      "  gl_FragColor = vec4(col, alpha);",
      "}"
    ].join("\n")
  });
  var beam = new THREE.Mesh(new THREE.PlaneGeometry(10, 1, 1, 1), beamMat);
  photoScene.add(beam);

  var sparkCount = 28;
  var sparkPos = new Float32Array(sparkCount * 3);
  var sparkLife = new Float32Array(sparkCount);
  var sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute("position", new THREE.BufferAttribute(sparkPos, 3));
  var sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({
    color: 0xffd0d4,
    size: 3.2,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }));
  photoScene.add(sparks);

  var moteCount = 42;
  var motePos = new Float32Array(moteCount * 3);
  var moteVel = new Float32Array(moteCount * 2);
  var moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute("position", new THREE.BufferAttribute(motePos, 3));
  var motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({
    color: 0xffd6d6,
    size: 2.1,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }));
  photoScene.add(motes);

  var photoVert = [
    "varying vec2 vUv;",
    "uniform mediump float uVelocity;",
    "void main(){",
    "  vUv = uv;",
    "  vec3 pos = position;",
    "  float wave = clamp(uVelocity, -0.28, 0.28);",
    "  pos.z += sin(uv.y * 3.14159) * wave * 4.0;",
    "  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);",
    "}"
  ].join("\n");

  var photoFrag = [
    "precision mediump float;",
    "varying vec2 vUv;",
    "uniform sampler2D uMap;",
    "uniform float uReveal;",
    "uniform float uVelocity;",
    "uniform float uHover;",
    "uniform float uTime;",
    "uniform vec2 uMouse;",
    "uniform float uReady;",
    "uniform float uGlitch;",
    "uniform float uLift;",
    "uniform float uSplit;",
    "float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }",
    "float noise(vec2 p){",
    "  vec2 i = floor(p); vec2 f = fract(p);",
    "  float a = hash(i); float b = hash(i+vec2(1.0,0.0)); float c = hash(i+vec2(0.0,1.0)); float d = hash(i+vec2(1.0,1.0));",
    "  vec2 u = f*f*(3.0-2.0*f);",
    "  return mix(a,b,u.x) + (c-a)*u.y*(1.0-u.x) + (d-b)*u.x*u.y;",
    "}",
    "void main(){",
    "  if (uReady < 0.5) discard;",
    "  vec2 uv = vUv;",
    "  float liquid = (1.0 - uReveal);",
    "  if (liquid > 0.02) {",
    "    float n = noise(uv * 4.0 + uTime * 0.15);",
    "    uv += vec2(n - 0.5, noise(uv * 5.0 + 8.0) - 0.5) * liquid * 0.12;",
    "  }",
    "  if (uHover > 0.02) {",
    "    float dist = distance(vUv, uMouse);",
    "    float ripple = sin(dist * 46.0 - uTime * 7.0) * exp(-dist * 7.0) * uHover;",
    "    uv += normalize(vUv - uMouse + vec2(0.0001)) * ripple * 0.025;",
    "    uv = uMouse + (uv - uMouse) * (1.0 - uHover * 0.16 * exp(-dist * 5.0));",
    "  }",
    "  float slice = step(0.82, hash(vec2(floor(vUv.y * 28.0), floor(uTime * 18.0)))) * uGlitch;",
    "  uv.x += (hash(vec2(floor(vUv.y * 40.0), uTime)) - 0.5) * slice * 0.08;",
    "  float split = uSplit * clamp(smoothstep(0.42, 0.95, abs(uVelocity)) * 0.008 + uGlitch * 0.016, 0.0, 0.018);",
    "  vec4 tex;",
    "  if (split < 0.0015 && uGlitch < 0.02 && liquid < 0.02 && uHover < 0.02) {",
    "    tex = texture2D(uMap, vUv);",
    "  } else {",
    "    tex.r = texture2D(uMap, uv + vec2(split, 0.0)).r;",
    "    tex.g = texture2D(uMap, uv).g;",
    "    tex.b = texture2D(uMap, uv - vec2(split, 0.0)).b;",
    "    tex.a = 1.0;",
    "  }",
    "  tex.rgb = pow(max(tex.rgb, 0.0), vec3(0.88));",
    "  tex.rgb *= uLift;",
    "  tex.rgb = (tex.rgb - 0.5) * 1.05 + 0.5;",
    "  float field = (1.0 - vUv.y) * 0.45;",
    "  float mask = smoothstep(field - 0.16, field + 0.02, uReveal * 1.18);",
    "  if (mask < 0.01) discard;",
    "  gl_FragColor = vec4(tex.rgb, mask);",
    "}"
  ].join("\n");

  var loader = new THREE.TextureLoader();
  var planes = [];
  var shotImgs = [];
  var nearFrames = typeof IntersectionObserver === "function" ? new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      entry.target.__near = entry.isIntersecting;
    });
  }, { rootMargin: "180px 0px" }) : null;
  var mouse = { x: 0.5, y: 0.5, px: 0, py: 0 };
  var scrollY = window.scrollY;
  var velocity = 0;
  var running = true;
  var pageVisible = true;
  var started = false;
  var ambientDirty = true;
  var viewW = window.innerWidth;
  var viewH = window.innerHeight;
  var spineEl = document.getElementById("spine");
  var cometEl = document.getElementById("comet");
  var endingEl = document.getElementById("ending");
  var fpsSamples = [];
  var lastTick = 0;
  var lowFpsFor = 0;

  function seedMotes() {
    for (var i = 0; i < moteCount; i++) {
      motePos[i * 3] = Math.random() * viewW;
      motePos[i * 3 + 1] = -Math.random() * viewH;
      motePos[i * 3 + 2] = 2;
      moteVel[i * 2] = (Math.random() - 0.5) * 0.28;
      moteVel[i * 2 + 1] = 0.12 + Math.random() * 0.28;
    }
  }

  function resize() {
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    renderer.setPixelRatio(1);
    renderer.setSize(viewW, viewH, false);
    photoCamera.left = 0;
    photoCamera.right = viewW;
    photoCamera.top = 0;
    photoCamera.bottom = -viewH;
    photoCamera.updateProjectionMatrix();
    fogTarget.setSize(Math.max(2, Math.floor(viewW * fogScale)), Math.max(2, Math.floor(viewH * fogScale)));
    seedMotes();
  }

  function applyQuality(next) {
    quality = Math.max(0, Math.min(3, next));
    particlesOn = quality < 1;
    fogScale = quality >= 2 ? 0.34 : 0.5;
    fogDirty = true;
    rgbSplit = quality < 3;
    motes.visible = particlesOn;
    sparks.visible = particlesOn && beam.visible;
    document.documentElement.dataset.quality = String(quality);
    fogTarget.setSize(Math.max(2, Math.floor(viewW * fogScale)), Math.max(2, Math.floor(viewH * fogScale)));
  }

  function makePlane(img) {
    var uniforms = {
      uMap: { value: null },
      uReveal: { value: 0 },
      uVelocity: { value: 0 },
      uHover: { value: 0 },
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uReady: { value: 0 },
      uGlitch: { value: 0 },
      uLift: { value: 1.04 },
      uSplit: { value: 1 }
    };
    var mat = new THREE.ShaderMaterial({
      uniforms: uniforms,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      vertexShader: photoVert,
      fragmentShader: photoFrag
    });
    var mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 8, 6), mat);
    mesh.visible = false;
    photoScene.add(mesh);
    var frame = img.closest(".shot-frame") || img;
    frame.__near = true;
    if (nearFrames) nearFrames.observe(frame);
    var plane = { img: img, mesh: mesh, uniforms: uniforms, reveal: 0, hover: 0, loaded: false, frame: frame };
    planes.push(plane);
    return plane;
  }

  function liftFor(img) {
    if (img.closest(".is-crop")) return 1.38;
    try {
      var sample = liftFor.canvas || (liftFor.canvas = document.createElement("canvas"));
      sample.width = 32;
      sample.height = 18;
      var ctx = sample.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, 32, 18);
      var data = ctx.getImageData(0, 0, 32, 18).data;
      var sum = 0;
      for (var i = 0; i < data.length; i += 4) sum += (data[i] + data[i + 1] + data[i + 2]) / 3;
      var avg = sum / (data.length / 4);
      if (avg < 42) return 2.05;
      if (avg < 72) return 1.42;
      return 1.06;
    } catch (err) {
      return 1.1;
    }
  }

  function loadPlane(plane) {
    if (plane.loaded || !plane.img.currentSrc) return;
    if (!plane.img.complete || !plane.img.naturalWidth) return;
    plane.loaded = true;
    loader.load(plane.img.currentSrc, function (tex) {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      plane.uniforms.uMap.value = tex;
      plane.uniforms.uReady.value = 1;
      plane.lift = liftFor(plane.img);
      plane.img.classList.add("is-gl");
      document.body.classList.add("webgl");
    }, undefined, function () {
      plane.loaded = false;
    });
  }

  function ensurePlanes() {
    if (planes.length) return;
    shotImgs = Array.prototype.slice.call(document.querySelectorAll(".shot img"));
    shotImgs.forEach(makePlane);
  }

  function syncPlanes(time) {
    ensurePlanes();
    var anyVisible = false;
    for (var i = 0; i < planes.length; i++) {
      var plane = planes[i];
      if (nearFrames && !plane.frame.__near) {
        plane.mesh.visible = false;
        continue;
      }
      var rect = plane.frame.getBoundingClientRect();
      var visible = rect.bottom > -40 && rect.top < viewH + 40 && rect.width > 2;
      if (!visible) {
        plane.mesh.visible = false;
        continue;
      }
      anyVisible = true;
      var moment = plane.img.closest(".moment");
      var lit = moment && moment.querySelector(".node.is-lit");
      if (rect.top < viewH + 180) loadPlane(plane);
      plane.mesh.visible = Boolean(plane.uniforms.uReady.value > 0.5 && (lit || plane.reveal > 0));
      if (!plane.mesh.visible) continue;
      if (lit && !plane.revealStart) plane.revealStart = performance.now();
      if (plane.revealStart) {
        var elapsed = (performance.now() - plane.revealStart) / 1000;
        plane.reveal = Math.min(1, elapsed / 0.62);
        plane.glitch = Math.max(0, 1 - elapsed / 0.38);
      }
      plane.uniforms.uGlitch.value = plane.glitch || 0;
      plane.uniforms.uLift.value = plane.lift || (plane.img.closest(".is-crop") ? 1.38 : 1.08);
      plane.uniforms.uReveal.value = plane.reveal;
      plane.uniforms.uVelocity.value = Math.max(-0.45, Math.min(0.45, velocity));
      plane.uniforms.uTime.value = time;
      plane.uniforms.uSplit.value = rgbSplit ? 1 : 0;
      var hover = mouse.px >= rect.left && mouse.px <= rect.right && mouse.py >= rect.top && mouse.py <= rect.bottom;
      plane.hover += ((hover ? 1 : 0) - plane.hover) * 0.12;
      plane.uniforms.uHover.value = plane.hover;
      plane.uniforms.uMouse.value.set(
        (mouse.px - rect.left) / Math.max(1, rect.width),
        1 - (mouse.py - rect.top) / Math.max(1, rect.height)
      );
      plane.mesh.scale.set(rect.width, rect.height, 1);
      plane.mesh.position.set(rect.left + rect.width / 2, -(rect.top + rect.height / 2), -2);
    }
    return anyVisible;
  }

  function syncBeam(time) {
    if (!spineEl || !cometEl) {
      beam.visible = false;
      sparks.visible = false;
      return;
    }
    var rect = spineEl.getBoundingClientRect();
    var cometRect = cometEl.getBoundingClientRect();
    var top = Math.max(0, rect.top);
    var bottom = Math.min(viewH, rect.bottom);
    var height = Math.max(1, rect.height);
    var endingLit = endingEl && endingEl.classList.contains("is-lit");
    var light = document.documentElement.dataset.theme === "light";
    beam.visible = bottom > top && document.body.classList.contains("webgl") && !endingLit && !light;
    sparks.visible = beam.visible && particlesOn;
    if (!beam.visible) return;
    beam.scale.set(1, height, 1);
    beam.position.set(rect.left, -(rect.top + height / 2), -4);
    var progress = 1 - ((cometRect.top - rect.top) / height);
    beamUniforms.uProgress.value = Math.max(0, Math.min(1, progress));
    beamUniforms.uTime.value = time;
    var flicker = Math.sin(time * 17.0) > 0.96 || Math.sin(time * 9.3) > 0.985;
    beam.material.opacity = flicker ? 0.25 : 1;

    if (!particlesOn) return;
    var headY = -(cometRect.top);
    for (var i = 0; i < sparkCount; i++) {
      sparkLife[i] -= 0.02;
      if (sparkLife[i] <= 0 && Math.random() > 0.62) {
        sparkLife[i] = 0.6 + Math.random() * 0.5;
        sparkPos[i * 3] = rect.left + (Math.random() - 0.5) * 10;
        sparkPos[i * 3 + 1] = headY + (Math.random() - 0.5) * 8;
        sparkPos[i * 3 + 2] = 1;
      } else {
        sparkPos[i * 3] += (Math.random() - 0.5) * 0.6;
        sparkPos[i * 3 + 1] += 0.8 + Math.random();
      }
    }
    sparkGeo.attributes.position.needsUpdate = true;
  }

  function syncMotes() {
    motes.visible = particlesOn;
    if (!particlesOn) return;
    for (var i = 0; i < moteCount; i++) {
      motePos[i * 3] += moteVel[i * 2];
      motePos[i * 3 + 1] -= moteVel[i * 2 + 1];
      if (motePos[i * 3 + 1] < -viewH - 6) {
        motePos[i * 3 + 1] = 6;
        motePos[i * 3] = Math.random() * viewW;
      }
      if (motePos[i * 3] < -6) motePos[i * 3] = viewW + 4;
      if (motePos[i * 3] > viewW + 6) motePos[i * 3] = -4;
    }
    moteGeo.attributes.position.needsUpdate = true;
  }

  function readAmbient() {
    if (!ambientDirty) return;
    ambientDirty = false;
    var raw = getComputedStyle(document.documentElement).getPropertyValue("--ambient").trim();
    var parts = raw.split(",").map(function (n) { return Number(n.trim()) / 255; });
    if (parts.length === 3 && parts.every(function (n) { return !isNaN(n); })) {
      bgUniforms.uColor.value.setRGB(parts[0] * 0.35 + 0.65, parts[1] * 0.2 + 0.04, parts[2] * 0.2 + 0.06);
      beamUniforms.uColor.value.setRGB(1, 0.12, 0.18);
    }
    bgUniforms.uLight.value = document.documentElement.dataset.theme === "light" ? 1 : 0;
    renderer.setClearColor(bgUniforms.uLight.value ? 0xf6f1f1 : 0x0a0506, 1);
  }

  function govern(now) {
    if (!lastTick) {
      lastTick = now;
      return;
    }
    var dt = now - lastTick;
    lastTick = now;
    if (dt <= 0 || dt > 250) return;
    fpsSamples.push(1000 / dt);
    if (fpsSamples.length < 45) return;
    var avg = fpsSamples.reduce(function (a, b) { return a + b; }, 0) / fpsSamples.length;
    fpsSamples.length = 0;
    if (avg < 50) {
      lowFpsFor += 1;
      if (lowFpsFor >= 1 && quality < 3) applyQuality(quality + 1);
    } else {
      lowFpsFor = 0;
    }
  }

  var clock = new THREE.Clock();
  function tick(now) {
    if (!running || !pageVisible || document.hidden) return;
    govern(now || performance.now());
    var time = clock.getElapsedTime();
    var y = window.scrollY;
    var delta = y - scrollY;
    velocity += (delta * 0.03 - velocity) * 0.2;
    if (Math.abs(delta) < 1.4) velocity *= 0.58;
    if (Math.abs(velocity) < 0.03) velocity = 0;
    velocity = Math.max(-1.2, Math.min(1.2, velocity));
    scrollY = y;
    bgUniforms.uTime.value = time;
    bgUniforms.uScroll.value = y * 0.0004;
    bgUniforms.uMouse.value.set(mouse.x, mouse.y);
    readAmbient();
    syncPlanes(time);
    syncBeam(time);
    syncMotes();
    fogFrame += 1;
    renderer.autoClear = true;
    if (fogDirty || fogFrame % (quality >= 1 ? 2 : 1) === 0) {
      renderer.setRenderTarget(fogTarget);
      renderer.render(bgScene, bgCamera);
      renderer.setRenderTarget(null);
      fogDirty = false;
    }
    renderer.render(copyScene, copyCamera);
    renderer.autoClear = false;
    renderer.render(photoScene, photoCamera);
  }

  function start() {
    if (started) return;
    started = true;
    if (window.gsap && window.gsap.ticker) {
      window.gsap.ticker.add(function () { tick(performance.now()); });
    } else {
      (function loop(now) {
        tick(now);
        requestAnimationFrame(loop);
      })(performance.now());
    }
  }

  window.addEventListener("pointermove", function (event) {
    mouse.px = event.clientX;
    mouse.py = event.clientY;
    mouse.x = event.clientX / viewW;
    mouse.y = 1 - event.clientY / viewH;
  }, { passive: true });

  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", function () {
    pageVisible = !document.hidden;
    if (pageVisible) clock.getDelta();
  });
  var ambientWatch = new MutationObserver(function () { ambientDirty = true; });
  ambientWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["style", "data-theme"] });

  resize();
  applyQuality(0);
  window.TimelineGL = {
    ready: true,
    tick: tick,
    start: start,
    setQuality: applyQuality,
    markAmbient: function () { ambientDirty = true; }
  };
  window.setTimeout(start, 0);
})();
