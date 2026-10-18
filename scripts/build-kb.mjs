// Builds the chat assistant's knowledge base: chunks of the site's own content + embeddings.
//   npm run kb:build            (Node 22.18+: imports the .ts content files directly)
// Output: src/kb/kb.json, bundled into the Worker. Re-run whenever case studies or content change;
// the chat answers only from what's in this file.
//
// Sources: src/case-studies.ts, src/content.ts (projects, about), migrations/0001_init.sql
// (service areas), knowledge/site-faq.md. Embeddings: Gemini gemini-embedding-001, 768 dims,
// L2-normalised so retrieval is a dot product.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { CASE_STUDIES } from "../src/case-studies.ts";
import { PROJECTS, ABOUT_STORY } from "../src/content.ts";

const MODEL = "gemini-embedding-001";
const DIMS = 768;
const KEY = process.env.GEMINI_API_KEY || (existsSync("C:/tools/gemini_key.txt") ? readFileSync("C:/tools/gemini_key.txt", "utf8").trim() : "");
if (!KEY) throw new Error("GEMINI_API_KEY missing");

const chunks = [];
const add = (title, url, text) => chunks.push({ title, url, text: text.replace(/\s+\n/g, "\n").trim() });

for (const cs of CASE_STUDIES) {
  const url = `/work/${cs.slug}`;
  const t = cs.title;
  add(t, url, `Case study: ${t}\nRole: ${cs.role}\nStack: ${cs.stack.join(", ")}\n\n${cs.problem.join("\n\n")}`);
  add(t, url, `Case study: ${t}. What was built:\n- ${cs.built.join("\n- ")}`);
  for (const d of cs.decisions ?? []) add(t, url, `Case study: ${t}. Key decision: ${d.heading}\n${d.body}`);
  if (cs.result) add(t, url, `Case study: ${t}. Result:\n${cs.result}`);
  if (cs.gaps?.length) add(t, url, `Case study: ${t}. Honest gaps and limitations:\n- ${cs.gaps.join("\n- ")}`);
}

for (const p of PROJECTS) {
  const live = (p.live ?? []).map((l) => `${l.label}: ${l.url}`).join("; ");
  add(`Project: ${p.name}`, p.repo, `Project (GitHub repo ${p.repo}): ${p.name}\n${p.blurb}\nTools: ${p.chips.join(", ")}${live ? `\nLinks: ${live}` : ""}`);
}

add("About Marcus", "/about", `About Marcus Hernandez\n${ABOUT_STORY.join("\n\n")}`);

// Service areas: parse the seed rows from the initial migration (the /services page source).
const seed = readFileSync(new URL("../migrations/0001_init.sql", import.meta.url), "utf8");
const areas = [...seed.matchAll(/\('([\w-]+)',\s*'([^']+)',\s*'((?:[^']|'')+)',\s*\d+,\s*'(\w+)'\)/g)];
if (areas.length === 0) throw new Error("no service areas parsed from migrations/0001_init.sql");
add("Services", "/services", "Services Marcus offers:\n" + areas.map(([, , title, blurb, status]) =>
  `- ${title}${status === "building" ? " (in progress)" : ""}: ${blurb.replace(/''/g, "'")}`).join("\n"));

const faq = readFileSync(new URL("../knowledge/site-faq.md", import.meta.url), "utf8").replace(/<!--[\s\S]*?-->/, "");
for (const sec of faq.split(/^## /m).slice(1)) {
  const [heading, ...body] = sec.split("\n");
  add(heading.trim(), "/colophon", `${heading.trim()}\n${body.join("\n").trim()}`);
}

// Embed in batches (RETRIEVAL_DOCUMENT; queries use RETRIEVAL_QUERY). The free tier counts every
// item against 100 embeddings/minute, so batches of 45 and a retry that honours Google's delay.
const norm = (v) => { const n = Math.hypot(...v); return v.map((x) => Math.round((x / n) * 10000) / 10000); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < chunks.length; i += 45) {
  const batch = chunks.slice(i, i + 45);
  let r, j;
  for (let attempt = 1; ; attempt++) {
    r = await embed(batch);
    j = await r.json();
    if (r.status !== 429 || attempt === 4) break;
    const wait = Number((j.error?.message.match(/retry in ([\d.]+)s/) || [])[1] || 30) + 2;
    console.log(`rate limited, waiting ${wait.toFixed(0)}s`);
    await sleep(wait * 1000);
  }
  if (!r.ok) throw new Error(`embed ${r.status}: ${j.error?.message}`);
  j.embeddings.forEach((e, k) => { batch[k].vec = norm(e.values); });
  console.log(`embedded ${Math.min(i + 45, chunks.length)}/${chunks.length}`);
}

function embed(batch) {
  return fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:batchEmbedContents`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": KEY },
    body: JSON.stringify({ requests: batch.map((c) => ({
      model: `models/${MODEL}`, taskType: "RETRIEVAL_DOCUMENT", title: c.title,
      content: { parts: [{ text: c.text }] }, outputDimensionality: DIMS,
    })) }),
  });
}

const out = {
  model: MODEL, dims: DIMS, built_at: new Date().toISOString(),
  content_hash: createHash("sha256").update(JSON.stringify(chunks.map((c) => c.text))).digest("hex").slice(0, 12),
  chunks: chunks.map((c, id) => ({ id, ...c })),
};
mkdirSync(new URL("../src/kb/", import.meta.url), { recursive: true });
writeFileSync(new URL("../src/kb/kb.json", import.meta.url), JSON.stringify(out));
const size = Buffer.byteLength(JSON.stringify(out));
console.log(`kb.json: ${chunks.length} chunks (${CASE_STUDIES.length} case studies, ${PROJECTS.length} projects, ${areas.length} services, faq), ${(size / 1024).toFixed(0)} KB, hash ${out.content_hash}`);
