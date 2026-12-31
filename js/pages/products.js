// Products page (Page 2 redesign, demo 28 Dec 2026): category rail, live search with suggestions, filters read from the
// catalogue (category, product type, brand, colour, model), sorting, premium product cards, Recently added, Shop by brand.
// Everything shown is read from data/products.json: no invented counts, dates, stock or prices.
import { loadCatalog, matchesQuery, relevance, esc, tierRank, imageHTML, productUrl, whatsappLink } from "../catalog.js?v=20261231brand3";
import { siteMap, parseTitle, keySpecs, swatch } from "../discovery.js?v=20261231brand3";
import { inGroup, groupLabel, familyOf, menuGroups, crossGroups } from "../families.js?v=20261231brand3";

const PAGE_SIZE = 24;
const csv = (v) => (v ? v.split(",").map((s) => s.trim()).filter(Boolean) : []);
const num = (p) => Number(String(p.sku).replace(/\D/g, "")) || 0; // SKUs are numbered in the order products were added
const byName = (a, b) => a.name.localeCompare(b.name, "en", { numeric: true, sensitivity: "base" });
const arrow = `<svg class="i" aria-hidden="true"><use href="#i-arrow"/></svg>`;

// One real product photo per category for the category rail (same choices as the homepage)
const CATEGORY_PHOTOS = { audio: "W10240", cameras: "W10176", "camera-accessories": "W10706", computers: "W10053", tablets: "W10026",
  mobiles: "W10720", gaming: "W10549", "home-lifestyle": "W10579", "storage-office": "W10250" };
const SHORT_CAT = { computers: "Laptops & Computers", mobiles: "Mobiles & Accessories" };
const BRAND_LOGO_FILES = { Apple: "apple", Samsung: "samsung", Sony: "sony", JBL: "jbl", Honor: "honor", HP: "hp", Lenovo: "lenovo", Fujifilm: "fujifilm",
  Dyson: "dyson", Canon: "canon", Nikon: "nikon", DJI: "dji", Anker: "anker", Panasonic: "panasonic", Philips: "philips", Xbox: "xbox", Braun: "braun",
  "BLACK+DECKER": "black-and-decker", Asus: "asus", Microsoft: "microsoft", SanDisk: "sandisk", Motorola: "motorola", Karcher: "karcher", Nespresso: "nespresso" };
const BRAND_LABEL = { Honor: "HONOR", Asus: "ASUS" };

export async function init() {
  const { products, categories, brands, bySku } = await loadCatalog();
  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const catBySlug = new Map(categories.map((c) => [c.slug, c]));
  const validBrands = new Set(brands.map((b) => b.name));
  const brandPath = new Map(siteMap(products).map((b) => [b.brand, b.path]));
  const colourOf = (p) => (p._col ??= (parseTitle(p).colour ?? "").replace(/(\w)-(\w)/g, "$1 $2").replace(/\b\w/g, (c) => c.toUpperCase())); // "Off-White" and "Off White" are one colour

  const state = {
    q: params.get("q")?.trim() ?? "",
    cats: new Set(csv(params.get("category")).filter((c) => catBySlug.has(c))),
    brands: new Set(csv(params.get("brand")).filter((b) => validBrands.has(b))),
    types: new Set(csv(params.get("group")).filter((g) => groupLabel(g) && products.some((p) => inGroup(p, g)))),
    colours: new Set(csv(params.get("colour")).filter((c) => products.some((p) => colourOf(p) === c))),
    families: new Set((params.get("family") ? [params.get("family")] : []).filter((f) => products.some((p) => familyOf(p) === f))),
    sort: params.get("sort") ?? "",
    shown: PAGE_SIZE,
  };


  // ----- matching (skip = the facet whose own options are being counted)
  const matches = (p, skip) =>
    (!state.q || matchesQuery(p, state.q)) &&
    (skip === "cat" || !state.cats.size || state.cats.has(p.category)) &&
    (skip === "brand" || !state.brands.size || state.brands.has(p.brand)) &&
    (skip === "type" || !state.types.size || [...state.types].some((g) => inGroup(p, g))) &&
    (skip === "colour" || !state.colours.size || state.colours.has(colourOf(p))) &&
    (skip === "family" || !state.families.size || state.families.has(familyOf(p)));
  const filtersActive = () => state.cats.size + state.brands.size + state.types.size + state.colours.size + state.families.size > 0;

  function sorted(list) {
    const mode = state.sort || (state.q ? "relevance" : "featured");
    const copy = [...list];
    if (mode === "relevance" && state.q) return copy.sort((a, b) => relevance(b, state.q) - relevance(a, state.q) || tierRank(a) - tierRank(b) || byName(a, b));
    if (mode === "recent") return copy.sort((a, b) => num(b) - num(a));
    if (mode === "za") return copy.sort((a, b) => byName(b, a));
    if (mode === "brand") return copy.sort((a, b) => a.brand.localeCompare(b.brand) || byName(a, b));
    if (mode === "az") return copy.sort(byName);
    // Recommended (default): Current Products first, then other and older lines; within each, products with a photo first, then A to Z.
    // Each model family shows once before its other colours and sizes, so the first page is varied (no popularity data is used).
    copy.sort((a, b) => tierRank(a) - tierRank(b) || (!!b.image - !!a.image) || byName(a, b));
    const seen = new Set(), first = [], rest = [];
    copy.forEach((p) => { const k = `${p.brand}|${familyOf(p)}`; (seen.has(k) ? rest : first).push(p); seen.add(k); });
    return [...first, ...rest];
  }

  // ----- category rail: All products + each catalogue category, with a real product photo and its real product count
  const railPic = (slug) => { const p = bySku.get(CATEGORY_PHOTOS[slug]); return p?.image ? `<img src="${esc(p.image)}" alt="" width="96" height="96" loading="lazy" decoding="async">` : `<svg class="i" aria-hidden="true"><use href="#i-${slug}"/></svg>`; };
  $("cat-rail").innerHTML =
    `<li><a class="plx-cat plx-cat-all" href="products.html" data-cat=""><span class="plx-cat-pic"><svg class="i" aria-hidden="true"><use href="#i-menu"/></svg></span><span class="plx-cat-name">All products</span></a></li>` +
    categories.map((c) => `<li><a class="plx-cat" href="products.html?category=${c.slug}" data-cat="${c.slug}"><span class="plx-cat-pic">${railPic(c.slug)}</span><span class="plx-cat-name">${esc(SHORT_CAT[c.slug] ?? c.name)}</span></a></li>`).join("");

  // ----- footer "Categories" link (products.html#cat-rail): the rail only exists once built here, after the browser's own
  // anchor jump, and the page rewrites its address (dropping the #) as filters load, so remember the request now and scroll
  // to the category section just below the sticky header (again once images have loaded; also on repeat clicks on this page).
  const toRail = () => {
    const sec = $("cat-rail").closest("section") ?? $("cat-rail");
    const head = document.querySelector(".site-header")?.getBoundingClientRect().height ?? 0;
    scrollTo({ top: Math.max(0, Math.round(sec.getBoundingClientRect().top + scrollY - head - 8)), behavior: "instant" });
  };
  if (location.hash === "#cat-rail") {
    // align now, then again after images load and once more just after (the browser's own anchor handling can still move the
    // page at that point), unless the visitor has started scrolling or tapping in the meantime
    let moved = false;
    const stop = () => { moved = true; };
    ["wheel", "touchstart", "keydown", "pointerdown"].forEach((t) => addEventListener(t, stop, { once: true, passive: true }));
    const again = () => { if (!moved) toRail(); };
    requestAnimationFrame(toRail);
    const after = () => { again(); setTimeout(again, 350); };
    if (document.readyState === "complete") setTimeout(again, 350); else addEventListener("load", after, { once: true });
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href$="#cat-rail"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1 || new URL(a.href).pathname !== location.pathname) return;
    e.preventDefault();
    toRail();
  });

  // ----- filter lists
  const checkbox = (kind, value, label) =>
    `<li><label><input type="checkbox" data-kind="${kind}" value="${esc(value)}"><span>${esc(label)}</span></label></li>`;
  $("filter-categories").innerHTML = categories.map((c) => checkbox("cat", c.slug, c.name)).join("");
  $("filter-brands").innerHTML = [...brands].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).map((b) => checkbox("brand", b.name, BRAND_LABEL[b.name] ?? b.name)).join("");

  // Dynamic facets: options come from the products that match every other filter; a block shows only when it has 2+ options
  const lastOpts = { type: "", colour: "", family: "" };
  function dynamicFacets() {
    // Product type: the sub-categories of the chosen categories
    const typeBase = products.filter((p) => matches(p, "type"));
    const cats = state.cats.size ? [...state.cats] : [...new Set(typeBase.map((p) => p.category))];
    const typeOpts = state.cats.size || state.types.size
      ? cats.flatMap((c) => [...menuGroups(c), ...crossGroups(c)]).filter((g, i, a) => a.findIndex((x) => x.slug === g.slug) === i)
          .filter((g) => state.types.has(g.slug) || typeBase.some((p) => inGroup(p, g.slug)))
      : [];
    [...state.types].forEach((t) => { if (!typeOpts.some((g) => g.slug === t)) typeOpts.push({ slug: t, label: groupLabel(t) }); });
    const tKey = typeOpts.map((g) => g.slug).join("|");
    if (tKey !== lastOpts.type) { lastOpts.type = tKey; $("filter-types").innerHTML = typeOpts.map((g) => checkbox("type", g.slug, g.label)).join(""); }
    $("fb-types").hidden = typeOpts.length < 2;

    // Colour: only colours written in product names
    const colBase = products.filter((p) => matches(p, "colour"));
    const colCount = new Map(); colBase.forEach((p) => { const c = colourOf(p); if (c) colCount.set(c, (colCount.get(c) ?? 0) + 1); });
    state.colours.forEach((c) => colCount.has(c) || colCount.set(c, 0));
    const colOpts = [...colCount.keys()].sort((a, b) => colCount.get(b) - colCount.get(a) || a.localeCompare(b)).slice(0, 18);
    const cKey = colOpts.join("|");
    if (cKey !== lastOpts.colour) {
      lastOpts.colour = cKey;
      $("filter-colours").innerHTML = colOpts.map((c) => `<li><label class="plx-swatch" title="${esc(c)}"><input type="checkbox" data-kind="colour" value="${esc(c)}"><span class="plx-dot" style="--sw:${swatch(c)}"></span><span class="plx-swatch-name">${esc(c)}</span></label></li>`).join("");
    }
    $("fb-colours").hidden = colOpts.length < 2;

    // Model: model families with at least 2 matching products (shown once the results are narrowed to 150 or fewer)
    const famBase = products.filter((p) => matches(p, "family"));
    const famCount = new Map(); famBase.forEach((p) => { const f = familyOf(p); famCount.set(f, (famCount.get(f) ?? 0) + 1); });
    let famOpts = famBase.length <= 150 ? [...famCount].filter(([, n]) => n >= 2).map(([f]) => f) : [];
    state.families.forEach((f) => famOpts.includes(f) || famOpts.push(f));
    famOpts = famOpts.sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
    const fKey = famOpts.join("|");
    if (fKey !== lastOpts.family) { lastOpts.family = fKey; $("filter-families").innerHTML = famOpts.map((f) => checkbox("family", f, f)).join(""); }
    $("fb-families").hidden = famOpts.length < 2;
    if (state.families.size) $("fb-families").open = true;
  }

  function syncChecks() {
    const sets = { cat: state.cats, brand: state.brands, type: state.types, colour: state.colours, family: state.families };
    const counts = { cat: {}, brand: {}, type: {}, colour: {}, family: {} };
    products.forEach((p) => {
      if (matches(p, "cat")) counts.cat[p.category] = 1;
      if (matches(p, "brand")) counts.brand[p.brand] = 1;
      if (matches(p, "colour")) counts.colour[colourOf(p)] = 1;
      if (matches(p, "family")) counts.family[familyOf(p)] = 1;
    });
    const typeBase = products.filter((p) => matches(p, "type"));
    document.querySelectorAll("#filters input[type=checkbox]").forEach((input) => {
      const kind = input.dataset.kind;
      input.checked = sets[kind].has(input.value);
      const any = kind === "type" ? typeBase.some((p) => inGroup(p, input.value)) : counts[kind][input.value];
      input.closest("li").classList.toggle("is-empty", !any && !input.checked);
    });
  }

  function syncUrl() {
    const p = new URLSearchParams();
    if (state.q) p.set("q", state.q);
    if (state.cats.size) p.set("category", [...state.cats].join(","));
    if (state.brands.size) p.set("brand", [...state.brands].join(","));
    if (state.types.size) p.set("group", [...state.types].join(","));
    if (state.colours.size) p.set("colour", [...state.colours].join(","));
    if (state.families.size) p.set("family", [...state.families][0]);
    if (state.sort) p.set("sort", state.sort);
    history.replaceState(null, "", p.toString() ? `?${p}` : location.pathname);
  }

  // ----- header text follows the selection (only real counts)
  function heading(list) {
    const onlyCat = state.cats.size === 1 ? catBySlug.get([...state.cats][0]) : null;
    const onlyBrand = state.brands.size === 1 ? [...state.brands][0] : "";
    const onlyType = state.types.size === 1 ? groupLabel([...state.types][0]) : "";
    const onlyFam = state.families.size === 1 ? [...state.families][0] : "";
    const nBrands = new Set(list.map((p) => p.brand)).size;
    let title = "Explore Our Products", lead = "Discover electronics, technology and lifestyle products from leading brands.", eyebrow = "Whitefield catalogue", crumb = "";
    if (state.q) { title = `Results for “${state.q}”`; lead = "Search results by product name, brand, model or SKU."; eyebrow = "Search"; crumb = "Search"; }
    else if (onlyFam) { title = `${onlyBrand && !onlyFam.startsWith(onlyBrand) ? onlyBrand + " " : ""}${onlyFam}`; crumb = title; eyebrow = "Model"; }
    else if (onlyType) { title = onlyType; crumb = title; eyebrow = onlyCat ? onlyCat.name : "Product type"; }
    else if (onlyCat) { title = onlyCat.name; crumb = title; eyebrow = "Category"; }
    else if (onlyBrand) { title = `${BRAND_LABEL[onlyBrand] ?? onlyBrand} products`; crumb = BRAND_LABEL[onlyBrand] ?? onlyBrand; eyebrow = "Brand"; }
    if (!state.q && (onlyCat || onlyType || onlyFam || onlyBrand)) lead = "Prices and availability on request.";
    $("page-title").textContent = title;
    $("page-lead").textContent = lead;
    $("page-eyebrow").textContent = eyebrow;
    $("crumb-extra").hidden = !crumb;
    $("crumb-current").textContent = crumb;
    document.title = `${title === "Explore Our Products" ? "All products" : title} | Whitefield Trading Co. L.L.C., Dubai`;
  }

  function chipsHTML() {
    const chips = [];
    if (state.q) chips.push(["q", "", `Search: ${state.q}`]);
    state.cats.forEach((c) => chips.push(["cat", c, catBySlug.get(c).name]));
    state.types.forEach((t) => chips.push(["type", t, groupLabel(t)]));
    state.brands.forEach((b) => chips.push(["brand", b, BRAND_LABEL[b] ?? b]));
    state.colours.forEach((c) => chips.push(["colour", c, c]));
    state.families.forEach((f) => chips.push(["family", f, f]));
    const html = chips.map(([k, v, label]) =>
      `<li><button type="button" class="chip" data-kind="${k}" data-value="${esc(v)}" aria-label="Remove filter ${esc(label)}">${esc(label)}<svg class="i" aria-hidden="true"><use href="#i-close"/></svg></button></li>`).join("");
    return chips.length > 1 ? html + `<li><button type="button" class="plx-chip-clear" data-kind="all">Clear all</button></li>` : html;
  }

  // ----- premium product card (Products page only; brand pages keep the shared card)
  function cardHTML(p) {
    const url = productUrl(p);
    const specs = keySpecs(p).slice(0, 3);
    const code = p.model ? `<span>Model <b>${esc(p.model)}</b></span><span>SKU <b>${esc(p.sku)}</b></span>` : `<span>SKU <b>${esc(p.sku)}</b></span>`;
    const bp = brandPath.get(p.brand) ?? `products.html?brand=${encodeURIComponent(p.brand)}`;
    return `<li><article class="pcx">
      <div class="pcx-media"><a href="${url}" tabindex="-1" aria-hidden="true">${imageHTML(p)}</a>
        <a class="pcx-wa" href="${esc(whatsappLink(p))}" target="_blank" rel="noopener" aria-label="Ask about ${esc(p.name)} on WhatsApp"><svg class="i" aria-hidden="true"><use href="#i-whatsapp"/></svg></a></div>
      <div class="pcx-body">
        <a class="pcx-brand" href="${bp}" data-i18n-skip>${esc(BRAND_LABEL[p.brand] ?? p.brand)}</a>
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

  // ----- Recently added (only on the unfiltered page): newest catalogue numbers, one per model family, with photos
  function renderRecent(show) {
    $("recent-strip").hidden = !show;
    if (!show || $("recent-list").childElementCount) return;
    const seen = new Set(), list = [];
    for (const p of [...products].sort((a, b) => num(b) - num(a))) {
      if (!p.image) continue;
      const f = familyOf(p); if (seen.has(f)) continue;
      seen.add(f); list.push(p); if (list.length === 8) break;
    }
    $("recent-list").innerHTML = list.map((p) => `<li><a class="plx-mini" href="${productUrl(p)}"><span class="plx-mini-pic">${imageHTML(p, { size: 160 })}</span><span class="plx-mini-txt"><span class="plx-mini-brand" data-i18n-skip>${esc(BRAND_LABEL[p.brand] ?? p.brand)}</span><span class="plx-mini-name">${esc(p.name)}</span></span></a></li>`).join("");
  }

  // ----- Shop by brand: brands in the current results that have an official logo file, most products first
  function renderBrandRow(list) {
    const count = new Map(); list.forEach((p) => count.set(p.brand, (count.get(p.brand) ?? 0) + 1));
    const top = [...count].filter(([b]) => BRAND_LOGO_FILES[b] && brandPath.has(b)).sort((a, b) => b[1] - a[1]).slice(0, 12);
    $("brand-row").hidden = top.length < 2 || state.brands.size === 1;
    $("brand-row-list").innerHTML = top.map(([b]) => `<li><a class="plx-brand" href="${brandPath.get(b)}"><img src="images/brands/${BRAND_LOGO_FILES[b]}.svg" alt="" width="120" height="44" loading="lazy" decoding="async"><span data-i18n-skip>${esc(BRAND_LABEL[b] ?? b)}</span></a></li>`).join("");
  }

  const sortEl = $("sort"), qEl = $("q");
  qEl.value = state.q;
  function ensureRelevanceOption() {
    const existing = sortEl.querySelector('option[value="relevance"]');
    if (state.q && !existing) sortEl.insertAdjacentHTML("afterbegin", '<option value="relevance">Best match</option>');
    if (!state.q && existing) existing.remove();
  }

  function render() {
    ensureRelevanceOption();
    sortEl.value = state.sort || (state.q ? "relevance" : "featured");
    const list = sorted(products.filter((p) => matches(p)));
    const visible = list.slice(0, state.shown);
    $("product-list").innerHTML = visible.map(cardHTML).join("");
    $("empty-state").hidden = list.length > 0;
    $("load-more").hidden = list.length <= state.shown;
    $("more-progress").hidden = true; // no product numbers are shown
    $("results-count").textContent = list.length ? "" : "No products found";
    $("apply-filters").textContent = list.length ? "Show results" : "No results";
    $("q-clear").hidden = !qEl.value;

    // active category in the rail
    const active = state.cats.size === 1 ? [...state.cats][0] : state.cats.size ? null : "";
    document.querySelectorAll(".plx-cat").forEach((a) => {
      const on = a.dataset.cat === active;
      a.classList.toggle("is-active", on);
      on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
    });

    $("active-chips").innerHTML = chipsHTML();
    const n = state.cats.size + state.brands.size + state.types.size + state.colours.size + state.families.size;
    $("filter-count").hidden = n === 0;
    $("filter-count").textContent = n;

    if (!list.length) $("empty-cats").innerHTML = `<span>Browse a category:</span> ` + categories.map((c) => `<a href="products.html?category=${c.slug}" data-cat="${c.slug}">${esc(SHORT_CAT[c.slug] ?? c.name)}</a>`).join("");
    heading(list);
    renderRecent(!state.q && !filtersActive() && !state.sort);
    renderBrandRow(list);
    dynamicFacets();
    syncChecks();
    syncUrl();
  }

  const reset = () => { state.shown = PAGE_SIZE; render(); };
  const clearFilters = () => { state.cats.clear(); state.brands.clear(); state.types.clear(); state.colours.clear(); state.families.clear(); };
  const clearAll = () => { state.q = ""; qEl.value = ""; if ($("header-q")) $("header-q").value = ""; clearFilters(); state.sort = ""; reset(); };
  const selectCategory = (slug) => {
    clearFilters(); state.q = ""; qEl.value = "";
    if (slug) state.cats.add(slug);
    reset();
    document.querySelector(".plx-body").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  };

  // ----- events
  $("filters").addEventListener("change", (e) => {
    const input = e.target.closest("input[type=checkbox]");
    if (!input) return;
    const set = { cat: state.cats, brand: state.brands, type: state.types, colour: state.colours, family: state.families }[input.dataset.kind];
    input.checked ? set.add(input.value) : set.delete(input.value);
    if (input.dataset.kind === "cat") { state.types.forEach((t) => { if (![...state.cats].some((c) => [...menuGroups(c), ...crossGroups(c)].some((g) => g.slug === t))) state.types.delete(t); }); }
    if (input.dataset.kind === "family" && input.checked) { state.families.clear(); state.families.add(input.value); }
    reset();
  });
  $("active-chips").addEventListener("click", (e) => {
    const chip = e.target.closest("button");
    if (!chip) return;
    const { kind, value } = chip.dataset;
    if (kind === "all") return clearAll();
    if (kind === "q") { state.q = ""; qEl.value = ""; if ($("header-q")) $("header-q").value = ""; }
    else ({ cat: state.cats, brand: state.brands, type: state.types, colour: state.colours, family: state.families })[kind].delete(value);
    reset();
  });
  const railClick = (e) => {
    const a = e.target.closest("a[data-cat]");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
    e.preventDefault();
    selectCategory(a.dataset.cat);
  };
  $("cat-rail").addEventListener("click", railClick);
  $("empty-cats").addEventListener("click", railClick);
  sortEl.addEventListener("change", () => { state.sort = sortEl.value === "featured" ? "" : sortEl.value; reset(); });
  $("load-more").addEventListener("click", () => { state.shown += PAGE_SIZE; render(); });
  $("clear-filters").addEventListener("click", clearAll);
  $("empty-clear").addEventListener("click", clearAll);
  $("recent-all").addEventListener("click", () => { state.sort = "recent"; reset(); });

  // Brand finder inside the Brand filter
  const brandFind = $("brand-find");
  brandFind.addEventListener("input", () => {
    const t = brandFind.value.trim().toLowerCase();
    let any = false;
    $("filter-brands").querySelectorAll("li").forEach((li) => { const show = !t || li.querySelector("input").value.toLowerCase().includes(t); li.hidden = !show; any ||= show; });
    $("brand-none").hidden = any;
  });

  // ----- search with suggestions (products, brands, categories) and keyboard support
  const sug = $("suggest");
  let sugItems = [], sugIndex = -1, timer;
  const closeSug = () => { sug.hidden = true; qEl.setAttribute("aria-expanded", "false"); qEl.removeAttribute("aria-activedescendant"); sugIndex = -1; };
  function openSug(text) {
    const t = text.trim();
    if (t.length < 2) return closeSug();
    const hits = products.filter((p) => matchesQuery(p, t));
    const prod = [...hits].sort((a, b) => relevance(b, t) - relevance(a, t) || tierRank(a) - tierRank(b) || (!!b.image - !!a.image)).slice(0, 5);
    const low = t.toLowerCase();
    const wordStart = (s) => s.toLowerCase().split(/[\s+&/-]+/).some((w) => w.startsWith(low)) || s.toLowerCase().startsWith(low);
    const br = brands.filter((b) => wordStart(b.name)).slice(0, 3);
    const ct = categories.filter((c) => wordStart(c.name)).slice(0, 2);
    sugItems = [
      ...br.map((b) => ({ kind: "brand", value: b.name, html: `<span class="sg-ico"><svg class="i" aria-hidden="true"><use href="#i-tag"/></svg></span><span class="sg-txt"><b data-i18n-skip>${esc(BRAND_LABEL[b.name] ?? b.name)}</b><small>Brand</small></span>` })),
      ...ct.map((c) => ({ kind: "cat", value: c.slug, html: `<span class="sg-ico"><svg class="i" aria-hidden="true"><use href="#i-${c.slug}"/></svg></span><span class="sg-txt"><b>${esc(c.name)}</b><small>Category</small></span>` })),
      ...prod.map((p) => ({ kind: "product", value: productUrl(p), html: `<span class="sg-pic">${p.image ? `<img src="${esc(p.image)}" alt="" width="48" height="48" loading="lazy">` : `<svg class="i" aria-hidden="true"><use href="#i-${p.category}"/></svg>`}</span><span class="sg-txt"><b>${esc(p.name)}</b><small data-i18n-skip>${esc(BRAND_LABEL[p.brand] ?? p.brand)} · SKU ${esc(p.sku)}${p.model ? ` · ${esc(p.model)}` : ""}</small></span>` })),
    ];
    sug.innerHTML = (sugItems.length
      ? sugItems.map((s, i) => `<a id="sg-${i}" class="sg-item" role="option" href="${s.kind === "product" ? s.value : "#"}" data-i="${i}">${s.html}</a>`).join("")
      : `<p class="sg-none">No direct matches. Try a shorter word or a model number, or ask us about the product.</p>`)
      + (hits.length ? `<button type="submit" class="sg-all">See all results${arrow}</button>` : "");
    sug.hidden = false; qEl.setAttribute("aria-expanded", "true"); sugIndex = -1;
  }
  function pick(i) {
    const s = sugItems[i]; if (!s) return;
    closeSug();
    if (s.kind === "product") { location.href = s.value; return; }
    clearFilters(); state.q = ""; qEl.value = "";
    (s.kind === "brand" ? state.brands : state.cats).add(s.value);
    reset();
  }
  qEl.addEventListener("input", () => {
    $("q-clear").hidden = !qEl.value;
    openSug(qEl.value);
    clearTimeout(timer);
    timer = setTimeout(() => { state.q = qEl.value.trim(); state.sort = ""; reset(); }, 220);
  });
  qEl.addEventListener("keydown", (e) => {
    if (sug.hidden || !sugItems.length) { if (e.key === "Escape") closeSug(); return; }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      sugIndex = (sugIndex + (e.key === "ArrowDown" ? 1 : -1) + sugItems.length) % sugItems.length;
      sug.querySelectorAll(".sg-item").forEach((el, i) => el.classList.toggle("is-active", i === sugIndex));
      qEl.setAttribute("aria-activedescendant", `sg-${sugIndex}`);
    } else if (e.key === "Enter" && sugIndex >= 0) { e.preventDefault(); pick(sugIndex); }
    else if (e.key === "Escape") closeSug();
  });
  sug.addEventListener("click", (e) => {
    const a = e.target.closest(".sg-item"); if (!a) return;
    if (sugItems[a.dataset.i].kind !== "product") { e.preventDefault(); pick(Number(a.dataset.i)); }
  });
  document.addEventListener("click", (e) => { if (!e.target.closest("#catalog-search")) closeSug(); });
  $("catalog-search").addEventListener("submit", (e) => { e.preventDefault(); closeSug(); state.q = qEl.value.trim(); state.sort = ""; reset(); document.querySelector(".plx-body").scrollIntoView({ block: "start" }); });
  $("q-clear").addEventListener("click", () => { qEl.value = ""; closeSug(); state.q = ""; reset(); qEl.focus(); });

  // ----- mobile filter drawer
  const drawer = $("filters"), scrim = $("scrim"), opener = $("open-filters");
  const setDrawer = (open) => {
    drawer.classList.toggle("open", open);
    scrim.hidden = !open;
    document.body.style.overflow = open ? "hidden" : "";
    (open ? $("close-filters") : opener).focus();
  };
  opener.addEventListener("click", () => setDrawer(true));
  $("close-filters").addEventListener("click", () => setDrawer(false));
  $("apply-filters").addEventListener("click", () => setDrawer(false));
  scrim.addEventListener("click", () => setDrawer(false));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && drawer.classList.contains("open")) setDrawer(false); });

  render();
  document.addEventListener("wf:search-index", () => { if (state.q) render(); });
}
