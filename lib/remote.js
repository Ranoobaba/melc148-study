import { createClient } from '@supabase/supabase-js';
import { supabasePublishableKey, supabaseUrl } from '@/lib/config';

const TABLE = 'progress';
const PAGE = 1000;
const WRITE_CHUNK = 500;
const DELETE_CHUNK = 100;

const toRow = (userId, id, p) => ({
  user_id: userId,
  question_id: id,
  result: p.r,
  attempts: p.n,
  wrong: p.w,
  streak: p.s,
  seen_at: new Date(p.t).toISOString(),
});

const fromRow = (row) => ({
  r: row.result,
  n: row.attempts,
  w: row.wrong,
  s: row.streak,
  t: Date.parse(row.seen_at),
});

function chunks(list, size) {
  const out = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

function check({ error }) {
  if (error) throw new Error(error.message || 'Supabase request failed');
}

export function createRemote(userId, getToken) {
  const db = createClient(supabaseUrl, supabasePublishableKey, {
    accessToken: async () => (await getToken()) ?? null,
  });

  return {
    async fetchAll() {
      const all = {};
      for (let from = 0; ; from += PAGE) {
        const res = await db
          .from(TABLE)
          .select('question_id, result, attempts, wrong, streak, seen_at')
          .order('question_id')
          .range(from, from + PAGE - 1);
        check(res);
        for (const row of res.data) all[row.question_id] = fromRow(row);
        if (res.data.length < PAGE) return all;
      }
    },

    async save(entries) {
      for (const part of chunks(entries, WRITE_CHUNK)) {
        check(
          await db
            .from(TABLE)
            .upsert(part.map(([id, p]) => toRow(userId, id, p)), { onConflict: 'user_id,question_id' }),
        );
      }
    },

    async remove(ids) {
      for (const part of chunks(ids, DELETE_CHUNK)) {
        check(await db.from(TABLE).delete().eq('user_id', userId).in('question_id', part));
      }
    },

    async removeAll() {
      check(await db.from(TABLE).delete().eq('user_id', userId));
    },
  };
}
