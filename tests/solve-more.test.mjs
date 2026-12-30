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
const extras = Object.entries(rules.extras).map(([id, e]) => ({ id, w: e.w, d: e.d, front: e.front }));

test('살림을 더해도 앞서 놓은 살림이 빠지지 않는다', () => {
  for (const s of Object.keys(SHAPES)) for (const m2 of [10, 12.4]) {
    const room = roomOf(s, m2), base = solve(room, items), more = solve(room, [...items, ...extras]);
    assert.deepEqual(more.left.filter((id) => items.some((i) => i.id === id)), base.left, `${s} ${m2}`);
    assert.deepEqual(judge(room, more.placed, [...items, ...extras]), [], `${s} ${m2}`);
  }
});
