const bootScene = () => import("./scene.js");
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootScene, { once: true });
} else {
  bootScene();
}
