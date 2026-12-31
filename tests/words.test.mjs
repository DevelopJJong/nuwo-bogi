import test from 'node:test';
import assert from 'node:assert/strict';
import { josa, list, manwon, months, sizeText } from '../src/lib/words.ts';

test('받침에 맞는 조사를 붙인다', () => {
  assert.equal(josa('소파', '은/는'), '소파는'); assert.equal(josa('책상', '을/를'), '책상을');
  assert.equal(josa('TV', '이/가'), 'TV가'); assert.equal(josa('LG', '이/가'), 'LG가');
});
test('여러 개를 이어 말한다', () => {
  assert.equal(list([]), ''); assert.equal(list(['소파']), '소파');
  assert.equal(list(['TV', '옷장']), 'TV와 옷장'); assert.equal(list(['소파', 'TV', '책상']), '소파, TV와 책상');
});
test('돈과 크기, 기간을 읽기 쉽게 적는다', () => {
  assert.equal(manwon(1000), '1,000만 원'); assert.equal(manwon(10000), '1억 원');
  assert.equal(sizeText(1200, 2150), '120 x 215cm'); assert.equal(months(['202607', '202612']), '2026년 7월부터 12월까지');
});
test('괄호로 끝나는 이름에도 맞는 조사를 붙인다', () => {
  assert.equal(josa('빼기 (앱)', '을/를'), '빼기 (앱)을'); assert.equal(josa('오이사 (OH24)', '을/를'), '오이사 (OH24)를'); assert.equal(josa('일룸', '으로/로'), '일룸으로'); assert.equal(josa('서울', '으로/로'), '서울로');
});
