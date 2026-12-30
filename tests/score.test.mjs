import test from 'node:test';
import assert from 'node:assert/strict';
import { rankWindow } from '../scripts/lib/score.mjs';
import { weekLabel, weekText } from '../scripts/lib/week.mjs';

const models = [{ model_id: 'a', weight: 0.41 }, { model_id: 'b', weight: 0.3 }, { model_id: 'c', weight: 0.29 }];
const res = (model_id, list, status = 'ok') => ({ model_id, status, entities: list.map(([id, rank]) => ({ id, slug: id, name: id, rank })) });

test('GenRank 방법론 3.4의 계산 예와 같은 값이 나온다', () => {
  const r = rankWindow([{ responses: [res('a', [['notion', 1]]), res('b', [['notion', 2]]), res('c', [['notion', 3]])] }], models);
  assert.equal(r.list[0].score.toFixed(1), '83.7');
});
test('언급이 없는 주도 평균에 넣고, 재지 않은 주는 뺀다', () => {
  const hit = { responses: [res('a', [['x', 1]])] };
  assert.equal(rankWindow([hit, { responses: [res('a', [])] }], models).list[0].score, 20.5);
  assert.equal(rankWindow([hit, { notMeasured: true }], models).list[0].score, 41);
});
test('지금 재지 않는 AI와 실패한 답은 세지 않는다', () => {
  const r = rankWindow([{ responses: [res('old', [['x', 1]]), res('a', [['x', 1]], 'failed')] }], models);
  assert.equal(r.list.length, 0); assert.equal(r.answers, 0);
});
test('주차 표기', () => {
  assert.equal(weekLabel('2026-12-20'), '2026-52');
  assert.equal(weekLabel('2026-12-27'), '2026-53');
  assert.equal(weekText('2027-01-03'), '2027년 1주차');
});
