"use strict";

// 첫 화면을 그리기 전에 테마를 정한다. 저장이 막혀도 전환은 동작한다.
(() => {
  const key = "spex-guide-theme";
  const root = document.documentElement;
  let carry = location.protocol === "file:";
  let saved;
  try {
    saved = localStorage.getItem(key);
  } catch {
    carry = true;
  }
  const requested = new URLSearchParams(location.search).get("theme");
  root.dataset.theme = (requested || saved) === "light" ? "light" : "dark";

  document.addEventListener("DOMContentLoaded", () => {
    const button = document.getElementById("theme");
    function render() {
      const dark = root.dataset.theme === "dark";
      button.setAttribute("aria-checked", String(dark));
      button.title = dark ? button.dataset.light : button.dataset.dark;
    }
    render();
    window.addEventListener("pageshow", event => {
      if (!event.persisted || carry) return;
      try {
        root.dataset.theme = localStorage.getItem(key) === "light" ? "light" : "dark";
        render();
      } catch {
        carry = true;
      }
    });
    button.addEventListener("click", () => {
      const theme = root.dataset.theme === "dark" ? "light" : "dark";
      root.dataset.theme = theme;
      render();
      try {
        localStorage.setItem(key, theme);
      } catch {
        carry = true;
      }
      if (carry || requested) {
        const url = new URL(location.href);
        url.searchParams.set("theme", theme);
        history.replaceState(null, "", url);
      }
    });

    // file: 환경에서는 장마다 저장 공간이 다를 수 있어 검색 결과를 포함한 내부 이동에만 전달한다.
    document.addEventListener("click", event => {
      if (!carry) return;
      const link = event.target.closest("a");
      if (!link || link.hasAttribute("download")) return;
      const url = new URL(link.href);
      if (url.protocol !== location.protocol || url.host !== location.host || !url.pathname.endsWith(".html")) return;
      if (url.pathname === location.pathname && url.hash) return;
      url.searchParams.set("theme", root.dataset.theme);
      link.href = url.href;
    }, true);
  });
})();
