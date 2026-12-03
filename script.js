const works = [
  { id: "CxyJp5Zv9dM", title: "Hands of Stone", type: "film", year: 2026, credit: "Produced by Raul Antonio Fontes" },
  { id: "GMyq2UI6MyE", title: "The Audition", type: "film", year: 2026, credit: "Directed by Raul Antonio Fontes" },
  { id: "g7PIQsL8OIc", title: "Blue", type: "film", year: null, credit: "Directed by Armando Guaracha" },
  { id: "guUfHeL03kc", title: "The Bike Thief", type: "film", year: null, credit: "Directed by Armando Guaracha" },
  { id: "fBORESqzrFU", title: "Someone take GTA 6 away from him!", type: "skit", year: null, credit: "" },
  { id: "r_o9tnjpqf4", title: "When the Toxic Couple gets chased by a killer", type: "skit", year: null, credit: "" },
  { id: "h-T37ZIPOl0", title: "The Friend You Can't Bring Around Girls", type: "skit", year: null, credit: "" },
  { id: "r0J9bb-BJRQ", title: "When The 3 Man Goes Wrong", type: "skit", year: null, credit: "" },
  { id: "GGWlD3SmBDc", title: "When Your Friend's Girlfriend Joins a Sorority at ASU", type: "skit", year: null, credit: "" },
  { id: "ZMulbTrgxqg", title: "What predators think will happen when being caught by Chris Hansen", type: "skit", year: null, credit: "" },
  { id: "e--55dyLM9A", title: "Boxing Intro", type: "extra", year: null, credit: "Boxing intro sequence" }
];
const labels = { film: "Film", skit: "Skit", extra: "Other" };
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

const $ = (s, r = document) => r.querySelector(s);
const grid = $("#grid");

// Chalk "boil": swap the noise seeds a few times a second so every chalk line redraws slightly differently, like hand-drawn animation
if (!reduceMotion) {
  const seedsA = [2, 9, 17, 4], seedsB = [5, 12, 1, 8];
  const a = document.querySelectorAll(".seed-a"), b = document.querySelectorAll(".seed-b");
  let f = 0;
  setInterval(() => {
    if (document.hidden) return;
    f = (f + 1) % seedsA.length;
    a.forEach(n => n.setAttribute("seed", seedsA[f]));
    b.forEach(n => n.setAttribute("seed", seedsB[f]));
  }, 140);
}

// Hero entrance: static, the frame stamps down, the letters slam in one at a time (each with a shake and a flash),
// then the tagline types out. Afterwards the badge glitches now and then.
(function heroIntro() {
  const hero = $(".hero"), tag = $(".b-tag"), badge = $(".badge"), flash = $(".flash");
  if (!hero || !tag) return;
  const text = tag.textContent;
  tag.textContent = "";
  [...text].forEach(ch => {
    const t = document.createElementNS("http://www.w3.org/2000/svg", "tspan");
    t.textContent = ch;
    tag.appendChild(t);
  });
  if (reduceMotion) return;
  const impact = () => {
    hero.classList.remove("shake"); void hero.offsetWidth; hero.classList.add("shake");
    flash.classList.remove("on"); void flash.offsetWidth; flash.classList.add("on");
  };
  const start = () => {
    if (hero.classList.contains("go")) return;
    hero.classList.add("go");
    // matches the animation delays in styles.css (slam lands ~70% into its .3s run)
    [.55, 1.16, 1.51, 1.86].forEach(t => setTimeout(impact, t * 1000));
    // type the tagline one character at a time (CSS can't animate tspan fill reliably in every browser)
    tag.querySelectorAll("tspan").forEach((t, i) => setTimeout(() => t.classList.add("on"), 2150 + i * 45));
    const glitch = () => {
      if (!document.hidden) { badge.classList.add("glitch"); setTimeout(() => badge.classList.remove("glitch"), 250); }
      setTimeout(glitch, 5000 + Math.random() * 5000);
    };
    setTimeout(glitch, 4500);
  };
  // wait for the display fonts so the letters don't swap mid-slam, but never longer than 1.5 s
  Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(r => setTimeout(r, 1500))]).then(start);
})();

function render(filter = "all") {
  grid.innerHTML = "";
  works.filter(w => filter === "all" || w.type === filter).forEach((w, i) => {
    const card = document.createElement("button");
    card.className = "card";
    card.style.animationDelay = i * 60 + "ms";
    card.setAttribute("aria-label", "Watch " + w.title);
    card.innerHTML =
      '<div class="thumb"><img loading="lazy" alt="" src="https://i.ytimg.com/vi/' + w.id + '/hqdefault.jpg"></div>' +
      "<h3></h3><p></p>";
    $("h3", card).textContent = w.title;
    $("p", card).textContent = [labels[w.type], w.year, w.credit].filter(Boolean).join(" \u00b7 ");
    card.addEventListener("click", () => openModal(w));
    grid.appendChild(card);
  });
}

// Modal player
const modal = $("#modal");
let lastFocus;
function openModal(w) {
  lastFocus = document.activeElement;
  $("#frame").innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + w.id + '?autoplay=1&rel=0" title="' +
    w.title.replace(/"/g, "&quot;") + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen"></iframe>';
  $("#modal-title").textContent = w.title;
  $("#modal-link").href = "https://www.youtube.com/watch?v=" + w.id;
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  $(".modal-close").focus();
}
function closeModal() {
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  $("#frame").innerHTML = "";
  document.body.style.overflow = "";
  if (lastFocus) lastFocus.focus();
}
modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });
$(".modal-close").addEventListener("click", closeModal);
document.addEventListener("keydown", e => { if (e.key === "Escape" && modal.classList.contains("open")) closeModal(); });

// Filters
document.querySelectorAll(".chip").forEach(chip => chip.addEventListener("click", () => {
  document.querySelectorAll(".chip").forEach(c => { c.classList.remove("active"); c.setAttribute("aria-selected", "false"); });
  chip.classList.add("active");
  chip.setAttribute("aria-selected", "true");
  render(chip.dataset.filter);
}));

$("#year").textContent = new Date().getFullYear();

$("#watch-audition").addEventListener("click", () => openModal(works.find(w => w.id === "GMyq2UI6MyE")));

// Nav
const menu = $("#menu"), btn = $(".menu-btn");
btn.addEventListener("click", () => {
  const open = menu.classList.toggle("open");
  btn.setAttribute("aria-expanded", open);
});
menu.addEventListener("click", e => { if (e.target.tagName === "A") { menu.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); } });

// Hand-drawn underline under each heading, drawn in when it scrolls into view
const wobble = () => (Math.random() * 6 - 3).toFixed(1);
document.querySelectorAll("h2").forEach(h => {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("class", "ul");
  svg.setAttribute("viewBox", "0 0 300 12");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("aria-hidden", "true");
  const p = document.createElementNS(ns, "path");
  p.setAttribute("pathLength", "1");
  p.setAttribute("d", "M2 " + (6 + +wobble()) + " C 70 " + (3 + +wobble()) + ", 140 " + (9 + +wobble()) + ", 205 " + (5 + +wobble()) + " S 280 " + (7 + +wobble()) + ", 298 " + (5 + +wobble()));
  svg.appendChild(p);
  h.appendChild(svg);
});

// Reveal on scroll
const io = new IntersectionObserver(entries => entries.forEach(en => {
  if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
}), { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach(el => io.observe(el));

render();
