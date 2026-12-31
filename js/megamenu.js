// "Browse categories" mega menu (demo, 25 Dec 2026). Built entirely from data/products.json, for every category:
// left: all catalogue categories; right: the selected category's sub-categories, every brand in each, and each brand's
// model families (a family with one product links to that product; a family with several opens the filtered list),
// plus up to 4 catalogue products that have a real photo. Nothing that is not in the catalogue is ever shown.
// Desktop: a wide panel under the menu bar; hovering or clicking a category updates the right side.
// Mobile: inside the menu drawer, tapping a category slides in its content, with a Back button.
import { loadCatalog, esc, productUrl, tierRank } from "./catalog.js?v=20261231brand3";
import { groupOf, siteMap } from "./discovery.js?v=20261231brand3";
import { menuGroups, crossGroups, menuGroupOf, inGroup, familyOf } from "./families.js?v=20261231brand3";

const ORDER = ["mobiles", "tablets", "computers", "audio", "cameras", "camera-accessories", "gaming", "home-lifestyle", "storage-office"];
const PICKS = 4;            // product photos per category (fewer when the category has fewer photographed products)
const FAMS_PER_BRAND = 8;   // longer lists end with "More models", which opens the full filtered list
const desktop = matchMedia("(min-width: 900px)");
const fine = matchMedia("(hover: hover) and (pointer: fine)");
const skuNum = (p) => Number(String(p.sku).replace(/\D/g, "")) || 0;
const byText = (a, b) => (/^other /i.test(a) - /^other /i.test(b)) || a.localeCompare(b, "en", { numeric: true, sensitivity: "base" });
const qs = (o) => Object.entries(o).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&amp;");

function buildModel(products, categories) {
  const map = siteMap(products);
  const brandPath = new Map(map.map((b) => [b.brand, b.path]));
  const rangePath = new Map();
  map.forEach((b) => b.ranges.forEach((r) => rangePath.set(`${b.brand}|${r.slug}`, r.path ?? b.path)));
  const catBySlug = new Map(categories.map((c) => [c.slug, c]));
  const cats = [...ORDER.filter((s) => catBySlug.has(s)), ...categories.map((c) => c.slug).filter((s) => !ORDER.includes(s))]; // any new category is included too

  return cats.map((slug) => {
    const own = products.filter((p) => p.category === slug);
    const groups = [
      ...menuGroups(slug).map((g) => ({ ...g, cross: false, products: own.filter((p) => menuGroupOf(p) === g.slug) })),
      ...crossGroups(slug).map((g) => ({ slug: g.slug, label: g.label, cross: true, products: products.filter((p) => inGroup(p, g.slug)) })),
    ].filter((g) => g.products.length).map((g) => {
      const base = { category: g.cross ? "" : slug, group: g.slug };
      const brands = new Map();
      g.products.forEach((p) => { if (!brands.has(p.brand)) brands.set(p.brand, []); brands.get(p.brand).push(p); });
      return {
        ...g, href: `products.html?${qs(base)}`,
        brands: [...brands].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])).map(([brand, ps]) => {
          const ranges = new Set(ps.map(groupOf));
          const fams = new Map();
          ps.forEach((p) => { const f = familyOf(p); if (!fams.has(f)) fams.set(f, []); fams.get(f).push(p); });
          return {
            brand,
            path: ranges.size === 1 ? rangePath.get(`${brand}|${[...ranges][0]}`) ?? brandPath.get(brand) : brandPath.get(brand),
            more: `products.html?${qs({ ...base, brand })}`,
            families: [...fams].sort((a, b) => byText(a[0], b[0])).map(([label, list]) => ({
              label, size: list.length,
              href: list.length === 1 ? productUrl(list[0]) : `products.html?${qs({ ...base, brand, family: label })}`,
            })),
          };
        }),
      };
    });

    // Product photos: only products with an image; one per model family and per image file; taken in turn from each
    // sub-category so the photos show the range; Current products and newest first.
    const ranked = (ps) => ps.filter((p) => p.image).sort((a, b) => tierRank(a) - tierRank(b) || skuNum(b) - skuNum(a));
    const queues = groups.filter((g) => !g.cross).map((g) => ranked(g.products)).filter((q) => q.length);
    const picks = [], fam = new Set(), imgs = new Set();
    while (picks.length < PICKS && queues.some((q) => q.length)) {
      for (const q of queues) {
        while (q.length) {
          const p = q.shift(); const k = `${p.brand}|${familyOf(p)}`;
          if (fam.has(k) || imgs.has(p.image)) continue;
          fam.add(k); imgs.add(p.image); picks.push(p); break;
        }
        if (picks.length >= PICKS) break;
      }
    }
    return { slug, name: catBySlug.get(slug).name, groups, picks };
  });
}

const arrow = '<svg class="i" aria-hidden="true"><use href="#i-arrow"/></svg>';
const famHTML = (f) => `<li><a href="${f.href}" data-i18n-skip>${esc(f.label)}</a></li>`;
const brandHTML = (b) => `
  <div class="mm-brand"><a class="mm-bname" href="${b.path}" data-i18n-skip>${esc(b.brand)}</a>
    <ul class="mm-fams">${b.families.slice(0, FAMS_PER_BRAND).map(famHTML).join("")}${b.families.length > FAMS_PER_BRAND ? `<li><a class="mm-more" href="${b.more}">More models</a></li>` : ""}</ul></div>`;

function paneHTML(c) {
  const groups = c.groups.map((g) => `
    <section class="mm-group"><a class="mm-gtitle" href="${g.href}">${esc(g.label)}</a>${g.brands.map(brandHTML).join("")}</section>`).join("");
  const picks = c.picks.length ? `
    <div class="mm-picks">
      <p class="mm-label">Featured products</p>
      <ul>${c.picks.map((p) => `<li><a class="mm-pick" href="${productUrl(p)}">
        <span class="mm-thumb"><img src="${esc(p.image)}" alt="" width="160" height="160" loading="lazy" decoding="async"></span>
        <span class="mm-pbrand" data-i18n-skip>${esc(p.brand)}</span><span class="mm-pname">${esc(p.name)}</span></a></li>`).join("")}</ul>
    </div>` : "";
  return `
    <button type="button" class="mm-back"><svg class="i" aria-hidden="true"><use href="#i-arrow"/></svg>All categories</button>
    <div class="mm-head"><p class="mm-title">${esc(c.name)}</p><a class="mm-all" href="products.html?category=${c.slug}">View all ${arrow}</a></div>
    <div class="mm-body${c.picks.length ? "" : " no-picks"}"><div class="mm-groups">${groups}</div>${picks}</div>`;
}

export async function initMegaMenu() {
  const menu = document.getElementById("cats-menu");
  const toggle = document.querySelector(".cats-toggle");
  const cats = document.querySelector(".cats");
  if (!menu || !toggle) return;
  const { products, categories } = await loadCatalog();
  const model = buildModel(products, categories);
  if (!model.length) return; // keep the plain category links

  menu.classList.add("mm");
  menu.innerHTML = `
    <div class="mm-cats" role="tablist" aria-orientation="vertical" aria-label="Categories">${model.map((c, i) => `
      <button type="button" class="mm-cat" role="tab" id="mm-tab-${c.slug}" aria-controls="mm-pane" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-cat="${c.slug}">
        <svg class="i" aria-hidden="true"><use href="#i-${c.slug}"/></svg><span>${esc(c.name)}</span></button>`).join("")}
    </div>
    <div class="mm-pane" id="mm-pane" role="tabpanel"></div>`;
  const pane = menu.querySelector(".mm-pane");
  const tabs = [...menu.querySelectorAll(".mm-cat")];
  const bySlug = new Map(model.map((c) => [c.slug, c]));
  let current = null;

  const select = (slug, { focus = false, sub = false } = {}) => {
    if (slug !== current) {
      current = slug;
      tabs.forEach((t) => { const on = t.dataset.cat === slug; t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1; });
      pane.setAttribute("aria-labelledby", `mm-tab-${slug}`);
      pane.innerHTML = paneHTML(bySlug.get(slug));
      pane.scrollTop = 0;
      pane.classList.remove("mm-in"); void pane.offsetWidth; pane.classList.add("mm-in"); // gentle fade on change
    }
    if (focus) menu.querySelector(`#mm-tab-${slug}`).focus();
    if (sub) { menu.classList.add("mm-sub"); pane.querySelector(".mm-back")?.focus(); }
  };
  select(model[0].slug);

  // left column: click (and keyboard) everywhere; hover on desktop with a short delay so a diagonal move to the right side does not switch
  let hoverT;
  tabs.forEach((t) => {
    t.addEventListener("click", () => select(t.dataset.cat, { sub: !desktop.matches }));
    t.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse" || !desktop.matches) return;
      clearTimeout(hoverT); hoverT = setTimeout(() => select(t.dataset.cat), 90);
    });
    t.addEventListener("pointerleave", () => clearTimeout(hoverT));
    t.addEventListener("keydown", (e) => {
      const i = tabs.indexOf(t);
      const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      select(tabs[(to + tabs.length) % tabs.length].dataset.cat, { focus: true });
    });
  });
  pane.addEventListener("click", (e) => {
    if (e.target.closest(".mm-back")) { menu.classList.remove("mm-sub"); menu.querySelector(`#mm-tab-${current}`).focus(); }
  });

  // open on hover of "Browse categories" (desktop mouse only); clicking still toggles; app.js closes it on outside click / Escape
  const setOpen = (open) => toggle.setAttribute("aria-expanded", String(open));
  let openT, closeT;
  cats.addEventListener("pointerenter", (e) => {
    if (e.pointerType !== "mouse" || !desktop.matches || !fine.matches) return;
    clearTimeout(closeT); openT = setTimeout(() => setOpen(true), 140);
  });
  cats.addEventListener("pointerleave", (e) => {
    if (e.pointerType !== "mouse" || !desktop.matches) return;
    clearTimeout(openT); closeT = setTimeout(() => { if (!cats.contains(document.activeElement)) setOpen(false); }, 260);
  });
  // when the menu closes, return to the category list (mobile) for next time
  new MutationObserver(() => { if (toggle.getAttribute("aria-expanded") !== "true") menu.classList.remove("mm-sub"); })
    .observe(toggle, { attributes: true, attributeFilter: ["aria-expanded"] });
  // keep the panel inside the window
  const fit = () => menu.style.setProperty("--mm-max", `${Math.max(320, innerHeight - menu.getBoundingClientRect().top - 16)}px`);
  toggle.addEventListener("click", () => requestAnimationFrame(fit));
  cats.addEventListener("pointerenter", () => setTimeout(fit, 150));
  addEventListener("resize", fit);
}
