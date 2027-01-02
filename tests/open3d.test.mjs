// 3D를 열지 못한 까닭을 가르고, 까닭과 기기에 맞는 글을 고르는지 본다
import test from 'node:test';
import assert from 'node:assert/strict';
import { glOf, logOf, NoWebGL, SAY, webglText, whyOf } from '../src/lib/open3d.ts';

/** getContext가 내주는 것을 마음대로 정하는 가짜 캔버스. status는 브라우저가 알려 주는 까닭 */
const canvas = (give, status) => {
  const ears = new Set(), asked = [];
  return { asked, ears, addEventListener: (_, f) => ears.add(f), removeEventListener: (_, f) => ears.delete(f), getContext: (kind, how) => { asked.push([kind, how]); if (status) for (const f of ears) f({ statusMessage: status }); return give(); } };
};
const gl = (lost) => ({ isContextLost: () => lost });
const caught = (f) => { try { f(); } catch (e) { return e; } assert.fail('오류가 나야 한다'); };

test('그림판을 못 얻으면 WebGL을 못 쓰는 것으로 가르고 브라우저가 알려 준 까닭을 남긴다', () => {
  const c = canvas(() => null, 'GPU가 꺼져 있음'), e = caught(() => glOf(c, false));
  assert.ok(e instanceof NoWebGL); assert.equal(whyOf(e), 'webgl'); assert.equal(e.message, 'GPU가 꺼져 있음'); assert.equal(c.ears.size, 0);
  assert.equal(whyOf(caught(() => glOf(canvas(() => null), true))), 'webgl');
  assert.equal(whyOf(caught(() => glOf(canvas(() => { throw new Error('막힘'); }), true))), 'webgl');
  assert.equal(whyOf(caught(() => glOf(canvas(() => gl(true)), false))), 'webgl'); // 받자마자 끊겨 있다
});
test('그 밖의 오류는 브라우저 탓으로 돌리지 않는다', () => {
  for (const e of [new TypeError('x is undefined'), new Error('WebGL이라는 말이 든 다른 오류'), 'WebGL', undefined]) assert.equal(whyOf(e), 'broken');
  assert.doesNotMatch(SAY.broken + SAY.still, /브라우저|설정|가속/);
});
test('가벼운 설정에서만 가장자리 다듬기를 끈다', () => {
  for (const light of [false, true]) { const ok = gl(false), c = canvas(() => ok); assert.equal(glOf(c, light), ok); assert.deepEqual(c.asked, [['webgl2', { alpha: true, antialias: !light }]]); }
});
test('컴퓨터에서는 껐다 켜기를 먼저, 휴대폰에서는 다른 브라우저를 말한다', () => {
  const pc = webglText(false), phone = webglText(true);
  assert.ok(pc.indexOf('껐다가 다시 켜') > 0 && pc.indexOf('껐다가 다시 켜') < pc.indexOf('그래픽 가속'));
  assert.match(phone, /다른 브라우저로 열어/); assert.doesNotMatch(phone, /그래픽 가속|껐다가/);
});
test('콘솔 글이 까닭과 몇 번째인지를 구분한다', () => {
  const all = [new NoWebGL('없음'), new Error('다른 오류')].flatMap((e) => [false, true].map((l) => logOf(e, l)));
  assert.equal(new Set(all).size, 4); assert.ok(all.every((t) => t.startsWith('[3D] ')));
  assert.match(all[0], /WebGL을 내주지/); assert.match(all[2], /다른 오류/); assert.match(all[1], /안내를 보여/); assert.match(all[2], /한 번 더/);
});
