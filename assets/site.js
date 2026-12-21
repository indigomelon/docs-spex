"use strict";

const menu = document.querySelector("button[aria-controls=toc]");
const toc = document.querySelector("#toc");
const input = document.querySelector(".search input");
const results = document.querySelector("#results");
const tree = toc.querySelector(".tree");

function showMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  toc.classList.toggle("open", open);
  if (open) results.hidden = true;
}

menu.addEventListener("click", () => showMenu(!toc.classList.contains("open")));
document.addEventListener("click", event => {
  if (!event.target.closest(".search") || event.target.closest("#results a")) results.hidden = true;
  if (event.target !== menu && (!toc.contains(event.target) || event.target.closest("a"))) showMenu(false);
});

function selectSection() {
  const active = tree.querySelector('[aria-current="page"]');
  if (!active) return;
  for (const language of document.querySelectorAll(".language a")) {
    language.hash = /^#s[0-9]+$/.test(location.hash) ? location.hash : "";
  }
  let current = active;
  for (const link of tree.querySelectorAll(".sections a")) {
    if (link.hash === location.hash) {
      link.setAttribute("aria-current", "location");
      current = link;
    } else link.removeAttribute("aria-current");
  }
  if (tree.clientHeight) tree.scrollTop = Math.max(0, current.offsetTop - tree.clientHeight / 3);
}
window.addEventListener("hashchange", selectSection);
document.fonts.ready.then(selectSection);
window.addEventListener("resize", selectSection);
menu.addEventListener("click", selectSection);

function search() {
  showMenu(false);
  const query = input.value.toLowerCase().trim();
  results.replaceChildren();
  results.hidden = !query;
  if (!query) return;
  const terms = query.split(/\s+/);
  const matches = [];
  for (const [path, group, title, section, text, aliases = ""] of window.guideIndex) {
    const heading = [group, title, section].join(" ").toLowerCase();
    const all = heading + " " + text.toLowerCase() + " " + aliases.toLowerCase();
    if (!terms.every(term => all.includes(term))) continue;
    const rank = heading.includes(query) ? 0 : text.toLowerCase().includes(query) ? 1 : 2;
    const link = document.createElement("a");
    link.href = results.dataset.prefix + path;
    const label = document.createElement("b");
    label.textContent = group + " / " + title + (section ? " · " + section : "");
    const start = Math.max(0, text.toLowerCase().indexOf(terms.at(-1)) - 26);
    link.append(label, (start ? "…" : "") + text.slice(start, start + 94) + (text.length > start + 94 ? "…" : ""));
    matches.push({rank, link});
  }
  matches.sort((a, b) => a.rank - b.rank);
  results.append(...matches.map(match => match.link));
  if (!matches.length) results.textContent = results.dataset.empty;
  results.scrollTop = 0;
}
input.addEventListener("input", search);
input.addEventListener("focus", search);
input.addEventListener("click", () => { if (results.hidden) search(); });
document.addEventListener("keydown", event => {
  if (event.isComposing) return;
  if (event.key === "Escape") {
    if (!results.hidden) {
      input.focus();
      results.hidden = true;
    }
    if (toc.classList.contains("open")) {
      showMenu(false);
      menu.focus();
    }
  }
  if (results.hidden || !event.target.closest(".search")) return;
  if (event.key === "Enter" && event.target === input) results.firstElementChild?.click();
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    const next = event.key === "ArrowDown"
      ? (event.target === input ? results.firstElementChild : event.target.nextElementSibling)
      : event.target.previousElementSibling;
    (next || input).focus();
  }
});
document.addEventListener("focusin", event => {
  if (!event.target.closest(".search")) results.hidden = true;
  if (event.target !== menu && !toc.contains(event.target)) showMenu(false);
});
