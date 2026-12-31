// Header search suggestions (31 Dec 2026): as the visitor types (2+ letters), a list under the search box shows matching
// brands, categories and up to 6 products from the catalogue, plus "See all results". Runs on every page.
// Keyboard: Up / Down move through the list, Enter opens the highlighted item (or searches as before), Escape closes it.
import { loadCatalog, esc, matchesQuery, relevance, tierRank, productUrl } from "./catalog.js?v=20261231brand3";
import { siteMap } from "./discovery.js?v=20261231brand3";

const MAX_PRODUCTS = 6, MAX_BRANDS = 3, MAX_CATS = 2;
const fold = (s) => String(s ?? "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9؀-ۿ]+/g, " ").trim();
const BRAND_LABEL = { Honor: "HONOR", Asus: "ASUS" };
const skuNum = (p) => parseInt(p.sku.slice(1), 10) || 0; // newer products have higher SKU numbers

export function initSearchSuggest() {
  const form = document.querySelector(".header-search");
  const input = document.getElementById("header-q");
  if (!form || !input) return;

  const box = document.createElement("div");
  box.className = "ss-box";
  box.id = "ss-box";
  box.hidden = true;
  form.append(box);
  input.setAttribute("role", "combobox");
  input.setAttribute("aria-autocomplete", "list");
  input.setAttribute("aria-controls", "ss-box");
  input.setAttribute("aria-expanded", "false");

  let ready, brands = [], timer = 0, active = -1, opts = [];
  const load = () => (ready ??= loadCatalog().then((c) => {
    brands = siteMap(c.products).map((b) => ({ name: BRAND_LABEL[b.brand] ?? b.brand, key: fold(b.brand), path: b.path }));
    return c;
  }));

  const close = () => {
    box.hidden = true; box.innerHTML = ""; opts = []; active = -1;
    input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant");
  };
  const setActive = (n) => {
    opts.forEach((o) => o.removeAttribute("aria-selected"));
    active = opts.length ? (n + opts.length) % opts.length : -1;
    if (active < 0) { input.removeAttribute("aria-activedescendant"); return; }
    opts[active].setAttribute("aria-selected", "true");
    opts[active].scrollIntoView({ block: "nearest" });
    input.setAttribute("aria-activedescendant", opts[active].id);
  };

  async function render() {
    const q = input.value.trim();
    if (q.length < 2) return close();
    const c = await load();
    if (input.value.trim() !== q) return; // the visitor kept typing
    const fq = fold(q);
    const bHits = brands.filter((b) => b.key.startsWith(fq) || b.key.split(" ").some((w) => w.startsWith(fq)) || (fq.length > 2 && fq.startsWith(b.key + " "))).slice(0, MAX_BRANDS);
    const cHits = c.categories.filter((k) => fold(k.name).split(" ").some((w) => w.length > 2 && w.startsWith(fq))).slice(0, MAX_CATS);
    const pHits = c.products.filter((p) => matchesQuery(p, q))
      .sort((a, b) => relevance(b, q) - relevance(a, q) || tierRank(a) - tierRank(b) || (b.image ? 1 : 0) - (a.image ? 1 : 0) || skuNum(b) - skuNum(a))
      .slice(0, MAX_PRODUCTS);
    const all = `products.html?q=${encodeURIComponent(q)}`;
    let n = 0;
    const opt = (href, inner, cls = "") => `<a class="ss-opt ${cls}" id="ss-o-${n++}" role="option" href="${href}">${inner}</a>`;
    const group = (title, html) => html ? `<div class="ss-group" role="group" aria-label="${esc(title)}"><p class="ss-h" aria-hidden="true">${esc(title)}</p>${html}</div>` : "";
    box.innerHTML = `<div class="ss-list" role="listbox" aria-label="Search suggestions">`
      + group("Brands", bHits.map((b) => opt(b.path, `<span class="ss-chip" data-i18n-skip>${esc(b.name)}</span>`, "ss-brand")).join(""))
      + group("Categories", cHits.map((k) => opt(`products.html?category=${encodeURIComponent(k.slug)}`, `<svg class="i" aria-hidden="true"><use href="#i-${esc(k.slug)}"/></svg><span>${esc(k.name)}</span>`, "ss-cat")).join(""))
      + group("Products", pHits.map((p) => opt(productUrl(p),
        `<span class="ss-thumb">${p.image ? `<img src="${esc(p.image)}" alt="" width="48" height="48" loading="lazy" decoding="async">` : `<svg class="i" aria-hidden="true"><use href="#i-${esc(p.category)}"/></svg>`}</span>`
        + `<span class="ss-text"><span class="ss-brandname" data-i18n-skip>${esc(BRAND_LABEL[p.brand] ?? p.brand)}</span><span class="ss-name">${esc(p.name)}</span></span>`, "ss-prod")).join(""))
      + (pHits.length || bHits.length || cHits.length ? "" : `<p class="ss-none">No matching products</p>`)
      + opt(all, `<svg class="i" aria-hidden="true"><use href="#i-search"/></svg><span>See all results</span>`, "ss-all")
      + `</div>`;
    opts = [...box.querySelectorAll(".ss-opt")];
    box.hidden = false;
    input.setAttribute("aria-expanded", "true");
    setActive(-1);
  }

  input.addEventListener("focus", () => { load(); if (input.value.trim().length >= 2) render(); });
  input.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(render, 120); });
  input.addEventListener("keydown", (e) => {
    if (box.hidden) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive(active + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive(active < 0 ? opts.length - 1 : active - 1); }
    else if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "Enter" && active >= 0) { e.preventDefault(); location.href = opts[active].getAttribute("href"); }
  });
  document.addEventListener("click", (e) => { if (!form.contains(e.target)) close(); });
  form.addEventListener("focusout", (e) => { if (!form.contains(e.relatedTarget)) setTimeout(() => { if (!form.contains(document.activeElement)) close(); }, 150); });
  // Arabic search words load a moment later: refresh an open list when they arrive
  document.addEventListener("wf:search-index", () => { if (!box.hidden) render(); });
}
