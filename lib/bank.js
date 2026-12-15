import chapterData, { parts as partData } from '@/data/index';

// Ids come from the question text, so progress survives reordering or adding questions.
const hash = (s) => {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h.toString(36);
};

const titleOf = Object.fromEntries(chapterData.map((c) => [c.id, c.title]));

const slidesOf = Object.fromEntries(chapterData.map((c) => [c.id, c.slides || {}]));

const contextFor = (chapterId, ref) =>
  ref == null
    ? null
    : [].concat(ref).flatMap((r) => {
        const [id, n] = typeof r === 'string' ? r.split(':') : [chapterId, r];
        const s = slidesOf[id]?.[n];
        if (!s) return [];
        return [{ n: Number(n), title: s[0], text: s[1], deck: id === chapterId ? null : titleOf[id] }];
      });

export const chapters = chapterData.map((c, i) => ({
  id: c.id,
  n: i + 1,
  title: c.title,
  blurb: c.blurb,
  deck: c.deck,
  part: c.part,
  items: c.items.map((it) => ({
    ...it,
    id: `${c.id}.${it.type}.${hash(it.q)}`,
    chapter: c.id,
    context: contextFor(c.id, it.slide),
    sources: it.from ? it.from.map((id) => ({ id, title: titleOf[id] })) : null,
  })),
}));

export const chapterById = Object.fromEntries(chapters.map((c) => [c.id, c]));
export const allItems = chapters.flatMap((c) => c.items);
export const itemById = new Map(allItems.map((it) => [it.id, it]));

export const parts = partData.map((p) => ({
  id: p.id,
  title: p.title,
  chapters: chapters.filter((c) => c.part === p.id),
}));
export const partById = Object.fromEntries(parts.map((p) => [p.id, p]));

export function chaptersIn(scope) {
  if (partById[scope]) return partById[scope].chapters;
  if (chapterById[scope]) return [chapterById[scope]];
  return chapters;
}

export const TYPE_LABEL = {
  mc: 'Multiple choice',
  tf: 'True or false',
  sa: 'Short answer',
  fc: 'Flashcards',
};

// Which item types each study mode covers.
export const MODE_TYPES = {
  quiz: ['mc', 'tf'],
  mc: ['mc'],
  tf: ['tf'],
  sa: ['sa'],
  fc: ['fc'],
  all: ['mc', 'tf', 'sa'],
};

export const isQuestion = (it) => it.type !== 'fc';

export function itemsFor(chapterId, mode = 'all') {
  const types = MODE_TYPES[mode] || MODE_TYPES.all;
  const known = chapterById[chapterId] || partById[chapterId];
  const pool = !chapterId || chapterId === 'all' ? allItems : known ? chaptersIn(chapterId).flatMap((c) => c.items) : [];
  return pool.filter((it) => types.includes(it.type));
}

// What to show as "the answer" in lists and reviews.
export function answerText(it) {
  if (it.type === 'mc') return it.choices[0];
  if (it.type === 'tf') return it.answer ? 'True' : 'False';
  if (it.type === 'fc') return it.def;
  return it.model;
}
