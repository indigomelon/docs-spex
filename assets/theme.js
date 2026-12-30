"use strict";

// 첫 화면을 그리기 전에 테마와 배율을 정한다. 저장이 막혀도 조절은 가능하다.
(() => {
  const root = document.documentElement;
  const params = new URLSearchParams(location.search);
  // 이전 150%가 새 100%다. 예전 배율을 다시 곱하지 않고 테마만 이어받는다.
  const keys = {theme: "spex-guide-theme", zoom: "spex-guide-zoom-v2"};
  let carry = location.protocol === "file:";
  function read(name) {
    try {
      return localStorage.getItem(keys[name]);
    } catch {
      carry = true;
    }
  }
  function save(name, value) {
    try {
      localStorage.setItem(keys[name], value);
    } catch {
      carry = true;
    }
    if (carry || params.has(name)) {
      const url = new URL(location.href);
      url.searchParams.set(name, value);
      history.replaceState(null, "", url);
    }
  }
  function setZoom(value) {
    const n = Number(value);
    const percent = n >= 80 && n <= 200 && n % 5 === 0 ? n : 100;
    root.style.setProperty("--zoom-ratio", percent / 100);
    return percent;
  }
  root.dataset.theme = (params.get("theme") || read("theme")) === "light" ? "light" : "dark";
  let percent = setZoom(params.get("zoom") || read("zoom"));

  document.addEventListener("DOMContentLoaded", () => {
    const button = document.getElementById("theme");
    const slider = document.getElementById("zoom");
    const reset = slider.nextElementSibling;
    function render() {
      const dark = root.dataset.theme === "dark";
      button.setAttribute("aria-checked", String(dark));
      button.title = dark ? button.dataset.light : button.dataset.dark;
      slider.value = percent;
      slider.setAttribute("aria-valuetext", percent + "%");
      reset.textContent = percent + "%";
    }
    render();
    window.addEventListener("pageshow", event => {
      if (!event.persisted || carry) return;
      root.dataset.theme = read("theme") === "light" ? "light" : "dark";
      percent = setZoom(read("zoom"));
      render();
    });
    button.addEventListener("click", () => {
      const theme = root.dataset.theme === "dark" ? "light" : "dark";
      root.dataset.theme = theme;
      render();
      save("theme", theme);
    });

    function adjust(value) {
      // 긴 표를 읽다가 확대해도 보던 행이 화면 위쪽에 남아 있게 한다.
      const top = document.querySelector("header").getBoundingClientRect().bottom + 24;
      const main = document.querySelector("main").getBoundingClientRect();
      const hit = document.elementFromPoint(main.left + main.width / 2, top);
      const row = hit?.closest("tr,li,p,h2,figure,.item");
      const before = row?.getBoundingClientRect().top;
      percent = setZoom(value);
      render();
      if (row && window.scrollY) window.scrollBy(0, row.getBoundingClientRect().top - before);
    }
    slider.addEventListener("input", () => adjust(slider.value));
    slider.addEventListener("change", () => save("zoom", percent));
    reset.addEventListener("click", () => {
      adjust(100);
      save("zoom", percent);
    });

    // file: 환경에서는 장마다 저장 공간이 다를 수 있어 검색 결과를 포함한 내부 이동에만 전달한다.
    document.addEventListener("click", event => {
      if (!carry) return;
      const link = event.target.closest("a");
      if (!link || link.hasAttribute("download")) return;
      const url = new URL(link.href);
      if (url.protocol !== location.protocol || url.host !== location.host || !url.pathname.endsWith(".html")) return;
      if (url.pathname === location.pathname && url.hash) {
        url.search = location.search;
        link.href = url.href;
        return;
      }
      url.searchParams.set("theme", root.dataset.theme);
      url.searchParams.set("zoom", percent);
      link.href = url.href;
    }, true);
  });
})();
