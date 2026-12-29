const bootScene = () => import("./scene.js?v=20261229e");
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootScene, { once: true });
} else {
  bootScene();
}
