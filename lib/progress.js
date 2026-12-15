'use client';

import { useSyncExternalStore } from 'react';
import { accountsEnabled } from './config.js';

// Per-question record:
// r: last result ('c' correct, 'w' wrong), n: attempts, w: times wrong, s: correct streak, t: last seen
const LOCAL_KEY = 'melc-progress-v1';
const IMPORTED_KEY = 'melc-progress-v1-imported';
const cacheKey = (userId) => `melc-progress-v1:${userId}`;
const pendingKey = (userId) => `melc-pending-v1:${userId}`;
const EMPTY = {};
const RETRY_MIN = 2000;
const RETRY_MAX = 60000;
const FIRST_LOAD_WAIT = 8000;

let state = EMPTY;
let loaded = false;
let account = null;
let pending = { all: false, items: {} };
let sync = 'saved';
let flushing = false;
let retryDelay = RETRY_MIN;
let retryTimer = null;
const listeners = new Set();
const syncListeners = new Set();

function readJSON(key, fallback) {
  try {
    return JSON.parse(window.localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

const storageKey = () => (account ? cacheKey(account.userId) : LOCAL_KEY);

function load() {
  if (loaded || accountsEnabled || typeof window === 'undefined') return;
  loaded = true;
  state = readJSON(LOCAL_KEY, {});
}

function emit() {
  listeners.forEach((fn) => fn());
}

function setSync(next) {
  if (sync === next) return;
  sync = next;
  syncListeners.forEach((fn) => fn());
}

function commit(next) {
  state = next;
  if (accountsEnabled && !account) return emit();
  writeJSON(storageKey(), state);
  emit();
}

function persistPending() {
  if (account) writeJSON(pendingKey(account.userId), pending);
}

function applyPending(base) {
  const next = pending.all ? {} : { ...base };
  for (const [id, p] of Object.entries(pending.items)) {
    if (p) next[id] = p;
    else delete next[id];
  }
  return next;
}

const isRecord = (p) => p && (p.r === 'c' || p.r === 'w') && Number.isFinite(p.t);

function importLocal(base) {
  const local = readJSON(LOCAL_KEY, null);
  if (!local || typeof local !== 'object') return;
  const current = applyPending(base);
  for (const [id, p] of Object.entries(local)) {
    if (!isRecord(p)) continue;
    if (current[id] && current[id].t >= p.t) continue;
    pending.items[id] = { r: p.r, n: p.n || 1, w: p.w || 0, s: p.s || 0, t: p.t };
  }
  persistPending();
  writeJSON(IMPORTED_KEY, local);
  window.localStorage.removeItem(LOCAL_KEY);
}

function scheduleRetry() {
  clearTimeout(retryTimer);
  retryTimer = setTimeout(() => {
    retryTimer = null;
    resync();
  }, retryDelay);
  retryDelay = Math.min(retryDelay * 2, RETRY_MAX);
}

async function resync() {
  const me = account;
  if (!me) return;
  if (!me.synced) {
    try {
      const server = me.remote ? await me.remote.fetchAll() : readJSON(cacheKey(me.userId), {});
      if (account !== me) return;
      me.synced = true;
      importLocal(server);
      commit(applyPending(server));
    } catch {
      if (account !== me) return;
      setSync('offline');
      scheduleRetry();
      return;
    }
  }
  await flush();
}

async function flush() {
  const me = account;
  if (!me || !me.synced || flushing) return;
  const box = pending;
  const all = box.all;
  const entries = Object.entries(box.items);
  if (!all && entries.length === 0) {
    setSync('saved');
    return;
  }
  flushing = true;
  setSync('saving');
  let ok = false;
  try {
    if (me.remote) {
      if (all) await me.remote.removeAll();
      const saves = entries.filter(([, p]) => p);
      const removals = entries.filter(([, p]) => !p).map(([id]) => id);
      if (saves.length) await me.remote.save(saves);
      if (removals.length) await me.remote.remove(removals);
    }
    ok = true;
  } catch {
    ok = false;
  } finally {
    flushing = false;
  }
  if (account !== me) return;
  if (!ok) {
    setSync('offline');
    scheduleRetry();
    return;
  }
  if (pending === box) {
    if (all) box.all = false;
    for (const [id, p] of entries) if (box.items[id] === p) delete box.items[id];
    persistPending();
  }
  retryDelay = RETRY_MIN;
  if (pending.all || Object.keys(pending.items).length) flush();
  else setSync('saved');
}

const onOnline = () => {
  retryDelay = RETRY_MIN;
  resync();
};

export async function attachAccount(userId, remote) {
  if (typeof window === 'undefined') return;
  const me = { userId, remote, synced: false };
  account = me;
  pending = readJSON(pendingKey(userId), null) || { all: false, items: {} };
  state = applyPending(readJSON(cacheKey(userId), {}));
  emit();
  window.addEventListener('online', onOnline);
  await Promise.race([resync(), new Promise((done) => setTimeout(done, FIRST_LOAD_WAIT))]);
}

export function detachAccount() {
  if (typeof window !== 'undefined') window.removeEventListener('online', onOnline);
  account = null;
  clearTimeout(retryTimer);
  retryTimer = null;
  retryDelay = RETRY_MIN;
  pending = { all: false, items: {} };
  state = EMPTY;
  setSync('saved');
  emit();
}

function subscribe(fn) {
  load();
  listeners.add(fn);
  const onStorage = (e) => {
    if (e.key !== storageKey()) return;
    state = readJSON(e.key, {});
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

function subscribeSync(fn) {
  syncListeners.add(fn);
  return () => syncListeners.delete(fn);
}

export function useSyncStatus() {
  return useSyncExternalStore(subscribeSync, () => sync, () => 'saved');
}

export function record(id, correct) {
  load();
  const p = state[id] || { n: 0, w: 0, s: 0 };
  const next = { r: correct ? 'c' : 'w', n: p.n + 1, w: p.w + (correct ? 0 : 1), s: correct ? p.s + 1 : 0, t: Date.now() };
  commit({ ...state, [id]: next });
  if (!account) return;
  pending.items[id] = next;
  persistPending();
  flush();
}

export function resetProgress(ids) {
  load();
  if (!ids) {
    commit({});
    if (!account) return;
    pending = { all: true, items: {} };
  } else {
    const next = { ...state };
    ids.forEach((id) => delete next[id]);
    commit(next);
    if (!account) return;
    ids.forEach((id) => {
      pending.items[id] = null;
    });
  }
  persistPending();
  flush();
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
