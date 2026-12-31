import test from 'node:test';
import assert from 'node:assert/strict';
import { follow } from '../src/lib/tilt.ts';

/** 휴대폰을 차례로 이 방향에 두었을 때 시선이 돈 각도의 합 */
const play = (steps, screen = 0) => {
  const sum = { yaw: 0, pitch: 0 }, calls = [];
  const on = follow((t) => { sum.yaw += t.yaw; sum.pitch += t.pitch; calls.push(t); }, () => screen);
  for (const [alpha, beta, gamma] of steps) on({ alpha, beta, gamma });
  return { ...sum, calls };
};
const near = (a, b, by = 0.05) => assert.ok(Math.abs(a - b) < by, `${a} ≠ ${b}`);
const range = (from, to, n = 20) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);

test('세워 든 휴대폰을 왼쪽으로 돌리면 왼쪽을, 위로 젖히면 위쪽을 본다', () => {
  const left = play(range(0, 30).map((a) => [a, 90, 0])), up = play(range(90, 130).map((b) => [0, b, 0]));
  near(left.yaw, 30); near(left.pitch, 0); near(up.pitch, 40); near(up.yaw, 0);
});
test('북쪽을 지나 각도가 0에서 359로 넘어가도 튀지 않는다', () => near(play([[2, 90, 0], [1, 90, 0], [0, 90, 0], [359, 90, 0], [358, 90, 0]]).yaw, -4));
test('누워서 얼굴 위로 든 휴대폰은 각도가 뒤집혀도 시선이 이어진다', () => {
  const over = play([[0, 170, 0], [0, 175, 0], [0, 180, 0], [0, -175, 0], [0, -170, 0]]);
  near(over.pitch, 20); near(over.yaw, 0);
  // 같은 방향을 다르게 적은 값이다. 브라우저는 기울기가 90도를 넘으면 이렇게 바꿔 적는다.
  const same = play([[0, 180, 0], [180, 0, 180]]);
  assert.equal(same.calls.length, 0);
});
test('화면을 가로로 돌려도 숙이면 아래쪽을, 왼쪽으로 돌리면 왼쪽을 본다', () => {
  // 휴대폰 위쪽이 왼손에 가게 눕혀 세우면 gamma가 -90이고 화면 각도는 90이다
  const down = play(range(-90, -60).map((c) => [0, 0, c]), 90), left = play(range(0, 30).map((a) => [a, 0, -90]), 90);
  near(down.pitch, -30); near(down.yaw, 0); near(left.yaw, 30); near(left.pitch, 0);
  near(play(range(90, 60).map((c) => [0, 0, c]), 270).pitch, -30);
});
test('손떨림에는 가만히 있고, 천천히 움직인 것은 모아서 돌린다', () => {
  assert.equal(play(Array.from({ length: 50 }, (_, i) => [i % 2 ? 0.15 : 0, 90, 0])).calls.length, 0);
  near(play(range(0, 10, 100).map((a) => [a, 90, 0])).yaw, 10, 0.41);
});
test('센서가 끊겼다 이어지면 시선을 돌리지 않고, 값이 없으면 없다고 알린다', () => {
  const cut = play([[0, 90, 0], [120, 90, 0], [121, 90, 0]]);
  near(cut.yaw, 1);
  assert.equal(follow(() => {}, () => 0)({ alpha: null, beta: null, gamma: null }), false);
});
