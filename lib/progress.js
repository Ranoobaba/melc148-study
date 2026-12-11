'use client';

import { useSyncExternalStore } from 'react';

// Per-question record, kept in this browser:
// r: last result ('c' correct, 'w' wrong), n: attempts, w: times wrong, s: correct streak, t: last seen
const KEY = 'melc-progress-v1';
const EMPTY = {};

let state = EMPTY;
let loaded = false;
const listeners = new Set();

function load() {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  try {
    state = JSON.parse(window.localStorage.getItem(KEY)) || {};
  } catch {
    state = {};
  }
}

function commit(next) {
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {}
  listeners.forEach((fn) => fn());
}

function subscribe(fn) {
  load();
  listeners.add(fn);
  const onStorage = (e) => {
    if (e.key !== KEY) return;
    loaded = false;
    load();
    fn();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener('storage', onStorage);
  };
}

const getSnapshot = () => {
  load();
  return state;
};
const getServerSnapshot = () => EMPTY;

export function useProgress() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function record(id, correct) {
  load();
  const p = state[id] || { n: 0, w: 0, s: 0 };
  commit({
    ...state,
    [id]: { r: correct ? 'c' : 'w', n: p.n + 1, w: p.w + (correct ? 0 : 1), s: correct ? p.s + 1 : 0, t: Date.now() },
  });
}

export function resetProgress(ids) {
  load();
  if (!ids) return commit({});
  const next = { ...state };
  ids.forEach((id) => delete next[id]);
  commit(next);
}

export const statusOf = (progress, id) => (progress[id] ? (progress[id].r === 'c' ? 'correct' : 'wrong') : 'new');

export function tally(items, progress) {
  let correct = 0;
  let wrong = 0;
  for (const it of items) {
    const p = progress[it.id];
    if (!p) continue;
    if (p.r === 'c') correct++;
    else wrong++;
  }
  return { total: items.length, correct, wrong, fresh: items.length - correct - wrong };
}

// For code that needs the current progress once, outside of rendering.
export const readProgress = getSnapshot;
