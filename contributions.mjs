import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const SCHEMA = "cubos-protocol-contribution/v1";
const ALLOWED_KEYS = new Set([
  "schema", "title", "summary", "category", "author", "date", "steps",
  "source", "sourceUrl", "revision", "sourceFile", "validation", "tags",
  "equipment", "materials", "adaptedFrom", "adaptedRevision",
]);

function fail(file, message) {
  throw new Error(`Invalid contribution ${file}: ${message}`);
}

function nonblank(value, name, file) {
  if (typeof value !== "string" || !value.trim()) fail(file, `${name} must be a nonblank string`);
  return value.trim();
}

function optionalString(value, name, file) {
  if (value == null) return undefined;
  if (typeof value !== "string") fail(file, `${name} must be a string`);
  return value.trim() || undefined;
}

function stringArray(value, name, file) {
  if (value == null) return [];
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string" || !item.trim()))
    fail(file, `${name} must be an array of nonblank strings`);
  return value.map((item) => item.trim());
}

function validDate(value, file) {
  const match = DATE_RE.exec(value);
  if (!match) fail(file, "date must use YYYY-MM-DD");
  const [, year, month, day] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  if (
    date.getUTCFullYear() !== Number(year) ||
    date.getUTCMonth() !== Number(month) - 1 ||
    date.getUTCDate() !== Number(day)
  ) fail(file, "date is not a real calendar day");
  return value;
}

function safeGitHubBlob(value, name, file) {
  const url = URL.canParse(value) ? new URL(value) : null;
  if (!url || url.origin !== "https://github.com" || url.username || url.password ||
      !/^\/[\w.-]+\/[\w.-]+\/blob\/[^/]+\/.+/.test(url.pathname)) {
    fail(file, `${name} must link to a file on GitHub`);
  }
  return url.href;
}

function validateRecord(record, slug, file) {
  if (!record || typeof record !== "object" || Array.isArray(record)) fail(file, "must contain a JSON object");
  for (const key of Object.keys(record)) if (!ALLOWED_KEYS.has(key)) fail(file, `unknown field ${key}`);
  if (record.schema !== SCHEMA) fail(file, `schema must be ${SCHEMA}`);
  const title = nonblank(record.title, "title", file);
  const summary = nonblank(record.summary, "summary", file);
  const date = validDate(nonblank(record.date, "date", file), file);
  if (!Array.isArray(record.steps) || record.steps.length === 0) fail(file, "steps must be a nonempty array");
  const steps = record.steps.map((step, index) => {
    if (!step || typeof step !== "object" || Array.isArray(step)) fail(file, `steps[${index}] must be an object`);
    return {
      title: nonblank(step.title, `steps[${index}].title`, file),
      body: nonblank(step.body, `steps[${index}].body`, file),
    };
  });
  if (!Array.isArray(record.source) || record.source.some((line) => typeof line !== "string"))
    fail(file, "source must be an array of strings");
  const yaml = record.source.join("\n");
  if (!yaml.trim()) fail(file, "source must contain nonblank YAML");

  const adaptedFrom = optionalString(record.adaptedFrom ?? record.sourceUrl, "adaptedFrom", file);
  const adaptedRevision = optionalString(record.adaptedRevision ?? record.revision, "adaptedRevision", file);
  if (adaptedFrom && !adaptedRevision) fail(file, "adaptedFrom requires adaptedRevision");
  if (adaptedRevision && !adaptedFrom) fail(file, "adaptedRevision requires adaptedFrom");

  const sha = crypto.createHash("sha256").update(JSON.stringify([steps, yaml]), "utf8").digest("hex").slice(0, 12);
  const ref = /^[0-9a-f]{40}$/i.test(process.env.GITHUB_SHA || "") ? process.env.GITHUB_SHA : "main";
  const protocol = {
    slug,
    title,
    summary,
    category: optionalString(record.category, "category", file) ?? "Other",
    author: optionalString(record.author, "author", file) ?? "Community contributor",
    date,
    steps,
    tags: stringArray(record.tags, "tags", file),
    equipment: stringArray(record.equipment, "equipment", file),
    materials: stringArray(record.materials, "materials", file),
    status: optionalString(record.validation, "validation", file) ?? "Validation not reported",
    file: `files/contributed/${slug}.yaml`,
    source: `https://github.com/Ursa-Laboratories/CubOS_Protocol_Library/blob/${ref}/contributions/${slug}.json`,
    revision: sha,
    community: true,
  };
  if (adaptedFrom) {
    protocol.adaptedFrom = safeGitHubBlob(adaptedFrom, "sourceUrl", file);
    protocol.adaptedRevision = adaptedRevision;
  }
  return { protocol, yaml };
}

export function loadContributions(dir) {
  const contributionDir = path.join(dir, "contributions");
  const entries = fs.readdirSync(contributionDir, { withFileTypes: true })
    .filter((entry) => entry.name !== "README.md" && !entry.name.startsWith("."))
    .sort((a, b) => a.name.localeCompare(b.name));
  return entries.map((entry) => {
    const filename = path.basename(entry.name, ".json");
    if (!entry.isFile() || !entry.name.endsWith(".json") || !SLUG_RE.test(filename)) {
      fail(entry.name, "use a regular <lowercase-slug>.json file");
    }
    const file = path.join(contributionDir, entry.name);
    let record;
    try {
      record = JSON.parse(fs.readFileSync(file, "utf8"));
    } catch (error) {
      fail(entry.name, `could not parse JSON (${error.message})`);
    }
    return validateRecord(record, filename, entry.name);
  });
}
