// About page: company content is written in about.html. The catalogue only supplies one real product photo per category tile
// (no product, brand or category counts are shown anywhere on the site).
import { loadCatalog, esc } from "../catalog.js?v=20261231brand3";

// same category photos as the Products page and homepage
const CATEGORY_PHOTOS = { audio: "W10240", cameras: "W10176", "camera-accessories": "W10706", computers: "W10053", tablets: "W10026",
  mobiles: "W10720", gaming: "W10549", "home-lifestyle": "W10579", "storage-office": "W10250" };

export async function init() {
  const { bySku } = await loadCatalog();

  document.querySelectorAll(".abx-cat[data-cat]").forEach((a) => {
    const p = bySku.get(CATEGORY_PHOTOS[a.dataset.cat]);
    if (!p?.image) return; // keep the category icon when there is no photo
    a.querySelector(".abx-cat-media").innerHTML = `<img src="${esc(p.image)}" alt="" width="120" height="120" loading="lazy" decoding="async">`;
  });
}
