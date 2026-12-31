// 분리형 원룸과, 3D에서 걸어 다니는 길
import test from 'node:test';
import assert from 'node:assert/strict';
import { planner, region, rules } from '../src/lib/data.ts';
import { dimsOf, homeFrom, homeOf, isSplit, judgeHome, kindOf, solveHome } from '../src/lib/home.ts';
import { decode, encode } from '../src/lib/share.ts';
import { basePick, homeFor, itemsFor } from '../src/lib/start.ts';
import { entrance, groundOf, pathTo, stepOn } from '../src/lib/walk.ts';

const { shares } = planner, pick = basePick(planner), items = itemsFor(pick, planner);
const sizes = [15, 18, 20, 24, 28, 33], split = ['box', 'long'].flatMap((s) => sizes.map((a) => [`${s} ${a}`, homeOf(1, s, a, shares, true), a]));

test('분리형 원룸은 방, 주방, 화장실을 더하면 전용면적과 같다', () => {
  for (const [name, h, a] of split) {
    const sum = [...h.spaces.map((s) => s.room), ...h.wet].reduce((s, r) => s + r.w * r.h, 0) / 1e4;
    assert.ok(Math.abs(sum - a) < a * 0.02, `${name}: ${sum}`);
    assert.deepEqual(h.spaces.map((s) => s.name), ['방', '주방'], name);
    assert.ok(isSplit(h) && kindOf(h) === 1 && h.counter && h.doors[0].swing, name);
  }
});
test('분리형 원룸에 자동으로 놓은 살림은 걸리지 않고, 침대와 소파는 주방에 두지 않는다', () => {
  for (const [name, h] of split) {
    const r = solveHome(h, items), kitchen = h.spaces[1].y;
    assert.deepEqual(judgeHome(h, r.placed, items), [], name);
    for (const p of r.placed) if (p.id === 'bed') assert.ok(p.rect.y + p.rect.h <= kitchen + 1, name);
  }
});
test('분리형 원룸도 주소로 보내고, 직접 잰 크기로 바꿀 수 있다', () => {
  const p = { ...pick, split: true, own: dimsOf(1, 'box', 22, shares, true) }, got = decode(encode({ slug: planner.regions[0].slug, pick: p, at: null }, planner), pick, planner);
  assert.deepEqual([got.pick.split, got.pick.own], [true, p.own]);
  assert.equal(homeFrom(p.own, true).spaces[1].room.w, p.own.living.w);
  assert.equal(decode(`r=${planner.regions[0].slug}&k=2&sp=1`, pick, planner).pick.split, false);
  assert.ok(isSplit(homeFor(region(planner.regions[0].slug), { ...pick, split: true, monthly: 50 }, planner).home));
});

const homes = [[1, 'long', 20], [1, 'ell', 24], [2, 'box', 42], [3, 'box', 66]].map(([k, s, a]) => homeOf(k, s, a, shares)).concat(split.map((x) => x[1]));
test('현관에서 들어가 살림을 지나가지 않고 걷는다', () => {
  for (const h of homes) {
    const { placed } = solveHome(h, items), g = groundOf(h, placed), whole = { x: 0, y: 0, w: h.w, h: h.h }, start = entrance(h, g, whole, placed);
    assert.ok(start && stepOn(g, start.spot));
    for (const p of placed) {
      let at = start.spot; const way = pathTo(g, at, { x: p.rect.x + p.rect.w / 2, y: p.rect.y + p.rect.h / 2 });
      for (const to of way) {
        const n = Math.ceil(Math.hypot(to.x - at.x, to.y - at.y) / 3);
        for (let i = 1; i <= n; i++) { const x = at.x + ((to.x - at.x) * i) / n, y = at.y + ((to.y - at.y) * i) / n; assert.ok(!placed.some((o) => x > o.rect.x && x < o.rect.x + o.rect.w && y > o.rect.y && y < o.rect.y + o.rect.h), p.id); }
        at = to;
      }
    }
  }
});
test('방마다 걸어 들어갈 수 있다', () => {
  for (const h of homes) {
    const g = groundOf(h, []), { spot } = entrance(h, g, { x: 0, y: 0, w: h.w, h: h.h });
    for (const s of h.spaces) { const to = { x: s.x + s.room.w / 2, y: s.y + s.room.h / 2 }, end = pathTo(g, spot, to).at(-1) ?? spot; assert.ok(Math.hypot(end.x - to.x, end.y - to.y) < 12, s.name); }
  }
});
test('분리형 원룸의 주방과 화장실 몫은 모아 둔 평면에서 나온 값이다', () => {
  const { part, bath } = rules.split, plans = rules.split_plans, share = plans.filter((p) => p[2]).map(([, m2, kitchen, , entry]) => (kitchen + entry) / m2).sort((a, b) => a - b), mid = share.length / 2;
  assert.equal(Math.round(((share[mid - 1] + share[mid]) / 2) * 100) / 100, part);
  assert.ok(bath >= Math.min(...plans.map((p) => p[3])) && bath <= Math.max(...plans.map((p) => p[3])));
});
