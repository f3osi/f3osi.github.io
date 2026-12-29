(function () {
  var theme = "dark";
  try {
    if (localStorage.getItem("f3osi-theme") === "light") theme = "light";
  } catch (err) {}
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.documentElement.classList.add("is-loading");
  }
})();
