// Runs on every page: language (English / Arabic), header behaviour, then loads the page-specific module (js/pages/<data-page>.js).
import { initI18n } from "./i18n.js?v=20261231brand3";
import { initMegaMenu } from "./megamenu.js?v=20261231brand3";
import { initSearchSuggest } from "./search-suggest.js?v=20261231brand3";
initI18n();
const page = document.body.dataset.page;

// highlight current page in the menu (product detail counts as "products")
const navKey = page === "product" ? "products" : page === "brand" ? "brands" : page;
document.querySelector(`.nav a[data-nav="${navKey}"]`)?.setAttribute("aria-current", "page");

// header menus: the mobile menu and the "Browse categories" list
const toggle = document.querySelector(".menu-toggle");
const nav = document.getElementById("site-nav");
const catsToggle = document.querySelector(".cats-toggle");
const isOpen = (btn) => btn?.getAttribute("aria-expanded") === "true";
function setCats(open) { catsToggle?.setAttribute("aria-expanded", String(open)); }
function setMenu(open) {
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu"); // translated on the fly in Arabic
  nav.classList.toggle("open", open);
  if (!open) setCats(false);
}
toggle?.addEventListener("click", () => setMenu(!isOpen(toggle)));
catsToggle?.addEventListener("click", () => setCats(!isOpen(catsToggle)));
nav?.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
document.addEventListener("click", (e) => {
  if (!e.target.closest(".nav, .menu-toggle")) setMenu(false);
  else if (!e.target.closest(".cats")) setCats(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  const trigger = isOpen(toggle) ? toggle : isOpen(catsToggle) ? catsToggle : null;
  setMenu(false);
  trigger?.focus();
});

// "Browse categories" becomes the mega menu (categories, groups, brands and product photos from the catalogue)
initMegaMenu().catch((err) => console.error("Mega menu failed", err));

// header search: suggestions while typing (brands, categories, products)
initSearchSuggest();

// desktop: hide the menu row while scrolling down, show it again when scrolling up
let lastY = scrollY;
addEventListener("scroll", () => {
  if (Math.abs(scrollY - lastY) < 8) return;
  document.documentElement.classList.toggle("header-compact", scrollY > lastY && scrollY > 200 && !isOpen(catsToggle));
  lastY = scrollY;
}, { passive: true });

// footer copyright year: always the current year (the HTML keeps a fallback year)
document.querySelectorAll("[data-year]").forEach((el) => { el.textContent = String(new Date().getFullYear()); });

// keep the header search box in sync with ?q= on the products page
const q = new URLSearchParams(location.search).get("q");
if (q && page === "products") document.getElementById("header-q").value = q;

import(`./pages/${page}.js${new URL(import.meta.url).search}`).then((m) => m.init?.()).catch((err) => console.error(`Page script failed: ${page}`, err));
