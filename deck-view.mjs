const escape = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const fmt = (value) => String(+value.toFixed(2));
function shortLabel(item) {
  if (/^(s|w|e)\d+$/.test(item.id)) return item.id.toUpperCase();
  if (item.id === "tip_rack_left") return "Left tips";
  if (item.id === "tip_rack_right") return "Right tips";
  return item.label;
}

function projection({ bounds, items, targets }) {
  const [xMin, yMin, xMax, yMax] = bounds;
  const points = [
    [xMin, yMin],
    [xMax, yMax],
    ...items.flatMap((i) => i.points),
    ...targets.map((t) => [t.x, t.y]),
  ];
  const left = Math.min(...points.map((p) => p[0]));
  const right = Math.max(...points.map((p) => p[0]));
  const bottom = Math.min(...points.map((p) => p[1]));
  const top = Math.max(...points.map((p) => p[1]));
  const scale = Math.min(566 / (right - left), 326 / (top - bottom));
  return {
    x: (mm) => 45 + (mm - left) * scale,
    y: (mm) => 27 + (top - mm) * scale,
    width: 70 + (right - left) * scale,
    height: 65 + (top - bottom) * scale,
    scale,
  };
}

function grid(bounds, plot) {
  const [x1, y1, x2, y2] = bounds;
  const step =
    [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000].find(
      (n) => n * plot.scale >= 60,
    ) || 1000;
  const lines = [];
  for (let n = Math.ceil(x1 / step) * step; n <= x2; n += step) {
    const x = fmt(plot.x(n));
    lines.push(
      `<path d="M${x} ${fmt(plot.y(y1))}V${fmt(plot.y(y2))}"/><text x="${x}" y="${fmt(plot.y(y1) + 16)}" text-anchor="middle">${n}</text>`,
    );
  }
  for (let n = Math.ceil(y1 / step) * step; n <= y2; n += step) {
    const y = fmt(plot.y(n));
    lines.push(
      `<path d="M${fmt(plot.x(x1))} ${y}H${fmt(plot.x(x2))}"/><text x="${fmt(plot.x(x1) - 7)}" y="${fmt(plot.y(n) + 4)}" text-anchor="end">${n}</text>`,
    );
  }
  return `<rect class="dv-envelope" x="${fmt(plot.x(x1))}" y="${fmt(plot.y(y2))}" width="${fmt((x2 - x1) * plot.scale)}" height="${fmt((y2 - y1) * plot.scale)}"/>
    <g class="dv-grid" aria-hidden="true">${lines.join("")}
    <text x="${fmt(plot.x((x1 + x2) / 2))}" y="${fmt(plot.height - 1)}" text-anchor="middle">X (mm)</text>
    <text x="8" y="${fmt(plot.y(y2) - 10)}">Y (mm)</text></g>`;
}

function drawItem(item, index, plot) {
  const positions = item.points.map(([x, y]) => [plot.x(x), plot.y(y)]);
  const xs = positions.map((p) => p[0]),
    ys = positions.map((p) => p[1]);
  const lo = Math.min(...xs),
    hi = Math.max(...xs),
    top = Math.min(...ys),
    base = Math.max(...ys);
  const isGrid = ["plate", "tips"].includes(item.kind);
  const padding = 4;
  const outline = isGrid
    ? `<rect class="dv-group" x="${fmt(lo - padding)}" y="${fmt(top - padding)}" width="${fmt(hi - lo + 2 * padding)}" height="${fmt(base - top + 2 * padding)}" rx="3"/>`
    : "";
  const points = positions
    .map(
      ([x, y], i) =>
        `<circle cx="${fmt(x)}" cy="${fmt(y)}" r="${isGrid ? 2.7 : 4.7}"><title>${escape(item.pointLabels[i])} · X ${fmt(item.points[i][0])} mm · Y ${fmt(item.points[i][1])} mm</title></circle>`,
    )
    .join("");
  const anchor = isGrid ? "middle" : hi < plot.width - 105 ? "start" : "end";
  const lx = isGrid ? (lo + hi) / 2 : anchor === "start" ? hi + 8 : lo - 8;
  const ly = isGrid ? top - 9 : (top + base) / 2 + 4;
  return `<g class="dv-item dv-${escape(item.kind)}" data-dv-item="${index}" tabindex="0" role="button" aria-label="Inspect ${escape(item.label)}"><title>${escape(item.label)}</title>
    ${outline}${points}<text x="${fmt(lx)}" y="${fmt(ly)}" text-anchor="${anchor}">${escape(shortLabel(item))}</text></g>`;
}

export function renderDeckView(model) {
  const { items, targets } = model;
  const plot = projection(model);
  const points = new Map();
  targets.forEach((t, index) => {
    const key = t.x + "," + t.y;
    if (!points.has(key)) points.set(key, { ...t, index });
  });
  const marks = [...points.values()]
    .map((t) => {
      const x = plot.x(t.x),
        y = plot.y(t.y);
      return `<path class="dv-mark" data-dv-target="${t.index}" d="M${fmt(x)} ${fmt(y - 4)}l4 4-4 4-4-4z"><title>${escape(t.label)}</title></path>`;
    })
    .join("");
  const itemOptions = items
    .map(
      (item, i) =>
        `<option value="item-${i}" data-count="${item.points.length}">${escape(item.label)}</option>`,
    )
    .join("");
  const targetOptions = targets
    .map(
      (t, i) =>
        `<option value="target-${i}" data-cx="${fmt(plot.x(t.x))}" data-cy="${fmt(plot.y(t.y))}" data-x="${fmt(t.x)}" data-y="${fmt(t.y)}">${i + 1}. ${escape(t.action)} · ${escape(t.label)}</option>`,
    )
    .join("");
  return `<section class="deck-view" aria-labelledby="deck-title" id="deck">
    <header class="dv-head"><h3 id="deck-title">Deck layout</h3><span>Top view</span></header>
    <svg class="dv-map" viewBox="0 0 ${fmt(plot.width)} ${fmt(plot.height)}" role="group" aria-labelledby="dv-title dv-desc">
      <title id="dv-title">Deck layout in millimetres</title><desc id="dv-desc">The gantry working area and ${items.length} labware groups, shown at their configured XY coordinates. Diamonds mark protocol targets.</desc>
      ${grid(model.bounds, plot)}${items.map((item, i) => drawItem(item, i, plot)).join("")}
      <g class="dv-marks">${marks}</g><circle class="dv-focus" r="9" visibility="hidden"/>
    </svg>
    <div class="dv-key">${items.length ? '<span><i class="dv-labware-key"></i>Labware position</span>' : ""}<span><i class="dv-target-key"></i>Protocol target</span></div>
    <div class="dv-inspector"><label for="dv-select">Inspect</label><select id="dv-select"><option value="">Entire deck</option>
${items.length ? `<optgroup label="Labware">${itemOptions}</optgroup>` : ""}
    ${targets.length ? `<optgroup label="Protocol targets">${targetOptions}</optgroup>` : ""}</select></div>
    <output for="dv-select" class="dv-readout" aria-live="polite"></output>
    ${model.note ? `<p class="dv-note">${escape(model.note)}</p>` : ""}</section>`;
}
