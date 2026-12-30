// Brand-based discovery: product groups, specifications read from the product title, and colour / size variants.
// Everything here is derived from data/products.json (brand, category, name). Nothing is invented: a value that is
// not written in the catalogue is reported as missing, never guessed.

// Product groups, checked in order; the first match wins. Only groups that contain products are ever shown.
export const GROUPS = [
  { slug: "mac", label: "Mac", icon: "computers", test: (p) => /\bmacbook\b/i.test(p.name) },
  { slug: "ipad", label: "iPad", icon: "tablets", test: (p) => p.category === "tablets" && /\bipad\b/i.test(p.name) },
  { slug: "iphone", label: "iPhone", icon: "mobiles", test: (p) => p.brand === "Apple" && /^(apple )?iphone \d/i.test(p.name) },
  { slug: "phones", label: "Phones", icon: "mobiles", test: (p) => p.category === "mobiles" && /\bphone$/i.test(p.name) },
  { slug: "laptops", label: "Laptops", icon: "computers", test: (p) => p.category === "computers" && /\blaptop\b/i.test(p.name) && !/backpack/i.test(p.name) },
  { slug: "headphones", label: "Headphones", icon: "audio", test: (p) => /headphones/i.test(p.name) },
  { slug: "earbuds", label: "Earbuds", icon: "audio", test: (p) => /\b(ear)?buds\b/i.test(p.name) },
  { slug: "speakers", label: "Speakers", icon: "audio", test: (p) => /speaker|partybox|\bcharge \d|\bflip \d/i.test(p.name) },
  { slug: "microphones", label: "Microphones", icon: "audio", test: (p) => /\bmic\b|microphone/i.test(p.name) },
  { slug: "consoles", label: "Consoles", icon: "gaming", test: (p) => p.category === "gaming" && /console|portal remote player|flashback/i.test(p.name) },
  { slug: "controllers", label: "Controllers", icon: "gaming", test: (p) => p.category === "gaming" && /controller|dualsense/i.test(p.name) },
  { slug: "games", label: "Games & game codes", icon: "gaming", test: (p) => p.category === "gaming" },
  { slug: "security", label: "Security cameras", icon: "cameras", test: (p) => /security camera/i.test(p.name) },
  { slug: "cameras", label: "Cameras", icon: "cameras", test: (p) => p.category === "cameras" },
  { slug: "film", label: "Instant film", icon: "camera-accessories", test: (p) => p.category === "camera-accessories" && /sheets|instant film/i.test(p.name) },
  { slug: "camera-accessories", label: "Camera accessories", icon: "camera-accessories", test: (p) => p.category === "camera-accessories" },
  { slug: "memory", label: "Memory cards", icon: "storage-office", test: (p) => /\bsd(xc|hc)?\b|memory card/i.test(p.name) },
  { slug: "ink", label: "Printer ink", icon: "storage-office", test: (p) => /cartridge|\bink\b/i.test(p.name) },
  { slug: "software", label: "Software", icon: "storage-office", test: (p) => /\bwindows \d/i.test(p.name) },
  { slug: "cleaning", label: "Home cleaning", icon: "home-lifestyle", test: (p) => /vacuum|easyfix/i.test(p.name) },
  { slug: "kitchen", label: "Kitchen & coffee", icon: "home-lifestyle", test: (p) => /kitchen|nespresso|coffee/i.test(p.name) },
  { slug: "personal-care", label: "Personal care", icon: "home-lifestyle", test: (p) => /trimmer|epilator|straightener|scale/i.test(p.name) },
  { slug: "eyewear", label: "Sunglasses", icon: "home-lifestyle", test: (p) => /sunglasses/i.test(p.name) },
  // Ranges used only by products that carry a "range" field (taken from the category in the product list)
  { slug: "tablets", label: "Tablets", icon: "tablets", test: (p) => p.range === "tablets" },
  { slug: "wearables", label: "Smartwatches", icon: "mobiles", test: (p) => p.range === "wearables" },
  { slug: "monitors", label: "Monitors", icon: "computers", test: (p) => p.range === "monitors" },
  { slug: "printers", label: "Printers", icon: "storage-office", test: (p) => p.range === "printers" },
  { slug: "gaming-accessories", label: "Gaming accessories", icon: "gaming", test: (p) => p.range === "gaming-accessories" },
  { slug: "tv", label: "TVs", icon: "home-lifestyle", test: (p) => p.range === "tv" },
  { slug: "garment-care", label: "Irons & garment care", icon: "home-lifestyle", test: (p) => p.range === "garment-care" },
  { slug: "air-care", label: "Air purifiers", icon: "home-lifestyle", test: (p) => p.range === "air-care" },
  { slug: "batteries", label: "Batteries", icon: "home-lifestyle", test: (p) => p.range === "batteries" },
  { slug: "accessories", label: "Accessories", icon: null, test: () => true },
];
const BY_SLUG = Object.fromEntries(GROUPS.map((g) => [g.slug, g]));
// a product with a "range" field uses it; all other products are grouped from their title as before
export const groupOf = (p) => (p._group ??= (BY_SLUG[p.range] ? p.range : GROUPS.find((g) => g.test(p)).slug));
export const groupInfo = (slug) => BY_SLUG[slug];

/** Brands with the groups they actually have (groups in GROUPS order, products sorted by name). */
export function brandGroups(products) {
  const map = new Map();
  products.forEach((p) => {
    if (!map.has(p.brand)) map.set(p.brand, new Map());
    const g = map.get(p.brand);
    const slug = groupOf(p);
    if (!g.has(slug)) g.set(slug, []);
    g.get(slug).push(p);
  });
  return [...map].map(([brand, g]) => ({
    brand,
    total: [...g.values()].reduce((n, l) => n + l.length, 0),
    groups: GROUPS.filter((x) => g.has(x.slug)).map((x) => ({ ...x, products: g.get(x.slug).sort((a, b) => (a.tier === "current" ? 0 : a.tier === "older" ? 2 : 1) - (b.tier === "current" ? 0 : b.tier === "older" ? 2 : 1) || (!!b.image - !!a.image) || a.name.localeCompare(b.name, "en", { numeric: true })) })),
  })).sort((a, b) => b.total - a.total || a.brand.localeCompare(b.brand));
}

// ----- colours: names exactly as written in product titles; swatch shades are approximate, the name is always shown
const COLOURS = ["Translucent Matte Clear", "Charcoal Silver", "Digital Lavender", "Glacier Silver", "Odyssey Gray", "Cosmic Black", "Alpine Green", "Forest Grey",
  "Space Black", "Soft Pink", "Burgundy", "Sky Blue", "Off-White", "Off White", "Posy Green", "Red/White", "Sandstone", "Midnight", "Starlight", "Platinum", "Blush", "Citrus", "Indigo", "Squad",
  "Glacier", "Black", "White", "Silver", "Purple", "Green", "Beige", "Blue", "Pink", "Gold", "Grey", "Gray", "Red", "Sand"];
const SWATCH = {
  black: "#1f1f21", white: "#f7f6f2", silver: "#c9cbce", purple: "#7d5fa8", green: "#3f8a5b", beige: "#dccbaa", blue: "#2f61b5", pink: "#f0a6bd", gold: "#d5b46b", grey: "#80868a", gray: "#80868a", red: "#c93131", sand: "#d8c6a4",
  "space black": "#2c2c2e", "soft pink": "#f4cbd5", "sky blue": "#aac8e4", "off-white": "#f1eee6", "off white": "#f1eee6", "posy green": "#7fae7c", "red/white": "linear-gradient(135deg,#c93131 50%,#f7f6f2 50%)",
  burgundy: "#6b2530", glacier: "#c9d8e6", sandstone: "#cfb99c", midnight: "#2f3744", starlight: "#efe6d4", platinum: "#d9d5cd", blush: "#f0c8c0", citrus: "#e4d86e", indigo: "#3c4b8d", squad: "repeating-linear-gradient(45deg,#4d5a3c 0 4px,#8a8f5e 4px 8px,#2f3628 8px 12px)",
  "charcoal silver": "#8f9194", "digital lavender": "#b9a7d8", "glacier silver": "#d6d9dc", "odyssey gray": "#6e7377", "cosmic black": "#1c1d22", "alpine green": "#6f9a83", "forest grey": "#5e6b63", "translucent matte clear": "linear-gradient(135deg,#eef1f2,#cfd6d8)",
};
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
const COLOUR_RE = new RegExp(`(?:^|[\\s,(/–-])(${COLOURS.map(esc).join("|")})(?=$|[\\s,)/–-])`, "i");
export const swatch = (c) => SWATCH[c.toLowerCase()] ?? "#ccc";

/** Attributes written in the product title. Missing values stay undefined. */
export function parseTitle(p) {
  const a = {};
  if (p.title_specs === false) return a; // the title is known to read wrongly (e.g. a brand name taken as a colour): show nothing from it
  const n = p.name;
  const colour = n.match(COLOUR_RE); if (colour) a.colour = COLOURS.find((c) => c.toLowerCase() === colour[1].toLowerCase());
  const chip = n.match(/\b(M\d(?: Pro| Max)?|A\d{2} Pro)(?: chip)?\b/i); if (chip && /macbook|ipad|iphone/i.test(n)) a.chip = `Apple ${chip[1].replace(/ chip/i, "")}`;
  const cpu = n.match(/(\d+)-Core CPU/i); if (cpu) a.cpu = `${cpu[1]}-core CPU`;
  const gpu = n.match(/(\d+)-Core GPU/i); if (gpu) a.gpu = `${gpu[1]}-core GPU`;
  const ryzen = n.match(/AMD Ryzen [\w-]+(?: [\w-]+)?/); if (ryzen) a.chip = ryzen[0].replace(/,$/, "");
  const radeon = n.match(/AMD Radeon \w+ Graphics/); if (radeon) a.gpu = radeon[0];
  const ram = n.match(/(\d+)\s?GB(?: LPDDR\w+)? RAM/i);
  const ssd = n.match(/(\d+)\s?(GB|TB) SSD/i);
  const pair = n.match(/\b(\d+)GB\s*[,/]\s*(\d+)(GB|TB)\b/); // "16GB, 512GB" or "16GB/512GB" (memory, then storage)
  if (ram) a.ram = `${ram[1]}GB`; else if (pair) a.ram = `${pair[1]}GB`;
  if (ssd) { a.storage = `${ssd[1]}${ssd[2].toUpperCase()}`; a.ssd = true; } else if (pair) a.storage = `${pair[2]}${pair[3]}`;
  else { const cap = n.match(/\b(\d+)\s?(GB|TB)\b(?! RAM)/i); if (cap && !a.ram) a.storage = `${cap[1]}${cap[2].toUpperCase()}`; }
  const size = n.match(/(\d{1,2}(?:\.\d)?)\s?(?:"|-inch\b| inch\b| In\b)/); if (size && !/backpack/i.test(n)) a.display = `${size[1]}-inch`;
  const kb = n.match(/(Arabic\s*(?:\/|&)\s*English|English|Arabic)\s+(?:Keyboard|Layout)/i); if (kb) a.keyboard = /arabic/i.test(kb[1]) && /english/i.test(kb[1]) ? "Arabic / English" : kb[1];
  const os = n.match(/Windows \d+(?: Home| Pro)?/); if (os && /laptop/i.test(n)) a.os = os[0];
  if (/over[- ]?ear/i.test(n)) a.type = "Over-ear"; else if (/on-ear/i.test(n)) a.type = "On-ear"; else if (/\bbuds\b/i.test(n)) a.type = "In-ear (earbuds)";
  if (/bluetooth( \d\.\d)?/i.test(n)) a.connectivity = `Bluetooth${(n.match(/bluetooth (\d\.\d)/i) || [])[1] ? " " + n.match(/bluetooth (\d\.\d)/i)[1] : ""}`;
  else if (/wireless/i.test(n)) a.connectivity = "Wireless"; else if (/\bwired\b/i.test(n)) a.connectivity = "Wired";
  if (/wi-fi/i.test(n)) a.connectivity = a.connectivity ? `${a.connectivity}, Wi-Fi` : "Wi-Fi";
  if (/adaptive noise cancelling/i.test(n)) a.anc = "Yes (adaptive)"; else if (/noise cancelling/i.test(n)) a.anc = "Yes";
  const water = [/waterproof/i.test(n) && "Waterproof", /drop-proof/i.test(n) && "drop-proof", /water-resistant/i.test(n) && "Water-resistant"].filter(Boolean); if (water.length) a.durability = water.join(" and ");
  const lens = n.match(/(?:XC\s?)?(\d{2}-\d{2}mm|\d{2}mm)(?: f\/[\d.-]+)?/i); if (lens && /camera|fujifilm|nikon|kit/i.test(n)) a.lens = lens[0].replace(/^XC\s?/i, "XC ");
  const sensor = n.match(/1"\s?(?:CMOS\s)?Sensor|1" CMOS/i); if (sensor) a.sensor = "1-inch" + (/cmos/i.test(sensor[0]) ? " CMOS" : "");
  const video = n.match(/\b(4K\/\d+fps|8K|4K)\b/); if (video) a.video = video[1];
  const card = n.match(/\b(microSDXC|SDXC)\b/i); if (card) a.cardType = card[1];
  const speed = n.match(/\bUHS-II?\b/); if (speed) a.speed = speed[0];
  return a;
}

// Which specification rows each group should have. Rows with no value in the catalogue are listed as "not listed yet".
const LABELS = { chip: "Processor", cpu: "CPU", gpu: "Graphics", ram: "Memory (RAM)", storage: "Storage", display: "Display size", keyboard: "Keyboard", os: "Operating system", colour: "Colour",
  type: "Type", connectivity: "Connectivity", anc: "Noise cancellation", battery: "Battery life", durability: "Durability", output: "Audio output", lens: "Lens / kit", sensor: "Sensor",
  resolution: "Resolution", video: "Video", camera: "Camera", cardType: "Card type", speed: "Speed class", sim: "SIM", region: "Region version",
  power: "Power", capacity: "Capacity", features: "Features", compatibility: "Compatible with", platform: "Platform", genre: "Genre", players: "Players", publisher: "Publisher", drive: "Disc drive" };
const TEMPLATE = {
  mac: ["chip", "cpu", "gpu", "ram", "storage", "display", "keyboard", "os", "colour"],
  laptops: ["chip", "gpu", "ram", "storage", "display", "os", "colour"],
  ipad: ["chip", "display", "storage", "connectivity", "colour"],
  iphone: ["display", "chip", "camera", "storage", "battery", "os", "colour"],
  phones: ["display", "camera", "storage", "battery", "colour"],
  headphones: ["type", "connectivity", "anc", "battery", "colour"],
  earbuds: ["type", "connectivity", "anc", "battery", "colour"],
  speakers: ["connectivity", "output", "battery", "durability", "colour"],
  cameras: ["sensor", "resolution", "lens", "video", "connectivity", "colour"],
  memory: ["storage", "cardType", "speed"],
};
export function specRows(p) {
  // confirmed catalogue values (p.specs) take priority over values read from the title; extra confirmed rows are added at the end
  const a = { ...parseTitle(p), ...(p.specs ?? {}) };
  const templated = !!TEMPLATE[groupOf(p)];
  const extra = Object.keys(p.specs ?? {}).filter((k) => LABELS[k] && !(TEMPLATE[groupOf(p)] ?? ["colour"]).includes(k));
  // templated groups keep their fixed order; other products list confirmed catalogue values first, then colour
  const keys = templated ? [...TEMPLATE[groupOf(p)], ...extra] : [...extra, "colour"];
  return {
    rows: keys.filter((k) => a[k]).map((k) => [LABELS[k], k === "storage" && a.ssd ? `${a[k]} SSD` : a[k]]),
    missing: templated && !p.specs ? keys.filter((k) => !a[k]).map((k) => LABELS[k]) : [],
  };
}

// ----- variants: products of the same brand and group whose titles differ only in colour, memory, storage, keyboard or GPU cores
const familyKey = (p) => `${p.brand}|${groupOf(p)}|` + p.name.toLowerCase()
  .replace(COLOUR_RE, " ").replace(COLOUR_RE, " ")
  .replace(/\(\s*(sand|digital lavender)\s*\)/g, " ")
  .replace(/\b\d+\s?(gb|tb)( lpddr\w+)?( ram| ssd)?\b/g, " ")
  .replace(/\b(arabic\s*(\/|&)\s*english|english|arabic)\s+(keyboard|layout)\b/g, " ")
  .replace(/\d+-core gpu/g, " ").replace(/\bchip\b|\blaptop\b|\bwith\b/g, " ")
  .replace(/(\d{1,2}(?:\.\d)?)\s?("|-inch| inch)/g, "$1in")
  .replace(/[^a-z0-9.]+/g, " ").trim();

export const VARIANT_DIMS = [["colour", "Colour"], ["ram", "Memory"], ["storage", "Storage"], ["keyboard", "Keyboard"], ["gpu", "Graphics"]];

/** The variants of p (including p itself) with the dimensions that actually differ. */
export function variantsOf(p, products) {
  const key = familyKey(p);
  const family = products.filter((x) => familyKey(x) === key).map((x) => ({ p: x, a: parseTitle(x) }));
  if (family.length < 2) return null;
  const dims = VARIANT_DIMS.filter(([d]) => new Set(family.map((f) => f.a[d] ?? "")).size > 1 && family.every((f) => f.a[d]));
  if (!dims.length) return null;
  const me = family.find((f) => f.p.sku === p.sku);
  return dims.map(([d, label]) => {
    const values = [...new Set(family.map((f) => f.a[d]))];
    return {
      dim: d, label, current: me.a[d],
      options: values.map((v) => {
        // the closest match: same value for this dimension, as many other dimensions as possible unchanged
        const best = family.filter((f) => f.a[d] === v)
          .sort((x, y) => dims.filter(([o]) => y.a[o] === me.a[o]).length - dims.filter(([o]) => x.a[o] === me.a[o]).length)[0];
        return { value: v, product: best.p, exact: dims.every(([o]) => o === d || best.a[o] === me.a[o]) };
      }),
    };
  });
}

// Series (model line), read from the product title. Products whose title has no known model line get none.
const SERIES = [
  [/\bmacbook air\b/i, "MacBook Air"], [/\bmacbook neo\b/i, "MacBook Neo"], [/\bmacbook pro\b/i, "MacBook Pro"], [/\bipad pro\b/i, "iPad Pro"],
  [/\biphone air\b/i, "iPhone Air"],
  [/\biphone (1\d)\s?(plus|pro max|pro|air|e)?\b/i, (m) => `iPhone ${m[1]}${!m[2] ? "" : /^e$/i.test(m[2]) ? "e" : " " + m[2].toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())}`],
  [/\bjbl (tune|live|junior|charge|flip|partybox)\b/i, (m) => m[1][0].toUpperCase() + m[1].slice(1).toLowerCase().replace("box", "Box")],
  [/\bwh-1000xm\d\b/i, (m) => m[0].toUpperCase()], [/\b1000x the collexion\b/i, "1000X The Collexion"], [/\bult (wear|field \d)\b/i, (m) => "ULT " + m[1].toUpperCase()],
  [/\bwh-ch\d+\b/i, (m) => m[0].toUpperCase()], [/\binstax (mini|wide)\b/i, (m) => "Instax " + m[1][0].toUpperCase() + m[1].slice(1).toLowerCase()],
  [/\bx100vi\b/i, "X100VI"], [/\bx-?t30\b/i, "X-T30 III"], [/\bx-t50\b/i, "X-T50"], [/\bx-m5\b/i, "X-M5"], [/\bx-half\b/i, "X-Half"], [/\bx-e5\b/i, "X-E5"], [/\bx-s20\b/i, "X-S20"],
  [/\bdualsense\b/i, "DualSense"],
];
export function seriesOf(p) {
  for (const [re, name] of SERIES) { const m = p.name.match(re); if (m) return typeof name === "function" ? name(m) : name; }
  return null;
}

/** One or two sentences from the approved description, for cards. */
export function shortDescription(p, max = 120) {
  const d = p.ai?.description;
  if (!d) return "";
  const first = d.split(/(?<=\.)\s/)[0];
  return first.length <= max ? first : first.slice(0, first.lastIndexOf(" ", max)) + "…";
}

// ----- brand pages: which pages exist and where every tile links
// Page addresses already published for names that were later corrected: the address stays, only the displayed name changes.
const KEEP_SLUG = { "BLACK+DECKER": "black-and-decker", "Silhouette": "silhouettes", "iPhone Air": "iphone-17-air" };
export const pageSlug = (s) => KEEP_SLUG[s] ?? slugify(s);
export const slugify = (s) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/**
 * The brand / range / series structure, with the page path of each level.
 * A page exists only where it is useful: a range page when the brand has more than one range and the range has
 * more than one product; a series page when its range has more than one series and the series has more than one product.
 * Anything with a single product links straight to that product's existing page.
 */
export function siteMap(products) {
  return brandGroups(products).map((b) => {
    const bslug = pageSlug(b.brand);
    const multiRange = b.groups.length > 1;
    const ranges = b.groups.map((g) => {
      const bySeries = new Map();
      g.products.forEach((p) => { if (/accessor/.test(g.slug) || /\bfor (apple )?(iphone|ipad|macbook)/i.test(p.name)) return; const s = seriesOf(p); if (s) { if (!bySeries.has(s)) bySeries.set(s, []); bySeries.get(s).push(p); } });
      const multiSeries = bySeries.size > 1;
      const path = multiRange && g.products.length > 1 ? `brand-${bslug}-${g.slug}.html` : null;
      const series = [...bySeries].map(([name, list]) => ({
        name, slug: pageSlug(name), products: list,
        path: multiSeries && list.length > 1 ? `brand-${bslug}-${g.slug}-${pageSlug(name)}.html` : null,
      }));
      return { ...g, path, series };
    });
    return { brand: b.brand, slug: bslug, path: `brand-${bslug}.html`, ranges, products: ranges.flatMap((r) => r.products) };
  });
}

// ----- listing filters: only values written in the catalogue; a filter appears only when it has two or more values
export const FACETS = [["series", "Series"], ["chip", "Processor"], ["ram", "Memory (RAM)"], ["storage", "Storage"], ["display", "Screen size"], ["colour", "Colour"],
  ["keyboard", "Keyboard"], ["type", "Type"], ["connectivity", "Connectivity"], ["cardType", "Card type"]];
export function facetValues(p) { return { ...parseTitle(p), series: seriesOf(p) }; }
export function keySpecs(p) {
  const a = parseTitle(p);
  return [a.chip, a.ram && `${a.ram} RAM`, a.storage && `${a.storage}${a.ssd ? " SSD" : ""}`, a.display, a.type, a.anc && "Noise cancelling", a.connectivity && !a.type ? a.connectivity : null, a.cardType, a.speed, a.lens]
    .filter(Boolean).slice(0, 4);
}

// Brand logo files (preview: SVGs from Wikimedia Commons; confirm usage rights before launch). Brands not listed show their name.
export const BRAND_LOGOS = {}; // no logos for now: brands are shown as text
export const logoUrl = (brand) => (BRAND_LOGOS[brand] ? `images/brands/${BRAND_LOGOS[brand]}.svg` : null);
