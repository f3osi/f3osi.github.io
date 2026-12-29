import * as THREE from "../vendor/three/three.module.js";

(function () {
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var desktop = window.matchMedia("(min-width: 900px)").matches;
  if (!desktop || reduceMotion) return;

  var canvas = document.getElementById("gl");
  if (!canvas) return;

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: false, powerPreference: "high-performance" });
  } catch (err) {
    return;
  }
  if (!renderer.getContext()) return;

  var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  var bgScene = new THREE.Scene();
  var bgCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  var photoScene = new THREE.Scene();
  var photoCamera = new THREE.OrthographicCamera(0, 1, 0, -1, -160, 160);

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
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: [
      "precision highp float;",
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
      "  for(int i = 0; i < 5; i++){ v += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; }",
      "  return v;",
      "}",
      "void main(){",
      "  vec2 uv = vUv;",
      "  vec2 m = (uMouse - 0.5) * 0.18;",
      "  float t = uTime * 0.045;",
      "  float n = fbm(uv * 2.4 + vec2(t, -t * 0.6) + m + uScroll * 0.15);",
      "  float n2 = fbm(uv * 3.6 - vec2(t * 0.7, t) - m);",
      "  float band = smoothstep(0.22, 0.88, n) * smoothstep(0.12, 0.92, n2);",
      "  float haze = fbm(uv * 1.4 + vec2(0.0, t * 0.4));",
      "  vec3 base = mix(vec3(0.028, 0.012, 0.016), vec3(0.965, 0.945, 0.945), uLight);",
      "  vec3 aurora = mix(uColor, uColor2, n2);",
      "  vec3 col = mix(base, aurora, band * mix(0.28, 0.16, uLight));",
      "  col += aurora * haze * mix(0.10, 0.05, uLight);",
      "  float fogBand = fbm(vec2(uv.x * 1.6 + t * 0.8, uv.y * 2.6 - t * 0.35));",
      "  float fogBand2 = fbm(vec2(uv.x * 2.8 - t * 0.4, uv.y * 1.4 + t * 0.2));",
      "  col += vec3(0.62, 0.05, 0.07) * smoothstep(0.42, 0.9, fogBand) * mix(0.24, 0.05, uLight);",
      "  col += vec3(0.28, 0.02, 0.04) * smoothstep(0.5, 0.92, fogBand2) * mix(0.16, 0.04, uLight);",
      "  float hazeBands = 0.5 + 0.5 * sin(uv.y * 22.0 + t * 1.6 + fogBand * 4.0);",
      "  col += vec3(0.42, 0.03, 0.05) * hazeBands * smoothstep(0.18, 0.78, fogBand) * mix(0.07, 0.02, uLight);",
      "  float horizon = smoothstep(0.16, 0.0, abs(uv.y - 0.36 - sin(uv.x * 2.4 + t) * 0.04));",
      "  col += vec3(0.55, 0.04, 0.06) * horizon * mix(0.18, 0.04, uLight);",
      "  float vig = smoothstep(1.2, 0.22, length(uv - 0.5));",
      "  col *= mix(0.34, 1.0, vig);",
      "  float grain = hash(uv * vec2(1440.0, 900.0) + uTime * 14.0);",
      "  col += (grain - 0.5) * mix(0.055, 0.02, uLight);",
      "  gl_FragColor = vec4(col, 1.0);",
      "}"
    ].join("\n")
  });
  bgScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat));

  var beamUniforms = {
    uTime: { value: 0 },
    uProgress: { value: 0 },
    uColor: { value: new THREE.Color("#ff1e2d") }
  };
  var beamMat = new THREE.ShaderMaterial({
    uniforms: beamUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: [
      "precision highp float;",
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

  var sparkCount = 80;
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

  var photoVert = [
    "varying vec2 vUv;",
    "uniform float uVelocity;",
    "uniform float uTime;",
    "void main(){",
    "  vUv = uv;",
    "  vec3 pos = position;",
    "  float wave = clamp(uVelocity, -0.45, 0.45);",
    "  float bend = sin(uv.y * 3.14159) * wave * 7.0;",
    "  pos.z += bend;",
    "  pos.x += sin(uv.y * 9.0 + uTime * 2.0) * wave * 0.008;",
    "  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);",
    "}"
  ].join("\n");

  var photoFrag = [
    "precision highp float;",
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
    "  float n = noise(uv * 4.0 + uTime * 0.15);",
    "  float liquid = (1.0 - uReveal);",
    "  uv += vec2(n - 0.5, noise(uv * 5.0 + 8.0) - 0.5) * liquid * 0.12;",
    "  float dist = distance(vUv, uMouse);",
    "  float ripple = sin(dist * 46.0 - uTime * 7.0) * exp(-dist * 7.0) * uHover;",
    "  uv += normalize(vUv - uMouse + vec2(0.0001)) * ripple * 0.025;",
    "  uv = uMouse + (uv - uMouse) * (1.0 - uHover * 0.16 * exp(-dist * 5.0));",
    "  float slice = step(0.82, hash(vec2(floor(vUv.y * 28.0), floor(uTime * 18.0)))) * uGlitch;",
    "  uv.x += (hash(vec2(floor(vUv.y * 40.0), uTime)) - 0.5) * slice * 0.08;",
      "  float split = clamp(smoothstep(0.42, 0.95, abs(uVelocity)) * 0.008 + uGlitch * 0.016, 0.0, 0.018);",
      "  vec4 tex;",
      "  if (split < 0.0015 && uGlitch < 0.02 && liquid < 0.02) {",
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
    "  float field = n * 0.55 + (1.0 - vUv.y) * 0.45;",
    "  float mask = smoothstep(field - 0.16, field + 0.02, uReveal * 1.18);",
    "  if (mask < 0.01) discard;",
    "  gl_FragColor = vec4(tex.rgb, mask);",
    "}"
  ].join("\n");

  var loader = new THREE.TextureLoader();
  var planes = [];
  var mouse = { x: 0.5, y: 0.5, px: 0, py: 0 };
  var scrollY = window.scrollY;
  var velocity = 0;
  var running = true;
  var ready = false;

  function resize() {
    var w = window.innerWidth;
    var h = window.innerHeight;
    renderer.setSize(w, h, false);
    photoCamera.left = 0;
    photoCamera.right = w;
    photoCamera.top = 0;
    photoCamera.bottom = -h;
    photoCamera.updateProjectionMatrix();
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
      uLift: { value: 1.04 }
    };
    var mat = new THREE.ShaderMaterial({
      uniforms: uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: photoVert,
      fragmentShader: photoFrag
    });
    var mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 28, 18), mat);
    mesh.visible = false;
    photoScene.add(mesh);
    var plane = { img: img, mesh: mesh, uniforms: uniforms, reveal: 0, hover: 0, loaded: false };
    planes.push(plane);
    return plane;
  }

  function liftFor(img) {
    if (img.closest(".is-crop")) return 1.38;
    try {
      var sample = document.createElement("canvas");
      sample.width = 32;
      sample.height = 18;
      var ctx = sample.getContext("2d");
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
    plane.loaded = true;
    loader.load(plane.img.currentSrc, function (tex) {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      plane.uniforms.uMap.value = tex;
      plane.uniforms.uReady.value = 1;
      plane.lift = liftFor(plane.img);
      plane.img.classList.add("is-gl");
      document.body.classList.add("webgl");
    });
  }

  function syncPlanes(time) {
    var shots = document.querySelectorAll(".shot img");
    if (shots.length && planes.length !== shots.length) {
      planes.forEach(function (plane) {
        photoScene.remove(plane.mesh);
        plane.mesh.geometry.dispose();
        plane.mesh.material.dispose();
      });
      planes = [];
      shots.forEach(makePlane);
    }
    planes.forEach(function (plane) {
      var frame = plane.img.closest(".shot-frame") || plane.img;
      var rect = frame.getBoundingClientRect();
      var visible = rect.bottom > -80 && rect.top < window.innerHeight + 80 && rect.width > 2;
      var lit = plane.img.closest(".moment") && plane.img.closest(".moment").querySelector(".node.is-lit");
      plane.mesh.visible = Boolean(visible && plane.uniforms.uReady.value > 0.5 && (lit || plane.reveal > 0));
      if (!visible) return;
      if (rect.top < window.innerHeight + 240) loadPlane(plane);
      if (lit && !plane.revealStart) plane.revealStart = performance.now();
      if (plane.revealStart) {
        var elapsed = (performance.now() - plane.revealStart) / 1000;
        plane.reveal = Math.min(1, elapsed / 0.62);
        plane.glitch = Math.max(0, 1 - elapsed / 0.38);
      }
      plane.uniforms.uGlitch.value = plane.glitch || 0;
      plane.uniforms.uLift.value = plane.lift || (plane.img.closest(".is-crop") ? 1.38 : 1.08);
      plane.uniforms.uReveal.value = plane.reveal;
      plane.uniforms.uVelocity.value = Math.max(-0.65, Math.min(0.65, velocity));
      plane.uniforms.uTime.value = time;
      var hover = mouse.px >= rect.left && mouse.px <= rect.right && mouse.py >= rect.top && mouse.py <= rect.bottom;
      plane.hover += ((hover ? 1 : 0) - plane.hover) * 0.12;
      plane.uniforms.uHover.value = plane.hover;
      plane.uniforms.uMouse.value.set(
        (mouse.px - rect.left) / Math.max(1, rect.width),
        1 - (mouse.py - rect.top) / Math.max(1, rect.height)
      );
      plane.mesh.scale.set(rect.width, rect.height, 1);
      plane.mesh.position.set(rect.left + rect.width / 2, -(rect.top + rect.height / 2), -2);
    });
  }

  function syncBeam(time) {
    var spine = document.getElementById("spine");
    var comet = document.getElementById("comet");
    if (!spine || !comet) {
      beam.visible = false;
      return;
    }
    var rect = spine.getBoundingClientRect();
    var cometRect = comet.getBoundingClientRect();
    var top = Math.max(0, rect.top);
    var bottom = Math.min(window.innerHeight, rect.bottom);
    var height = Math.max(1, rect.height);
    var endingLit = document.getElementById("ending") && document.getElementById("ending").classList.contains("is-lit");
    var light = document.documentElement.dataset.theme === "light";
    beam.visible = bottom > top && document.body.classList.contains("webgl") && !endingLit && !light;
    sparks.visible = beam.visible;
    beam.scale.set(1, height, 1);
    beam.position.set(rect.left, -(rect.top + height / 2), -4);
    var progress = 1 - ((cometRect.top - rect.top) / height);
    beamUniforms.uProgress.value = Math.max(0, Math.min(1, progress));
    beamUniforms.uTime.value = time;
    var flicker = Math.sin(time * 17.0) > 0.96 || Math.sin(time * 9.3) > 0.985;
    beam.material.opacity = flicker ? 0.25 : 1;
    beam.material.transparent = true;

    var headY = -(cometRect.top);
    for (var i = 0; i < sparkCount; i++) {
      sparkLife[i] -= 0.02;
      if (sparkLife[i] <= 0 && Math.random() > 0.55) {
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

  function readAmbient() {
    var raw = getComputedStyle(document.documentElement).getPropertyValue("--ambient").trim();
    var parts = raw.split(",").map(function (n) { return Number(n.trim()) / 255; });
    if (parts.length === 3 && parts.every(function (n) { return !isNaN(n); })) {
      bgUniforms.uColor.value.setRGB(parts[0] * 0.35 + 0.65, parts[1] * 0.2 + 0.04, parts[2] * 0.2 + 0.06);
      beamUniforms.uColor.value.setRGB(1, 0.12, 0.18);
    }
    bgUniforms.uLight.value = document.documentElement.dataset.theme === "light" ? 1 : 0;
  }

  var clock = new THREE.Clock();
  function frame() {
    if (!running) return;
    requestAnimationFrame(frame);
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
    renderer.autoClear = true;
    renderer.render(bgScene, bgCamera);
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(photoScene, photoCamera);
  }

  window.addEventListener("pointermove", function (event) {
    mouse.px = event.clientX;
    mouse.py = event.clientY;
    mouse.x = event.clientX / window.innerWidth;
    mouse.y = 1 - event.clientY / window.innerHeight;
  }, { passive: true });

  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      running = false;
    } else if (!running) {
      running = true;
      clock.getDelta();
      frame();
    }
  });

  resize();
  ready = true;
  frame();
  window.TimelineGL = { ready: true };
})();
