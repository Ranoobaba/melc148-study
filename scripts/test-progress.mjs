process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = 'pk_test_x';
process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_x';

const store = new Map();
const handlers = {};
globalThis.window = {
  localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) },
  addEventListener: (t, fn) => ((handlers[t] ||= new Set()).add(fn)),
  removeEventListener: (t, fn) => handlers[t]?.delete(fn),
};
const fire = (t) => handlers[t]?.forEach((fn) => fn({}));
const P = await import('../lib/progress.js');
const tick = () => new Promise((r) => setTimeout(r, 0));
const settle = async () => { for (let i = 0; i < 20; i++) await tick(); };
let failures = 0;
const ok = (cond, msg) => { console.log((cond ? 'PASS ' : 'FAIL ') + msg); if (!cond) failures++; };

function fakeRemote(server) {
  const r = { down: false, gate: null, calls: [],
    async fetchAll() { r.calls.push('fetch'); if (r.down) throw new Error('down'); return structuredClone(server); },
    async save(entries) { r.calls.push('save'); if (r.gate) await r.gate; if (r.down) throw new Error('down'); for (const [id, p] of entries) server[id] = structuredClone(p); },
    async remove(ids) { r.calls.push('remove'); if (r.down) throw new Error('down'); ids.forEach((id) => delete server[id]); },
    async removeAll() { r.calls.push('removeAll'); if (r.gate) await r.gate; if (r.down) throw new Error('down'); for (const k of Object.keys(server)) delete server[k]; },
  };
  return r;
}

store.set('melc-progress-v1', JSON.stringify({ a: { r: 'c', n: 1, w: 0, s: 1, t: 100 }, b: { r: 'w', n: 1, w: 1, s: 0, t: 300 }, junk: { r: 'x' } }));
const server = { a: { r: 'w', n: 2, w: 1, s: 0, t: 200 }, c: { r: 'c', n: 1, w: 0, s: 1, t: 50 } };
const remote = fakeRemote(server);
await P.attachAccount('user_1', remote);
await settle();
let s = P.readProgress();
ok(s.a.t === 200, 'server record newer than browser record wins');
ok(s.b && s.b.t === 300, 'browser only record is imported');
ok(s.c && !s.junk, 'server record kept, malformed browser record skipped');
ok(server.b && server.b.t === 300, 'imported record uploaded');
ok(!store.has('melc-progress-v1') && store.has('melc-progress-v1-imported'), 'old browser key moved to backup');

remote.down = true;
P.record('d', true);
await settle();
ok(P.readProgress().d.r === 'c', 'answer shows instantly while offline');
ok(JSON.parse(store.get('melc-pending-v1:user_1')).items.d, 'unsaved answer persisted for later');
ok(!server.d, 'nothing written while offline');
remote.down = false;
fire('online');
await settle();
ok(server.d && server.d.r === 'c', 'answer saved after coming back online');
ok(Object.keys(JSON.parse(store.get('melc-pending-v1:user_1')).items).length === 0, 'pending queue empty after save');

let release;
remote.gate = new Promise((r) => (release = r));
P.record('e', false);
await tick();
P.resetProgress();
P.record('f', true);
release();
remote.gate = null;
await settle();
ok(Object.keys(server).join(',') === 'f', 'reset during a save leaves only answers made after the reset: ' + Object.keys(server).join(','));
ok(Object.keys(P.readProgress()).join(',') === 'f', 'screen matches server after reset');

P.resetProgress(['f']);
await settle();
ok(Object.keys(server).length === 0, 'chapter reset removes rows on server');

P.detachAccount();
ok(Object.keys(P.readProgress()).length === 0, 'sign out clears progress from the screen');

const server2 = { q: { r: 'c', n: 1, w: 0, s: 1, t: 10 } };
const remote2 = fakeRemote(server2);
store.set('melc-progress-v1:user_2', JSON.stringify({ cached: { r: 'w', n: 1, w: 1, s: 0, t: 5 } }));
remote2.down = true;
await P.attachAccount('user_2', remote2);
ok(P.readProgress().cached, 'database unreachable at sign in: cached progress shown');
ok(!P.readProgress().a, 'no data leaks from the previous account');
remote2.down = false;
fire('online');
await settle();
ok(P.readProgress().q && !P.readProgress().cached, 'after reconnect, server copy replaces stale cache');
P.detachAccount();

store.set('melc-progress-v1', JSON.stringify({ x: { r: 'w', n: 1, w: 1, s: 0, t: 500 } }));
await P.attachAccount('user_3', null);
await settle();
ok(P.readProgress().x && !store.has('melc-progress-v1'), 'sign-in without a database: browser progress moves under the account');
P.record('y', true);
await settle();
ok(P.useSyncStatus && Object.keys(JSON.parse(store.get('melc-pending-v1:user_3')).items).length === 0, 'sign-in without a database: nothing left waiting to upload');
P.detachAccount();
await P.attachAccount('user_3', null);
await settle();
ok(P.readProgress().x && P.readProgress().y, 'sign-in without a database: progress survives signing out and back in');
P.detachAccount();
console.log(failures ? `${failures} FAILED` : 'ALL PASSED');
process.exit(failures ? 1 : 0);
