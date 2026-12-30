// GenRank API v2 읽기. 분당 한도를 지키고, 429는 기다렸다 다시 하고, 하루 한도를 다 쓰면 멈춘다.
import { sleep } from './pool.mjs';

export class QuotaExceeded extends Error {}

export function createClient(key) {
  if (!key) throw new Error('GENRANK_API_KEY가 없어요. .env.local에 넣어 주세요.');
  const mask = (s) => String(s).replaceAll(key, '***');
  const state = { perMinute: 10, dayLeft: null, monthLeft: null, calls: 0, sent: [], stopped: null };

  async function turn() {
    for (;;) {
      const now = Date.now();
      state.sent = state.sent.filter((t) => now - t < 61_000);
      if (state.sent.length < state.perMinute - 1) { state.sent.push(now); return; }
      await sleep(state.sent[0] + 61_000 - now + 50);
    }
  }

  async function get(path, params = {}) {
    const url = `https://www.genrank.com/api/v2${path}?${new URLSearchParams({ language: 'ko', ...params })}`;
    for (let attempt = 1; ; attempt++) {
      if (state.stopped) throw new QuotaExceeded(state.stopped);
      await turn();
      let res, body;
      try {
        res = await fetch(url, { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(45_000) });
        body = await res.json();
      } catch (e) {
        if (attempt >= 4) throw new Error(`${path}: ${mask(e.message)}`);
        await sleep(1500 * 2 ** attempt); continue;
      }
      state.calls++;
      const n = (h) => (res.headers.get(h) == null ? null : Number(res.headers.get(h)));
      state.perMinute = n('x-ratelimit-limit') ?? state.perMinute;
      state.dayLeft = n('x-quota-remaining') ?? state.dayLeft;
      state.monthLeft = n('x-quota-month-remaining') ?? state.monthLeft;
      if (res.ok) return body;
      if (body.code === 'QUOTA_EXCEEDED') { state.stopped = body.error; throw new QuotaExceeded(mask(body.error)); }
      if ((res.status === 429 || res.status === 503) && attempt < 6) { await sleep(((n('retry-after') ?? 20) + 1) * 1000); continue; }
      const err = new Error(`${path}: ${res.status} ${body.code} ${mask(body.error)}`);
      err.code = body.code; throw err;
    }
  }
  return { get, state };
}
