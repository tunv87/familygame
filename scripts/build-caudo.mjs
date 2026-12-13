/**
 * Builds src/games/caudo/riddles.json (Đố dân gian) from every *.json file in data/caudo/.
 *
 * Each source file has the shape { metadata: { categories: [...] }, riddles: [...] } with, per
 * riddle: id, category_id, difficulty (de | trung_binh | kho), question, answer,
 * accepted_answers, hint, explanation. To add riddles, drop another file of that shape in
 * data/caudo/ and run `node scripts/build-caudo.mjs`. Riddles with an id or a question seen
 * before are skipped.
 *
 * The answers are stored base64-encoded so they do not show as plain text in the app's files
 * (a light screen, not a secret).
 */
import { Buffer } from 'node:buffer';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const SRC = 'data/caudo';
const OUT = 'src/games/caudo/riddles.json';
const DIFF = { de: 0, trung_binh: 1, kho: 2 };
const norm = (s) =>
  s
    .toLowerCase()
    .normalize('NFC')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

const cats = new Map();
const out = [];
const ids = new Set();
const questions = new Set();
let skipped = 0;
for (const f of readdirSync(SRC)
  .filter((f) => f.endsWith('.json'))
  .sort()) {
  const d = JSON.parse(readFileSync(`${SRC}/${f}`, 'utf8'));
  for (const c of d.metadata?.categories ?? [])
    if (!cats.has(c.id)) cats.set(c.id, { id: c.id, name: c.name, icon: c.icon });
  for (const r of d.riddles ?? []) {
    const q = String(r.question ?? '').trim();
    const answer = String(r.answer ?? '').trim();
    const accepted = [answer, ...(r.accepted_answers ?? [])]
      .map((a) => String(a).trim())
      .filter((a, i, all) => a && all.findIndex((b) => norm(b) === norm(a)) === i);
    if (!r.id || !q || !answer || ids.has(r.id) || questions.has(norm(q))) {
      skipped++;
      continue;
    }
    if (!cats.has(r.category_id)) throw new Error(`${f}: ${r.id} has unknown category`);
    if (!(r.difficulty in DIFF)) throw new Error(`${f}: ${r.id} has unknown difficulty`);
    ids.add(r.id);
    questions.add(norm(q));
    const key = Buffer.from(JSON.stringify(accepted), 'utf8').toString('base64');
    out.push([
      r.id,
      r.category_id,
      DIFF[r.difficulty],
      q,
      key,
      String(r.hint ?? '').trim(),
      String(r.explanation ?? '').trim(),
    ]);
  }
}
const used = new Set(out.map((r) => r[1]));
const json = { cats: [...cats.values()].filter((c) => used.has(c.id)), r: out };
writeFileSync(OUT, JSON.stringify(json) + '\n');
console.log(`${out.length} riddles, ${json.cats.length} categories, ${skipped} skipped → ${OUT}`);
