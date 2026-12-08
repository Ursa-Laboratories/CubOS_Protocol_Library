import fs from "node:fs";
import { loadSetupViews, renderSetup } from "./setup.mjs";
import { loadContributions } from "./contributions.mjs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const dir = path.dirname(fileURLToPath(import.meta.url));
const context = { window: {} };
vm.runInNewContext(
  fs.readFileSync(path.join(dir, "data/catalog.js"), "utf8"),
  context,
);
const examples = context.window.CUB_PROTOCOLS;
const contributions = loadContributions(dir);
const community = contributions.map(({ protocol }) => protocol);
const protocols = [...examples, ...community];
const domain = "https://protocols.ursalabs.ai/";
const setupViews = loadSetupViews(
  examples,
  process.argv.includes("--refresh-decks"),
);
const publish = process.argv.includes("--publish");
const output = publish ? path.join(dir, "dist") : dir;
if (publish) {
  fs.rmSync(output, { recursive: true, force: true });
  fs.mkdirSync(path.join(output, "data"), { recursive: true });
  const assets = [
    "app.js", "assets", "contribute", "data/catalog.js", "deck-view.css",
    "deck-view.js", "files", "library.css", "robots.txt",
  ];
  for (const asset of assets) {
    fs.cpSync(path.join(dir, asset), path.join(output, asset), {
      recursive: true,
      filter: (source) => source !== path.join(dir, "files/contributed"),
    });
  }
}
fs.writeFileSync(
  path.join(output, "data/contributions.js"),
  `window.CUB_PROTOCOLS = window.CUB_PROTOCOLS.concat(${JSON.stringify(community)});\n`,
);
if (contributions.length) {
  fs.mkdirSync(path.join(output, "files/contributed"), { recursive: true });
  for (const { protocol, yaml } of contributions) {
    fs.writeFileSync(path.join(output, protocol.file), yaml);
  }
}
const escape = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const e = escape;
const plural = (n, name) => `${n} ${name}${n === 1 ? "" : "s"}`;
const sourceDate = (date) =>
  new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00Z`),
  );
const iconPaths = {
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  saved: '<path d="M6 4h12v17l-6-4-6 4z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  file: '<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M5 16H4V4h12v1"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
};
function icon(name) {
  return `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${iconPaths[name]}</svg>`;
}
function header(base) {
  return `<a class="skip" href="#main">Skip to content</a><header class="top"><div class="shell top-inner">
    <a class="identity" href="${base}" aria-label="Ursa Protocols home"><img src="${base}assets/ursa-wordmark.svg" alt="Ursa" width="81" height="26"><span>Protocols</span></a>
    <nav aria-label="Main navigation"><a class="library-nav" href="${base}">Library</a><a class="btn primary" href="${base}contribute/">${icon("plus")}Contribute</a></nav>
  </div></header>`;
}
function page({
  base = "./",
  title,
  summary,
  body,
  canonical,
  hasDeck = false,
}) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${e(title)}</title><meta name="description" content="${e(summary)}"><link rel="canonical" href="${e(canonical)}">
    <link rel="icon" href="${base}assets/favicon.svg"><link rel="stylesheet" href="${base}library.css">${hasDeck ? `<link rel="stylesheet" href="${base}deck-view.css"><script src="${base}deck-view.js" defer></script>` : ""}<script src="${base}app.js" defer></script></head><body>
    ${header(base)}${body}<footer class="foot"><div class="shell foot-inner"><a href="https://www.ursalabs.ai/">Ursa Labs</a>
    <a href="https://github.com/Ursa-Laboratories/CubOS_Protocol_Library">Protocol library on GitHub</a><a href="${base}files/CUBOS-LICENSE.txt">MIT license notice</a>
    <a href="${base}contribute/">Contribute a protocol</a></div></footer></body></html>\n`;
}
const categories = [
  ...new Set(protocols.map((protocol) => protocol.category)),
].sort();
function checkboxButton(text, category, count) {
  return `<button class="facet" data-category="${e(category)}" aria-pressed="${category === ""}"><span>${e(text)}</span><small>${count}</small></button>`;
}
function saveButton(protocol, large = false) {
  return `<button class="save ${large ? "btn secondary" : "iconbtn"}" type="button" data-save="${e(protocol.slug)}" data-title="${e(protocol.title)}"
    aria-label="Save ${e(protocol.title)}" aria-pressed="false" title="Save protocol">${icon("saved")}${large ? "<span>Save protocol</span>" : ""}</button>`;
}
function diagram(category) {
  const key = /imag|camera/i.test(category)
    ? "image"
    : /optical|measure/i.test(category)
      ? "scan"
      : /bring|motion|position/i.test(category)
        ? "move"
        : "plate";
  return `<div aria-hidden="true" class="diagram ${key}"><div class="glyph"><i></i><i></i><i></i></div></div>`;
}
function row(protocol) {
  const terms = [
    protocol.title,
    protocol.summary,
    protocol.category,
    ...protocol.tags,
    ...protocol.equipment,
    ...protocol.materials,
  ].join(" ");
  const equipment = protocol.equipment.length ? `<span>${e(protocol.equipment[0])}</span>` : "";
  const deckLink = protocol.community ? "" : `<a class="map-link" href="p/${e(protocol.slug)}/#deck" aria-label="View deck for ${e(protocol.title)}">View deck</a>`;
  return `<li class="record" data-slug="${e(protocol.slug)}" data-category="${e(protocol.category)}" data-date="${e(protocol.date)}" data-search="${e(terms)}">
    ${diagram(protocol.category)}<div class="record-body"><span class="kind">${e(protocol.category)}</span><h3><a href="p/${e(protocol.slug)}/">${e(protocol.title)}</a></h3>
    <p>${e(protocol.summary)}</p><div class="meta">${equipment}<span>${plural(protocol.steps.length, "stage")}</span>${deckLink}</div></div>${saveButton(protocol)}</li>`;
}
function list(items) {
  return `<ul class="plain">${items.map((item) => `<li>${e(item)}</li>`).join("")}</ul>`;
}
const search = `<label class="searchbox">${icon("search")}<input id="search" type="search" autocomplete="off" aria-label="Search protocols" placeholder="Search the library"><kbd aria-hidden="true">/</kbd></label>`;
const mobileCollection = `<label class="mobile-collection">Collection <select id="mobile-collection"><option value="">All protocols</option>${categories.map((category) => `<option value="${e(category)}">${e(category)}</option>`).join("")}<option value="__saved">Saved protocols</option></select></label>`;
const library = `<main id="main"><section class="hero"><div class="shell hero-inner"><div class="hero-copy"><h1>CUB protocol <br>library<span>.</span></h1>
  <p>Find a method for your CUB, inspect each step, and download the CubOS file.</p></div><figure class="hero-photo"><img src="assets/cub-liquid-handling-poster.jpg" width="1280" height="720" alt="CUB pipette positioned above a well plate beside a tip rack"><figcaption>CUB pipetting station</figcaption></figure></div></section>
  <div class="shell"><div class="tools">${search}<a class="draft-link" href="contribute/">My drafts</a></div><div id="catalog" class="layout"><aside class="sidebar"><h2>Collections</h2>${mobileCollection}<div class="facets">
    ${checkboxButton("All protocols", "", protocols.length)}${categories.map((category) => checkboxButton(category, category, protocols.filter((protocol) => protocol.category === category).length)).join("")}</div>
    <button class="saved-filter" id="saved-filter" type="button" aria-pressed="false">${icon("saved")}Saved protocols</button></aside><section class="results" aria-labelledby="list-title"><div class="results-head"><div><h2 id="list-title">All protocols</h2><span id="count" role="status">${plural(protocols.length, "protocol")}</span></div>
    <label class="sort">Sort <select id="sort"><option value="featured">Featured</option><option value="az">Title A–Z</option><option value="newest">Newest source</option></select></label></div><ul class="records">${protocols.map(row).join("")}</ul>
    <div id="empty" hidden><h3>No matching protocols</h3><p>Try another search or reset your filters.</p><button id="reset" class="btn secondary">Reset filters</button></div></section></div></div></main>`;
fs.writeFileSync(
  path.join(output, "index.html"),
  page({
    title: "CUB protocol library · Ursa Labs",
    summary:
      "Explore public CUB protocols, read the methods and download versioned CubOS YAML.",
    body: library,
    canonical: domain,
  }),
);

const seen = new Set();
for (const protocol of protocols) {
  if (
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(protocol.slug) ||
    seen.has(protocol.slug) ||
    !protocol.steps.length ||
    !protocol.status ||
    !fs.existsSync(path.join(output, protocol.file))
  )
    throw Error(`Invalid catalog record: ${protocol.slug}`);
  seen.add(protocol.slug);
  const details = path.join(output, "p", protocol.slug);
  fs.mkdirSync(details, { recursive: true });
  const history = protocol.source.replace("/blob/", "/commits/");
  const url = `../../${protocol.file}`;
  const sourceLink = protocol.community
    ? "View contribution on GitHub"
    : `View revision <code>${e(protocol.revision)}</code>`;
  const provenance = protocol.adaptedFrom
    ? `<p><a href="${e(protocol.adaptedFrom)}">Original method</a></p>`
    : "";
  const steps = protocol.steps
    .map(
      (step, index) =>
        `<li><div class="stage-num">${String(index + 1).padStart(2, "0")}</div><div><h3>${e(step.title)}</h3><p>${e(step.body)}</p></div><input type="checkbox" data-stage="${index}" aria-label="Mark ${e(step.title)} as checked"></li>`,
    )
    .join("");
  const body = `<main id="main" class="shell detail" data-protocol="${e(protocol.slug)}" data-revision="${e(protocol.revision)}"><nav class="crumb" aria-label="Breadcrumb"><a href="../../">Library</a><span>/</span><a href="../../?category=${encodeURIComponent(protocol.category)}">${e(protocol.category)}</a></nav>
    <div class="detail-head"><div><p class="kind">${e(protocol.category)}</p><h1>${e(protocol.title)}</h1><p class="intro">${e(protocol.summary)}</p><div class="byline">${e(protocol.author)} <span>·</span> <span>${protocol.community ? "Submitted" : "Source snapshot date:"} ${e(sourceDate(protocol.date))}</span></div></div>${diagram(protocol.category)}</div>
    <div class="detail-actions"><a class="btn primary" href="${url}" download>${icon("download")}Download protocol</a>${saveButton(protocol, true)}<button id="share" class="btn secondary">${icon("copy")}Copy link</button><a class="textlink" href="../../contribute/?from=${e(protocol.slug)}">Adapt protocol</a></div>
    ${protocol.community ? "" : renderSetup(setupViews[protocol.slug], e)}
    <div class="detail-grid"><article class="method"><h2>Method</h2><div class="check-status"><span id="stage-progress" role="status">0 of ${protocol.steps.length} stages checked</span><button id="clear-progress" hidden>Reset checklist</button></div><ol>${steps}</ol>
    <h2>Validation notes</h2><p>${e(protocol.status)}</p></article>
    <aside class="setup">${protocol.equipment.length ? `<h2>Equipment</h2>${list(protocol.equipment)}` : ""}${protocol.materials.length ? `<h2>Materials</h2>${list(protocol.materials)}` : ""}<h2>Source</h2><p><a href="${e(protocol.source)}">${sourceLink}</a></p><p><a href="${e(history)}">Version history</a></p>${provenance}</aside></div></main>`;
  fs.writeFileSync(
    path.join(details, "index.html"),
    page({
      title: `${protocol.title} · CUB protocols`,
      base: "../../",
      hasDeck: !protocol.community,
      summary: protocol.summary,
      body,
      canonical: `${domain}p/${protocol.slug}/`,
    }),
  );
}
const urls = [
  "",
  "contribute/",
  ...protocols.map((protocol) => `p/${protocol.slug}/`),
]
  .map((url) => `<url><loc>${domain}${url}</loc></url>`)
  .join("");
fs.writeFileSync(
  path.join(output, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>\n`,
);
