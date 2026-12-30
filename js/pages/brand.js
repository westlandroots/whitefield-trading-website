// Brand landing pages, range pages and series pages. The static page carries data-brand / data-range / data-series on <html>.
// brands.html (data-brand="all") is the brand directory: featured brands, search, A to Z and logo cards.
import { loadCatalog, esc, imageHTML, productUrl, whatsappLink, matchesQuery, tierRank } from "../catalog.js?v=20261230specs3";
import { CONFIG } from "../config.js?v=20261230specs3";
import { siteMap, FACETS, facetValues, keySpecs, swatch, parseTitle } from "../discovery.js?v=20261230specs3";
import { BRAND_AR } from "../i18n-ar.js?v=20261230specs3";

const MAIN = ["Apple", "Sony", "JBL", "Fujifilm", "HP", "DJI", "Anker", "SanDisk", "Samsung", "Canon", "Nikon"];
// A real catalogue photo for a range tile where the first product with a photo is not the best picture (brand|range: SKU).
const RANGE_PHOTOS = { "apple|mac": "W10044", "apple|iphone": "W10208", "sony|headphones": "W10419", "sony|consoles": "W10413", "jbl|speakers": "W10218", "jbl|headphones": "W10230" };
// Logo files in images/brands/ (trademarks belong to their owners), shown as supplied. Brands without a file show their name as text.
const BRAND_LOGO_FILES = { Apple: "apple", Samsung: "samsung", Sony: "sony", JBL: "jbl", Honor: "honor", HP: "hp", Lenovo: "lenovo", Fujifilm: "fujifilm",
  Dyson: "dyson", Canon: "canon", Nikon: "nikon", DJI: "dji", Anker: "anker", Panasonic: "panasonic", Philips: "philips", Xbox: "xbox", Braun: "braun",
  "BLACK+DECKER": "black-and-decker", Asus: "asus", Microsoft: "microsoft", SanDisk: "sandisk", Motorola: "motorola", Karcher: "karcher", Nespresso: "nespresso" };
const BRAND_LABEL = { Honor: "HONOR", Asus: "ASUS" };
const FEATURED_COUNT = 6; // brands with the widest range in the catalogue (by product count, not by popularity)
const BRIEF_ICON = `<svg class="i" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/></svg>`;
const icon = (n) => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const label = (b) => BRAND_LABEL[b] ?? b;
const logoFile = (b) => (BRAND_LOGO_FILES[b] ? `images/brands/${BRAND_LOGO_FILES[b]}.svg` : null);
const plural = (n, w) => `${n} ${n === 1 ? w : w.endsWith("y") ? `${w.slice(0, -1)}ies` : `${w}s`}`;
const waText = (t) => `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(t)}`;
const BIZ_HREF = "contact.html?type=business#enquiry-form";
// "Mac · iPad": each name in its own element so it can be translated on its own
const dotList = (a) => a.map((x) => `<span>${esc(x)}</span>`).join('<span aria-hidden="true"> · </span>');
let BRAND = "";

export async function init() {
  const { products, categories } = await loadCatalog();
  const map = siteMap(products);
  const ds = document.documentElement.dataset;
  if (ds.brand === "all") return allBrands(map, products, categories);
  const b = map.find((x) => x.slug === ds.brand);
  const root = document.getElementById("brand-root");
  if (!b) { root.innerHTML = `<div class="container section"><h1>Brand not found</h1><p><a href="brands.html">See all brands</a></p></div>`; return; }
  BRAND = b.slug;
  const r = ds.range ? b.ranges.find((x) => x.slug === ds.range) : null;
  const s = r && ds.series ? r.series.find((x) => x.slug === ds.series) : null;

  // breadcrumb: Home / Brands / Apple / Mac / MacBook Air
  const crumbs = [["index.html", "Home"], ["brands.html", "Brands"], [b.path, b.brand]];
  if (r) crumbs.push([r.path ?? b.path, r.label]);
  if (s) crumbs.push([s.path, s.name]);
  const crumbHTML = crumbs.map(([href, text], i) => (i === crumbs.length - 1 ? `<span aria-current="page">${esc(text)}</span>` : `<a href="${href}">${esc(text)}</a>`)).join('<span aria-hidden="true">/</span>');

  const title = s ? s.name : r ? `${b.brand} ${r.label}` : `${b.brand} Products`;
  const intro = s ? `${s.name} models from ${b.brand} available through Whitefield Trading. Choose a model to see its details, or request a quote.`
    : r ? `${b.brand} ${r.label} available through Whitefield Trading in Dubai. Filter by the details listed in our catalogue, then request a quote.`
    : `Browse ${b.brand} products ${b.ranges.length > 1 ? "across" : "in"} ${listJoin(b.ranges.map((x) => x.label))}. Prices and availability on request.`;
  document.title = `${s ? `${b.brand} ${s.name}` : r ? `${b.brand} ${r.label}` : b.brand} | Whitefield Trading Co. L.L.C., Dubai`;

  const scope = s ? s.products : r ? r.products : b.products;
  const showRanges = !r && b.ranges.length > 1;
  const lineup = (r ? r.series : b.ranges.flatMap((x) => x.series.map((y) => ({ ...y, range: x })))).filter(() => !s);
  const showLineup = lineup.length > 1;
  const scopeName = s ? `${b.brand} ${s.name}` : r ? `${b.brand} ${r.label}` : `${b.brand} products`;
  const waBrand = waText(`Hello Whitefield Trading, I'd like to enquire about ${scopeName}. Please share prices and availability.`);
  const logo = logoFile(b.brand);
  const others = MAIN.map((n) => map.find((x) => x.brand === n)).filter((x) => x && x !== b).slice(0, 7);

  root.innerHTML = `
  <section class="page-hero brand-hero bdx-hero bdx-hero-brand">
    <div class="container bdx-bh">
      <div class="bdx-bh-logo${logo ? "" : " is-text"}">${logo ? `<img src="${logo}" alt="${esc(label(b.brand))}" width="200" height="80" decoding="async">` : `<span class="bdx-wordmark" data-i18n-skip>${esc(label(b.brand))}</span>`}</div>
      <div class="bdx-bh-text">
        <nav class="crumbs" aria-label="Breadcrumb">${crumbHTML}</nav>
        <h1>${esc(title)}</h1>
        <p class="page-lead">${esc(intro)}</p>
        <ul class="bdx-stats"><li>Price on request</li></ul>
      </div>
      <div class="bdx-bh-acts">
        <a class="btn btn-gold" href="${waBrand}" target="_blank" rel="noopener">${icon("whatsapp")}<span>Enquire on WhatsApp</span></a>
        <a class="btn bdx-btn-ghost" href="${BIZ_HREF}">${BRIEF_ICON}<span>Business / Bulk Enquiry</span></a>
      </div>
    </div>
  </section>
  ${showRanges ? `<section class="section brand-sec brand-cats bdx-sec"><div class="container">
    <div class="section-head"><div><p class="eyebrow dark">Explore categories</p><h2>Shop ${esc(b.brand)} by category</h2></div></div>
    <ul class="range-grid range-grid-lg bdx-ranges">${b.ranges.map((x) => rangeTile(x)).join("")}</ul></div></section>` : ""}
  ${showLineup ? `<section class="section brand-sec section-tint bdx-sec"><div class="container">
    <div class="section-head"><div><p class="eyebrow dark">Explore the lineup</p><h2>${r ? `${esc(r.label)} lineup` : `The ${esc(b.brand)} lineup`}</h2></div></div>
    <ul class="lineup-grid">${lineup.map(seriesTile).join("")}</ul></div></section>` : ""}
  <section class="section brand-sec bdx-sec" id="products"><div class="container" id="listing"></div></section>
  ${bizBand(scopeName, waBrand)}
  <section class="other-brands bdx-others"><div class="container"><div class="section-head"><div><p class="eyebrow dark">More brands</p><h2>Browse other brands</h2></div><a class="link-arrow" href="brands.html">View all brands ${icon("arrow")}</a></div>
    <ul class="bdx-grid bdx-grid-compact">${others.map((x) => brandCard(x)).join("")}<li><a class="bdx-card bdx-card-all" href="brands.html"><span class="bdx-all-text">All brands</span><span class="bdx-go">${icon("arrow")}</span></a></li></ul></div></section>`;

  renderListing(document.getElementById("listing"), scope, s ? `${b.brand} ${s.name}` : r ? `${b.brand} ${r.label}` : `All ${b.brand} products`, showRanges ? b.ranges : null, b.brand);
}

const pick = (list) => list.find((p) => p.image) ?? list[0];
function media(p, ic) {
  return p.image ? `<img src="${esc(p.image)}" alt="" width="300" height="300" loading="lazy" decoding="async">`
    : `<span class="range-icon"><svg class="i" aria-hidden="true"><use href="#i-${esc(ic ?? p.category)}"/></svg></span>`;
}
function rangeTile(x) {
  const href = x.path ?? (x.products.length === 1 ? productUrl(x.products[0]) : null);
  return `<li><a class="range-tile" href="${href}"><span class="range-media">${media(x.products.find((p) => p.sku === RANGE_PHOTOS[`${BRAND}|${x.slug}`]) ?? pick(x.products), x.icon)}</span><span class="range-name">${esc(x.label)}</span><svg class="i range-arrow" aria-hidden="true"><use href="#i-arrow"/></svg></a></li>`;
}
function seriesTile(y) {
  const href = y.path ?? (y.products.length === 1 ? productUrl(y.products[0]) : y.range?.path ?? "#listing");
  const colours = [...new Set(y.products.map((p) => parseTitle(p).colour).filter(Boolean))];
  return `<li><a class="lineup-tile" href="${href}"><span class="lineup-media">${media(pick(y.products))}</span>
    <span class="lineup-name">${esc(y.name)}</span>
    ${colours.length > 1 ? `<span class="lineup-dots" aria-label="${colours.length} colours listed">${colours.slice(0, 6).map((c) => `<span class="sw" style="background:${swatch(c)}" title="${esc(c)}"></span>`).join("")}</span>` : ""}
    <span class="lineup-more">${y.path || y.products.length > 1 ? "See models" : "View product"} <svg class="i" aria-hidden="true"><use href="#i-arrow"/></svg></span></a></li>`;
}

// Product card, the same layout as the Products page: photo, brand, name, Model and SKU, Price on request, View details and Enquire now
function cardHTML(p) {
  const url = productUrl(p);
  const specs = keySpecs(p).slice(0, 3);
  const code = p.model ? `<span>Model <b>${esc(p.model)}</b></span><span>SKU <b>${esc(p.sku)}</b></span>` : `<span>SKU <b>${esc(p.sku)}</b></span>`;
  return `<li><article class="pcx">
    <div class="pcx-media"><a href="${url}" tabindex="-1" aria-hidden="true">${imageHTML(p)}</a>
      <a class="pcx-wa" href="${esc(whatsappLink(p))}" target="_blank" rel="noopener" aria-label="Ask about ${esc(p.name)} on WhatsApp"><svg class="i" aria-hidden="true"><use href="#i-whatsapp"/></svg></a></div>
    <div class="pcx-body">
      <span class="pcx-brand" data-i18n-skip>${esc(label(p.brand))}</span>
      <h3 class="pcx-title"><a href="${url}">${esc(p.name)}</a></h3>
      <p class="pcx-code">${code}</p>
      <ul class="pcx-specs">${specs.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
      <p class="pcx-price"><svg class="i" aria-hidden="true"><use href="#i-tag"/></svg>Price on request</p>
    </div>
    <div class="pcx-acts">
      <a class="btn pcx-view" href="${url}">View details</a>
      <a class="btn pcx-enq" href="contact.html?sku=${encodeURIComponent(p.sku)}">Enquire now</a>
    </div>
  </article></li>`;
}

function bizBand(what, wa) {
  return `<section class="pdx-bizband bdx-bizband" aria-label="Business enquiries"><div class="container"><div class="pdx-bizband-in">
    <div><p class="pdx-eyebrow">Business customers</p><h2>Buying ${esc(what)} for your business?</h2>
    <p>Send the products and quantities you need. The Whitefield team will reply with prices and availability.</p></div>
    <div class="pdx-bizband-acts"><a class="btn btn-gold btn-lg" href="${BIZ_HREF}">${BRIEF_ICON}Business / Bulk Enquiry</a>
    <a class="btn btn-lg pdx-btn-ghost" href="${wa}" target="_blank" rel="noopener">${icon("whatsapp")}WhatsApp us</a></div></div></div></section>`;
}

// Listing with search, category chips (brand pages), filters built from the catalogue and sort; selections are kept in the address so a filtered page can be shared
function renderListing(el, all, allHeading, ranges, brandName) {
  const q = new URLSearchParams(location.search);
  let cat = ranges && ranges.some((x) => x.slug === q.get("cat")) ? q.get("cat") : "all";
  let sort = q.get("sort") ?? "recommended";
  let text = q.get("q") ?? "";
  let facetsOpen = matchMedia("(min-width: 1024px)").matches;
  const PAGE = 24; // cards shown at first; "Show more" adds the next 24
  let limit = PAGE;
  const vals = new Map(all.map((p) => [p.sku, facetValues(p)]));
  const scopeOf = () => (cat === "all" ? all : ranges.find((x) => x.slug === cat).products);
  const facetsOf = (scope) => FACETS.map(([k, name]) => {
    const values = [...new Set(scope.map((p) => vals.get(p.sku)[k]).filter(Boolean))];
    return { k, label: name, values: values.sort((a, c) => a.localeCompare(c, "en", { numeric: true })) };
  }).filter((f) => f.values.length > 1);
  let facets = facetsOf(scopeOf());
  const sel = Object.fromEntries(FACETS.map(([k]) => [k, new Set(q.getAll(k))]));

  const draw = () => {
    const scope = scopeOf();
    const heading = cat === "all" ? allHeading : `${brandName} ${ranges.find((x) => x.slug === cat).label}`;
    const list = scope.filter((p) => (!text.trim() || matchesQuery(p, text)) && facets.every((f) => !sel[f.k].size || sel[f.k].has(vals.get(p.sku)[f.k])))
      .sort((x, y) => sort === "az" ? x.name.localeCompare(y.name, "en", { numeric: true }) : sort === "za" ? y.name.localeCompare(x.name, "en", { numeric: true })
        : tierRank(x) - tierRank(y) || (!!y.image - !!x.image) || x.name.localeCompare(y.name, "en", { numeric: true }));
    const active = facets.flatMap((f) => [...sel[f.k]].map((v) => [f.k, v]));
    el.innerHTML = `${ranges ? `<div class="bdx-cats" role="group" aria-label="Category"><button type="button" class="sf-chip" aria-pressed="${cat === "all"}" data-cat="all">All</button>${ranges.map((x) =>
      `<button type="button" class="sf-chip" aria-pressed="${cat === x.slug}" data-cat="${x.slug}">${esc(x.label)}</button>`).join("")}</div>` : ""}
      <div class="listing">
      ${facets.length ? `<aside class="facets" aria-label="Filters"><details class="facets-box"${facetsOpen ? " open" : ""}><summary>Filters${active.length ? ` (${active.length})` : ""}</summary>
        ${facets.map((f) => `<fieldset class="facet"><legend>${f.label}</legend>${f.values.map((v) => `<label class="facet-opt"><input type="checkbox" data-k="${f.k}" value="${esc(v)}"${sel[f.k].has(v) ? " checked" : ""}>
          ${f.k === "colour" ? `<span class="sw" style="background:${swatch(v)}"></span>` : ""}<span>${esc(v)}</span></label>`).join("")}</fieldset>`).join("")}
      </details></aside>` : ""}
      <div class="listing-main">
        <div class="listing-bar"><h2>${esc(heading)}</h2><label class="listing-search"><span class="sr-only">Search the products in this list</span><svg class="i" aria-hidden="true"><use href="#i-search"/></svg><input type="search" data-q placeholder="Search name, model or SKU" value="${esc(text)}" autocomplete="off"></label>
          <label class="listing-sort"><span>Sort by</span><select data-sort><option value="recommended">Recommended</option><option value="az">Name: A to Z</option><option value="za">Name: Z to A</option></select></label></div>
        ${active.length ? `<div class="chips">${active.map(([k, v]) => `<button type="button" class="chip" data-rm="${k}" data-v="${esc(v)}" aria-label="Remove filter ${esc(v)}">${esc(v)} <span aria-hidden="true">×</span></button>`).join("")}<button type="button" class="chip-clear" data-clear>Clear all</button></div>` : ""}
        ${list.length ? `<ul class="bdx-pgrid">${list.slice(0, limit).map(cardHTML).join("")}</ul>${list.length > limit ? `<div class="bdx-more-wrap"><button type="button" class="btn btn-outline-green" data-more>Show more products</button></div>` : ""}` : `<div class="listing-empty bdx-empty"><p>No products match. Try another search or clear the filters.</p><button type="button" class="btn btn-outline-green" data-clear>Clear search and filters</button></div>`}
      </div></div>`;
    el.querySelector("[data-sort]").value = sort;
    el.querySelector("[data-more]")?.addEventListener("click", () => { limit += PAGE; draw(); });
    const qi = el.querySelector("[data-q]"); qi.addEventListener("input", () => { text = qi.value; save(); draw(); const n = el.querySelector("[data-q]"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); });
    el.querySelector(".facets-box")?.addEventListener("toggle", (e) => { facetsOpen = e.target.open; });
    el.querySelector("[data-sort]").addEventListener("change", (e) => { sort = e.target.value; save(); draw(); });
    el.querySelectorAll("[data-cat]").forEach((c) => c.addEventListener("click", () => { cat = c.dataset.cat; FACETS.forEach(([k]) => sel[k].clear()); facets = facetsOf(scopeOf()); save(); draw(); }));
    el.querySelectorAll("input[data-k]").forEach((i) => i.addEventListener("change", () => { sel[i.dataset.k][i.checked ? "add" : "delete"](i.value); save(); draw(); }));
    el.querySelectorAll("[data-rm]").forEach((c) => c.addEventListener("click", () => { sel[c.dataset.rm].delete(c.dataset.v); save(); draw(); }));
    el.querySelectorAll("[data-clear]").forEach((c) => c.addEventListener("click", () => { FACETS.forEach(([k]) => sel[k].clear()); text = ""; save(); draw(); }));
  };
  const save = () => {
    limit = PAGE; // a new search, filter or sort starts from the first cards again
    const p = new URLSearchParams();
    if (cat !== "all") p.set("cat", cat);
    facets.forEach((f) => sel[f.k].forEach((v) => p.append(f.k, v)));
    if (sort !== "recommended") p.set("sort", sort);
    if (text.trim()) p.set("q", text.trim());
    const lang = new URLSearchParams(location.search).get("lang");
    if (lang) p.set("lang", lang);
    history.replaceState(null, "", location.pathname + (p.toString() ? `?${p}` : ""));
  };
  draw();
  document.addEventListener("wf:search-index", () => { if (text.trim()) draw(); });
}

export { cardHTML };

// ----- Brand directory (brands.html)
const norm = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9؀-ۿ]+/g, "");
const letterOf = (b) => { const c = norm(b)[0]?.toUpperCase() ?? "#"; return /[A-Z]/.test(c) ? c : "#"; };

function brandCard(b) {
  const logo = logoFile(b.brand);
  const cats = b.ranges.map((x) => x.label);
  return `<li><a class="bdx-card" href="${b.path}">
    <span class="bdx-logo${logo ? "" : " is-text"}">${logo ? `<img src="${logo}" alt="" width="160" height="56" loading="lazy" decoding="async">` : `<span class="bdx-wordmark" data-i18n-skip>${esc(label(b.brand))}</span>`}</span>
    <span class="bdx-meta"><span class="bdx-name" data-i18n-skip>${esc(label(b.brand))}</span>
    <span class="bdx-cats-line">${dotList(cats.slice(0, 2))}${cats.length > 2 ? ` <span class="bdx-more">+${cats.length - 2}</span>` : ""}</span></span>
    <span class="bdx-go">${icon("arrow")}</span></a></li>`;
}

function featuredCard(b) {
  const logo = logoFile(b.brand);
  // one photo from each of the brand's first categories, so the preview shows the range
  const photos = [];
  for (const x of b.ranges) {
    const p = x.products.find((y) => y.sku === RANGE_PHOTOS[`${b.slug}|${x.slug}`]) ?? x.products.find((y) => y.image);
    if (p) photos.push(p);
    if (photos.length === 3) break;
  }
  for (const p of b.products) { if (photos.length >= 3) break; if (p.image && !photos.includes(p)) photos.push(p); }
  return `<li><article class="bdx-feat">
    <div class="bdx-feat-head"><span class="bdx-feat-logo">${logo ? `<img src="${logo}" alt="" width="140" height="48" loading="lazy" decoding="async">` : `<span class="bdx-wordmark" data-i18n-skip>${esc(label(b.brand))}</span>`}</span></div>
    <ul class="bdx-feat-photos" aria-hidden="true">${photos.map((p) => `<li><img src="${esc(p.image)}" alt="" width="200" height="200" loading="lazy" decoding="async"></li>`).join("")}</ul>
    <h3 class="bdx-feat-name"><a href="${b.path}"><span data-i18n-skip>${esc(label(b.brand))}</span></a></h3>
    <p class="bdx-feat-cats">${dotList(b.ranges.slice(0, 4).map((x) => x.label))}</p>
    <span class="bdx-feat-go">Explore brand ${icon("arrow")}</span>
  </article></li>`;
}

function allBrands(map, products, categories) {
  const brands = map.slice().sort((a, c) => norm(a.brand).localeCompare(norm(c.brand)));
  // featured: the brands with the most products in the catalogue that have a logo file and at least 3 product photos to preview
  const featured = map.filter((b) => logoFile(b.brand) && b.products.filter((p) => p.image).length >= 3).sort((a, c) => c.products.length - a.products.length).slice(0, FEATURED_COUNT);
  const letters = [...new Set(brands.map((b) => letterOf(b.brand)))];
  const cats = new Set(products.map((p) => p.category)).size;
  const q0 = new URLSearchParams(location.search);
  let text = q0.get("q") ?? "";
  let letter = letters.includes(q0.get("letter")) ? q0.get("letter") : "all";

  document.getElementById("brand-root").innerHTML = `
  <section class="page-hero brand-hero bdx-hero"><div class="container bdx-hero-in">
    <div class="bdx-hero-text">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a><span aria-hidden="true">/</span><span aria-current="page">Brands</span></nav>
      <h1>Explore Our Brands</h1>
      <p class="page-lead">Discover technology and lifestyle products from brands available in the Whitefield Trading catalogue.</p>
    </div>
    <form class="bdx-search" role="search" id="bdx-search">
      <label for="bdx-q">Find a brand</label>
      <div class="bdx-search-box">${icon("search")}<input id="bdx-q" type="search" placeholder="e.g. Apple, Sony, Canon" autocomplete="off" value="${esc(text)}">
        <button type="button" class="bdx-clear" id="bdx-clear" aria-label="Clear search" hidden>${icon("close")}</button></div>
      <p class="bdx-search-hint">Brands filter as you type.</p>
    </form>
  </div></section>
  <section class="bdx-sec bdx-featured" id="bdx-featured"><div class="container">
    <div class="section-head"><div><p class="eyebrow dark">Featured brands</p><h2>Brands with the widest range in our catalogue</h2></div></div>
    <ul class="bdx-feat-grid">${featured.map(featuredCard).join("")}</ul>
  </div></section>
  <section class="bdx-sec bdx-dir" id="bdx-dir"><div class="container">
    <div class="bdx-dir-head"><div><p class="eyebrow dark">Brand directory</p><h2>All brands A to Z</h2></div><p class="bdx-status" id="bdx-status" role="status"></p></div>
    <nav class="bdx-az" aria-label="Browse brands by letter"><button type="button" data-l="all">All</button>${letters.map((l) => `<button type="button" data-l="${l}" aria-label="Brands starting with ${l}">${l}</button>`).join("")}</nav>
    <div id="bdx-groups"></div>
  </div></section>
  ${bizBand("several brands", waText("Hello Whitefield Trading, I'd like to make a business enquiry. Please share prices and availability."))
    .replace("Buying several brands for your business?", "Buying for your business?")}`;

  const $ = (id) => document.getElementById(id);
  const input = $("bdx-q");
  const draw = () => {
    const t = norm(text);
    const match = (b) => !t || norm(b.brand).includes(t) || norm(label(b.brand)).includes(t) || norm(BRAND_AR[b.brand] ?? "").includes(t);
    const starts = (b) => (t && norm(b.brand).startsWith(t) ? 0 : 1); // names that start with the search come first
    const shown = brands.filter((b) => match(b) && (letter === "all" || letterOf(b.brand) === letter)).sort((a, c) => starts(a) - starts(c));
    $("bdx-groups").innerHTML = shown.length ? `<ul class="bdx-grid">${shown.map(brandCard).join("")}</ul>`
      : `<div class="bdx-none"><p class="bdx-none-title"><span>No brands match your search:</span> <span data-i18n-skip>${esc(text.trim())}</span></p><p>Check the spelling, or search all products for this name.</p>
        <div class="bdx-none-acts"><button type="button" class="btn btn-green" data-reset>Clear search</button><a class="btn btn-outline-green" href="products.html?q=${encodeURIComponent(text.trim())}">Search all products</a></div></div>`;
    $("bdx-status").textContent = ""; // no brand or product numbers are shown
    document.querySelectorAll(".bdx-az [data-l]").forEach((x) => { const on = x.dataset.l === letter; x.classList.toggle("is-on", on); x.setAttribute("aria-pressed", String(on)); });
    $("bdx-clear").hidden = !text;
    $("bdx-featured").hidden = !!t || letter !== "all";
    $("bdx-groups").querySelector("[data-reset]")?.addEventListener("click", () => { text = ""; input.value = ""; letter = "all"; save(); draw(); input.focus(); });
  };
  const save = () => {
    const p = new URLSearchParams();
    if (text.trim()) p.set("q", text.trim());
    if (letter !== "all") p.set("letter", letter);
    const lang = new URLSearchParams(location.search).get("lang");
    if (lang) p.set("lang", lang);
    history.replaceState(null, "", location.pathname + (p.toString() ? `?${p}` : ""));
  };
  input.addEventListener("input", () => { text = input.value; letter = "all"; save(); draw(); });
  $("bdx-search").addEventListener("submit", (e) => { e.preventDefault(); $("bdx-dir").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); });
  $("bdx-clear").addEventListener("click", () => { text = ""; input.value = ""; save(); draw(); input.focus(); });
  document.querySelectorAll(".bdx-az [data-l]").forEach((x) => x.addEventListener("click", () => {
    letter = x.dataset.l === letter ? "all" : x.dataset.l; text = ""; input.value = ""; save(); draw();
    const top = $("bdx-dir").getBoundingClientRect().top;
    if (top < 0) $("bdx-dir").scrollIntoView();
  }));
  draw();
}

// "A, B and C"
function listJoin(a) { return a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`; }
