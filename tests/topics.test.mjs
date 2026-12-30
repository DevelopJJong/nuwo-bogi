import test from 'node:test';
import assert from 'node:assert/strict';
import { countTopic, TOPICS } from '../scripts/lib/topics.mjs';

const topic = (id) => TOPICS.find((t) => t.id === id);
const answer = (model_id, response_text, status = 'ok') => ({ model_id, status, response_text });
const models = [{ model_id: 'a' }, { model_id: 'b' }];

test('AI마다 주에 한 번, 순위에 쓰는 AI만 센다', () => {
  const weeks = [
    { responses: [answer('a', '배수구 위치를 보세요'), answer('a', '배수 호스'), answer('b', '용량을 보세요'), answer('x', '배수구')] },
    { responses: [answer('a', '배수가 되는지'), answer('b', '배수', 'error')] },
    { notMeasured: true, responses: [answer('a', '배수')] }, null,
  ];
  assert.deepEqual(countTopic(topic('washer-drain'), weeks, models), { answers: 3, said: 2 });
});
test('비슷하지만 다른 말은 세지 않는다', () => {
  assert.ok(!topic('fridge-noise').words.test('저소음 냉장고')); assert.ok(topic('fridge-noise').words.test('소음이 거슬려요'));
  assert.ok(topic('fridge-door').words.test('문이 열리는 방향')); assert.ok(!topic('fridge-door').words.test('문의하세요'));
});
