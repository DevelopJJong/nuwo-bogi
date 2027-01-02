import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { living, planner } from '../src/lib/data.ts';
import { makeStore } from '../src/lib/store.ts';
import { countTook, flip, tookNote, tookSay, tookStore } from '../src/lib/took.ts';

const slugs = planner.livingSlugs, KEY = 'nuwo-bogi:took';
/** 브라우저 저장 공간을 흉내 낸다 */
const box = (start = {}) => { const m = new Map(Object.entries(start)); return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); } }; };
const within = (storage, run) => { const was = Object.getOwnPropertyDescriptor(globalThis, 'localStorage'); Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true }); try { run(); } finally { if (was) Object.defineProperty(globalThis, 'localStorage', was); else delete globalThis.localStorage; } };
const isList = (v) => Array.isArray(v) && v.every((x) => typeof x === 'string');

test('자취 준비 가짓수는 자료에서 세고 단계의 합과 같다', () => {
  assert.equal(slugs.length, planner.livingCount);
  assert.equal(new Set(slugs).size, slugs.length, '같은 질문이 두 번 나오지 않는다');
  assert.deepEqual(living.flatMap((s) => s.asks.map((a) => a.slug)), slugs);
  const took = [slugs[0], slugs.at(-1)];
  assert.equal(living.reduce((n, s) => n + countTook(took, s.asks.map((a) => a.slug)), 0), countTook(took, slugs));
});
test('목록에서 사라진 질문과 겹친 기록은 셈에서 빠진다', () => {
  assert.equal(countTook([], slugs), 0);
  assert.equal(countTook(['gone-question', slugs[0], slugs[0]], slugs), 1);
  assert.equal(countTook([...slugs, 'gone-question'], slugs), slugs.length);
});
test('누르면 챙기고 다시 누르면 풀린다. 다른 기록은 그대로다', () => {
  const one = flip(['gone-question'], slugs[0]);
  assert.deepEqual(one, ['gone-question', slugs[0]]);
  assert.deepEqual(flip(one, slugs[0]), ['gone-question']);
});
test('하나도 없을 때, 챙기는 중일 때, 다 챙겼을 때 글이 다르다', () => {
  const all = slugs.length, notes = [0, 1, all].map((n) => tookNote(n, all)), says = [0, 1, all].map((n) => tookSay(n, all));
  assert.equal(new Set(notes.map(([a]) => a)).size, 3);
  assert.equal(new Set(says).size, 3);
  assert.ok(notes[1][0].startsWith(`${all}가지 중 1가지`) && notes[1][1].startsWith(`${all - 1}가지 남았어요`));
  for (const t of [...notes.flat(), ...says]) assert.doesNotMatch(t, /추천|좋은|[·—]/, t);
});
test('질문 이름 배열만 남기고, 다시 열면 그대로 읽는다', () => {
  const b = box();
  within(b, () => {
    tookStore.write(flip(tookStore.read(), slugs[0]));
    assert.deepEqual([...b.m.keys()], [KEY]);
    assert.deepEqual(JSON.parse(b.m.get(KEY)), [slugs[0]]);
    assert.deepEqual(makeStore(KEY, [], isList).read(), [slugs[0]]);
  });
  within(box({ [KEY]: '{"broken":1}' }), () => assert.deepEqual(makeStore(KEY, [], isList).read(), [], '모르는 모양이면 빈 목록으로 시작한다'));
});
test('저장이 막혀도 이번 방문 동안은 남는다', () => {
  const no = () => { throw new Error('막힘'); };
  within({ getItem: no, setItem: no }, () => {
    const s = makeStore(KEY, [], isList);
    assert.deepEqual(s.read(), []);
    s.write(flip(s.read(), slugs[1]));
    assert.equal(countTook(s.read(), slugs), 1);
  });
});
test('목록 코드에 가짓수를 박아 넣지 않는다', () => {
  for (const f of ['src/lib/took.ts', 'src/components/Took.tsx', 'src/components/Again.tsx', 'src/app/ready/page.tsx']) assert.doesNotMatch(readFileSync(f, 'utf8'), /\d+가지/, f);
});
