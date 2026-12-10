(() => {
  try {
    const t = localStorage.getItem("leyes-theme");
    if (t === "dark" || t === "light") document.documentElement.setAttribute("data-theme", t);
  } catch {}
})();
