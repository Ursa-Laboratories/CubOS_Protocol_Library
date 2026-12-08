import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { renderDeckView } from "./deck-view.mjs";

const dir = path.dirname(fileURLToPath(import.meta.url));
const layoutsFile = path.join(dir, "data/deck-maps.json");
const setups = JSON.parse(
  fs.readFileSync(path.join(dir, "data/setups.json"), "utf8"),
);

function filesFor(protocol) {
  const setup = setups[protocol.slug];
  if (!setup) throw new Error("Missing setup for " + protocol.slug);
  const source = new URL(protocol.source);
  const prefix = source.pathname.split("/packages/core/")[0];
  if (
    !/^\/[^/]+\/[^/]+\/blob\/[0-9a-f]{40}$/.test(prefix) ||
    source.hostname !== "github.com"
  )
    throw new Error("Expected a pinned GitHub source for " + protocol.slug);
  const inputs = [
    ["Gantry", setup.gantry],
    ["Deck", setup.deck],
    ["Protocol", null],
  ];
  if (setup.fluids) inputs.push(["Initial fluids", setup.fluids]);
  return inputs.map(([role, relative]) => {
    const local = relative ? "files/setup/" + relative : protocol.file;
    return {
      role,
      local,
      name: path.basename(local),
      source: relative
        ? source.origin + prefix + "/packages/core/" + relative
        : protocol.source,
      text: fs.readFileSync(path.join(dir, local), "utf8"),
    };
  });
}

function fingerprint(files) {
  return createHash("sha256")
    .update(JSON.stringify(files.map((f) => [f.role, f.source, f.text])))
    .digest("hex");
}

export function loadSetupViews(protocols, refresh) {
  if (refresh) {
    const input = protocols.map((p) => ({
      ...setups[p.slug],
      slug: p.slug,
      protocol: p.file,
    }));
    const result = spawnSync(
      process.env.PYTHON || "python3",
      [path.join(dir, "build-deck-maps.py")],
      {
        input: JSON.stringify(input),
        encoding: "utf8",
        maxBuffer: 8 * 1024 * 1024,
      },
    );
    if (result.status !== 0)
      throw Error(result.stderr || result.error || "Deck generation failed");
    const models = JSON.parse(result.stdout);
    for (const p of protocols) models[p.slug].digest = fingerprint(filesFor(p));
    // One JSON record per protocol keeps diffs compact and reviewed geometries reproducible.
    fs.writeFileSync(
      layoutsFile,
      "{\n" +
        Object.entries(models)
          .map(
            ([slug, model]) =>
              "  " + JSON.stringify(slug) + ": " + JSON.stringify(model),
          )
          .join(",\n") +
        "\n}\n",
    );
  }
  const models = JSON.parse(fs.readFileSync(layoutsFile, "utf8"));
  return Object.fromEntries(
    protocols.map((protocol) => {
      const files = filesFor(protocol);
      const model = models[protocol.slug];
      if (model?.digest !== fingerprint(files))
        throw Error(
          "Regenerate the deck map for " +
            protocol.slug +
            " with --refresh-decks",
        );
      return [
        protocol.slug,
        { files, model, note: setups[protocol.slug].note },
      ];
    }),
  );
}

export function renderSetup(setup, esc) {
  const files = setup.files
    .map((file) => {
      const href = "../../" + file.local;
      return `<li class="yaml-entry">
      <div class="yaml-heading"><h4>${esc(file.role)} YAML</h4>
        <a href="${esc(href)}" download aria-label="Download ${esc(file.role)} YAML">Download</a></div>
      <details><summary title="View YAML"><code>${esc(file.name)}</code></summary>
        <pre tabindex="0" aria-label="${esc(file.role)} YAML contents"><code>${esc(file.text)}</code></pre>
        <a class="yaml-source" href="${esc(file.source)}">Pinned source on GitHub</a></details>
    </li>`;
    })
    .join("");
  return `<section class="protocol-setup" aria-labelledby="setup-heading" id="setup">
    <h2 id="setup-heading">Protocol setup</h2>
    <div class="protocol-setup-grid">
      <section class="setup-files" aria-labelledby="config-files-heading"><h3 id="config-files-heading">Configuration files</h3>
        <ul class="yaml-files">${files}</ul>
      </section>
      <div class="setup-visual">${renderDeckView({ ...setup.model, note: setup.note })}</div>
    </div>
  </section>`;
}
