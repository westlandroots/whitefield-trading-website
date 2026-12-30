// Shared product card: brand pages, All products and Related products all use this one design.
import { esc, imageHTML, productUrl, whatsappLink } from "./catalog.js?v=20261230specs3";
import { keySpecs, shortDescription } from "./discovery.js?v=20261230specs3";

/** Photo, brand, name (2 lines), Model and SKU, up to 4 spec chips read from the title, one line of description,
 *  then Request a quote + WhatsApp. The whole card opens the product page. */
export function productCardHTML(p) {
  const desc = shortDescription(p, 100);
  const specs = keySpecs(p);
  const codes = [p.model && `<span><b>Model</b> ${esc(p.model)}</span>`, `<span><b>SKU</b> ${esc(p.sku)}</span>`].filter(Boolean).join("");
  return `<li><article class="card dcard">
    <a class="dcard-media" href="${productUrl(p)}" tabindex="-1" aria-hidden="true">${imageHTML(p)}</a>
    <div class="dcard-body">
      <span class="card-brand">${esc(p.brand)}</span>
      <h3 class="dcard-title"><a href="${productUrl(p)}">${esc(p.name)}</a></h3>
      <p class="dcard-codes">${codes}</p>
      ${p.details_pending && !p.specs ? `<span class="dcard-pending">Details pending</span>` : ""}
      ${specs.length ? `<ul class="dcard-specs">${specs.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}${desc ? `<p class="dcard-desc">${esc(desc)}</p>` : ""}
    </div>
    <div class="dcard-actions">
      <a class="btn btn-green" href="contact.html?sku=${encodeURIComponent(p.sku)}">Request a quote</a>
      <a class="btn btn-wa dcard-wa" href="${esc(whatsappLink(p))}" target="_blank" rel="noopener" aria-label="Enquire about ${esc(p.name)} on WhatsApp"><svg class="i" aria-hidden="true"><use href="#i-whatsapp"/></svg></a>
    </div>
  </article></li>`;
}
