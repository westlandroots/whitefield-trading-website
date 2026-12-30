// Product detail template (Page 3 redesign demo, 28 Dec 2026). One template for every product page:
// the static <sku>.html pages carry data-sku on <html>; product.html?sku= also works.
// Everything shown comes from data/products.json and the approved descriptions in data/ai_content.json.
// Nothing is invented: no prices, stock, ratings, delivery or warranty claims; missing details say "Details pending".
import { loadCatalog, imageHTML, whatsappLink, esc, productUrl, tierRank } from "../catalog.js?v=20261230specs3";
import { CONFIG } from "../config.js?v=20261230specs3";
import { specRows, variantsOf, swatch, groupOf, groupInfo, siteMap, parseTitle, keySpecs } from "../discovery.js?v=20261230specs3";
import { familyOf, shortName } from "../families.js?v=20261230specs3";

const $ = (id) => document.getElementById(id);
const icon = (name) => `<svg class="i" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const ZOOM_ICON = `<svg class="i" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M11 8v6M8 11h6"/></svg>`;
const BRIEF_ICON = `<svg class="i" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/></svg>`;
const BRAND_LABEL = { Honor: "HONOR", Asus: "ASUS" };
const brandName = (b) => BRAND_LABEL[b] ?? b;

// Sentences and highlights that make claims the company has not confirmed (stock, trade pricing, delivery, warranty)
// are left out of the approved descriptions; everything else is shown as approved.
const CLAIM = /\b(stock|stocked|trade|wholesale|discount|deliver|warrant|guarantee|in the uae|uae-wide|supplied|whitefield|contact us|whatsapp|quote|on request|enquir|genuine|authentic|listed under model)/i;
// highlights that only repeat the title, the model number or the colour (shown elsewhere on the page) are not repeated
const REPEAT = /^(model( number)?\b|sku\b|also available in\b|[\w\s()/-]{0,30}\b(colou?r|finish)( scheme| finish)?$)/i;
const cleanSentences = (text) => (text ?? "").split(/(?<=[.!?])\s+/).filter((s) => s && !CLAIM.test(s));
const cleanFeatures = (list, p) => {
  const seen = new Set();
  return (list ?? []).filter((f) => {
    const k = f.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const fw = f.toLowerCase().match(/[a-z0-9]{3,}/g) ?? [];
    const nameWords = new Set(p.name.toLowerCase().match(/[a-z0-9]{3,}/g) ?? []);
    if (fw.length && fw.every((w) => nameWords.has(w) || ["camera", "speaker", "headphones", "the", "and", "with", "from"].includes(w))) return false;
    if (CLAIM.test(f) || REPEAT.test(f.trim()) || seen.has(k) || k === p.name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()) return false;
    seen.add(k); return true;
  });
};

// Extra rows for products without a category template (home and lifestyle, accessories, storage, gaming):
// only values written in the catalogue title are read; nothing is estimated.
function extraRows(p) {
  const n = p.name, rows = [];
  const range = groupInfo(groupOf(p))?.label;
  const cap = n.match(/\b(\d+(?:\.\d+)?)\s?(L|Litres?|Liters?)\b/i); if (cap) rows.push(["Capacity", `${cap[1]} L`]);
  const watt = n.match(/\b(\d{3,4})\s?W\b/); if (watt) rows.push(["Power", `${watt[1]} W`]);
  const inOne = n.match(/\b(\d+)-in-1\b/i); if (inOne) rows.push(["Functions", `${inOne[1]}-in-1`]);
  const region = n.match(/\((Middle East|International|UAE) Version\)/i); if (region && !p.specs?.region) rows.push(["Region version", `${region[1]} version`]);
  return rows;
}

const miniCard = (x, current) => `<li><article class="pdx-mini${current ? " is-current" : ""}">
  <div class="pdx-mini-media">${imageHTML(x, { size: 320 })}</div>
  <div class="pdx-mini-body">
    <span class="pdx-mini-brand" data-i18n-skip>${esc(brandName(x.brand))}</span>
    <h3 class="pdx-mini-title"><a href="${productUrl(x)}">${esc(x.name)}</a></h3>
    <p class="pdx-mini-code">SKU <b>${esc(x.sku)}</b></p>
    <span class="pdx-mini-cta">${current ? "Viewing now" : `View details ${icon("arrow")}`}</span>
  </div></article></li>`;

const section = (id, eyebrow, title, body, link = "") => `<section id="${id}" class="pdx-sec" aria-labelledby="${id}-h">
  <div class="container"><div class="pdx-sec-head"><div><p class="pdx-eyebrow">${eyebrow}</p><h2 id="${id}-h">${title}</h2></div>${link}</div>${body}</div></section>`;

export async function init() {
  const { products, bySku } = await loadCatalog();
  const root = $("product-root");
  const sku = (document.documentElement.dataset.sku ?? new URLSearchParams(location.search).get("sku") ?? "").trim().toUpperCase();
  const p = bySku.get(sku);

  if (!p) {
    document.title = "Product not found | Whitefield Trading Co. L.L.C.";
    document.head.insertAdjacentHTML("beforeend", '<meta name="robots" content="noindex">');
    root.innerHTML = `<div class="empty"><h1>We couldn't find that product</h1>
      <p>The link may be out of date. Browse the full range or ask us on WhatsApp.</p>
      <div class="empty-actions"><a class="btn btn-green" href="products.html">Browse products</a>
      <a class="btn btn-light" href="contact.html">Contact us</a></div></div>`;
    return;
  }

  // ----- text: approved description without unconfirmed claims; a neutral line otherwise
  const sentences = cleanSentences(p.ai?.description);
  const features = cleanFeatures(p.ai?.features, p);
  // search-engine description (meta tag and structured data): the same claim-free sentences, or the neutral line
  const seoDescription = sentences.length ? sentences.join(" ") : `${p.name} from ${p.brand}. Ask Whitefield Trading Co. L.L.C., Dubai, for price and availability.`;
  const url = `${CONFIG.siteUrl}/${productUrl(p)}`;
  if (!document.documentElement.dataset.sku) { // generic template only: static pages carry their own head tags
    document.title = p.ai?.seo_title ?? `${p.name} | Whitefield Trading`;
    document.querySelector('meta[name="description"]')?.setAttribute("content", seoDescription.slice(0, 300));
    document.querySelector('link[rel="canonical"]')?.setAttribute("href", url);
  }
  const ld = { "@context": "https://schema.org", "@type": "Product", name: p.name, sku: p.sku, description: seoDescription,
    brand: { "@type": "Brand", name: p.brand }, category: p.categoryName, url,
    ...(p.model && { mpn: p.model }), ...(p.ean && { gtin: p.ean }), ...(p.image && { image: `${CONFIG.siteUrl}/${p.image}` }) };
  document.querySelectorAll('script[type="application/ld+json"]').forEach((el) => el.remove());
  const ldEl = document.createElement("script"); ldEl.type = "application/ld+json"; ldEl.textContent = JSON.stringify(ld); document.head.appendChild(ldEl);

  // ----- breadcrumb: Home / Products / Category / Brand / Product
  const bm = siteMap(products).find((x) => x.brand === p.brand);
  const brandHref = `products.html?category=${encodeURIComponent(p.category)}&brand=${encodeURIComponent(p.brand)}`;
  const brandPage = bm?.path ?? `products.html?brand=${encodeURIComponent(p.brand)}`;
  const sep = '<span aria-hidden="true">/</span>';
  $("crumbs").innerHTML = `<a href="index.html">Home</a>${sep}<a href="products.html">Products</a>${sep}` +
    `<a href="products.html?category=${esc(p.category)}">${esc(p.categoryName)}</a>${sep}<a href="${esc(brandHref)}" data-i18n-skip>${esc(brandName(p.brand))}</a>${sep}` +
    `<span aria-current="page" class="crumb-current" title="${esc(p.name)}" data-i18n-skip>${esc(p.name)}</span>`;
  // on narrow screens the trail scrolls sideways: start at the end, where the product name is
  const crumbs = $("crumbs");
  requestAnimationFrame(() => { crumbs.scrollLeft = document.dir === "rtl" ? -crumbs.scrollWidth : crumbs.scrollWidth; });

  // ----- gallery: every genuine image of this exact product (one per product today; extra images in p.images are supported)
  const images = [p.image, ...(p.images ?? [])].filter(Boolean);
  const galleryHTML = images.length ? `
    <div class="pdx-stage" id="pdx-stage">
      <div class="pdx-track" id="pdx-track">${images.map((src, i) => `<figure class="pdx-slide" data-i="${i}">
        <img src="${esc(src)}" alt="${esc(p.name)}${images.length > 1 ? ` (image ${i + 1} of ${images.length})` : ""}" width="800" height="800" decoding="async"${i ? ' loading="lazy"' : ' fetchpriority="high"'}></figure>`).join("")}</div>
      <button type="button" class="pdx-zoom-btn" id="pdx-zoom-btn" aria-label="Enlarge image">${ZOOM_ICON}</button>
      ${images.length > 1 ? `<button type="button" class="pdx-nav-btn prev" aria-label="Previous image">‹</button><button type="button" class="pdx-nav-btn next" aria-label="Next image">›</button>` : ""}
    </div>
    ${images.length > 1 ? `<ul class="pdx-thumbs" aria-label="Product images">${images.map((src, i) => `<li><button type="button" class="pdx-thumb${i ? "" : " is-active"}" data-i="${i}" aria-label="Show image ${i + 1}"><img src="${esc(src)}" alt="" width="96" height="96" loading="lazy"></button></li>`).join("")}</ul>` : ""}
    <p class="pdx-gallery-note">${images.length > 1 ? "Select a thumbnail or swipe to see more." : (matchMedia("(hover: hover) and (pointer: fine)").matches ? "Hover to zoom, or select the image to enlarge it." : "Tap the image to enlarge it.")}</p>`
    : `<div class="pdx-stage is-empty">${imageHTML(p, { eager: true, size: 640 })}</div>
       <p class="pdx-gallery-note">Photo not yet available for this product. Ask us and we can share details.</p>`;

  // ----- variants: other SKUs of the same product; each option opens its own product page
  const variants = variantsOf(p, products);
  const variantHTML = !variants ? "" : `<div class="pdx-variants">${variants.map((d) => `<div class="pdx-vdim">
      <p class="pdx-vlabel">${d.label}: <strong>${esc(d.current)}</strong></p>
      <ul class="pdx-vopts${d.dim === "colour" ? " is-swatch" : ""}">${d.options.map((o) => {
        const cur = o.value === d.current;
        const note = o.exact ? "" : ` (other details differ: SKU ${o.product.sku})`;
        const inner = d.dim === "colour" ? `<span class="sw" style="background:${swatch(o.value)}"></span><span class="pdx-vname">${esc(o.value)}</span>` : esc(o.value);
        return `<li><a class="pdx-vopt${cur ? " is-current" : ""}" href="${productUrl(o.product)}"${o.product.image ? ` data-img="${esc(o.product.image)}"` : ""}${cur ? ' aria-current="true"' : ""} title="${esc(o.value + note)}">${inner}</a></li>`;
      }).join("")}</ul></div>`).join("")}
      <p class="pdx-vnote">Each option is a separate product with its own SKU.</p></div>`;

  // ----- enquiry messages carry the product name, SKU, model and the selected variant
  const t = parseTitle(p);
  const variantText = [t.colour && `Colour: ${t.colour}`, t.ram && `Memory: ${t.ram}`, t.storage && `Storage: ${t.storage}`, t.keyboard && `Keyboard: ${t.keyboard}`].filter(Boolean).join(", ");
  const waSingle = whatsappLink(p, `${variantText ? `${variantText}. ` : ""}Please share price and availability.`);
  const bizHref = `contact.html?sku=${encodeURIComponent(p.sku)}&type=business#enquiry-form`;
  const formHref = `contact.html?sku=${encodeURIComponent(p.sku)}#enquiry-form`;
  const stockKnown = p.stock_confirmed === true;
  const chips = keySpecs(p);
  const codes = [["Model", p.model], ["SKU", p.sku], ["Model ID", p.model_id]].filter(([, v]) => v);
  const lead = sentences.slice(0, 2).map((x) => `<span>${esc(x)}</span>`).join(" ");

  root.innerHTML = `
    <div class="pdx-gallery">${galleryHTML}</div>
    <div class="pdx-info">
      <div class="pdx-tags">
        <a class="pdx-brand" href="${esc(brandPage)}" data-i18n-skip>${esc(brandName(p.brand))}</a>
        <a class="pdx-cat" href="products.html?category=${esc(p.category)}">${esc(p.categoryName)}</a>
      </div>
      <h1 class="pdx-title">${esc(p.name)}</h1>
      <dl class="pdx-codes">${codes.map(([k, v]) => `<div><dt>${k}</dt><dd data-i18n-skip>${esc(v)}</dd></div>`).join("")}</dl>
      ${chips.length ? `<ul class="pdx-chips" aria-label="Key details">${chips.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>` : ""}
      ${lead ? `<p class="pdx-lead">${lead}</p>` : ""}
      ${variantHTML}
      <div class="pdx-buy">
        <div class="pdx-buy-row">
          <div class="pdx-price"><span class="pdx-k">Price</span><strong>Price on request</strong></div>
          <div class="pdx-avail"><span class="pdx-k">Availability</span><strong>${stockKnown ? "In stock" : "Availability on request"}</strong></div>
        </div>
        <div class="pdx-acts">
          <a class="btn btn-lg pdx-btn-single" href="${esc(waSingle)}" target="_blank" rel="noopener">${icon("whatsapp")}<span>Enquire About This Product</span></a>
          <a class="btn btn-lg pdx-btn-biz" href="${esc(bizHref)}">${BRIEF_ICON}<span>Business / Bulk Enquiry</span></a>
        </div>
        <p class="pdx-buy-alt">Prefer email? <a href="${esc(formHref)}">Send an enquiry form</a> with this product already filled in.</p>
        <ul class="pdx-trust">
          <li>${icon("tag")}Prices shared on request</li>
          <li>${icon("box")}Availability confirmed when you enquire</li>
          <li>${icon("check")}Single units or business quantities</li>
        </ul>
      </div>
    </div>`;

  // ----- sections below the product
  const out = [];
  const nav = [];
  // Overview
  const pending = p.details_pending && !p.specs;
  const factRows = [["Brand", brandName(p.brand)], ["Category", p.categoryName], ["Product type", groupInfo(groupOf(p))?.label], ...[...specRows(p).rows, ...extraRows(p)].slice(0, 4)]
    .filter(([, v]) => v && v !== "Other");
  const overview = `<div class="pdx-ov">
      <div class="pdx-ov-main">
        ${sentences.length ? `<div class="pdx-ov-text">${sentences.map((s) => `<span>${esc(s)}</span>`).join(" ")}</div>` : ""}
        ${features.length ? `<h3>Key features</h3><ul class="pdx-feat">${features.map((f) => `<li>${icon("check")}<span>${esc(f)}</span></li>`).join("")}</ul>` : ""}
        ${!sentences.length && !features.length && p.specs ? `<p class="pdx-ov-note">Key specifications are listed below. <a href="#pdx-specs">See specifications</a> or <a href="${esc(formHref)}">ask us</a> for anything else.</p>` : ""}
        ${!sentences.length && !features.length && !p.specs ? `<div class="pdx-pending"><strong>Details pending.</strong> A full description for this product has not been added yet. We only show confirmed information. <a href="${esc(formHref)}">Ask us</a> and we'll share the details.</div>` : ""}
        ${pending && (sentences.length || features.length) ? `<p class="pdx-pending-sm">Full specifications for this product are still being added.</p>` : ""}
      </div>
      <aside class="pdx-ov-side" aria-label="At a glance"><h3>At a glance</h3>
        <dl>${factRows.map(([k, v]) => `<div><dt>${k}</dt><dd><bdi dir="auto">${esc(v)}</bdi></dd></div>`).join("")}</dl>
      </aside></div>`;
  out.push(section("pdx-overview", "Product overview", "About this product", overview)); nav.push(["pdx-overview", "Overview"]);

  // Specifications
  const spec = specRows(p);
  const extras = extraRows(p).filter(([k]) => !spec.rows.some(([s]) => s === k));
  const tr = ([k, v]) => `<tr><th scope="row">${esc(k)}</th><td><bdi dir="auto">${esc(v)}</bdi></td></tr>`;
  const ident = [["Brand", brandName(p.brand)], ["Model", p.model], ["Model identifier", p.model_id], ["SKU", p.sku], ["EAN / barcode", p.ean], ["Category", p.categoryName], ["Range", groupInfo(groupOf(p))?.label]]
    .filter(([, v]) => v && v !== "Other");
  const techRows = [...spec.rows, ...extras];
  const specCards = [
    techRows.length || spec.missing.length ? `<div class="pdx-spec-card"><h3>Technical details</h3><table class="pdx-spec"><tbody>${techRows.map(tr).join("")}${spec.missing.map((k) => `<tr><th scope="row">${esc(k)}</th><td class="is-pending">Details pending</td></tr>`).join("")}</tbody></table></div>` : "",
    `<div class="pdx-spec-card"><h3>Product identification</h3><table class="pdx-spec"><tbody>${ident.map(tr).join("")}</tbody></table></div>`,
  ].join("");
  const specNote = spec.missing.length || !techRows.length
    ? `<p class="pdx-spec-note"><span>${techRows.length ? "“Details pending” means the detail is not in our catalogue yet." : "Technical details for this product are pending."}</span> <span>We only show confirmed information.</span> <a href="${esc(formHref)}">Ask us</a> <span>and we'll confirm it for you.</span></p>` : "";
  out.push(section("pdx-specs", "Technical specifications", "Specifications", `<div class="pdx-spec-grid">${specCards}</div>${specNote}`)); nav.push(["pdx-specs", "Specifications"]);

  // Available variants and other models in the same family
  const fam = familyOf(p);
  const family = products.filter((x) => x.brand === p.brand && x.category === p.category && familyOf(x) === fam)
    .sort((a, b) => (a.sku === p.sku ? -1 : b.sku === p.sku ? 1 : 0) || tierRank(a) - tierRank(b) || a.name.localeCompare(b.name, "en", { numeric: true }));
  const shown = new Set([p.sku]);
  if (family.length > 1) {
    family.slice(0, 8).forEach((x) => shown.add(x.sku));
    out.push(section("pdx-variants", "Available options", `${esc(brandName(p.brand))} ${esc(fam)} options`, `<ul class="pdx-row">${family.slice(0, 8).map((x) => miniCard(x, x.sku === p.sku)).join("")}</ul>`,
      family.length > 8 ? `<a class="pdx-link" href="products.html?brand=${encodeURIComponent(p.brand)}&family=${encodeURIComponent(fam)}">View all ${icon("arrow")}</a>` : ""));
    nav.push(["pdx-variants", "Options"]);
  }

  // Related products: same category and product type first, then the same category; similar names rank higher
  const words = (s) => new Set(s.toLowerCase().match(/[a-z]{4,}/g) ?? []);
  const mine = words(p.name);
  const sim = (x) => [...words(x.name)].filter((w) => mine.has(w)).length;
  const g = groupOf(p);
  const related = products.filter((x) => x.category === p.category && !shown.has(x.sku) && familyOf(x) !== fam)
    .sort((a, b) => (groupOf(b) === g) - (groupOf(a) === g) || sim(b) - sim(a) || tierRank(a) - tierRank(b) || (!!b.image - !!a.image) || a.name.localeCompare(b.name))
    .filter((x, i, arr) => arr.findIndex((y) => familyOf(y) === familyOf(x) && y.brand === x.brand) === i) // one per model family
    .slice(0, 4);
  related.forEach((x) => shown.add(x.sku));
  if (related.length) {
    out.push(section("pdx-related", "You may also consider", `Related ${esc(p.categoryName)}`, `<ul class="pdx-row">${related.map((x) => miniCard(x)).join("")}</ul>`,
      `<a class="pdx-link" href="products.html?category=${esc(p.category)}">View category ${icon("arrow")}</a>`));
    nav.push(["pdx-related", "Related"]);
  }

  // More from this brand: other categories first, so it does not repeat the related products
  const brandMore = products.filter((x) => x.brand === p.brand && !shown.has(x.sku))
    .sort((a, b) => (a.category === p.category) - (b.category === p.category) || tierRank(a) - tierRank(b) || (!!b.image - !!a.image) || a.name.localeCompare(b.name))
    .filter((x, i, arr) => arr.findIndex((y) => familyOf(y) === familyOf(x)) === i)
    .slice(0, 4);
  if (brandMore.length) {
    out.push(section("pdx-brand", "From the same brand", `More from ${esc(brandName(p.brand))}`, `<ul class="pdx-row">${brandMore.map((x) => miniCard(x)).join("")}</ul>`,
      `<a class="pdx-link" href="${esc(brandPage)}"><span>View all ${esc(brandName(p.brand))} products</span>${icon("arrow")}</a>`));
    nav.push(["pdx-brand", "More from brand"]);
  }

  // Compact business band (no pricing, discount or stock promises)
  const band = `<section class="pdx-bizband" aria-label="Business enquiries"><div class="container"><div class="pdx-bizband-in">
      <div><p class="pdx-eyebrow">Business customers</p><h2>Need this product in quantity, or several products?</h2>
      <p>Send the SKUs and quantities you need. The Whitefield team will reply with prices and availability.</p></div>
      <div class="pdx-bizband-acts"><a class="btn btn-gold btn-lg" href="${esc(bizHref)}">${BRIEF_ICON}Business / Bulk Enquiry</a>
      <a class="btn btn-lg pdx-btn-ghost" href="${esc(waSingle)}" target="_blank" rel="noopener">${icon("whatsapp")}WhatsApp us</a></div></div></div></section>`;

  const navHTML = `<nav class="pdx-tabs" id="pdx-tabs" aria-label="On this page"><div class="container"><ul>${nav.map(([id, label], i) => `<li><a href="#${id}"${i ? "" : ' class="is-active"'}>${label}</a></li>`).join("")}</ul></div></nav>`;
  $("pdx-sections").innerHTML = navHTML + out.join("");
  $("pdx-sections").insertAdjacentHTML("afterend", band); // after the tabs' section, so the tabs stop before it

  // the phone's bottom WhatsApp button asks about this product
  document.querySelector('.mobile-cta a[href^="https://wa.me/"]')?.setAttribute("href", waSingle);

  setupGallery(p, images);
  document.querySelectorAll(".pdx-mini-media img").forEach((img) => applyTone(img, img.parentElement));
  setupVariantPreview(root);
  setupTabs(nav.map(([id]) => id));
}

// photos shot on a light grey or off-white background: the frame takes the photo's own corner colour,
// so the picture blends in instead of showing as a box (the photo itself is not changed)
function applyTone(img, box) {
  const run = () => {
    try {
      const c = document.createElement("canvas"); c.width = c.height = 8;
      const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0, 8, 8);
      const px = [[0, 0], [7, 0], [0, 7], [7, 7]].map(([a, b]) => x.getImageData(a, b, 1, 1).data);
      const same = px.every((q) => Math.abs(q[0] - px[0][0]) < 6 && Math.abs(q[1] - px[0][1]) < 6 && Math.abs(q[2] - px[0][2]) < 6 && q[3] > 250);
      if (same && px[0][0] > 200 && px[0][1] > 200 && px[0][2] > 200) {
        box.style.setProperty("--pdx-tone", `rgb(${px[0][0]},${px[0][1]},${px[0][2]})`); box.classList.add("has-tone");
      }
    } catch { /* keep the default frame */ }
  };
  if (img.complete && img.naturalWidth) run(); else img.addEventListener("load", run, { once: true });
}

// ----- gallery: hover zoom (desktop), enlarge dialog, thumbnails, arrows and swipe when there is more than one image
function setupGallery(p, images) {
  const stage = $("pdx-stage"), track = $("pdx-track");
  if (!stage || !track) return;
  let index = 0;
  const first = track.querySelector("img");
  if (first) applyTone(first, stage);
  const go = (i) => {
    index = (i + images.length) % images.length;
    track.scrollTo({ left: track.clientWidth * index * (document.dir === "rtl" ? -1 : 1), behavior: "smooth" });
    document.querySelectorAll(".pdx-thumb").forEach((b, j) => b.classList.toggle("is-active", j === index));
  };
  document.querySelectorAll(".pdx-thumb").forEach((b) => b.addEventListener("click", () => go(+b.dataset.i)));
  stage.querySelector(".prev")?.addEventListener("click", () => go(index - 1));
  stage.querySelector(".next")?.addEventListener("click", () => go(index + 1));
  track.addEventListener("scroll", () => {
    const i = Math.round(Math.abs(track.scrollLeft) / track.clientWidth);
    if (i !== index && i < images.length) { index = i; document.querySelectorAll(".pdx-thumb").forEach((b, j) => b.classList.toggle("is-active", j === index)); }
  }, { passive: true });

  // hover zoom follows the pointer (mouse only; touch devices use the enlarge view)
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (fine) {
    track.addEventListener("pointermove", (e) => {
      const img = track.querySelectorAll(".pdx-slide img")[index]; if (!img) return;
      const r = img.getBoundingClientRect();
      img.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`;
      stage.classList.add("is-zooming");
    });
    track.addEventListener("pointerleave", () => stage.classList.remove("is-zooming"));
  }

  // enlarge dialog
  const dlg = document.createElement("dialog");
  dlg.className = "pdx-lightbox";
  dlg.setAttribute("aria-label", `${p.name}: enlarged image`);
  document.body.appendChild(dlg);
  const show = () => {
    dlg.innerHTML = `<button type="button" class="pdx-lb-close" aria-label="Close">${icon("close")}</button>
      <img src="${esc(images[index])}" alt="${esc(p.name)}">
      ${images.length > 1 ? `<button type="button" class="pdx-nav-btn prev" aria-label="Previous image">‹</button><button type="button" class="pdx-nav-btn next" aria-label="Next image">›</button><p class="pdx-lb-count">${index + 1} / ${images.length}</p>` : ""}`;
    dlg.querySelector(".pdx-lb-close").onclick = () => dlg.close();
    dlg.querySelector(".prev")?.addEventListener("click", () => { go(index - 1); show(); });
    dlg.querySelector(".next")?.addEventListener("click", () => { go(index + 1); show(); });
    const tone = stage.style.getPropertyValue("--pdx-tone");
    dlg.style.background = tone && index === 0 ? tone : "#fff";
    if (!dlg.open) dlg.showModal();
  };
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  $("pdx-zoom-btn").addEventListener("click", show);
  track.addEventListener("click", show);
}

// pointing at (or focusing) a colour shows that variant's real photo; clicking opens its own page
function setupVariantPreview(root) {
  const img = root.querySelector(".pdx-slide img");
  if (!img) return;
  const original = img.getAttribute("src");
  root.querySelectorAll(".pdx-vopts.is-swatch .pdx-vopt[data-img]").forEach((a) => {
    const on = () => { img.src = a.dataset.img; }, off = () => { img.src = original; };
    a.addEventListener("mouseenter", on); a.addEventListener("focus", on);
    a.addEventListener("mouseleave", off); a.addEventListener("blur", off);
  });
}

// section tabs: highlight the section in view; sit below the sticky header
function setupTabs(ids) {
  const tabs = $("pdx-tabs");
  if (!tabs) return;
  const header = document.querySelector(".site-header");
  // the header shrinks or slides as the page scrolls: the tabs follow its visible bottom edge
  let last = -1, queued = false;
  const setTop = () => {
    queued = false;
    // the visible part only: the menu row slides up and is hidden while the header box keeps its height
    const parts = header ? [...header.children].filter((c) => getComputedStyle(c).visibility !== "hidden") : [];
    const b = Math.max(0, Math.round(Math.max(0, ...parts.map((c) => c.getBoundingClientRect().bottom))));
    if (b !== last) { last = b; document.documentElement.style.setProperty("--pdx-hdr", `${b}px`); }
  };
  setTop();
  addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(setTop); } }, { passive: true });
  addEventListener("resize", setTop);
  if (header && "ResizeObserver" in window) new ResizeObserver(setTop).observe(header);
  const links = [...tabs.querySelectorAll("a")];
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      links.forEach((l) => l.classList.toggle("is-active", l.getAttribute("href") === `#${en.target.id}`));
    });
  }, { rootMargin: "-40% 0px -55% 0px" });
  ids.forEach((id) => { const el = $(id); if (el) io.observe(el); });
}
