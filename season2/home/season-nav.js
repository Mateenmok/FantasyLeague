// Run in the head so the selected palette is in place before the first paint.
(() => {
  const key = "pokeleague.season2.theme";
  const legacyKey = "pokeleague.season2.waivers.theme";
  const root = document.documentElement;
  let toggle;

  function apply(choice) {
    const dark = choice === "dark";
    root.dataset.theme = dark ? "dark" : "light";
    if (toggle) {
      toggle.setAttribute("aria-pressed", String(dark));
      toggle.title = dark ? "Switch to light mode" : "Switch to dark mode";
    }
  }

  function restore() {
    try {
      const saved = localStorage.getItem(key);
      if (saved !== null) {
        apply(saved);
        return;
      }
      const legacy = localStorage.getItem(legacyKey);
      apply(legacy);
      if (legacy) localStorage.setItem(key, root.dataset.theme);
    } catch {
      // Storage may be disabled. Keep any selection already made on this page.
      apply(root.dataset.theme);
    }
  }

  // Pages supply their own links and actions as children of the header.
  // With data-brand, the original Blue Hour lettering precedes the toggle.
  function mountNavigation(header) {
    if (header.hasAttribute("data-brand")) {
      header.insertAdjacentHTML("beforeend", `
        <span class="season-caption" role="img" aria-label="Season 2 · Corporate Clash">
          <svg aria-hidden="true" viewBox="0 0 372 10">
            <use href="../blue-hour.svg#subtitle"/>
          </svg>
          <svg class="stacked" aria-hidden="true" viewBox="0 0 224 26">
            <use href="../blue-hour.svg#subtitle" x="118" width="372" height="10"/>
            <use href="../blue-hour.svg#subtitle" x="-148" y="16" width="372" height="10"/>
          </svg>
        </span>`);
    }
    header.insertAdjacentHTML("beforeend", `
      <button id="theme" type="button" aria-label="Dark mode" aria-pressed="false">
        <svg class="moon icon" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path d="M8 1h3v2H9v2H8v4h1v2h2v1h4v-1h2V9h2v3h-1v3h-2v2h-3v1H7v-1H4v-2H2v-3H1V7h1V5h2V3h2V2h2z"/>
        </svg>
        <svg class="sun icon" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path d="M9 0h2v3H9zM9 17h2v3H9zM0 9h3v2H0zM17 9h3v2h-3zM2 2h2v2H2zM16 2h2v2h-2zM2 16h2v2H2zM16 16h2v2h-2zM8 5h4v1h2v2h1v4h-1v2h-2v1H8v-1H6v-2H5V8h1V6h2z"/>
        </svg>
      </button>`);
    toggle = header.querySelector("#theme");
    apply(root.dataset.theme);
    toggle.addEventListener("click", () => {
      apply(root.dataset.theme === "dark" ? "light" : "dark");
      try {
        localStorage.setItem(key, root.dataset.theme);
      } catch { /* The toggle still works without storage. */ }
    });
  }

  restore();
  document.addEventListener("DOMContentLoaded", () => mountNavigation(document.querySelector(".season-header")));
  window.addEventListener("pageshow", event => {
    if (event.persisted) restore();
  });
  window.addEventListener("storage", event => {
    if (event.key === key || event.key === null) restore();
  });
})();
