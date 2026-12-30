/* External theme initializer (loaded in <head>) to avoid FOUC with strict CSP */
(function () {
  try {
    var saved = localStorage.getItem("foksh_theme");
    var theme = saved === "light" || saved === "dark" ? saved : "dark";
    document.documentElement.setAttribute("data-theme", theme);
  } catch (e) {
    document.documentElement.setAttribute("data-theme", "dark");
  }
})();
