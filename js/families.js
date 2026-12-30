// Menu sub-categories and model families (demo, 25 Dec 2026), shared by the "Browse categories" mega menu and the
// Products page (?group= and ?family=). Everything is read from the catalogue's own category, brand and product name.
// A product whose model line is not written in its name is put in a clearly named "other" family and listed for review
// in the internal report; nothing is guessed.
import { groupOf, parseTitle } from "./discovery.js?v=20261230specs3";

const name = (p) => p.name;
const g = (slug) => (p) => groupOf(p) === slug;
const re = (r) => (p) => r.test(p.name);

// Sub-categories per catalogue category, in display order. Each product goes to the first group whose test matches,
// checked in the order of `test` ranks (lower first), so a specific test can win over a broad one.
const MENU = {
  mobiles: [
    ["smartphones", "Smartphones", (p) => (g("iphone")(p) || g("phones")(p)) && !/telephone/i.test(p.name)],
    ["smartwatches", "Smartwatches", re(/\bwatch\b/i)],
    ["chargers-cables", "Chargers & cables", re(/adapter|cable|charger/i)],
    ["cases-protection", "Cases & screen protection", re(/\bcase\b|protector/i)],
    ["home-phones", "Home telephones", re(/telephone/i)],
    ["mobile-other", "Other accessories", () => true],
  ],
  tablets: [
    ["tablets", "Tablets", (p) => !/pencil/i.test(p.name)],
    ["tablet-accessories", "Tablet accessories", () => true],
  ],
  computers: [
    ["macbook", "MacBook", g("mac")],
    ["laptops", "Laptops", g("laptops")],
    ["monitors", "Monitors", g("monitors")],
    ["keyboards", "Keyboards", re(/keyboard/i)],
    ["networking", "Networking", re(/router/i)],
    ["laptop-bags", "Laptop bags", re(/backpack/i)],
    ["computer-other", "Other accessories", () => true],
  ],
  audio: [
    ["headphones", "Headphones", g("headphones")],
    ["earbuds", "Earbuds", g("earbuds")],
    ["speakers", "Bluetooth & portable speakers", (p) => g("speakers")(p) && !/\bHT[ -]?S/i.test(p.name)],
    ["soundbars", "Soundbars & home theatre", re(/\bHT[ -]?S/i)],
    ["microphones", "Microphones", g("microphones")],
  ],
  cameras: [
    ["mirrorless", "Mirrorless & DSLR cameras", (p) => g("cameras")(p) && !/instax|quicksnap|osmo|insta360|powershot|cyber ?shot|rx100|x100v|x-half|charmera|yashica/i.test(p.name)],
    ["compact", "Compact & vlogging cameras", re(/powershot|cyber ?shot|rx100|x100v|x-half|charmera|yashica/i)],
    ["instant", "Instant cameras & photo printers", re(/instax|quicksnap/i)],
    ["action", "Action & pocket cameras", re(/osmo|insta360/i)],
    ["security", "Security cameras", g("security")],
  ],
  "camera-accessories": [
    ["lenses", "Lenses", re(/\blens\b/i)],
    ["camera-bags", "Bags & cases", re(/\bbag\b|\bcase\b/i)],
    ["tripods-grips", "Tripods & grips", re(/tripod|grip/i)],
    ["camera-mics", "Microphones", re(/microphone/i)],
    ["instant-film", "Instant film", g("film")],
    ["cleaning-kits", "Cleaning kits", re(/cleaning/i)],
    ["camera-acc-other", "Other accessories", () => true],
  ],
  gaming: [
    ["consoles", "Consoles", g("consoles")],
    ["controllers", "Controllers", g("controllers")],
    ["gaming-headsets", "Gaming headsets & earbuds", re(/headset|in-?zone buds/i)],
    ["games", "Games & game codes", g("games")],
    ["gaming-accessories", "VR & console accessories", () => true],
  ],
  "home-lifestyle": [
    ["vacuums", "Vacuums & floor care", g("cleaning")],
    ["coffee", "Coffee machines & capsules", re(/coffee|nespresso|espresso/i)],
    ["air-fryers", "Air fryers & cookers", re(/air ?fryer|aerofry|cooker|foodi/i)],
    ["microwaves-ovens", "Microwaves & ovens", re(/microwave|oven/i)],
    ["food-prep", "Blenders, mixers & food prep", re(/blender|mixer|grinder|chopper|processor|kitchen wand|\bchef\b/i)],
    ["kettles", "Kettles", re(/kettle/i)],
    ["garment-care", "Irons & garment care", g("garment-care")],
    ["hair-styling", "Hair styling", re(/straightener|hair dryer|curler/i)],
    ["shavers-trimmers", "Shavers & trimmers", re(/shaver|trimmer|multigroom|\bmgk\b|moser|beard/i)],
    ["hair-removal", "Hair removal", re(/epil|\bipl\b|hair remov|lumea/i)],
    ["scales", "Health scales", re(/\bscale\b/i)],
    ["personal-care-more", "More personal care", g("personal-care")],
    ["tv", "TVs & displays", g("tv")],
    ["air-care", "Air purifiers", g("air-care")],
    ["batteries", "Batteries", g("batteries")],
    ["sewing", "Sewing machines", re(/sewing/i)],
    ["eyewear", "Sunglasses", g("eyewear")],
    ["home-other", "Other products", () => true],
  ],
  "storage-office": [
    ["memory-cards", "Memory cards", g("memory")],
    ["printers", "Printers", g("printers")],
    ["ink-toner", "Ink & toner", g("ink")],
    ["software", "Software", g("software")],
    ["office-other", "Other products", () => true],
  ],
};
// Specific tests that must win over the display order above (checked first)
const FIRST = { cameras: ["instant", "action", "compact", "security"], audio: ["soundbars"], "home-lifestyle": ["coffee", "air-fryers", "microwaves-ovens", "food-prep", "kettles", "hair-styling", "shavers-trimmers", "hair-removal", "scales", "sewing"] };

// Related products from another category, shown as an extra group (they stay in their own category too)
const CROSS = {
  computers: [["printers-ink", "Printers & ink", (p) => p.category === "storage-office" && /^(printers|ink)$/.test(groupOf(p))]],
  "camera-accessories": [["memory-cards-x", "Memory cards", (p) => p.category === "storage-office" && groupOf(p) === "memory"]],
  gaming: [["gaming-laptops", "Gaming laptops & monitors", (p) => p.category === "computers" && /gaming (laptop|monitor)/i.test(p.name)]],
};

const LABEL = {}; const CROSS_TEST = {};
Object.values(MENU).flat().forEach(([s, l]) => { LABEL[s] ??= l; });
Object.values(CROSS).flat().forEach(([s, l, t]) => { LABEL[s] = l; CROSS_TEST[s] = t; });

export function menuGroupOf(p) {
  if (p._mg) return p._mg;
  const list = MENU[p.category] ?? [];
  const order = [...(FIRST[p.category] ?? []).map((s) => list.find((x) => x[0] === s)).filter(Boolean), ...list];
  return (p._mg = (order.find(([, , t]) => t(p)) ?? ["other"])[0]);
}
export const menuGroups = (cat) => (MENU[cat] ?? []).map(([slug, label]) => ({ slug, label }));
export const crossGroups = (cat) => (CROSS[cat] ?? []).map(([slug, label, test]) => ({ slug, label, test }));
export const groupLabel = (slug) => LABEL[slug];
/** Does product p belong to menu group `slug` (including the related-product groups)? */
export const inGroup = (p, slug) => (CROSS_TEST[slug] ? CROSS_TEST[slug](p) : menuGroupOf(p) === slug);

// ----- model families: the model line as written in the product name
const S15 = /(?:''|'|″|")\s?15\b|\b15(?:\.\d)?\s?(?:''|"|″|-inch|\s?inch)/i, S13 = /(?:''|'|″|")\s?13\b|\b13(?:\.\d)?\s?(?:''|"|″|-inch|\s?inch)|\bMBA\s?13/i;
const S14 = /(?:''|'|″|")\s?14\b|\b14\s?(?:''|"|″|-inch|\s?inch)/i, S16 = /(?:''|'|″|")\s?16\b|\b16\s?(?:''|"|″|-inch|\s?inch)/i;
function macFamily(n) {
  if (/macbook neo/i.test(n)) return "MacBook Neo 13-inch";
  if (/macbook air|\bMBA\b|\bMBA(?=''|'|13)|M5 Air/i.test(n)) return S15.test(n) ? "MacBook Air 15-inch" : S13.test(n) ? "MacBook Air 13-inch" : "MacBook Air";
  if (/macbook pro|\bMBP\b|MBP(?='')/i.test(n)) return S16.test(n) ? "MacBook Pro 16-inch" : S14.test(n) ? "MacBook Pro 14-inch" : "MacBook Pro";
  return null;
}
const cap = (s) => s[0].toUpperCase() + s.slice(1).toLowerCase();
// [test on the name, family label (text or function of the match), optional catalogue group the rule is limited to]
const RULES = [
  // phones
  [/iphone 14 plus/i, "iPhone 14 Plus"], [/iphone 17e/i, "iPhone 17e"], [/iphone 18 pro max/i, "iPhone 18 Pro Max"], [/iphone 18 pro/i, "iPhone 18 Pro"],
  [/iphone air/i, "iPhone Air"], [/iphone duo/i, "iPhone Duo"],
  [/\b(?:galaxy\s+)?(S2\d)\s+ultra/i, (m) => `Galaxy ${m[1].toUpperCase()} Ultra`], [/galaxy\s+(A\d{2})(s?)\b/i, (m) => `Galaxy ${m[1].toUpperCase()}${m[2].toLowerCase()}`],
  [/honor x9c/i, "X9c"], [/^400 5G/i, "400 5G"], [/edge 70/i, "Edge 70"], [/moto watch fit/i, "Moto Watch Fit"], [/oppo a5 pro/i, "A5 Pro"], [/oppo a6x/i, "A6X"],
  [/barbie phone/i, "Barbie Phone"], [/KX-TG6811/i, "Telephone KX-TG6811"],
  // tablets
  [/ipad pro\b.*?\b13\b/i, "iPad Pro M4 13-inch"], [/ipad pro\b.*?\b11\b/i, "iPad Pro M4 11-inch"], [/ipad 11 gen/i, "iPad 11th Gen (2025)"], [/ipad 10th/i, "iPad 10th Gen"],
  [/pencil 1\s?gen/i, "Apple Pencil (1st gen)"], [/pencil 2nd/i, "Apple Pencil (2nd gen)"], [/pencil pro/i, "Apple Pencil Pro"],
  [/tab s9\s?fe/i, "Tab S9 FE"], [/\btab (X9\d\d)/i, (m) => `Tab ${m[1].toUpperCase()}`], [/M11 Tab/i, "M11 Tab"],
  // laptops and monitors
  [/predator helios neo 16/i, "Predator Helios Neo 16"], [/rog zephyrus g14/i, "ROG Zephyrus G14"], [/omen max/i, "OMEN MAX 16"], [/omnibook 7 aero/i, "OmniBook 7 Aero"],
  [/victus 15/i, "Victus 15"], [/kgaming neo fhd/i, "Neo FHD 22-inch gaming monitor"],
  // audio
  [/tune beam nc/i, "Tune Beam NC"], [/tune flex nc/i, "Tune Flex NC"], [/wave beam/i, "Wave Beam"],
  [/\b(tune|live|junior)\s?(\d{3}(?:bt|nc))/i, (m) => `${cap(m[1])} ${m[2].toUpperCase()}`],
  [/\bcharge (\d)/i, (m) => `Charge ${m[1]}`], [/\bclip (\d)/i, (m) => `Clip ${m[1]}`], [/\bflip (\d)\b/i, (m) => `Flip ${m[1]}`], [/\bgo\s?(\d)\b/i, (m) => `Go ${m[1]}`],
  [/partybox (\d+)/i, (m) => `PartyBox ${m[1]}`],
  [/wh-?1000xm(\d)/i, (m) => `WH-1000XM${m[1]}`], [/1000x the collexion/i, "1000X The Collexion"], [/ult wear/i, "ULT WEAR"], [/wh-ch(\d+n?)/i, (m) => `WH-CH${m[1].toUpperCase()}`],
  [/wf-c(\d+n?)/i, (m) => `WF-C${m[1].toUpperCase()}`], [/srs[ -]?xb100/i, "SRS-XB100"], [/srs[ -]?ult\s?10/i, "SRS-ULT10"], [/ult field 3/i, "ULT FIELD 3"],
  [/ht[ -]?s20r/i, "HT-S20R"], [/ht-s500rf/i, "HT-S500RF"], [/ecm-?b10/i, "ECM-B10"], [/ecm-s1/i, "ECM-S1"], [/ecm-g1/i, "ECM-G1"],
  [/earpods/i, "EarPods"], [/choice earbuds s7/i, "CHOICE Earbuds S7"], [/buds bass/i, "Buds Bass"], [/select 4 go/i, "Soundcore Select 4 Go"],
  [/mic mini/i, "Mic Mini"], [/\bmic 2\b/i, "Mic 2"],
  // cameras, film and camera accessories (film before cameras)
  [/instax mini \d+ sheets/i, "Instax Mini film"], [/wide instant film/i, "Instax Wide film"], [/square \d+ sheets/i, "Instax Square film"],
  [/x-?t30\s?iii/i, "X-T30 III"], [/x-?t50/i, "X-T50"], [/x-?t5\b/i, "X-T5"], [/x-h2/i, "X-H2"], [/x-m5/i, "X-M5"], [/x-s20/i, "X-S20"], [/x-e5/i, "X-E5"],
  [/rx100vii/i, "Cyber-shot RX100 VII"], [/x100vi/i, "X100VI"], [/x-half/i, "X-Half"], [/mini link 3/i, "Instax Mini Link 3 printer"], [/mini evo cinema/i, "Instax Mini Evo Cinema"], [/mini evo/i, "Instax Mini Evo"],
  [/mini 12/i, "Instax Mini 12"], [/mini 41/i, "Instax Mini 41"], [/instax pal/i, "Instax Pal"], [/square.*sq1/i, "Instax Square SQ1"], [/wide evo/i, "Instax Wide Evo"],
  [/quicksnap/i, "QuickSnap Flash 400"], [/eos 4000d/i, "EOS 4000D"], [/g7x mark iii/i, "PowerShot G7 X Mark III"], [/powershot v1/i, "PowerShot V1"],
  [/osmo pocket 3/i, "Osmo Pocket 3"], [/osmo pocket 4p/i, "Osmo Pocket 4P"], [/luna ultra/i, "Luna Ultra"], [/charmera/i, "Charmera"], [/\bz 30\b/i, "Z 30"],
  [/alpha 7 iv/i, "Alpha 7 IV"], [/alpha 7v/i, "Alpha 7V"], [/zv-e10/i, "ZV-E10"], [/rx100vii/i, "Cyber-shot RX100 VII"], [/digimate/i, "DigiMate"], [/digipix 100/i, "DigiPix 100"],
  [/fe 24-70mm/i, "FE 24-70mm f/2.8 GM II"], [/fe 50mm/i, "FE 50mm F1.8"], [/gp-vpt3/i, "Camera Grip GP-VPT3"], [/lcs-u21/i, "LCS-U21 Soft Carrying Case"],
  [/element s20/i, "Element S20 Camera Bag"], [/freeshoot 20/i, "Freeshoot 20 Shoulder Bag"], [/digi-9300/i, "Pro Vision Tripod DIGI-9300"], [/camera stand tripod/i, "Camera Stand Tripod"],
  // memory cards
  [/silver plus microsdxc/i, "Professional SILVER PLUS microSDXC"], [/silver plus sdxc/i, "Professional SILVER PLUS SDXC"], [/extreme pro microsdxc/i, "Extreme PRO microSDXC"],
  [/extreme sdxc/i, "Extreme SDXC"], [/m tough/i, "SDXC M Tough"], [/\bsf-e\b/i, "SF-E SDXC"],
  // gaming (controllers before consoles)
  [/charging station/i, "DualSense Charging Station"], [/controller edge/i, "DualSense Edge"], [/dualsense/i, "DualSense wireless controllers"],
  [/ps5 controller|astrobot.*controller/i, "Other PS5 controllers"], [/elite wireless controller/i, "Elite Wireless Controller Series 2"], [/victrix gambit/i, "PDP Victrix Gambit Prime"],
  [/wireless controller/i, "Xbox Wireless Controller", "controllers"],
  [/portal/i, "PlayStation Portal", "consoles"], [/ps5 pro/i, "PS5 Pro", "consoles"], [/30th anniversary digital/i, "PS5 30th Anniversary Edition", "consoles"],
  [/slim digital/i, "PS5 Slim Digital Edition", "consoles"], [/ps5 console disc/i, "PS5 Disc Edition", "consoles"], [/ps5 digital console/i, "PS5 Digital Edition", "consoles"],
  [/series s|s series/i, "Xbox Series S", "consoles"], [/series x/i, "Xbox Series X", "consoles"], [/flashback 12/i, "Flashback 12 Gold Edition"],
  [/fortnite/i, "Fortnite bundles (PSN codes)"], [/astro bot/i, "Astro Bot"], [/astro a10/i, "A10 Gen 2"], [/inzone h9/i, "INZONE H9"], [/in-?zone buds/i, "INZONE Buds"], [/ps5 hard bag/i, "PS5 Hard Bag"],
];
const BRAND_PREFIX = /^(apple|samsung|sony|jbl|honor|motorola|oppo|hmd|panasonic|anker|esr|lenovo|hp|acer|asus|d-link|kgaming|dji|canon|fujifilm|nikon|insta360|kodak|yashica|benro|hama|hähnel|lexar|sandisk|kaspersky|microsoft|xbox|atari|astro|bissell|black\s*(?:\+|&)\s*decker|dyson|karcher|braun|electrolux|de'?longhi|kenwood|nespresso|ninja|philips|russell hobbs|babyliss|eufy|moser|remington|lg|silhouettes|brother)\b\s*/i;
const KEEP_CAPS = new Set(["UHD", "LED", "IPL", "USB", "LTE", "AIO", "MFP", "SDXC", "PSN", "UAE", "TDRA", "XL", "TV", "HD", "CD", "EA", "UFC", "FC", "GTA6", "ROG", "OMEN", "SC", "WD", "NN", "MGK", "ECAM", "DRY"]);
const smallWord = (w) => (/^[A-Z]{3,}$/.test(w) && !KEEP_CAPS.has(w) ? cap(w) : w);
/** Short product name: brand, colour, capacity and descriptions in brackets removed. */
export function shortName(p) {
  let n = p.name.replace(BRAND_PREFIX, "").replace(BRAND_PREFIX, "");
  const t = parseTitle(p);
  n = n.replace(/\([^)]*\)/g, " ");
  // keep the model part: cut at the first comma or dash when what comes before is long enough to name the product
  const cut = n.search(/,\s|\s[–-]\s/); if (cut >= 10) n = n.slice(0, cut);
  n = n.replace(/\s\/\w+$/, " ");
  if (t.colour) n = n.replace(new RegExp(`\\b${t.colour}\\b`, "i"), " ");
  n = n.replace(/\b\d+\s?(GB|TB)\b(\s?RAM)?/gi, " ").replace(/\s{2,}/g, " ").replace(/[\s,–-]+$/, "").trim();
  return n.split(" ").map(smallWord).join(" ") || p.name;
}
export function familyOf(p) {
  if (p._fam) return p._fam;
  let f = null;
  if (groupOf(p) === "mac") f = macFamily(p.name) ?? "Other MacBook models";
  if (!f) for (const [r, label, only] of RULES) {
    if (only && groupOf(p) !== only) continue;
    const m = p.name.match(r);
    if (m) { f = typeof label === "function" ? label(m) : label; break; }
  }
  return (p._fam = f ?? shortName(p));
}

/** Products needing a human check (internal report only, never shown to visitors). */
export function reviewList(products) {
  const out = [];
  const add = (p, why) => out.push({ sku: p.sku, name: p.name, category: p.category, why });
  products.forEach((p) => {
    if (familyOf(p) === "Other MacBook models") add(p, "MacBook model line (Air / Pro) and size are not written in the product name");
    if (p.category === "mobiles" && /keyboard/i.test(p.name)) add(p, "Keyboard listed under Mobiles & Accessories");
    if (p.category === "computers" && /apple tv remote/i.test(p.name)) add(p, "Apple TV Remote listed under Laptops & Computers");
    if (p.category === "computers" && /keyboard for ipad/i.test(p.name)) add(p, "iPad keyboard listed under Laptops & Computers");
    if (p.brand === "Xbox" && /pdp/i.test(p.name)) add(p, "PDP-made controller recorded with brand Xbox");
    if (menuGroupOf(p) === "personal-care-more") add(p, "Product type not written in the name (model code only)");
    if (menuGroupOf(p) === "home-other" || menuGroupOf(p) === "mobile-other" || menuGroupOf(p) === "computer-other" || menuGroupOf(p) === "office-other" || menuGroupOf(p) === "camera-acc-other")
      if (!/keyboard|apple tv remote/i.test(p.name)) add(p, "Could not be placed in a specific sub-category");
    if (/^(dyson rb05|black\+decker wdc115|braun 7pro|braun ip7257)/i.test(p.name)) add(p, "Product type not written in the name (model code only)");
    if (/gift box/i.test(p.name)) add(p, "Unclear what the product is");
  });
  return out;
}
