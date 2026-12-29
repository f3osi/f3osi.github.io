import * as THREE from "three";
import { SVGLoader } from "./vendor/three/addons/loaders/SVGLoader.js";
import { RoomEnvironment } from "./vendor/three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "./vendor/three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "./vendor/three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "./vendor/three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "./vendor/three/addons/postprocessing/OutputPass.js";

const IDS = ["instagram", "x", "tiktok", "snapchat", "discord", "spotify"];
const BRAND = {
  instagram: "#e1306c",
  x: "#f4f6f8",
  tiktok: "#25f4ee",
  snapchat: "#fffc00",
  discord: "#5865f2",
  spotify: "#1DB954",
};

const canvas = document.getElementById("stage");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const coarse = window.matchMedia("(pointer: coarse)").matches;
const mobile = coarse || window.innerWidth < 760;
const motionScale = reduceMotion ? 0.38 : 1;

function canWebGL() {
  try {
    const probe = document.createElement("canvas");
    return Boolean(probe.getContext("webgl2") || probe.getContext("webgl"));
  } catch (err) {
    return false;
  }
}

function fallback() {
  window.Stage = {
    ready: Promise.resolve(false),
    playIntro: function () {},
    finishIntro: function () {},
    setActive: function () {},
    resize: function () {},
    setTheme: function () {},
    setPalette: function () {},
  };
}

if (!canvas || !canWebGL()) fallback();
else boot();

function pixelRatio() {
  const dpr = window.devicePixelRatio || 1;
  const cap = mobile || coarse ? 2 : 2;
  return Math.min(Math.max(dpr, 1), cap);
}

function boot() {
  const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
    premultipliedAlpha: false,
  });
  renderer.setPixelRatio(pixelRatio());
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.toneMappingExposure = 1;

  const gl = renderer.getContext();
  const dbg = gl.getExtension("WEBGL_debug_renderer_info");
  const gpuName = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || "") : "";
  const software = /swiftshader|llvmpipe|softpipe|software/i.test(gpuName);
  const lite = mobile || software;
  renderer.setPixelRatio(software ? 1 : pixelRatio());

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
  camera.position.set(0, 0.08, 15.4);

  if (!mobile) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.35;
    pmrem.dispose();
  }

  const hemi = new THREE.HemisphereLight(0xd7e7ff, 0x080910, 0.38);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, 1.05);
  key.position.set(3.2, 4.6, 7.2);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xb9dcff, 0.62);
  rim.position.set(-5.2, 1.2, -2.8);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(0xfff6ee, 0.18);
  fill.position.set(0.4, -2.6, 4.2);
  scene.add(fill);

  const useBloom = !mobile && !software;
  let composer = null;
  let bloomPass = null;
  if (useBloom) {
    const target = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      samples: 0,
    });
    composer = new EffectComposer(renderer, target);
    composer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.16, 0.28, 0.9);
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
  }

  const logos = [];
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const gyro = { x: 0, y: 0 };
  const cam = { x: 0, y: 0.08, z: 15.4, lx: 0, ly: 0 };
  let width = 1;
  let height = 1;
  let activeId = "hero";
  let introPhase = document.body.classList.contains("is-intro") ? "waiting" : "done";
  let scrollPose = 0.5;
  let sectionShot = 0;
  let running = true;
  let raf = 0;
  let gyroArmed = false;
  const clock = new THREE.Clock();
  const scratch = new THREE.Vector3();

  function resize() {
    width = Math.max(1, Math.round(window.innerWidth));
    height = Math.max(1, Math.round(window.innerHeight));
    renderer.setPixelRatio(software ? 1 : pixelRatio());
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    if (composer) {
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.setSize(width, height);
    }
  }

  function igTexture() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const g = c.getContext("2d");
    const grd = g.createRadialGradient(150, 500, 20, 180, 470, 560);
    grd.addColorStop(0, "#fdf497");
    grd.addColorStop(0.18, "#fd5949");
    grd.addColorStop(0.48, "#d6249f");
    grd.addColorStop(0.78, "#285aeb");
    grd.addColorStop(1, "#1b2f9a");
    g.fillStyle = grd;
    g.fillRect(0, 0, 512, 512);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  const instagramMap = igTexture();

  function glassMaterial(color, extras) {
    const opts = Object.assign(
      {
        color: color,
        roughness: 0.22,
        metalness: 0.06,
        envMapIntensity: 0.72,
      },
      extras || {}
    );
    if (lite) {
      delete opts.clearcoat;
      delete opts.clearcoatRoughness;
      delete opts.sheen;
      delete opts.sheenColor;
      delete opts.sheenRoughness;
      delete opts.reflectivity;
      delete opts.transmission;
      delete opts.thickness;
      return new THREE.MeshStandardMaterial(opts);
    }
    opts.clearcoat = opts.clearcoat == null ? 0.72 : opts.clearcoat;
    opts.clearcoatRoughness = opts.clearcoatRoughness == null ? 0.12 : opts.clearcoatRoughness;
    if (opts.sheen == null) {
      opts.sheen = 0.08;
      opts.sheenColor = new THREE.Color(0x9ccfff);
      opts.sheenRoughness = 0.5;
    }
    return new THREE.MeshPhysicalMaterial(opts);
  }

  function materialFor(id, fill, role) {
    if (role === "tile" && id === "instagram") {
      return glassMaterial(0xffffff, {
        map: instagramMap,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: instagramMap,
        emissiveIntensity: 0.42,
        roughness: 0.28,
        metalness: 0.02,
        clearcoat: 0.45,
        clearcoatRoughness: 0.16,
        envMapIntensity: 0.35,
      });
    }
    if (role === "rim") {
      return glassMaterial(0xd5deea, {
        roughness: 0.22,
        metalness: 0.45,
        clearcoat: 0.6,
        envMapIntensity: 1.1,
      });
    }
    const hex = fill && fill.getHexString ? "#" + fill.getHexString() : BRAND[id] || "#ffffff";
    const color = new THREE.Color(hex);
    if (role === "glyph" || role === "outline") {
      const mark =
        role === "outline"
          ? new THREE.Color(0x141414)
          : id === "snapchat" || id === "instagram" || id === "x" || id === "discord"
            ? new THREE.Color(0xffffff)
            : color.clone();
      return new THREE.MeshBasicMaterial({ color: mark, toneMapped: false });
    }
    if (id === "x") {
      return glassMaterial(0x0c0e14, {
        roughness: 0.24,
        metalness: 0.42,
        clearcoat: 0.55,
        clearcoatRoughness: 0.14,
        envMapIntensity: 0.7,
      });
    }
    if (id === "snapchat") {
      return glassMaterial(0xfff200, {
        roughness: 0.34,
        metalness: 0.0,
        clearcoat: 0.38,
        envMapIntensity: 0.18,
        emissive: new THREE.Color(0x6a6400),
        emissiveIntensity: 0.18,
      });
    }
    if (id === "tiktok") {
      return [
        new THREE.MeshBasicMaterial({ color: 0x05070a, toneMapped: false }),
        glassMaterial(0x12181c, {
          roughness: 0.2,
          metalness: 0.28,
          clearcoat: 0.7,
          clearcoatRoughness: 0.1,
          envMapIntensity: 0.45,
          sheen: 0,
        }),
      ];
    }
    if (id === "discord") {
      return glassMaterial(0x5865f2, {
        roughness: 0.26,
        metalness: 0.06,
        clearcoat: 0.5,
        envMapIntensity: 0.4,
        emissive: new THREE.Color(0x1a2270),
        emissiveIntensity: 0.22,
      });
    }
    if (id === "spotify") {
      return glassMaterial(0x1db954, {
        roughness: 0.28,
        metalness: 0.04,
        clearcoat: 0.46,
        envMapIntensity: 0.38,
        emissive: new THREE.Color(0x0d5a28),
        emissiveIntensity: 0.2,
      });
    }
    return glassMaterial(color, {
      roughness: 0.22,
      metalness: 0.08,
    });
  }

  function pathSpan(path) {
    const box = new THREE.Box2();
    const shapes = SVGLoader.createShapes(path);
    shapes.forEach(function (shape) {
      shape.getPoints(8).forEach(function (point) {
        box.expandByPoint(point);
      });
    });
    const size = box.getSize(new THREE.Vector2());
    return Math.max(size.x, size.y);
  }

  function roundedRect(cx, cy, width, height, radius, hole) {
    const x = cx - width / 2;
    const y = cy - height / 2;
    const r = Math.min(radius, width / 2, height / 2);
    const path = hole ? new THREE.Path() : new THREE.Shape();
    if (!hole) {
      path.moveTo(x + r, y);
      path.lineTo(x + width - r, y);
      path.absarc(x + width - r, y + r, r, -Math.PI / 2, 0, false);
      path.lineTo(x + width, y + height - r);
      path.absarc(x + width - r, y + height - r, r, 0, Math.PI / 2, false);
      path.lineTo(x + r, y + height);
      path.absarc(x + r, y + height - r, r, Math.PI / 2, Math.PI, false);
      path.lineTo(x, y + r);
      path.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
    } else {
      path.moveTo(x + r, y);
      path.absarc(x + r, y + r, r, -Math.PI / 2, Math.PI, true);
      path.lineTo(x, y + height - r);
      path.absarc(x + r, y + height - r, r, Math.PI, Math.PI / 2, true);
      path.lineTo(x + width - r, y + height);
      path.absarc(x + width - r, y + height - r, r, Math.PI / 2, 0, true);
      path.lineTo(x + width, y + r);
      path.absarc(x + width - r, y + r, r, 0, -Math.PI / 2, true);
      path.closePath();
    }
    return path;
  }

  function spotifyRingShape() {
    const ring = new THREE.Shape();
    ring.absarc(12, 12, 8.85, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(12, 12, 7.78, 0, Math.PI * 2, true);
    ring.holes.push(hole);
    return ring;
  }

  function instagramGlyphShapes() {
    const frame = roundedRect(12, 12, 17.76, 17.76, 4.28, false);
    frame.holes.push(roundedRect(12, 12, 14.56, 14.56, 3.12, true));

    const lens = new THREE.Shape();
    lens.absarc(12, 12, 4.56, 0, Math.PI * 2, false);
    const lensHole = new THREE.Path();
    lensHole.absarc(12, 12, 2.96, 0, Math.PI * 2, true);
    lens.holes.push(lensHole);

    const dot = new THREE.Shape();
    dot.absarc(16.71, 7.23, 1.07, 0, Math.PI * 2, false);
    return [frame, lens, dot];
  }

  async function loadLogo(id) {
    if (IDS.indexOf(id) === -1) throw new Error("logo " + id);
    const text = await fetch("icons/" + id + ".svg").then(function (res) {
      if (!res.ok) throw new Error("logo " + id);
      return res.text();
    });
    const data = new SVGLoader().parse(text);
    const built = [];
    const spotifyBars = [];
    data.paths.forEach(function (path) {
      const style = path.userData && path.userData.style;
      if (style && (style.fill === "none" || style.visibility === "hidden")) return;
      const fillName = style && style.fill;
      if (id === "instagram" && fillName && fillName.indexOf("url(") !== 0) return;
      if (id === "spotify" && fillName && fillName.toLowerCase() !== "#1db954") {
        const bars = SVGLoader.createShapes(path);
        if (bars.length) spotifyBars.push.apply(spotifyBars, bars);
        return;
      }
      const shapes = SVGLoader.createShapes(path);
      if (!shapes.length) return;
      built.push({ path: path, shapes: shapes, span: pathSpan(path) });
    });
    if (!built.length) throw new Error("empty " + id);

    const maxSpan = built.reduce(function (max, item) {
      return Math.max(max, item.span);
    }, 1);

    const group = new THREE.Group();
    let glyphLayer = 0;
    built.forEach(function (item) {
      const tile = item.span >= maxSpan - 0.01;
      const depth = tile ? (mobile ? 2.6 : 3.35) : mobile ? 1.15 : 1.55;
      const geom = new THREE.ExtrudeGeometry(item.shapes, {
        depth: depth,
        bevelEnabled: tile,
        bevelThickness: tile ? 0.48 : 0,
        bevelSize: tile ? 0.32 : 0,
        bevelOffset: 0,
        bevelSegments: lite ? 1 : 3,
        curveSegments: lite ? 16 : 28,
      });
      geom.computeVertexNormals();
      const fillName = item.path.userData && item.path.userData.style && item.path.userData.style.fill;
      const role = tile ? "tile" : "glyph";
      const mat = materialFor(id, item.path.color, role);
      const mesh = new THREE.Mesh(geom, mat);
      mesh.userData.role = role;
      mesh.userData.layer = role === "glyph" ? glyphLayer++ : 0;
      mesh.userData.depth = depth + (tile ? 0.48 : 0);
      if (fillName && fillName.indexOf("url(") === 0) mesh.userData.gradient = true;
      group.add(mesh);
    });

    if (id === "instagram") {
      const depth = mobile ? 1.15 : 1.55;
      const geom = new THREE.ExtrudeGeometry(instagramGlyphShapes(), {
        depth: depth,
        bevelEnabled: false,
        curveSegments: lite ? 24 : 40,
      });
      geom.computeVertexNormals();
      const mesh = new THREE.Mesh(geom, materialFor(id, new THREE.Color(0xffffff), "glyph"));
      mesh.userData.role = "glyph";
      mesh.userData.layer = 0;
      mesh.userData.depth = depth;
      group.add(mesh);
    }

    if (id === "spotify") {
      const depth = mobile ? 1.15 : 1.55;
      const mark = new THREE.MeshBasicMaterial({ color: 0x0b0f0c, toneMapped: false });
      const ringGeom = new THREE.ExtrudeGeometry(spotifyRingShape(), {
        depth: depth,
        bevelEnabled: false,
        curveSegments: lite ? 28 : 48,
      });
      ringGeom.computeVertexNormals();
      const ring = new THREE.Mesh(ringGeom, mark);
      ring.userData.role = "glyph";
      ring.userData.layer = 0;
      ring.userData.depth = depth;
      group.add(ring);
      if (spotifyBars.length) {
        const barGeom = new THREE.ExtrudeGeometry(spotifyBars, {
          depth: depth,
          bevelEnabled: false,
          curveSegments: lite ? 20 : 32,
        });
        barGeom.computeVertexNormals();
        const bars = new THREE.Mesh(barGeom, mark);
        bars.userData.role = "glyph";
        bars.userData.layer = 0;
        bars.userData.depth = depth;
        group.add(bars);
      }
    }

    if (id === "x") {
      const rimShape = new THREE.Shape();
      const r = 6.2;
      rimShape.moveTo(r, 0);
      rimShape.lineTo(24 - r, 0);
      rimShape.quadraticCurveTo(24, 0, 24, r);
      rimShape.lineTo(24, 24 - r);
      rimShape.quadraticCurveTo(24, 24, 24 - r, 24);
      rimShape.lineTo(r, 24);
      rimShape.quadraticCurveTo(0, 24, 0, 24 - r);
      rimShape.lineTo(0, r);
      rimShape.quadraticCurveTo(0, 0, r, 0);
      const rimGeom = new THREE.ExtrudeGeometry(rimShape, {
        depth: 0.35,
        bevelEnabled: true,
        bevelThickness: 0.12,
        bevelSize: 0.08,
        bevelSegments: 2,
        curveSegments: 8,
      });
      const rimMesh = new THREE.Mesh(rimGeom, materialFor(id, null, "rim"));
      rimMesh.position.set(-0.42, -0.42, -0.42);
      rimMesh.scale.setScalar(1.035);
      group.add(rimMesh);
    }

    const box = new THREE.Box3().setFromObject(group);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    let tileFront = 0;
    group.children.forEach(function (child) {
      child.geometry.translate(-center.x, -center.y, -center.z);
      child.geometry.computeBoundingBox();
      if (child.userData.role === "tile") {
        tileFront = Math.max(tileFront, child.geometry.boundingBox.max.z);
      }
    });
    group.children.forEach(function (child) {
      if (child.userData.role !== "glyph") return;
      child.geometry.computeBoundingBox();
      const glyphBack = child.geometry.boundingBox.min.z;
      const layer = id === "tiktok" ? child.userData.layer || 0 : 0;
      child.geometry.translate(0, 0, tileFront - glyphBack + 0.62 + layer * 0.34);
      child.renderOrder = 2 + layer;
    });

    if (id === "snapchat") {
      const glyph = group.children.find(function (child) {
        return child.userData.role === "glyph";
      });
      if (glyph) {
        const outline = new THREE.Mesh(glyph.geometry.clone(), materialFor(id, null, "outline"));
        outline.userData.role = "outline";
        outline.scale.set(1.07, 1.07, 1);
        outline.position.z = -0.28;
        outline.renderOrder = 1;
        group.add(outline);
      }
    }

    const unit = 2.35 / Math.max(size.x, size.y, 1);
    group.scale.set(unit, -unit, unit);

    const root = new THREE.Group();
    root.add(group);
    root.userData.id = id;
    root.userData.settle = 0;
    return root;
  }

  function heroSlot(index, time) {
    const count = IDS.length;
    const angle = Math.PI / 2 - (index * Math.PI * 2) / count;
    const rx = mobile ? 1.42 : 4.62;
    const ry = mobile ? 1.98 : 2.34;
    const bob = Math.sin(time * 0.7 + index * 1.3) * 0.06 * motionScale;
    const drift = Math.cos(time * 0.45 + index) * 0.04 * motionScale;
    return {
      x: Math.cos(angle) * rx + drift,
      y: Math.sin(angle) * ry + bob,
      z: Math.cos(angle * 2) * 0.55 + Math.sin(time * 0.55 + index) * 0.08,
      s: mobile ? 0.32 : 0.5,
    };
  }

  function worldPerPixel(atZ) {
    const dist = Math.max(0.1, camera.position.z - atZ);
    const visible = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * dist;
    return visible / Math.max(1, height);
  }

  function anchorWorld(id) {
    const el = document.querySelector("#" + id + " .logo-stage");
    if (!el) return { point: new THREE.Vector3(0, 0.6, 2.1), scale: 0.7 };
    const rect = el.getBoundingClientRect();
    const ndc = scratch.set(
      ((rect.left + rect.width / 2) / width) * 2 - 1,
      -(((rect.top + rect.height / 2) / height) * 2 - 1),
      0.5
    );
    ndc.unproject(camera);
    const dir = ndc.sub(camera.position).normalize();
    const targetZ = 2.15;
    const dist = (targetZ - camera.position.z) / dir.z;
    const point = camera.position.clone().add(dir.multiplyScalar(dist));
    const desired = rect.width * worldPerPixel(targetZ) * 0.98;
    return { point: point, scale: desired / 2.35 };
  }

  function applyOpacity(logo, opacity) {
    logo.traverse(function (node) {
      if (!node.material) return;
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      mats.forEach(function (mat) {
        mat.transparent = opacity < 0.985;
        mat.opacity = opacity;
        mat.depthWrite = opacity > 0.9;
      });
    });
  }

  function frame() {
    raf = 0;
    if (!running || document.hidden) return;
    const dt = Math.min(0.05, clock.getDelta());
    const time = clock.elapsedTime;
    const ease = 1 - Math.exp(-dt * 7.5);
    const camEase = 1 - Math.exp(-dt * 4.2);
    pointer.x += (pointer.tx - pointer.x) * (1 - Math.exp(-dt * 8));
    pointer.y += (pointer.ty - pointer.y) * (1 - Math.exp(-dt * 8));
    const lookX = THREE.MathUtils.clamp(pointer.x + gyro.x, -1, 1);
    const lookY = THREE.MathUtils.clamp(pointer.y + gyro.y, -1, 1);

    const heroCam = activeId === "hero" || introPhase !== "done";
    const shot = sectionShot;
    const camTarget = heroCam
      ? { x: lookX * 0.28, y: 0.08 + lookY * 0.12, z: 15.4, lx: lookX * 0.15, ly: lookY * 0.08 }
      : {
          x: (scrollPose - 0.5) * 1.15 + lookX * 0.18,
          y: 0.18 + (0.5 - scrollPose) * 0.42 + lookY * 0.08,
          z: 14.35 - Math.sin(scrollPose * Math.PI) * 1.7 - shot * 1.35,
          lx: (scrollPose - 0.5) * 0.55,
          ly: 0.16 + (0.5 - scrollPose) * 0.12,
        };

    cam.x += (camTarget.x - cam.x) * camEase;
    cam.y += (camTarget.y - cam.y) * camEase;
    cam.z += (camTarget.z - cam.z) * camEase;
    cam.lx += (camTarget.lx - cam.lx) * camEase;
    cam.ly += (camTarget.ly - cam.ly) * camEase;
    camera.position.set(cam.x, cam.y, cam.z);
    camera.lookAt(cam.lx, cam.ly, 0);
    camera.updateMatrixWorld(true);

    logos.forEach(function (logo, index) {
      const hero = heroSlot(index, time);
      let tx = hero.x;
      let ty = hero.y;
      let tz = hero.z;
      let ts = hero.s;
      let opacity = introPhase === "waiting" ? 0 : 1;
      let tiltY = 0.46 + lookX * 0.12;
      let tiltX = -0.3 - lookY * 0.07;

      if (introPhase === "waiting") {
        tz = hero.z - 1.55;
        ts = hero.s * 0.9;
        opacity = 0;
      } else if (introPhase === "settle") {
        const t = logo.userData.settle || 0;
        tz = THREE.MathUtils.lerp(hero.z - 1.55, hero.z, t);
        ts = THREE.MathUtils.lerp(hero.s * 0.9, hero.s, t);
        opacity = t;
        tiltY = 0.34 + t * 0.12 + lookX * 0.08;
        tiltX = -0.22 - (1 - t) * 0.06 - lookY * 0.05;
      } else if (activeId !== "hero" && introPhase === "done") {
        if (logo.userData.id === activeId) {
          const anchor = anchorWorld(activeId);
          const settle = Math.sin(time * 0.65) * 0.025 * motionScale;
          tx = anchor.point.x;
          ty = anchor.point.y + settle;
          tz = anchor.point.z + shot * 0.15;
          ts = anchor.scale;
          opacity = 1;
          tiltY = 0.56 + lookX * 0.1 + (scrollPose - 0.5) * 0.28;
          tiltX = -0.36 - lookY * 0.06 + (scrollPose - 0.5) * 0.1;
        } else {
          tx = hero.x * 1.2;
          ty = hero.y - 3.2;
          tz = hero.z - 4;
          ts = 0.12;
          opacity = 0;
        }
      }

      const follow = introPhase === "settle" ? 1 - Math.exp(-dt * 8) : ease;
      logo.position.x += (tx - logo.position.x) * follow;
      logo.position.y += (ty - logo.position.y) * follow;
      logo.position.z += (tz - logo.position.z) * follow;
      const nextScale = logo.scale.x + (ts - logo.scale.x) * follow;
      logo.scale.setScalar(Math.max(0.001, nextScale));
      const turn = 1 - Math.exp(-dt * 6);
      logo.rotation.y += (THREE.MathUtils.clamp(tiltY, -0.58, 0.58) - logo.rotation.y) * turn;
      logo.rotation.x += (THREE.MathUtils.clamp(tiltX, -0.4, 0.4) - logo.rotation.x) * turn;
      logo.rotation.z += (lookX * 0.03 - logo.rotation.z) * turn;
      applyOpacity(logo, opacity);
      logo.visible = opacity > 0.03;
    });

    if (bloomPass) bloomPass.strength = 0.12;

    if (composer) composer.render();
    else renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }

  function start() {
    if (raf || !running) return;
    raf = requestAnimationFrame(frame);
  }

  function bindScrollCamera() {
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    if (!gsap || !ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    IDS.forEach(function (id) {
      const page = document.getElementById(id);
      if (!page) return;
      ScrollTrigger.create({
        trigger: page,
        start: "top bottom",
        end: "bottom top",
        scrub: 0.45,
        onUpdate: function (self) {
          if (activeId === id) scrollPose = self.progress;
        },
      });
    });
  }

  function playSectionShot() {
    const gsap = window.gsap;
    sectionShot = 0;
    if (!gsap || activeId === "hero") return;
    gsap.fromTo(
      { v: 0 },
      { v: 0 },
      {
        v: 1,
        duration: 1.15,
        ease: "power3.out",
        onUpdate: function () {
          sectionShot = this.targets()[0].v;
        },
      }
    );
  }

  const ready = Promise.all(IDS.map(loadLogo))
    .then(function (loaded) {
      loaded.forEach(function (logo, index) {
        const slot = heroSlot(index, 0);
        logo.scale.setScalar(slot.s * 0.9);
        logo.position.set(slot.x, slot.y, slot.z - 1.55);
        scene.add(logo);
        logos.push(logo);
      });
      if (!document.body.classList.contains("is-intro")) introPhase = "done";
      document.body.classList.add("webgl");
      resize();
      bindScrollCamera();
      if (document.body.dataset.mood) activeId = document.body.dataset.mood;
      if (!document.body.classList.contains("is-intro") || document.body.classList.contains("is-revealing")) start();
      return true;
    })
    .catch(function (err) {
      console.error(err);
      document.body.classList.remove("webgl");
      canvas.style.display = "none";
      return false;
    });

  window.Stage = {
    ready: ready,
    playIntro: function () {
      start();
      const gsap = window.gsap;
      if (!gsap) {
        introPhase = "done";
        return;
      }
      introPhase = "settle";
      logos.forEach(function (logo, index) {
        logo.userData.settle = 0;
        gsap.to(logo.userData, {
          settle: 1,
          duration: 0.82,
          delay: index * 0.03,
          ease: "expo.out",
          overwrite: true,
        });
      });
    },
    finishIntro: function () {
      introPhase = "done";
      start();
      logos.forEach(function (logo) {
        logo.userData.settle = 1;
      });
    },
    inspect: function (id) {
      const logo = logos.find(function (item) {
        return item.userData.id === id;
      });
      if (!logo) return null;
      const rows = [];
      logo.traverse(function (node) {
        if (!node.isMesh) return;
        node.geometry.computeBoundingBox();
        const mat = Array.isArray(node.material) ? node.material[0] : node.material;
        rows.push({
          role: node.userData.role || "",
          color: mat.color && mat.color.getHexString(),
          emissive: mat.emissive && mat.emissive.getHexString(),
          opacity: mat.opacity,
          transparent: mat.transparent,
          z: node.geometry.boundingBox ? [node.geometry.boundingBox.min.z, node.geometry.boundingBox.max.z] : null,
        });
      });
      return rows;
    },
    debug: function () {
      camera.updateMatrixWorld(true);
      const anchor = activeId !== "hero" ? anchorWorld(activeId) : null;
      return {
        activeId: activeId,
        anchor: anchor && { x: anchor.point.x, y: anchor.point.y, z: anchor.point.z, scale: anchor.scale },
        camera: { x: camera.position.x, y: camera.position.y, z: camera.position.z },
        logos: logos.map(function (logo) {
        const v = logo.position.clone().project(camera);
        return {
          id: logo.userData.id,
          visible: logo.visible,
          x: (v.x * 0.5 + 0.5) * width,
          y: (-v.y * 0.5 + 0.5) * height,
          z: logo.position.z,
          s: logo.scale.x,
        };
        }),
      };
    },
    setActive: function (id) {
      const next = id || "hero";
      if (next !== activeId) {
        activeId = next;
        scrollPose = 0.5;
        playSectionShot();
      } else {
        activeId = next;
      }
    },
    resize: resize,
    setTheme: function (next) {
      const light = next === "light";
      hemi.color.set(light ? 0xffffff : 0xd7e7ff);
      hemi.groundColor.set(light ? 0xd5e0f2 : 0x080910);
      hemi.intensity = light ? 0.72 : 0.38;
      key.intensity = light ? 0.92 : 1.05;
      rim.color.set(light ? 0x8fb4ff : 0xb9dcff);
    },
    setPalette: function (palette) {
      if (!palette) {
        this.setTheme(document.documentElement.dataset.theme);
        fill.color.set(0xfff6ee);
        return;
      }
      const ice = palette.ice || palette.moodB;
      const glow = palette.moodA || palette.glow;
      if (ice) rim.color.setRGB(ice[0] / 255, ice[1] / 255, ice[2] / 255);
      if (glow) fill.color.setRGB(glow[0] / 255, glow[1] / 255, glow[2] / 255);
      if (palette.moodB) hemi.color.setRGB(palette.moodB[0] / 255, palette.moodB[1] / 255, palette.moodB[2] / 255);
    },
  };
  window.Stage.setTheme(document.documentElement.dataset.theme);

  function armGyro() {
    if (gyroArmed) return;
    gyroArmed = true;
    const DOE = window.DeviceOrientationEvent;
    if (DOE && typeof DOE.requestPermission === "function") {
      DOE.requestPermission().catch(function () {});
    }
  }

  window.addEventListener("resize", resize);
  window.addEventListener("orientationchange", function () {
    window.setTimeout(resize, 80);
    window.setTimeout(resize, 320);
  });
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", resize);
    window.visualViewport.addEventListener("scroll", resize);
  }
  function aimPointer(clientX, clientY) {
    pointer.tx = (clientX / Math.max(1, width)) * 2 - 1;
    pointer.ty = (clientY / Math.max(1, height)) * 2 - 1;
  }
  window.addEventListener(
    "pointermove",
    function (event) {
      aimPointer(event.clientX, event.clientY);
    },
    { passive: true }
  );
  window.addEventListener(
    "touchmove",
    function (event) {
      const touch = event.touches && event.touches[0];
      if (touch) aimPointer(touch.clientX, touch.clientY);
    },
    { passive: true }
  );
  window.addEventListener("pointerdown", armGyro, { once: true, passive: true });
  window.addEventListener(
    "deviceorientation",
    function (event) {
      if (event.gamma == null || event.beta == null) return;
      gyro.x = THREE.MathUtils.clamp(event.gamma / 38, -0.55, 0.55);
      gyro.y = THREE.MathUtils.clamp((event.beta - 48) / 50, -0.45, 0.45);
    },
    { passive: true }
  );
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    } else {
      running = true;
      start();
    }
  });
  canvas.addEventListener("webglcontextlost", function (event) {
    event.preventDefault();
    running = false;
    document.body.classList.remove("webgl");
  });
  resize();
}
