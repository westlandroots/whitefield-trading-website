import { loadCatalog, esc, imageHTML, productUrl } from "../catalog.js?v=20261230specs3";
import { siteMap, parseTitle } from "../discovery.js?v=20261230specs3";

// Homepage (refined 28 Dec 2026; audit improvements 29 Dec 2026: Whitefield Picks merged into Discover as a tab,
// duplicate Featured brands strip removed, Explore by interest links to product lines instead of categories). Every product shown here is a real catalogue record with its own photo;
// each SKU appears in one homepage section only (the banner artwork aside), so sections do not repeat each other.

// Quick shop strip: one real catalogue photo per category.
const QUICK = [
  { slug: "mobiles", label: "Mobiles", sku: "W10722" },
  { slug: "tablets", label: "Tablets", sku: "W10464" },
  { slug: "computers", label: "Laptops", sku: "W10506" },
  { slug: "audio", label: "Audio", sku: "W10522" },
  { slug: "cameras", label: "Cameras", sku: "W10654" },
  { slug: "camera-accessories", label: "Camera Accessories", sku: "W10632" },
  { slug: "gaming", label: "Gaming", sku: "W10562" },
  { slug: "home-lifestyle", label: "Home & Lifestyle", sku: "W10665" },
  { slug: "storage-office", label: "Storage & Office", sku: "W10512" },
];
// Discover our collection (former Discover + Featured products): 26 products, filtered by the tabs.
const DISCOVER = ["W10719", "W10032", "W10515", "W10160", "W10634", "W10446", "W10218", "W10479", "W10530", "W10576", "W10616", "W10413",
  "W10230", "W10508", "W10262", "W10547", "W10020", "W10091", "W10416", "W10242", "W10208", "W10387", "W10132", "W10589", "W10381", "W10380"];
const TAB_CATS = { picks: "picks", phones: ["mobiles", "tablets"], laptops: ["computers", "storage-office"], audio: ["audio"], cameras: ["cameras", "camera-accessories"],
  gaming: ["gaming"], home: ["home-lifestyle"] };
// Explore by interest: each theme opens existing product-line pages (brand + range or model family), not the category pages
// that Shop by Category already links to. [label, page]; model names are not translated.
const TILES = [
  { tone: "t-lilac", title: "Smartphone Technology", text: "iPhone, Samsung Galaxy, HONOR and more.", skus: ["W10445", "W10447"],
    lines: [["iPhone 18 Pro", "brand-apple-iphone-iphone-18-pro.html", 1], ["iPhone Air", "brand-apple-iphone-iphone-17-air.html", 1], ["Samsung Phones", "brand-samsung-phones.html"], ["Honor Phones", "brand-honor-phones.html"]] },
  { tone: "t-sand", title: "Premium Audio", text: "Noise-cancelling headphones and portable speakers.", skus: ["W10517", "W10524"],
    lines: [["Sony WH-1000XM6", "brand-sony-headphones-wh-1000xm6.html", 1], ["JBL Flip", "brand-jbl-speakers-flip.html", 1], ["JBL Charge", "brand-jbl-speakers-charge.html", 1], ["Apple Earbuds", "brand-apple-earbuds.html"]] },
  { tone: "t-sage", title: "Photography & Content Creation", text: "Cameras, vlogging kits and microphones.", skus: ["W10180", "W10527"],
    lines: [["Fujifilm X100VI", "brand-fujifilm-cameras-x100vi.html", 1], ["Instax Mini", "brand-fujifilm-cameras-instax-mini.html", 1], ["DJI Cameras", "brand-dji-cameras.html"], ["DJI Microphones", "brand-dji-microphones.html"]] },
  { tone: "t-sky", title: "Gaming & Entertainment", text: "Consoles, controllers and games.", skus: ["W10633", "W10635"],
    lines: [["Sony Consoles", "brand-sony-consoles.html"], ["Xbox Consoles", "brand-xbox-consoles.html"], ["Sony Controllers", "brand-sony-controllers.html"], ["Sony Games & game codes", "brand-sony-games.html"]] },
  { tone: "t-mint", title: "Work & Productivity", text: "MacBooks, iPads and laptops for work and study.", skus: ["W10045", "W10022"],
    lines: [["MacBook Air", "brand-apple-mac-macbook-air.html", 1], ["MacBook Pro", "brand-apple-mac-macbook-pro.html", 1], ["iPad", "brand-apple-ipad.html", 1], ["HP Laptops", "brand-hp-laptops.html"]] },
  { tone: "t-cream", title: "Smart Living", text: "Home cleaning, kitchen, coffee and personal care appliances.", skus: ["W10243", "W10580"],
    lines: [["Dyson Home cleaning", "brand-dyson-cleaning.html"], ["Philips Kitchen & coffee", "brand-philips-kitchen.html"], ["Nespresso", "brand-nespresso.html", 1], ["Braun Personal care", "brand-braun-personal-care.html"]] },
];
// Whitefield Picks: shown inside Discover (badge + "Whitefield Picks" tab), spread through the All view.
const PICKS = ["W10048", "W10626", "W10165", "W10418", "W10650", "W10087", "W10105"];
// Brand logo files in images/brands/ (trademarks belong to their owners), shown as supplied.
const BRAND_LOGO_FILES = { Apple: "apple", Samsung: "samsung", Sony: "sony", JBL: "jbl", Honor: "honor", HP: "hp", Lenovo: "lenovo", Fujifilm: "fujifilm",
  Dyson: "dyson", Canon: "canon", Nikon: "nikon", DJI: "dji", Anker: "anker", Panasonic: "panasonic", Philips: "philips", Xbox: "xbox", Braun: "braun",
  "BLACK+DECKER": "black-and-decker", Asus: "asus", Microsoft: "microsoft", SanDisk: "sandisk", Motorola: "motorola", Karcher: "karcher", Nespresso: "nespresso" };
const BRAND_LABEL = { Honor: "HONOR", Asus: "ASUS" };
// Explore Our Brands: popular brands shown right under the banner (all have products and a brand page).
const TOP_BRANDS = ["Apple", "Samsung", "Sony", "HP", "Lenovo", "JBL", "Honor", "Canon", "Fujifilm", "DJI", "Dyson", "Nikon"];
const HERO_MS = 5000;   // banner: time between automatic slides
const NEW_COUNT = 8;    // New arrivals
const AUTO_MS = 3500;   // Discover carousel auto-move
const RESUME_MS = 6000; // carousel waits this long after the visitor scrolls it
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const arrow = `<svg class="i" aria-hidden="true"><use href="#i-arrow"/></svg>`;
const enquire = (p) => `contact.html?sku=${encodeURIComponent(p.sku)}`;

export async function init() {
  initHero();
  const { products, categories, bySku } = await loadCatalog();
  const get = (list) => list.map((s) => bySku.get(s)).filter((p) => p && p.image);

  // ----- Explore Our Brands (under the banner)
  { const byName = new Map(siteMap(products).map((b) => [b.brand, b]));
    document.getElementById("tb-grid").innerHTML = TOP_BRANDS.map((n) => byName.get(n)).filter((b) => b && BRAND_LOGO_FILES[b.brand]).map((b) =>
      `<li><a class="tb-card" href="${b.path}"><img src="images/brands/${BRAND_LOGO_FILES[b.brand]}.svg" alt="" width="160" height="64" decoding="async"><span class="sr-only" data-i18n-skip>${esc(BRAND_LABEL[b.brand] ?? b.brand)}</span></a></li>`).join("")
      + `<li class="tb-more"><a class="tb-card tb-card-more" href="brands.html"><span>All brands</span><svg class="i" aria-hidden="true"><use href="#i-arrow"/></svg></a></li>`; }

  // ----- Quick shop strip
  const catBySlug = new Map(categories.map((c) => [c.slug, c]));
  document.getElementById("qs-strip").innerHTML = QUICK.filter((q) => catBySlug.has(q.slug)).map((q) => {
    const p = bySku.get(q.sku);
    const media = p?.image ? `<img src="${esc(p.image)}" alt="" width="120" height="120" decoding="async">` : `<svg class="i" aria-hidden="true"><use href="#i-${q.slug}"/></svg>`;
    return `<li><a class="qs-tile" href="products.html?category=${q.slug}"><span class="qs-media">${media}</span><span class="qs-label">${esc(q.label)}</span></a></li>`;
  }).join("");

  // ----- Discover our collection (with Whitefield Picks spread through it: positions 2, 6, 10 …)
  const dc = document.getElementById("dc-track");
  const picks = new Set(PICKS), list = get(DISCOVER);
  get(PICKS).forEach((p, i) => list.splice(Math.min(1 + i * 4, list.length), 0, p));
  dc.innerHTML = list.map((p) => `<li class="car-item" data-cat="${esc(p.category)}"${picks.has(p.sku) ? ' data-pick="1"' : ""}><article class="dcx">
    <a class="dcx-media" href="${productUrl(p)}" tabindex="-1" aria-hidden="true">${picks.has(p.sku) ? '<span class="dc-pick">Whitefield Pick</span>' : ""}${imageHTML(p, { size: 300 })}</a>
    <span class="card-brand">${esc(p.brand)}</span><h3 class="dcx-title"><a href="${productUrl(p)}">${esc(p.name)}</a></h3>
    <div class="dcx-acts"><a class="btn btn-light btn-sm" href="${productUrl(p)}">View product</a><a class="btn btn-green btn-sm" href="${enquire(p)}">Enquire now</a></div>
  </article></li>`).join("");
  initDiscover(dc);

  // ----- Explore by interest: theme cards with product-line links
  document.getElementById("ct-grid").innerHTML = TILES.map((t) => {
    const pics = get(t.skus);
    return `<li><div class="ix-card ${t.tone}">
      <div class="ix-top"><div class="ix-copy"><h3>${esc(t.title)}</h3><p>${esc(t.text)}</p></div>
      <span class="ix-art n${pics.length}" aria-hidden="true">${pics.map((p, i) => `<img class="a${i + 1}" src="${esc(p.image)}" alt="" width="400" height="400" loading="lazy" decoding="async">`).join("")}</span></div>
      <ul class="ix-lines">${t.lines.map(([l, h, skip]) => `<li><a href="${h}"><span${skip ? " data-i18n-skip" : ""}>${esc(l)}</span>${arrow}</a></li>`).join("")}</ul>
    </div></li>`;
  }).join("");

  // ----- New arrivals (compact horizontal cards), never repeating a product shown in another section
  const used = new Set([...QUICK.map((q) => q.sku), ...DISCOVER, ...TILES.flatMap((t) => t.skus), ...PICKS]); // nothing shown twice
  const na = document.getElementById("na-track");
  na.innerHTML = newArrivals(products, used).map((p, i, a) => `<li class="car-item" aria-label="${i + 1} of ${a.length}"><article class="nax">
    <a class="nax-media" href="${productUrl(p)}" tabindex="-1" aria-hidden="true"><span class="na-badge">New</span>${imageHTML(p, { size: 200 })}</a>
    <div class="nax-body"><span class="card-brand">${esc(p.brand)}</span><h3 class="nax-title"><a href="${productUrl(p)}">${esc(p.name)}</a></h3>
      <div class="nax-acts"><a class="nax-link" href="${productUrl(p)}">View product</a><a class="nax-link nax-enq" href="${enquire(p)}">Enquire now</a></div></div>
  </article></li>`).join("");
  initTrack(na, "na-prev", "na-next");

  initReveal();
}

// ----- New arrivals: newest SKUs first, one per model family (colours, storage sizes and Pro / Pro Max of one phone count once),
// photographed products only, skipping products already shown elsewhere on the page.
function newArrivals(products, used) {
  const num = (p) => parseInt(p.sku.slice(1), 10) || 0;
  const family = (p) => {
    const a = parseTitle(p); let k = p.name.toLowerCase();
    [a.colour, a.storage].filter(Boolean).forEach((v) => { k = k.replace(String(v).toLowerCase(), ""); });
    k = k.replace(/\b(black|white|blue|green|grey|gray|pink|red|squad|teal|silver|gold|purple|orange|beige|camo|navy|burgundy|glacier)\b/g, "").replace(/\b(max|\d+\s?(gb|tb))\b/g, "");
    return `${p.brand}|${k.replace(/\(.*?\)/g, "").replace(/\s+/g, " ").trim()}`;
  };
  const seen = new Set(products.filter((p) => used.has(p.sku)).map(family)), list = []; // families already shown elsewhere count as seen
  for (const p of [...products].sort((a, b) => num(b) - num(a))) {
    if (!p.image || used.has(p.sku)) continue;
    const k = family(p); if (seen.has(k)) continue;
    seen.add(k); list.push(p); if (list.length >= NEW_COUNT) break;
  }
  return list;
}

// ----- A scrollable row with Previous / Next buttons (native swipe on touch screens).
function initTrack(track, prevId, nextId) {
  const prev = document.getElementById(prevId), next = document.getElementById(nextId);
  const step = () => (track.querySelector(".car-item")?.getBoundingClientRect().width ?? 240) + parseFloat(getComputedStyle(track).columnGap || 16);
  const rtl = () => getComputedStyle(track).direction === "rtl";
  const pos = () => Math.abs(track.scrollLeft);
  const update = () => { prev.disabled = pos() <= 4; next.disabled = pos() + track.clientWidth >= track.scrollWidth - 4; };
  const go = (d) => track.scrollBy({ left: d * step() * (rtl() ? -1 : 1), behavior: reduced() ? "auto" : "smooth" });
  prev.addEventListener("click", () => go(-1));
  next.addEventListener("click", () => go(1));
  track.addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  document.addEventListener("wf:lang", () => { track.scrollTo({ left: 0 }); update(); });
  update();
  return { go, update };
}

// ----- Hero banner: five slides, cross-fading every 5 seconds and looping. Previous / Next arrows, one dot per slide,
// swipe on touch screens, Left / Right keys while the banner has focus. Automatic movement waits while the pointer is over
// the banner, while it has keyboard focus, while a finger is on it or the tab is hidden, and restarts its 5 seconds after
// every change (so it keeps going after the visitor uses the arrows). Reduced motion: no automatic movement; arrows still work.
function initHero() {
  const root = document.querySelector(".hb"); if (!root) return;
  const slides = [...root.querySelectorAll(".hb-slide")];
  const dots = document.getElementById("hb-dots");
  dots.innerHTML = slides.map((s, k) => `<button type="button" class="hb-dot-btn" aria-label="Show banner ${k + 1} of ${slides.length}"><span class="hb-bar"></span></button>`).join("");
  const dotBtns = [...dots.children];
  let i = 0, hover = false, focus = false, touch = false, timer = 0;
  const auto = !reduced();
  const preload = (k) => slides[(k + slides.length) % slides.length].querySelectorAll("img").forEach((img) => { img.loading = "eager"; img.decode?.().catch(() => {}); });
  const held = () => hover || focus || touch || document.hidden;
  const schedule = () => {
    clearTimeout(timer);
    root.classList.toggle("is-held", held() || !auto);
    if (auto && !held()) timer = setTimeout(() => show(i + 1), HERO_MS);
  };
  const show = (n) => {
    i = (n + slides.length) % slides.length;
    slides.forEach((s, k) => { const on = k === i; s.classList.toggle("is-active", on); s.inert = !on; s.setAttribute("aria-hidden", String(!on)); });
    dotBtns.forEach((d, k) => { if (k === i) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current"); });
    const bar = dotBtns[i].querySelector(".hb-bar"); bar.style.animation = "none"; void bar.offsetWidth; bar.style.animation = ""; // restart the progress bar
    preload(i + 1); preload(i - 1);
    schedule();
  };
  root.querySelector(".hb-prev").addEventListener("click", () => show(i - 1));
  root.querySelector(".hb-next").addEventListener("click", () => show(i + 1));
  dotBtns.forEach((d, k) => d.addEventListener("click", () => show(k)));
  root.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { hover = true; schedule(); } });
  root.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { hover = false; schedule(); } });
  root.addEventListener("focusin", () => { focus = true; schedule(); });
  root.addEventListener("focusout", (e) => { if (!root.contains(e.relatedTarget)) { focus = false; schedule(); } });
  document.addEventListener("visibilitychange", schedule);
  root.addEventListener("keydown", (e) => {
    const rtl = document.documentElement.dir === "rtl";
    if (e.key === "ArrowRight") { e.preventDefault(); show(i + (rtl ? -1 : 1)); }
    if (e.key === "ArrowLeft") { e.preventDefault(); show(i + (rtl ? 1 : -1)); }
  });
  // swipe: a mostly horizontal move of 40px or more changes the slide
  let x0 = 0, y0 = 0;
  root.addEventListener("touchstart", (e) => { touch = true; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; schedule(); }, { passive: true });
  root.addEventListener("touchend", (e) => {
    touch = false;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      const rtl = document.documentElement.dir === "rtl";
      show(i + ((dx < 0) !== rtl ? 1 : -1));
    } else schedule();
  }, { passive: true });
  root.addEventListener("touchcancel", () => { touch = false; schedule(); }, { passive: true });
  show(0);
}

// ----- Discover carousel: category tabs, native scrolling (swipe on touch), arrows, gentle auto-advance with a Pause button.
function initDiscover(track) {
  const items = [...track.children];
  const tabs = [...document.querySelectorAll(".dc-tab")];
  const pause = document.getElementById("dc-pause");
  const { go, update } = initTrack(track, "dc-prev", "dc-next");
  const label = () => { const shown = items.filter((li) => !li.hidden); shown.forEach((li, k) => li.setAttribute("aria-label", `${k + 1} / ${shown.length}`)); };
  tabs.forEach((b) => b.addEventListener("click", () => {
    const cats = TAB_CATS[b.dataset.filter];
    items.forEach((li) => { li.hidden = cats === "picks" ? !li.dataset.pick : !!cats && !cats.includes(li.dataset.cat); });
    tabs.forEach((t) => t.setAttribute("aria-pressed", String(t === b)));
    track.scrollTo({ left: 0 }); label(); update(); rest();
  }));
  label();
  const atEnd = () => Math.abs(track.scrollLeft) + track.clientWidth >= track.scrollWidth - 4;
  let stopped = reduced(), hold = false, quietUntil = 0;
  const rest = () => { quietUntil = Date.now() + RESUME_MS; };
  const setPaused = (v) => {
    stopped = v; pause.setAttribute("aria-pressed", String(v)); pause.setAttribute("aria-label", v ? "Resume automatic scrolling" : "Pause automatic scrolling");
    pause.classList.toggle("is-paused", v);
    pause.querySelector("path").setAttribute("d", v ? "M8 5l11 7-11 7z" : "M8 5v14M16 5v14");
  };
  setPaused(stopped);
  ["dc-prev", "dc-next"].forEach((id) => document.getElementById(id).addEventListener("click", rest));
  pause.addEventListener("click", () => setPaused(!stopped));
  track.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") hold = true; });
  track.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") hold = false; });
  track.addEventListener("focusin", () => { hold = true; });
  track.addEventListener("focusout", () => { hold = false; });
  track.addEventListener("touchstart", () => { hold = true; }, { passive: true });
  ["touchend", "touchcancel"].forEach((e) => track.addEventListener(e, () => { hold = false; rest(); }, { passive: true }));
  setInterval(() => {
    if (stopped || hold || document.hidden || Date.now() < quietUntil) return;
    if (track.scrollWidth <= track.clientWidth + 4) return;
    const r = track.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    atEnd() ? track.scrollTo({ left: 0, behavior: "smooth" }) : go(1);
  }, AUTO_MS);
}

// Brand cards (brand pages and brands.html import this): brand name and an arrow.
export function brandCardHTML(b, current) {
  return `<li><a class="bcard" href="${b.path}"${current ? ' aria-current="page"' : ""}><span class="bcard-name">${esc(b.brand).replace("&amp;", "&amp;<wbr>")}</span><svg class="i bcard-arrow" aria-hidden="true"><use href="#i-arrow"/></svg></a></li>`;
}

// ----- Gentle entrance animation as sections scroll into view (never with reduced motion; everything shows without observers).
function initReveal() {
  if (reduced() || !("IntersectionObserver" in window)) return;
  const items = document.querySelectorAll("main > section:not(.hb):not(.qs) .section-head, .ct-grid > li, .carousel, .wh-points > li, .wh-how, .enq-head, .enq-card, .enq-speak");
  const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { threshold: 0 });
  items.forEach((el) => {
    if (el.getBoundingClientRect().top < innerHeight) { el.classList.add("is-in"); return; }
    const sibs = el.parentElement ? [...el.parentElement.children] : [];
    el.style.setProperty("--d", `${Math.min(sibs.indexOf(el), 5) * 60}ms`);
    el.classList.add("rv"); io.observe(el);
  });
  document.documentElement.classList.add("reveal-on");
}
