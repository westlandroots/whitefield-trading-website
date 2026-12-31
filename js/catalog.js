// Shared catalogue helpers: data loading, search, product cards, WhatsApp links.
import { CONFIG } from './config.js?v=20261231brand2';

export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const norm = (s) => String(s ?? "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");
const squash = (s) => norm(s).replace(/[^a-z0-9]/g, "");

let cache;

/** Loads products + AI content once. Only AI content with status "approved" is shown on the site. */
export function loadCatalog() {
  cache ??= (async () => {
    const [data, ai] = await Promise.all([
      fetch("data/products.json").then((r) => r.json()),
      fetch("data/ai_content.json").then((r) => (r.ok ? r.json() : { items: {} })).catch(() => ({ items: {} })),
    ]);
    const catName = Object.fromEntries(data.categories.map((c) => [c.slug, c.name]));
    const products = data.products.map((p) => {
      const item = ai.items?.[p.sku];
      const aiContent = item && item.status === "approved" ? item : null;
      const hay = [p.name, p.brand, p.model, p.sku, p.ean, catName[p.category],
        aiContent?.seo_title, ...(aiContent?.tags ?? []), ...(aiContent?.features ?? [])].join(" ");
      return { ...p, categoryName: catName[p.category], ai: aiContent, _hay: norm(hay), _squash: squash(hay) };
    });
    const brandCount = new Map();
    products.forEach((p) => brandCount.set(p.brand, (brandCount.get(p.brand) ?? 0) + 1));
    const brands = [...brandCount].map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    return { products, categories: data.categories, brands, bySku: new Map(products.map((p) => [p.sku, p])) };
  })();
  if (wantAr) ensureArabicSearch();
  return arIndex ? Promise.all([cache, arIndex]).then(([c]) => c) : cache;
}

/** Every word typed must appear in the product text (name, brand, model, SKU, EAN, AI tags ...). */
export function matchesQuery(p, q) {
  const tokens = norm(q).split(/\s+/).filter(Boolean);
  return tokens.every((t) => p._hay.includes(t) || (squash(t).length > 1 && p._squash.includes(squash(t))) || arMatch(p, t));
}

// ----- Arabic search: Arabic descriptions, highlights and search words, plus Arabic names of brands, categories and ranges.
// Loaded when Arabic is selected (or the search itself is in Arabic). Letters are compared without diacritics and
// with the common spelling variants unified (أ إ آ -> ا, ة -> ه, ى -> ي), and an "ال" prefix is optional.
const AR = /[\u0600-\u06FF]/;
export const arNorm = (s) => String(s ?? "").normalize("NFKD").replace(/[\u064B-\u065F\u0670\u0640]/g, "")
  .replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي").toLowerCase();
function arMatch(p, t) {
  if (!AR.test(t)) return false;
  if (!p._hayAr) { ensureArabicSearch(); return false; }
  const a = arNorm(t);
  return p._hayAr.includes(a) || (a.startsWith("ال") && a.length > 4 && p._hayAr.includes(a.slice(2)));
}
let wantAr = document.documentElement.lang === "ar" || AR.test(decodeURIComponent(location.search));
let arIndex;
export function ensureArabicSearch() {
  wantAr = true;
  if (cache) arIndex ??= cache.then(addArabic);
  return arIndex;
}
async function addArabic(cat) {
  const V = new URL(import.meta.url).search;
  const [ar, dict, disc] = await Promise.all([
    fetch("data/ai_content_ar.json").then((r) => (r.ok ? r.json() : { items: {} })).catch(() => ({ items: {} })),
    import(`./i18n-ar.js${V}`), import(`./discovery.js${V}`),
  ]);
  cat.products.forEach((p) => {
    const a = ar.items?.[p.sku];
    const g = disc.groupOf(p), colour = disc.parseTitle(p).colour;
    const words = [a?.description, ...(a?.features ?? []), ...(a?.tags ?? []), dict.CATEGORIES[p.categoryName], dict.BRAND_AR[p.brand],
      dict.GROUPS[disc.groupInfo(g)?.label], dict.GROUP_WORDS[g], colour && dict.COLOURS[colour],
      ...dict.NAME_WORDS.filter(([re]) => re.test(p.name)).map(([, w]) => w)];
    p._hayAr = arNorm(words.filter(Boolean).join(" "));
  });
  document.dispatchEvent(new CustomEvent("wf:search-index"));
}

/** Small relevance score used when a search term is present. */
// Listing order: Current Products first, then other website products, then Older Products.
export const tierRank = (p) => (p.tier === "current" ? 0 : p.tier === "older" ? 2 : 1);

export function relevance(p, q) {
  const nq = norm(q).trim();
  const name = norm(p.name);
  let s = 0;
  if (p.sku.toLowerCase() === nq || norm(p.model) === nq || p.ean === nq) s += 100;
  if (name.startsWith(nq)) s += 40;
  if (name.includes(nq)) s += 20;
  nq.split(/\s+/).forEach((t) => { if (name.includes(t)) s += 5; });
  return s;
}

export function whatsappLink(p, extra = "") {
  const model = p.model ? `, Model: ${p.model}` : "";
  const msg = `Hello Whitefield Trading, I'd like to enquire about: ${p.name} (SKU: ${p.sku}${model}). ${extra || "Please share price and availability."}`;
  return `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(msg)}`;
}

export const productUrl = (p) => p.url ?? `product.html?sku=${encodeURIComponent(p.sku)}`;

export function imageHTML(p, { eager = false, size = 400 } = {}) {
  if (p.image) {
    return `<img src="${esc(p.image)}" alt="${esc(p.name)}" width="${size}" height="${size}" decoding="async"${eager ? "" : ' loading="lazy"'}>`;
  }
  // Clean branded placeholder until an official image named <SKU>.jpg is added to images/products/
  return `<div class="ph" role="img" aria-label="${esc(p.name)}"><span class="ph-icon"><svg class="i" aria-hidden="true"><use href="#i-${esc(p.category)}"/></svg></span><span class="ph-brand">${esc(p.brand)}</span>${p.categoryName ? `<span class="ph-cat">${esc(p.categoryName)}</span>` : ""}</div>`;
}

/** Product card used on the Products page and in Related products: brand, name, Model and SKU lines, Price on request and WhatsApp Enquire. */
export function catalogCardHTML(p) {
  const codes = [p.model && `<span class="pcard-code"><span>Model</span> ${esc(p.model)}</span>`, `<span class="pcard-code"><span>SKU</span> ${esc(p.sku)}</span>`].filter(Boolean).join("");
  return `<li><article class="card pcard${p.image ? "" : " pcard-noimg"}">
  <div class="card-media pcard-media">${imageHTML(p)}</div>
  <div class="card-body pcard-body">
    <span class="card-brand">${esc(p.brand)}</span>
    <h3 class="card-title pcard-title"><a href="${productUrl(p)}" title="${esc(p.name)}">${esc(p.name)}</a></h3>
    <p class="pcard-meta">${codes}</p>
    <p class="pcard-price"><svg class="i" aria-hidden="true"><use href="#i-tag"/></svg>Price on request</p>
  </div>
  <div class="card-actions pcard-actions">
    <a class="btn btn-wa" href="${esc(whatsappLink(p))}" target="_blank" rel="noopener" aria-label="Enquire about ${esc(p.name)} on WhatsApp"><svg class="i" aria-hidden="true"><use href="#i-whatsapp"/></svg>Enquire</a>
  </div>
</article></li>`;
}

export function renderBrandStrip(el, brands, limit = 16) {
  if (!el) return;
  el.innerHTML = brands.slice(0, limit)
    .map((b) => `<li><a href="products.html?brand=${encodeURIComponent(b.name)}">${esc(b.name)} <small>${b.count}</small></a></li>`)
    .join("");
}
