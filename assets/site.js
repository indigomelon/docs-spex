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

const sections = [...document.querySelectorAll("#onpage a")];
const headings = sections.map(link => document.getElementById(link.hash.slice(1)));

function markSection() {
  // 화면 위쪽 삼분의 일을 마지막으로 지난 소제목이 지금 읽는 곳이다. 맨 아래에서는 마지막 소제목.
  const end = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
  let current = end ? headings.length - 1 : -1;
  if (!end) headings.forEach((heading, i) => { if (heading.getBoundingClientRect().top < innerHeight / 3) current = i; });
  sections.forEach((link, i) => i === current ? link.setAttribute("aria-current", "location") : link.removeAttribute("aria-current"));
}
if (sections.length) {
  addEventListener("scroll", markSection, {passive: true});
  addEventListener("resize", markSection);
  markSection();
}

function selectSection() {
  // 두 언어의 소제목 id 는 같으므로 언어를 바꿔도 읽던 자리를 지킨다.
  for (const language of document.querySelectorAll(".language a")) language.hash = location.hash;
  const active = tree.querySelector("[aria-current=page]");
  if (active && tree.clientHeight) tree.scrollTop = Math.max(0, active.offsetTop - tree.clientHeight / 3);
}
window.addEventListener("hashchange", selectSection);
document.fonts.ready.then(selectSection);
window.addEventListener("resize", selectSection);
menu.addEventListener("click", selectSection);

// 화면 글자와 다르게 적기 쉬운 이름. 찾기 전에 화면 글자로 바꾼다.
const SPELLINGS = [[/스왓치|스워치/g, "스와치"], [/라소(?!프)/g, "라쏘"], [/머터리얼|머티리얼/g, "재질"], [/(마킹|컬러|멀티)\s+(?=메뉴|피커|뷰포트)/g, "$1"],
  [/드롭베이크/g, "드롭 베이크"], [/붓/g, "브러시"], [/펀칭/g, "펀치"], [/punching/g, "punch"], [/colour/g, "color"], [/grey/g, "gray"],
  [/[‘’]/g, "'"], [/[“”]/g, '"']];
const plain = text => SPELLINGS.reduce((out, [from, to]) => out.replace(from, to), text.toLowerCase());

function search() {
  showMenu(false);
  const query = plain(input.value).trim();
  results.replaceChildren();
  results.hidden = !query;
  if (!query) return;
  const terms = query.split(/\s+/);
  const matches = [];
  for (const [path, group, title, section, text, aliases = ""] of window.guideIndex) {
    const heading = plain([group, title, section].join(" "));
    const all = heading + " " + plain(text) + " " + plain(aliases);
    if (!terms.every(term => all.includes(term))) continue;
    // 이름이 찾는 말로 시작하는 쪽 → 그런 소제목 → 이름에 든 것 → 본문에 든 것 → 다른 언어의 이름.
    const name = plain(section || title);
    const rank = name.startsWith(query) || plain(aliases).startsWith(query) ? (section ? 1 : 0) : heading.includes(query) ? 2 : plain(text).includes(query) ? 3 : 4;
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
