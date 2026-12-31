// English / Arabic switching for the whole site, without page reloads.
// - English is the default. The choice is kept in localStorage ("wf-lang") and in the address as ?lang=ar, so links can be shared.
// - The <head> of every page sets lang/dir before the page paints (see the inline script there); this module does the rest.
// - Arabic text comes from js/i18n-ar.js (interface) and data/ai_content_ar.json (product descriptions and highlights).
//   Text that has no translation (brand names, product names, model numbers, SKUs, EANs, phone numbers, email) stays as it is.
// - Content that the page scripts add later (product lists, filters, messages) is translated as it appears; switching back
//   to English restores the original text exactly.
const KEY = "wf-lang";
const html = document.documentElement;
const V = new URL(import.meta.url).search;
const SKIP = "script, style, noscript, [data-i18n-skip], [translate='no']";
const ATTRS = ["placeholder", "aria-label", "title", "alt"];
const LRI = "⁦", PDI = "⁩";
const iso = (s) => `${LRI}${s}${PDI}`;
const clean = (s) => s.replace(/\s+/g, " ").trim();

let A = null; // the Arabic dictionary module
let P = null; // product text: English -> Arabic
let firsts = []; // [English first sentence, Arabic first sentence] for card descriptions
const texts = new Map(); // text node -> { en, ar }
const attrs = new Map(); // element -> Map(attribute -> { en, ar })
let observer = null;

export const lang = () => (html.lang === "ar" ? "ar" : "en");

/** Translates one English string (sync). Returns the English unchanged when there is no translation or Arabic is off. */
export function t(s) {
  if (lang() !== "ar" || !A) return s;
  return tr(clean(String(s))) ?? s;
}

// ---------- lookup: exact text, product text, then sentence patterns ----------
function tr(s, opt = {}) {
  if (!s || !/[A-Za-z]/.test(s)) return null;
  const hit = A.EXACT[s] ?? P?.get(s);
  if (hit !== undefined) return opt.plain ? hit.replace(/[⁦⁩]/g, "") : hit;
  for (const [re, fn] of PATTERNS) {
    const m = s.match(re);
    if (m) { const r = fn(m, opt); if (r != null) return r; }
  }
  return null;
}
const tt = (s, opt) => tr(s, opt) ?? s; // translate if possible, else keep
const latin = (s, opt = {}) => (opt.plain || /[؀-ۿ]/.test(s) ? s : iso(s));
const C = () => A.CO, CS = () => A.CO_SHORT;
const listJoin = (a) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join("، ")} و${a[a.length - 1]}`);
const splitList = (s) => s.split(/, | and /);
const label = (l) => A.GROUPS[l] ?? A.CATEGORIES[l] ?? null;
// "Sony Headphones" -> "سماعات الرأس من Sony" (brand + product range)
function brandRange(s) {
  for (const l of Object.keys(A.GROUPS).sort((a, b) => b.length - a.length)) {
    if (s.endsWith(` ${l}`) && s.length > l.length + 1) {
      const brand = s.slice(0, -l.length - 1);
      if (!(brand in A.BRAND_AR)) return null; // only "<brand> <range>", never a product name
      return A.GROUPS[l] === l ? `${brand} ${l}` : `${A.GROUPS[l]} من ${brand}`;
    }
  }
  return null;
}

const PATTERNS = [
  // page titles
  [/^(.+) \| Whitefield Trading Co\. L\.L\.C\., Dubai$/, (m) => `${tt(m[1])} | ${C()}، دبي`],
  [/^(.+) \| Whitefield Trading Co\. L\.L\.C\., Deira Dubai$/, (m) => `${tt(m[1])} | ${C()}، ديرة دبي`],
  [/^(.+) \| Whitefield Trading Co\. L\.L\.C\.$/, (m) => `${tt(m[1])} | ${C()}`],
  [/^(.+) \| Whitefield Trading \((W\d+)\)$/, (m) => `${m[1]} | ${CS()} (${m[2]})`],
  [/^(.+) \| Whitefield Trading$/, (m) => `${m[1]} | ${CS()}`],
  // product page titles written as "<product> | UAE" (the product part stays as written)
  [/^(.+) \| (?:Whitefield )?(Dubai UAE|Dubai|UAE)$/, (m) => `${m[1]} | ${CS()}، ${{ "Dubai UAE": "دبي", Dubai: "دبي", UAE: "الإمارات" }[m[2]]}`],
  // counts and search
  [/^Showing (\d+) of (\d+) products?$/, (m) => `المنتجات المعروضة: ${m[1]} من ${m[2]}`],
  [/^Showing (\d+) of (\d+)$/, (m) => `المعروض: ${m[1]} من ${m[2]}`],
  // Product detail page (Page 3 demo)
  [/^Related (.+)$/, (m) => `${tt(m[1])} ذات صلة`],
  [/^View all (.+) products$/, (m) => `عرض كل منتجات ${m[1]}`],
  [/^More from (.+)$/, (m) => `المزيد من ${m[1]}`],
  [/^(.+) options$/, (m) => `خيارات ${m[1]}`],
  [/^View all (\d+)$/, (m) => `عرض الكل (${m[1]})`],
  [/^(.+): enlarged image$/, (m) => `${m[1]}: صورة مكبّرة`],
  [/^(.+) \(image (\d+) of (\d+)\)$/, (m) => `${m[1]} (الصورة ${m[2]} من ${m[3]})`],
  [/^Show image (\d+)$/, (m) => `عرض الصورة ${m[1]}`],
  // Products page (Page 2 demo)
  [/^(\d+) products?$/, (m) => `${m[1]} منتج`],
  [/^You've viewed (\d+) of (\d+) products?$/, (m) => `شاهدت ${m[1]} من ${m[2]} منتج`],
  [/^(\d+) products? from (\d+) brands\. Prices and availability on request\.$/, (m) => `${m[1]} منتج من ${m[2]} علامة تجارية. الأسعار والتوفر عند الطلب.`],
  [/^(\d+) products?\. Prices and availability on request\.$/, (m) => `${m[1]} منتج. الأسعار والتوفر عند الطلب.`],
  [/^(\d+) products? found by name, brand, model or SKU\.$/, (m) => `تم العثور على ${m[1]} منتج بالاسم أو العلامة التجارية أو الطراز أو رمز المنتج.`],
  [/^Brand · (\d+) products?$/, (m) => `علامة تجارية · ${m[1]} منتج`],
  [/^Category · (\d+) products?$/, (m) => `فئة · ${m[1]} منتج`],
  [/^See all (\d+) results?$/, (m) => `عرض كل النتائج (${m[1]})`],
  [/^Show (\d+) results?$/, (m) => `عرض ${m[1]} نتيجة`],
  [/^Ask about (.+) on WhatsApp$/, (m) => `اسأل عن ${m[1]} عبر واتساب`],
  [/^Results for “(.+)”$/, (m) => `نتائج البحث عن «${m[1]}»`],
  [/^Search: (.+)$/, (m) => `البحث: ${m[1]}`],
  [/^Remove filter (.+)$/, (m) => `إزالة عامل التصفية ${tt(m[1])}`],
  [/^Filters \((\d+)\)$/, (m) => `عوامل التصفية (${m[1]})`],
  [/^(\d+) of (\d+)$/, (m) => `${m[1]} من ${m[2]}`],
  [/^(\d+) colours listed$/, (m) => `عدد الألوان المدرجة: ${m[1]}`],
  [/^Enquire about (.+) on WhatsApp$/, (m) => `استفسر عن ${m[1]} عبر واتساب`],
  // product descriptions written from the catalogue (products without an approved description)
  [/^(.+) from (.+)\. Ask Whitefield Trading(?: Co\. L\.L\.C\.,)? (?:in )?Dubai,? for price and availability\.$/, (m, o) => `${latin(m[1], o)} من ${latin(m[2], o)}. تواصل مع ${CS()} في دبي لمعرفة السعر والتوفر.`],
  [/^(.+) from (.+), available through Whitefield Trading in Dubai\. Send us a message for stock availability, trade pricing and delivery in the UAE\.$/,
    (m, o) => `${latin(m[1], o)} من ${latin(m[2], o)}، متاح عبر ${CS()} في دبي. راسلنا للاستفسار عن توفر المخزون وأسعار التجار والتوصيل داخل الإمارات.`],
  // Brands page (Page 4 demo)
  [/^Showing all (\d+) brands$/, (m) => `عرض جميع العلامات التجارية: ${m[1]}`],
  [/^Showing (\d+) of (\d+) brands$/, (m) => `المعروض: ${m[1]} من ${m[2]} علامة تجارية`],
  [/^Brands starting with ([A-Z#])$/, (m) => `العلامات التجارية التي تبدأ بالحرف ${m[1]}`],
  [/^Buying (.+) for your business\?$/, (m) => `تشتري ${tt(m[1])} لشركتك؟`],
  [/^1 category$/, () => "فئة واحدة"],
  [/^(\d+) categories$/, (m) => `${m[1]} فئات`],
  // brand, range and series pages
  [/^Popular (.+) products$/, (m) => `منتجات ${m[1]} الشائعة`], // before the general "… products" rules, or "Popular" stays in English
  [/^All (.+) products$/, (m) => `جميع منتجات ${tt(m[1])}`],
  [/^(.+) Products$/, (m) => `منتجات ${m[1]}`],
  [/^(.+) products$/, (m) => `منتجات ${tt(m[1])}`],
  [/^All (.+)$/, (m) => (label(m[1]) ? `جميع ${label(m[1])}` : null)],
  [/^Shop (.+) by category$/, (m) => `تسوق منتجات ${m[1]} حسب الفئة`],
  [/^The (.+) lineup$/, (m) => `تشكيلة ${m[1]}`],
  [/^(.+) lineup$/, (m) => `تشكيلة ${tt(m[1])}`],
  [/^Search (.+)$/, (m) => `البحث في ${tt(m[1])}`],
  [/^Browse (?:(\d+) )?(.+?) products? (across|in) (.+)\. Prices and availability on request\.$/, (m) => {
    const ranges = listJoin(splitList(m[4]).map((x) => label(x) ?? (x === "more" ? "غيرها" : x)));
    return `تصفح ${m[1] ? `${m[1]} من ` : ""}منتجات ${m[2]} ${m[3] === "in" ? "في فئة" : "ضمن فئات"} ${ranges}. الأسعار والتوفر عند الطلب.`;
  }],
  [/^(.+) available through Whitefield Trading in Dubai\. Filter by the details listed in our catalogue, then request a quote\.$/,
    (m) => `${tt(m[1])} متوفرة لدى ${CS()} في دبي. صفِّ النتائج حسب التفاصيل المدرجة في كتالوجنا، ثم اطلب عرض سعر.`],
  [/^(.+) models from (.+) available through Whitefield Trading\. Choose a model to see its details, or request a quote\.$/,
    (m) => `طرازات ${m[1]} من ${m[2]} متوفرة لدى ${CS()}. اختر طرازًا لعرض تفاصيله أو اطلب عرض سعر.`],
  [/^Browse (.+) products at Whitefield Trading Co\. L\.L\.C\., Dubai\. Prices and availability on request: enquire on WhatsApp or request a quote\.$/,
    (m) => `تصفح منتجات ${tt(m[1])} لدى ${C()}، دبي. الأسعار والتوفر عند الطلب: استفسر عبر واتساب أو اطلب عرض سعر.`],
  [/^(.+)$/, (m) => brandRange(m[1])],
  // product page values read from the title
  [/^(\d+(?:\.\d)?)-inch$/, (m) => `${m[1]} إنش`],
  [/^(\d+)-core CPU$/, (m) => `وحدة معالجة مركزية بـ ${m[1]} أنوية`],
  [/^(\d+)-core GPU$/, (m) => `رسومات بـ ${m[1]} أنوية`],
  [/^(.+) \(other details differ: SKU (W\d+)\)$/, (m) => `${tt(m[1])} (تختلف تفاصيل أخرى: SKU ${m[2]})`],
  [/^Model (.+) · SKU (W\d+)$/, (m) => `الطراز ${iso(m[1])} · رمز المنتج ${iso(m[2])}`],
  [/^SKU (W\d+)$/, (m) => `رمز المنتج ${iso(m[1])}`],
  [/^(\d+GB) RAM$/, (m) => `ذاكرة ${m[1]} RAM`],
  // WhatsApp message for a product (plain text: no direction marks in messages)
  [/^Hello Whitefield Trading, I'd like to enquire about: (.+) \(SKU: (W\d+)(?:, Model: (.*?))?\)\. (.+)$/,
    (m) => `مرحبًا ${CS()}، أود الاستفسار عن: ${m[1]} (SKU: ${m[2]}${m[3] ? `، الطراز: ${m[3]}` : ""}). ${tt(m[4], { plain: true })}`],
  // card description cut short ("…"): the matching Arabic first sentence, cut to a similar length
  [/^(.+)…$/, (m) => {
    const hit = firsts.find(([en]) => en.startsWith(m[1]));
    return hit ? cut(hit[1], 110) : null;
  }],
];
const first = (d) => d.split(/(?<=\.)\s/)[0];
const cut = (s, max) => (s.length <= max ? s : `${s.slice(0, s.lastIndexOf(" ", max))}…`);

// ---------- applying translations to the page ----------
function bidiFix(n) {
  // a phone number, email or code on its own must keep its left-to-right order inside the right-to-left page
  const el = n.parentElement;
  if (el && !el.hasAttribute("dir") && /^(\+?[\d ()-]{7,}|[\w.+-]+@[\w.-]+|[\w.-]+\.com)$/.test(clean(n.data))) el.setAttribute("dir", "ltr");
}
function doText(n) {
  if (!n.parentElement || n.parentElement.closest(SKIP)) return;
  const rec = texts.get(n);
  if (rec && n.data === rec.ar) return;
  const en = n.data;
  const out = tr(clean(en));
  if (out == null) { texts.delete(n); bidiFix(n); return; }
  const ar = en.match(/^\s*/)[0] + out + en.match(/\s*$/)[0];
  texts.set(n, { en, ar });
  n.data = ar;
}
function setAttr(el, name, value, en) {
  if (!attrs.has(el)) attrs.set(el, new Map());
  attrs.get(el).set(name, { en, ar: value });
  el.setAttribute(name, value);
}
function message(text) { // WhatsApp / email text: translate line by line, no direction marks
  return text.split("\n").map((line) => {
    const lead = line.match(/^\s*/)[0], tail = line.match(/\s*$/)[0];
    const out = tr(clean(line), { plain: true });
    return out == null ? line : lead + out.replace(/[⁦⁩]/g, "") + tail;
  }).join("\n");
}
function doAttr(el, name) {
  if (el.closest(SKIP)) return;
  const v = el.getAttribute(name);
  if (v == null) return;
  const rec = attrs.get(el)?.get(name);
  if (rec && v === rec.ar) return;
  let out = null;
  if (name === "href") {
    if (v.startsWith("https://wa.me/")) {
      const u = new URL(v); const msg = u.searchParams.get("text");
      if (msg) { const m2 = message(msg); if (m2 !== msg) out = `${u.origin}${u.pathname}?text=${encodeURIComponent(m2)}`; }
    }
  } else if (name === "content") {
    if (el.matches('meta[name="description"], meta[property="og:title"], meta[property="og:description"]')) {
      out = tr(clean(v), { plain: true });
      // product descriptions shortened to their claim-free sentences: translate sentence by sentence
      if (out == null && el.matches('meta[name="description"], meta[property="og:description"]')) {
        const parts = clean(v).split(/(?<=[.!?])\s+/).map((x) => tr(x, { plain: true }));
        if (parts.length > 1 && parts.every((x) => x != null)) out = parts.join(" ");
      }
    }
  } else {
    out = tr(clean(v), { plain: true });
  }
  if (out != null && out !== v) setAttr(el, name, out, v);
}
function doAttrs(el) {
  ATTRS.forEach((a) => el.hasAttribute(a) && doAttr(el, a));
  if (el.tagName === "A" && el.hasAttribute("href")) doAttr(el, "href");
  if (el.tagName === "META") doAttr(el, "content");
}
function walk(root) {
  if (root.nodeType === 3) return doText(root);
  if (root.nodeType !== 1 || root.closest(SKIP)) return;
  doAttrs(root);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.nodeType === 1 && n.matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  for (let n = w.nextNode(); n; n = w.nextNode()) n.nodeType === 3 ? doText(n) : doAttrs(n);
}
function restore() {
  observer?.disconnect();
  texts.forEach((rec, n) => { if (n.data === rec.ar) n.data = rec.en; });
  attrs.forEach((m, el) => m.forEach((rec, name) => { if (el.getAttribute(name) === rec.ar) el.setAttribute(name, rec.en); }));
  texts.clear(); attrs.clear();
}

// ---------- loading the Arabic text ----------
async function loadArabic() {
  if (A) return;
  const [mod, en, ar] = await Promise.all([
    import(`./i18n-ar.js${V}`),
    fetch("data/ai_content.json").then((r) => r.json()).catch(() => ({ items: {} })),
    fetch("data/ai_content_ar.json").then((r) => r.json()).catch(() => ({ items: {} })),
  ]);
  P = new Map();
  for (const [sku, a] of Object.entries(ar.items ?? {})) {
    const e = en.items?.[sku];
    if (!e || e.status !== "approved") continue;
    P.set(clean(e.description), a.description);
    e.features.forEach((f, i) => a.features[i] && P.set(clean(f), a.features[i]));
    const f1 = clean(first(e.description)), a1 = first(a.description);
    if (!P.has(f1)) P.set(f1, a1);
    firsts.push([f1, a1]);
    // sentence by sentence too (product pages show a description without its stock and pricing sentences)
    const es = e.description.trim().split(/(?<=[.!?])\s+/), as = a.description.trim().split(/(?<=[.!?؟])\s+/);
    if (es.length === as.length) es.forEach((x, i) => { const k = clean(x); if (!P.has(k)) P.set(k, as[i]); });
  }
  A = mod;
}

// ---------- head: canonical address, language links ----------
let canonicalEn = null;
function updateHead(l) {
  const can = document.querySelector('link[rel="canonical"]');
  if (can) {
    canonicalEn ??= can.href;
    can.href = l === "ar" ? `${canonicalEn}${canonicalEn.includes("?") ? "&" : "?"}lang=ar` : canonicalEn;
  }
  let loc = document.querySelector('meta[property="og:locale"]');
  if (!loc) { loc = document.createElement("meta"); loc.setAttribute("property", "og:locale"); document.head.appendChild(loc); }
  loc.setAttribute("content", l === "ar" ? "ar_AE" : "en_AE");
}
function updateUrl(l) {
  const u = new URL(location.href);
  if (l === "ar") u.searchParams.set("lang", "ar"); else u.searchParams.delete("lang");
  if (u.href !== location.href) history.replaceState(history.state, "", u);
}
function updateSwitch(l) {
  document.querySelectorAll("[data-lang-switch]").forEach((b) => {
    const to = l === "ar" ? "en" : "ar";
    b.dataset.to = to;
    b.querySelector("[data-lang-label]").outerHTML = to === "ar"
      ? '<span data-lang-label lang="ar">العربية</span>' : '<span data-lang-label lang="en">English</span>';
    b.setAttribute("aria-label", to === "ar" ? "التبديل إلى اللغة العربية" : "Switch to English");
    b.setAttribute("title", to === "ar" ? "العربية" : "English");
  });
}

// Arabic pages keep English product names right-aligned, but the browser then hides the "…" of a name cut to two lines.
// A cut name fills both lines anyway, so only cut names are marked (class wf-cut) and set left-aligned in CSS to show the "…".
const TITLES = ".dcard-title a, .fcard-title a, .pcard-title a";
let cutQueued = false;
function markCut() {
  if (cutQueued) return;
  cutQueued = true;
  requestAnimationFrame(() => {
    cutQueued = false;
    const on = lang() === "ar";
    document.querySelectorAll(TITLES).forEach((a) => a.classList.toggle("wf-cut", on && a.scrollHeight > a.clientHeight + 1));
  });
}

export async function setLang(l, { save = true } = {}) {
  if (save) try { localStorage.setItem(KEY, l); } catch {}
  html.lang = l;
  html.dir = l === "ar" ? "rtl" : "ltr";
  updateSwitch(l); updateHead(l); updateUrl(l);
  if (l === "ar") {
    try { await loadArabic(); } catch (e) { console.error("Arabic text failed to load", e); }
    if (A && lang() === "ar") {
      walk(html);
      observer ??= new MutationObserver((list) => {
        for (const m of list) {
          if (m.type === "childList") m.addedNodes.forEach(walk);
          else if (m.type === "characterData") doText(m.target);
          else doAttr(m.target, m.attributeName);
        }
        markCut();
      });
      observer.observe(html, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRS, "href", "content"] });
      import(`./catalog.js${V}`).then((c) => c.ensureArabicSearch?.()).catch(() => {});
    }
  } else {
    restore();
  }
  markCut();
  html.classList.remove("i18n-wait");
  document.dispatchEvent(new CustomEvent("wf:lang", { detail: l }));
}

export function initI18n() {
  document.querySelectorAll("[data-lang-switch]").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.to === "ar" ? "ar" : "en")));
  const l = lang();
  if (l === "ar") setLang("ar", { save: false });
  else { updateSwitch("en"); html.classList.remove("i18n-wait"); }
  // another tab changed the language: follow it
  addEventListener("resize", markCut);
  document.fonts?.ready.then(markCut);
  addEventListener("storage", (e) => { if (e.key === KEY && (e.newValue === "ar" || e.newValue === "en") && e.newValue !== lang()) setLang(e.newValue, { save: false }); });
}
