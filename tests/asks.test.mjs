import test from 'node:test';
import assert from 'node:assert/strict';
import { agree, answerOf, askNote, asks, backing, nearOf, sinceLast } from '../src/lib/asks.ts';
import { planner } from '../src/lib/data.ts';
import { paths } from '../src/lib/pages.ts';

test('질문마다 겹치지 않는 주소와 설명이 있고 사이트맵에 들어간다', () => {
  assert.equal(asks.length, planner.livingCount);
  assert.equal(new Set(asks.map((a) => a.path)).size, asks.length);
  assert.equal(new Set(asks.map(askNote)).size, asks.length);
  for (const a of asks) { assert.ok(paths.includes(a.path) && !/\s/.test(a.path), a.path); assert.ok(askNote(a).length >= 40, a.slug); }
});
test('질문 페이지의 순위는 앞에서 보여 준 순위와 같고, 답변 수보다 많이 세지 않는다', () => {
  for (const a of asks) {
    assert.deepEqual(a.more.slice(0, 3).map((t) => t.name), a.top.map((t) => t.name), a.slug);
    assert.ok(a.more.every((t) => t.mentions > 1 && t.mentions <= a.answers && t.ai >= 1 && t.ai <= 6 && t.ai <= t.mentions), a.slug);
    assert.ok(a.more.every((t) => t.slug && !/[\s/?#]/.test(t.slug)), a.slug); // GenRank의 이름 페이지 주소에 쓴다
    assert.ok(a.by.length && a.by.every((b) => b.said.length && b.said.length <= 3), a.slug);
  }
});
test('AI마다 먼저 말한 이름과 지난주를 말로 바르게 적는다', () => {
  const by = (...first) => ({ by: first.map((n, i) => ({ ai: `${i}`, said: [n] })) });
  assert.equal(agree(by('숨고', '숨고', '숨고')), 'AI 3개가 모두 숨고를 맨 먼저 말했어요');
  assert.equal(agree(by('숨고', '숨고', '한샘')), 'AI 3개 가운데 2개가 숨고를 맨 먼저 말했어요');
  assert.equal(agree(by('숨고', '미소', '한샘')), 'AI 3개가 맨 먼저 말한 이름이 모두 달라요');
  assert.equal(agree(by('숨고', '숨고', '한샘', '한샘')), '맨 먼저 말한 이름이 숨고와 한샘으로 갈렸어요');
  const week = (more, before) => sinceLast({ more: more.map((name) => ({ name })), before });
  assert.match(week(['숨고'], []), /견주지 못했어요/);
  assert.equal(week(['숨고', '한샘'], ['숨고']), '지난주에도 1위는 숨고였어요. 한샘이 2위 안에 새로 들어왔어요.');
  assert.equal(week(['숨고', '한샘'], ['한샘', '숨고']), '1위가 한샘에서 숨고로 바뀌었어요. 2위 안에 새로 들어온 이름은 없어요.');
  for (const a of asks) for (const t of [agree(a), sinceLast(a), answerOf(a), backing(a)]) assert.ok(!/undefined|NaN|[·—]/.test(t), t);
});
test('이어지는 살림은 실제로 있는 품목이다', () => assert.ok(asks.filter((a) => nearOf(a).length).length >= 10));
