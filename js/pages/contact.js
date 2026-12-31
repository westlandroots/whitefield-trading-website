// Contact page: one enquiry form with three enquiry types (individual product, business / bulk, general).
//  - Only the fields of the chosen type are active (the other groups are hidden and disabled).
//  - If CONFIG.formEndpoint is set (e.g. a Formspree URL) the enquiry is POSTed there.
//  - Otherwise "Send enquiry" opens the visitor's email app with the enquiry filled in (mailto),
//    and "Send on WhatsApp instead" opens WhatsApp with the same text. Nothing is sent until the visitor presses Send there.
import { CONFIG } from "../config.js?v=20261231brand3";
import { loadCatalog, esc, imageHTML, productUrl } from "../catalog.js?v=20261231brand3";
import { t } from "../i18n.js?v=20261231brand3";

const MAX_ITEMS = 10;
const TYPES = ["individual", "business", "general"];
const TYPE_LABEL = { individual: "Individual Product Enquiry", business: "Business / Bulk Enquiry", general: "General Enquiry" };
const INTRO = {
  individual: "Tell us which product you are interested in and how we can reach you.",
  business: "List the products or categories and the quantities you need. Our team will reply with prices and availability.",
  general: "Ask us anything about Whitefield Trading or our products.",
};
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const min2 = (v) => v.trim().length >= 2;
const email = (v) => EMAIL.test(v.trim());
const phone = (v) => v.replace(/\D/g, "").length >= 7;
// [field id, rule, contact field (not needed when sending on WhatsApp)]
const RULES = {
  individual: [["ind-product", min2], ["ind-name", min2], ["ind-email", email, true], ["ind-phone", phone, true]],
  business: [["b-company", min2], ["b-name", min2], ["b-email", email, true], ["b-phone", phone, true]],
  general: [["g-name", min2], ["g-email", email, true], ["g-phone", (v) => v.trim() === "" || phone(v), true], ["g-subject", min2], ["g-message", min2]],
};

export async function init() {
  const $ = (id) => document.getElementById(id);
  const form = $("enquiry-form");
  const status = $("form-status");
  const btn = $("submit-btn");
  const groups = [...form.querySelectorAll(".ctx-group")];
  const list = $("item-list");
  const current = () => form.querySelector('input[name="type"]:checked').value;
  const say = (msg, kind) => { status.textContent = msg; status.className = `form-status ${kind}`; };
  let shown = null; // product shown in the preview box
  let prefilled = false;

  // ----- enquiry type -----
  const setType = (type) => {
    form.querySelector(`input[name="type"][value="${type}"]`).checked = true;
    groups.forEach((g) => { const on = g.dataset.group === type; g.hidden = !on; g.disabled = !on; });
    $("quote-product").hidden = !shown || type === "general";
    $("form-intro").textContent = prefilled && type !== "general"
      ? (type === "business" ? "Your product is filled in. Add the quantity, any other products you need and your company details." : "Your product is filled in. Add your details and we'll reply with price and availability.")
      : INTRO[type];
    say("", "");
  };
  form.querySelectorAll('input[name="type"]').forEach((r) => r.addEventListener("change", () => setType(r.value)));

  // ----- business: one or more products with quantities -----
  let seq = 0;
  const syncItems = () => {
    const rows = [...list.children];
    rows.forEach((r) => { r.querySelector(".ctx-remove").hidden = rows.length === 1; });
    $("add-item").hidden = rows.length >= MAX_ITEMS;
  };
  const addItem = (value = "", focus = false) => {
    if (list.children.length >= MAX_ITEMS) return;
    const n = ++seq;
    const li = document.createElement("li");
    li.className = "ctx-item";
    li.innerHTML = `<div class="field"><label for="b-item-${n}">Product or category</label>
      <input id="b-item-${n}" name="item" type="text" list="product-options" autocomplete="off" placeholder="e.g. iPhone 18 Pro or Laptops" value="${esc(value)}"></div>
      <div class="field ctx-qty"><label for="b-qty-${n}">Quantity</label>
      <input id="b-qty-${n}" name="qty" type="number" min="1" step="1" inputmode="numeric" value="1"></div>
      <button class="ctx-remove" type="button" aria-label="Remove this product"><svg class="i" aria-hidden="true"><use href="#i-close"/></svg></button>`;
    li.querySelector(".ctx-remove").addEventListener("click", () => { li.remove(); syncItems(); list.querySelector("input")?.focus(); });
    list.append(li);
    syncItems();
    if (focus) li.querySelector("input").focus();
  };
  $("add-item").addEventListener("click", () => addItem("", true));
  addItem();

  // ----- validation -----
  const checkField = (id, rule, skip) => {
    const input = $(id);
    const ok = skip || rule(input.value);
    input.setAttribute("aria-invalid", String(!ok));
    input.setAttribute("aria-describedby", `e-${id}`);
    $(`e-${id}`).hidden = ok;
    return ok;
  };
  Object.values(RULES).flat().forEach(([id, rule]) => $(id).addEventListener("blur", () => { if ($(id).value.trim() || $(id).getAttribute("aria-invalid") === "true") checkField(id, rule); }));
  const checkItems = () => {
    let filled = 0, ok = true;
    [...list.children].forEach((li) => {
      const [item, qty] = li.querySelectorAll("input");
      const has = item.value.trim().length > 0;
      const qOk = /^\d+$/.test(qty.value.trim()) && Number(qty.value) >= 1;
      if (has) filled++;
      qty.setAttribute("aria-invalid", String(has && !qOk));
      if (has && !qOk) ok = false;
    });
    ok = ok && filled > 0;
    $("e-b-items").hidden = ok;
    list.querySelector("input")?.setAttribute("aria-invalid", String(filled === 0));
    return ok;
  };
  const validate = (type, forWhatsApp) => {
    const results = RULES[type].map(([id, rule, contact]) => checkField(id, rule, forWhatsApp && contact));
    if (type === "business") results.push(checkItems());
    return results.every(Boolean);
  };

  // ----- the enquiry text (labels follow the page language; values are sent as typed) -----
  const L = (k) => t(k).replace(/[⁦⁩]/g, "");
  const v = (id) => $(id).value.trim();
  const compose = (type) => {
    const lines = [`${L("Enquiry type")}: ${L(TYPE_LABEL[type])}`];
    let subject;
    if (type === "individual") {
      subject = `${L("Product enquiry")}: ${v("ind-product")}`;
      lines.push(`${L("Product")}: ${v("ind-product")}`, `SKU: ${v("ind-sku") || "-"}`, `${L("Name")}: ${v("ind-name")}`,
        `${L("Email")}: ${v("ind-email") || "-"}`, `${L("Phone")}: ${v("ind-phone") || "-"}`, "", v("ind-message"));
    } else if (type === "business") {
      subject = `${L("Business enquiry")}: ${v("b-company")}`;
      const items = [...list.children].map((li) => li.querySelectorAll("input")).filter(([i]) => i.value.trim())
        .map(([i, q]) => `- ${i.value.trim()} × ${q.value.trim()}`);
      lines.push(`${L("Company")}: ${v("b-company")}`, `${L("Contact person")}: ${v("b-name")}`, `${L("Email")}: ${v("b-email") || "-"}`,
        `${L("Phone")}: ${v("b-phone") || "-"}`, "", `${L("Products and quantities")}:`, ...items, "",
        `${L("Additional requirements")}: ${v("b-req") || "-"}`, "", v("b-message"));
    } else {
      subject = `${L("General enquiry")}: ${v("g-subject")}`;
      lines.push(`${L("Name")}: ${v("g-name")}`, `${L("Email")}: ${v("g-email") || "-"}`, `${L("Phone")}: ${v("g-phone") || "-"}`,
        `${L("Subject")}: ${v("g-subject")}`, "", v("g-message"));
    }
    return { subject, body: lines.join("\n").trim() };
  };

  const firstInvalid = () => form.querySelector('.ctx-group:not([hidden]) [aria-invalid="true"]');

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const type = current();
    if (!validate(type, false)) { say("Please fix the highlighted fields.", "bad"); firstInvalid()?.focus(); return; }
    if (form.elements._gotcha.value) { say("Thank you, we'll be in touch shortly.", "ok"); return; } // bot trap
    const { subject, body } = compose(type);
    if (CONFIG.formEndpoint) {
      btn.disabled = true;
      say("Sending…", "");
      try {
        const res = await fetch(CONFIG.formEndpoint, {
          method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" },
          body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), type: TYPE_LABEL[type], enquiry: body, _subject: subject }),
        });
        if (!res.ok) throw new Error(res.status);
        form.reset(); list.innerHTML = ""; addItem(); showProduct(null); prefilled = false; setType(type);
        say("Thank you. Your enquiry has been sent. Our team will reply to you.", "ok");
      } catch {
        say("Sorry, that didn't send. Please use WhatsApp or email us directly.", "bad");
      } finally {
        btn.disabled = false;
      }
    } else {
      location.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      say("Your email app should now open with your enquiry filled in. Please press Send there to send it. If nothing opens, contact us on WhatsApp.", "info");
    }
  });

  $("wa-send").addEventListener("click", () => {
    const type = current();
    if (!validate(type, true)) { say("Please fix the highlighted fields.", "bad"); firstInvalid()?.focus(); return; }
    const text = `${L("Hello Whitefield Trading, I'd like to make an enquiry.")}\n\n${compose(type).body}`;
    window.open(`https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
    say("WhatsApp should now open with your enquiry filled in. Please press Send there to send it.", "info");
  });

  // ----- catalogue: product suggestions, preview and prefill from a product page (?sku=, ?type=) -----
  const { products, bySku } = await loadCatalog();
  $("product-options").innerHTML = products.map((p) => `<option value="${esc(p.name)} (${p.sku})"></option>`).join("");
  function showProduct(p) {
    shown = p ?? null;
    const box = $("quote-product");
    box.innerHTML = p ? `<span class="qp-media">${imageHTML(p)}</span><span class="qp-text"><span class="card-brand" data-i18n-skip>${esc(p.brand)}</span>
      <strong>${esc(p.name)}</strong><span class="qp-codes">${p.model ? `Model ${esc(p.model)} · ` : ""}SKU ${esc(p.sku)}</span>
      <a href="${productUrl(p)}">View product</a></span>` : "";
    box.hidden = !p || current() === "general";
  }
  const skuOf = (s) => (s.match(/\((W\d+)\)\s*$/i)?.[1] ?? "").toUpperCase();
  $("ind-product").addEventListener("input", () => {
    const p = bySku.get(skuOf($("ind-product").value));
    if (p) { $("ind-product").value = p.name; $("ind-sku").value = p.sku; showProduct(p); return; }
    if (shown && $("ind-product").value.trim() !== shown.name) { if ($("ind-sku").value === shown.sku) $("ind-sku").value = ""; showProduct(null); }
  });
  $("ind-sku").addEventListener("change", () => {
    const p = bySku.get(v("ind-sku").toUpperCase());
    if (!p) return;
    $("ind-sku").value = p.sku;
    if (!v("ind-product")) $("ind-product").value = p.name;
    if ($("ind-product").value.trim() === p.name) showProduct(p);
  });

  const q = new URLSearchParams(location.search);
  const pre = bySku.get((q.get("sku") ?? "").toUpperCase());
  if (pre) {
    prefilled = true;
    $("ind-product").value = pre.name;
    $("ind-sku").value = pre.sku;
    list.querySelector('input[name="item"]').value = `${pre.name} (${pre.sku})`;
    showProduct(pre);
  }
  setType(TYPES.includes(q.get("type")) ? q.get("type") : "individual");
}
