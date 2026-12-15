import { pathToFileURL } from 'node:url';
import path from 'node:path';

const files = process.argv.slice(2);
const chapters = files.length
  ? await Promise.all(files.map(async (f) => (await import(pathToFileURL(path.resolve(f)).href)).default))
  : (await import('../data/index.js')).default;

let problems = 0;
const bad = (m) => { problems++; console.log('  PROBLEM:', m); };
const total = { mc: 0, tf: 0, sa: 0, fc: 0 };
const ids = new Set();

const chapterIds = new Set(chapters.map((c) => c.id));
const slidesById = Object.fromEntries(chapters.map((c) => [c.id, c.slides || {}]));
const crossUsed = new Set(
  chapters.flatMap((c) => c.items.flatMap((it) => [].concat(it.slide ?? []).filter((r) => typeof r === 'string'))),
);
const textOf = (it) => [it.q, it.why, it.def, it.model, ...(it.choices || []), ...(it.points || [])].filter(Boolean).join(' ');

for (const c of chapters) {
  if (!c.id || !c.title || !c.blurb || !c.deck || !Array.isArray(c.items)) bad(`chapter missing id, title, blurb, deck or items: ${c.id}`);
  if (ids.has(c.id)) bad(`duplicate chapter id: ${c.id}`);
  ids.add(c.id);
  const n = { mc: 0, tf: 0, sa: 0, fc: 0 };
  const seen = new Set();
  const slides = c.slides || {};
  for (const [k, v] of Object.entries(slides)) {
    if (!Array.isArray(v) || v.length !== 2 || !v[0] || !v[1]) bad(`slide ${k} needs [title, text]: ${c.id}`);
    else if (v.join(' ').includes('—')) bad(`em dash in slide ${k}: ${c.id}`);
  }
  const used = new Set();
  let withContext = 0;
  let longest = 0;
  let isLongest = 0;
  for (const it of c.items) {
    if (!(it.type in n)) { bad(`unknown type ${it.type}: ${it.q}`); continue; }
    n[it.type]++;
    const key = it.type + '|' + it.q;
    if (seen.has(key)) bad(`duplicate question: ${it.q}`);
    seen.add(key);
    if (!it.q || !it.q.trim()) bad('empty question');
    if (textOf(it).includes('—')) bad(`em dash: ${it.q}`);
    if (it.type === 'mc') {
      if (it.choices.length !== 4) bad(`needs 4 choices: ${it.q}`);
      if (new Set(it.choices.map((x) => x.toLowerCase())).size !== it.choices.length) bad(`repeated choice: ${it.q}`);
      if (!it.why) bad(`no explanation: ${it.q}`);
      const lens = it.choices.map((x) => x.length);
      if (lens[0] === Math.max(...lens) && lens[0] > 1.6 * Math.max(...lens.slice(1))) longest++;
      if (lens[0] > Math.max(...lens.slice(1))) isLongest++;
    }
    if (it.slide != null) {
      for (const k of [].concat(it.slide)) {
        if (typeof k === 'string') {
          const [id, n] = k.split(':');
          if (slidesById[id] && !slidesById[id][n]) bad(`unknown slide ${k}: ${it.q}`);
          continue;
        }
        if (!slides[k]) bad(`unknown slide ${k}: ${it.q}`);
        used.add(String(k));
      }
      withContext++;
    }
    if (it.type === 'tf' && typeof it.answer !== 'boolean') bad(`tf answer not boolean: ${it.q}`);
    if (it.type === 'tf' && !it.why) bad(`tf without explanation: ${it.q}`);
    if (it.type === 'sa' && (!it.points?.length || !it.model)) bad(`sa incomplete: ${it.q}`);
    for (const id of it.from || []) if (!chapterIds.has(id)) bad(`unknown chapter ${id} in: ${it.q}`);
    if (it.type === 'fc' && !it.def) bad(`card without definition: ${it.q}`);
  }
  const tfTrue = c.items.filter((i) => i.type === 'tf' && i.answer).length;
  for (const k of Object.keys(slides)) if (!used.has(k) && !crossUsed.has(`${c.id}:${k}`)) bad(`slide ${k} has context but no question uses it: ${c.id}`);
  console.log(`${c.id.padEnd(14)} mc ${n.mc}  tf ${n.tf} (${tfTrue} true)  sa ${n.sa}  cards ${n.fc}  | answer-is-much-longest: ${longest}  answer-is-longest: ${n.mc ? Math.round((100 * isLongest) / n.mc) : 0}%  | slide context: ${withContext}/${n.mc + n.tf}`);
  for (const k in n) total[k] += n[k];
}
console.log(`TOTAL          mc ${total.mc}  tf ${total.tf}  sa ${total.sa}  cards ${total.fc}  = ${total.mc + total.tf + total.sa} questions + ${total.fc} cards`);
console.log(problems ? `${problems} problem(s)` : 'No structural problems.');
process.exit(problems ? 1 : 0);
