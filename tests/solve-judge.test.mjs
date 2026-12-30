import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { firstSet } from '../src/lib/furnish.ts';
import { judge } from '../src/lib/judge.ts';
import { roomOf, SHAPES } from '../src/lib/rooms.ts';
import { solve } from '../src/lib/solve.ts';

const read = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const rules = read('data/assumptions.json'), sizes = read('data/sizes.json');
const week = read(`data/weeks/${readdirSync(new URL('../data/weeks/', import.meta.url)).sort().at(-1)}`);
const items = firstSet(week, sizes, rules).map((s) => s.place);

test('자동으로 놓은 자리는 판정에서도 걸리지 않는다', () => {
  for (const s of Object.keys(SHAPES)) for (const m2 of [8.7, 10, 12.4, 18.2]) {
    const room = roomOf(s, m2), r = solve(room, items);
    assert.deepEqual(judge(room, r.placed, items), [], `${s} ${m2}`);
    assert.equal(r.placed.length + r.left.length, items.length);
    assert.ok(!r.left.includes('bed'), `${s} ${m2} 침대를 뺐음`);
  }
});
