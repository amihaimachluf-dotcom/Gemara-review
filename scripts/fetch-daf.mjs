#!/usr/bin/env node
/**
 * Fetch a daf from Sefaria ONCE and cache it as JSON in data/.
 * Usage: node scripts/fetch-daf.mjs [Berakhot.2a ...]   (default: Berakhot.2a)
 *
 * License rules (hard):
 * - Gemara: only the explicit "Wikisource Talmud Bavli" version (CC BY-SA).
 *   Never Sefaria's default (may be William Davidson / Steinsaltz, CC BY-NC).
 * - Rashi: only the explicit Hebrew "Vilna Edition".
 * - Every stored text's `license` field is checked against an allowlist.
 *   NC or unknown licenses are discarded, never saved.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const ALLOWED_LICENSES = new Set(["CC-BY-SA", "CC0", "Public Domain"]);

const stripHtml = (s) =>
  s
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

async function fetchVersion(ref, versionParam, expectedTitle) {
  const url = `https://www.sefaria.org/api/v3/texts/${encodeURIComponent(ref)}?version=${encodeURIComponent(versionParam)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${ref}: HTTP ${res.status} from Sefaria`);
  const data = await res.json();
  const version = (data.versions ?? []).find(
    (v) => v.versionTitle === expectedTitle && v.language === "he"
  );
  if (!version) {
    return { data, version: null, rejectReason: `version "${expectedTitle}" not returned` };
  }
  if (!ALLOWED_LICENSES.has(version.license)) {
    return {
      data,
      version: null,
      rejectReason: `license "${version.license}" not in allowlist (NC/unknown discarded)`,
    };
  }
  return { data, version, rejectReason: null };
}

function toSegments(ref, version, sourceLabel) {
  const flat = [];
  const walk = (node) => {
    if (typeof node === "string") flat.push(node);
    else if (Array.isArray(node)) node.forEach(walk);
  };
  walk(version.text);
  return flat
    .map((text, index) => ({
      ref,
      index,
      text: stripHtml(text),
      source: sourceLabel,
      license: version.license,
    }))
    .filter((s) => s.text.length > 0);
}

async function fetchDaf(ref) {
  const gemara = await fetchVersion(ref, "hebrew|Wikisource Talmud Bavli", "Wikisource Talmud Bavli");
  if (!gemara.version) {
    throw new Error(`${ref}: Gemara text rejected — ${gemara.rejectReason}. Nothing saved.`);
  }

  const rashiRef = `Rashi_on_${ref}`;
  const rashi = await fetchVersion(rashiRef, "hebrew|Vilna Edition", "Vilna Edition");

  const cache = {
    ref,
    heRef: gemara.data.heRef ?? ref,
    fetchedAt: new Date().toISOString(),
    gemara: {
      versionTitle: gemara.version.versionTitle,
      versionSource: gemara.version.versionSource ?? null,
      source: "Wikisource Talmud Bavli via Sefaria",
      license: gemara.version.license,
      segments: toSegments(ref, gemara.version, "Wikisource Talmud Bavli via Sefaria"),
    },
    rashi: rashi.version
      ? {
          versionTitle: rashi.version.versionTitle,
          versionSource: rashi.version.versionSource ?? null,
          source: "Rashi, Vilna Edition via Sefaria",
          license: rashi.version.license,
          segments: toSegments(rashiRef, rashi.version, "Rashi, Vilna Edition via Sefaria"),
        }
      : null,
    rashiRejectReason: rashi.version ? null : rashi.rejectReason,
  };

  mkdirSync(join(root, "data"), { recursive: true });
  const outPath = join(root, "data", `${ref}.json`);
  writeFileSync(outPath, JSON.stringify(cache, null, 2) + "\n");
  console.log(
    `${ref}: gemara ${cache.gemara.segments.length} segments (${cache.gemara.license}); ` +
      (cache.rashi
        ? `rashi ${cache.rashi.segments.length} segments (${cache.rashi.license})`
        : `rashi NOT saved — ${cache.rashiRejectReason}`) +
      ` -> data/${ref}.json`
  );
}

const refs = process.argv.slice(2).length ? process.argv.slice(2) : ["Berakhot.2a"];
for (const ref of refs) await fetchDaf(ref);
