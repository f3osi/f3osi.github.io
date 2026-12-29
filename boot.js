const bootScene = () => import("./scene.js?v=20261229k");
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootScene, { once: true });
} else {
  bootScene();
}
