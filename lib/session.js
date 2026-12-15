import { chapterById, chaptersIn } from '@/lib/bank';

export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Turns a bank item into something answerable: shuffled options plus the index of the right one.
export function prepare(item) {
  if (item.type === 'mc') {
    const order = shuffle(item.choices.map((_, i) => i));
    return { ...item, options: order.map((i) => item.choices[i]), correctIndex: order.indexOf(0) };
  }
  if (item.type === 'tf') {
    return { ...item, options: ['True', 'False'], correctIndex: item.answer ? 0 : 1 };
  }
  return item;
}

// Picks what to study. "smart" puts questions you last got wrong first (most-missed first),
// then ones you have not seen, then ones you know least well.
export function pick(items, progress, { filter = 'smart', size = 0 } = {}) {
  const seen = (it) => progress[it.id];
  let pool;
  if (filter === 'missed') {
    pool = shuffle(items.filter((it) => seen(it)?.r === 'w')).sort((a, b) => seen(b).w - seen(a).w);
  } else if (filter === 'new') {
    pool = shuffle(items.filter((it) => !seen(it)));
  } else {
    const wrong = shuffle(items.filter((it) => seen(it)?.r === 'w')).sort((a, b) => seen(b).w - seen(a).w);
    const fresh = shuffle(items.filter((it) => !seen(it)));
    const known = shuffle(items.filter((it) => seen(it)?.r === 'c')).sort(
      (a, b) => seen(a).s - seen(b).s || seen(b).w - seen(a).w || seen(a).t - seen(b).t,
    );
    pool = [...wrong, ...fresh, ...known];
  }
  const chosen = size > 0 ? pool.slice(0, size) : pool;
  // Keep the redo list in most-missed-first order; mix everything else.
  return filter === 'missed' ? chosen : shuffle(chosen);
}

// A mock exam in the real format, spread evenly over the chapters.
export function buildExam({ mc = 30, tf = 10, sa = 2, scope = 'all' } = {}) {
  const pool = chaptersIn(scope).filter((c) => c.id !== 'themes');
  const themes = scope === 'midterm' ? [] : (chapterById.themes?.items || []).filter((it) => it.type === 'sa');
  const big = shuffle(themes).slice(0, Math.min(1, sa));
  const draw = (type, count) => {
    const piles = shuffle(pool).map((c) => shuffle(c.items.filter((it) => it.type === type)));
    const out = [];
    let i = 0;
    while (out.length < count && piles.some((p) => p.length)) {
      const pile = piles[i % piles.length];
      if (pile.length) out.push(pile.pop());
      i++;
    }
    return shuffle(out);
  };
  return [...draw('mc', mc), ...draw('tf', tf), ...big, ...draw('sa', sa - big.length)].map(prepare);
}

const CUSTOM_KEY = 'melc-custom-session';

export function saveCustomSession(ids, title) {
  try {
    window.sessionStorage.setItem(CUSTOM_KEY, JSON.stringify({ ids, title }));
  } catch {}
}

export function loadCustomSession() {
  try {
    return JSON.parse(window.sessionStorage.getItem(CUSTOM_KEY)) || null;
  } catch {
    return null;
  }
}
