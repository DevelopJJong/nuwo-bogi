// 살림을 다 놓을 수 있는 가장 작은 바닥을 찾는다. 방의 가로세로 비율을 1.2에서 2.2까지 바꿔 가며 놓아 본다.
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { autoPlace } from '../../src/lib/layout.ts';

const range = (from, to, by) => Array.from({ length: Math.round((to - from) / by) + 1 }, (_, i) => from + i * by);
const roomOf = (m2, ratio) => { const w = Math.round(Math.sqrt((m2 * 1e4) / ratio)); return { w, h: Math.round((m2 * 1e4) / w) }; };
const r1 = (n) => Math.round(n * 10) / 10;

if (!isMainThread) parentPort.on('message', ({ i, area, ratio, items, depth }) => parentPort.postMessage({ i, ok: autoPlace(roomOf(area, ratio), items, depth).all }));

/** 일꾼 여럿에게 방을 하나씩 맡긴다. */
function crew() {
  const team = Array.from({ length: Math.max(1, Math.floor(availableParallelism() / 2)) }, () => new Worker(new URL(import.meta.url)));
  return {
    close: () => Promise.all(team.map((w) => w.terminate())),
    all: (jobs) => new Promise((done, no) => {
      const ok = []; let next = 0, left = jobs.length;
      const give = (w) => { if (next < jobs.length) { w.postMessage({ ...jobs[next], i: next }); next++; } };
      for (const w of team) {
        w.removeAllListeners(); w.on('error', no);
        w.on('message', (m) => { ok[m.i] = m.ok; give(w); if (!--left) done(ok); });
        give(w);
      }
    }),
  };
}

/** 어림해 둔 방에서 0.1㎡씩 줄여 가며 깊게 본다. 두 번 이어서 못 놓으면 멈춘다. */
async function deepen(c, items, best) {
  for (let area = r1(Math.floor(best.m2 * 10 - 0.01) / 10), miss = 0; miss < 2; area = r1(area - 0.1)) {
    const ratios = range(1.2, 2.2, 0.02);
    const ok = await c.all(ratios.map((ratio) => ({ items, area, ratio, depth: { passes: 4, limit: 3000 } })));
    const i = ok.indexOf(true);
    if (i >= 0) { best = { m2: area, ...roomOf(area, ratios[i]) }; miss = 0; } else miss++;
  }
  return best;
}

/** 제품 하나만 바꿨을 때 다 놓은 가장 작은 방. all은 1위 살림의 방, sets는 { 이름: 바꾼 살림[] } */
export async function swapFloors(all, base, sets) {
  const c = crew(), out = {};
  const roomy = (items) => items.every((it, i) => it.w <= base[i].w && it.d <= base[i].d && it.front <= base[i].front);
  try {
    for (const [key, items] of Object.entries(sets)) {
      // 모두 같거나 작으면 1위 살림의 방에 그대로 들어간다. 아니면 조금씩 넓은 방에서 어림한다.
      let best = roomy(items) ? all : null;
      const areas = best ? range(r1(all.m2 - 2), r1(all.m2 - 0.25), 0.25) : range(r1(all.m2 - 0.5), r1(all.m2 + 5), 0.25);
      const jobs = areas.flatMap((area) => range(1.2, 2.2, 0.1).map((ratio) => ({ items, area, ratio, depth: { passes: 2, limit: 500 } })));
      (await c.all(jobs)).forEach((ok, i) => { const { area, ratio } = jobs[i]; if (ok && !(best?.m2 <= area)) best = { m2: area, ...roomOf(area, ratio) }; });
      out[key] = best && await deepen(c, items, best);
    }
    return out;
  } finally { await c.close(); }
}

/** sets: { all: 살림[], 품목: 그 품목을 뺀 살림[] } → 다 놓은 가장 작은 방 all, 하나 뺄 때 가장 많이 줄어드는 품목 drop과 그때의 방 less. 방은 { m2, w, h } */
export async function leastFloor(sets, canDrop) {
  const c = crew();
  try {
    // 1. 0.25㎡, 비율 0.1 간격으로 어림한다. 살림 넓이에 문 앞(0.64㎡)을 더한 값보다 작은 방은 볼 필요가 없다.
    const rough = {};
    const jobs = Object.entries(sets).flatMap(([key, items]) => {
      const from = Math.ceil((items.reduce((s, i) => s + i.w * i.d, 0) / 1e4 + 0.64) * 4) / 4;
      return range(from, from + 5, 0.25).flatMap((area) => range(1.2, 2.2, 0.1).map((ratio) => ({ key, items, area, ratio, depth: { passes: 2, limit: 500 } })));
    });
    (await c.all(jobs)).forEach((ok, i) => { const { key, area, ratio } = jobs[i]; if (ok && !(rough[key]?.m2 <= area)) rough[key] = { m2: area, ...roomOf(area, ratio) }; });
    // 2. 깊게 본다.
    const deep = (key) => deepen(c, sets[key], rough[key]);
    const near = canDrop.toSorted((a, b) => rough[a].m2 - rough[b].m2).filter((k, _, l) => rough[k].m2 <= rough[l[0]].m2 + 0.25);
    const all = await deep('all'), exact = {};
    for (const k of near) exact[k] = await deep(k);
    const drop = near.toSorted((a, b) => exact[a].m2 - exact[b].m2)[0];
    return { all, drop, less: exact[drop] };
  } finally { await c.close(); }
}
