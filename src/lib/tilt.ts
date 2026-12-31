// 휴대폰을 움직인 만큼 시선을 돌린다. 화면에 그리는 일은 모르고, 방향 센서 값만 다룬다.
// 처음 방향이 아니라 바로 앞 방향과 견준다. 그래야 누워서 휴대폰을 얼굴 위로 들어도 시선이 튀지 않는다.
export type Angles = { alpha: number | null; beta: number | null; gamma: number | null };
type Turn = { yaw: number; pitch: number };
const deg = Math.PI / 180;
/** 이보다 작은 떨림은 모았다가 돌리고, 한 번에 이보다 크게 바뀌면 센서가 끊긴 것으로 보고 건너뛴다. */
const STILL = 0.4, JUMP = 40;

/** 휴대폰의 방향을 3×3 행렬로. 휴대폰의 x는 오른쪽, y는 위, z는 화면 앞쪽이다. */
function matrix(a: number, b: number, c: number) {
  const [ca, cb, cc] = [a, b, c].map((x) => Math.cos(x * deg)), [sa, sb, sc] = [a, b, c].map((x) => Math.sin(x * deg));
  return [ca * cc - sa * sb * sc, -sa * cb, ca * sc + sa * sb * cc, sa * cc + ca * sb * sc, ca * cb, sa * sc - ca * sb * cc, -cb * sc, sb, cb * cc];
}

/** 두 방향 사이에 시선이 돈 각도. yaw는 왼쪽이 +, pitch는 위쪽이 +. screen은 화면을 가로로 돌린 각도다. */
export function turned(from: number[], to: number[], screen = 0): Turn {
  const at = (i: number, j: number) => from[i] * to[j] + from[i + 3] * to[j + 3] + from[i + 6] * to[j + 6];
  const x = (at(2, 1) - at(1, 2)) / 2, y = (at(0, 2) - at(2, 0)) / 2, z = (at(1, 0) - at(0, 1)) / 2;
  const sin = Math.hypot(x, y, z), angle = Math.atan2(sin, (at(0, 0) + at(1, 1) + at(2, 2) - 1) / 2), k = (sin > 1e-6 ? angle / sin : 1) / deg;
  const c = Math.cos(screen * deg), s = Math.sin(screen * deg);
  return { yaw: (x * s + y * c) * k, pitch: (x * c - y * s) * k };
}

/** 센서 값을 받을 때마다 부르는 함수를 만든다. 시선을 돌릴 만큼 움직였을 때만 turn을 부른다. */
export function follow(turn: (t: Turn) => void, screen: () => number) {
  let last: number[] | null = null;
  return ({ alpha, beta, gamma }: Angles) => {
    if (alpha === null || beta === null || gamma === null) return false;
    const now = matrix(alpha, beta, gamma), t = last && turned(last, now, screen()), far = t ? Math.hypot(t.yaw, t.pitch) : 0;
    if (t && far < STILL) return true;
    last = now;
    if (t && far < JUMP) turn(t);
    return true;
  };
}
