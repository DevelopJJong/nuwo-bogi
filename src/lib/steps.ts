// 월세가 한 칸 높은데 가운데 넓이는 더 좁은 곳. 세는 기준은 scripts/lib/steps.mjs에 있다.
import { manwon } from './words.ts';

export type StepCell = { monthly: number; median: number; count: number; built: number | null; sameYear: number };
/** low: 월세가 10만 원 낮은 칸, high: 높은 칸. built: 지은 해의 가운데 값, sameYear: 같은 해에 지은 계약 가운데 가장 많은 해의 건수.
 *  sure: 계약을 다시 뽑아도 낮은 칸이 더 넓었던 몫. 높은 칸이 더 좁은 쌍에만 있다 */
export type Step = { slug: string; low: StepCell; high: StepCell; sure?: number };
export type Steps = { deposit: number; least: number; same: number; gap: number; draws: number; sure: number; year: number; compared: number; wider: number; narrower: number; newer: number; shown: number; pairs: Step[] };

const round = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d;
const lost = (p: Step) => round(p.low.median - p.high.median, 2);
/** 낮은 칸이 얼마나 더 넓은지(㎡). 화면에는 소수 첫째 자리까지 적는다 */
export const gapOf = (p: Step) => round(lost(p), 1);
export const isNewer = (p: Step) => p.low.built != null && p.high.built != null && p.high.built > p.low.built;
/** 월세가 높은 칸이 더 좁은 쌍만. 차이가 큰 것부터 */
export const narrowerOf = (s: Steps) => s.pairs.filter((p) => lost(p) >= s.gap).sort((a, b) => lost(b) - lost(a));
/** 놓아 보는 화면에 보일 쌍. 다시 뽑아도 거의 늘 같은 방향이고, 낮은 칸이 같은 해에 지은 건물에 몰리지 않은 곳만 */
export const sureOf = (s: Steps) => narrowerOf(s).filter((p) => (p.sure ?? 0) > s.sure && p.low.sameYear / p.low.count < s.year);
/** 월세 칸의 뜻. 40 → '30만 원 넘고 40만 원까지' */
export const spanText = (m: number) => (m > 10 ? `${manwon(m - 10)} 넘고 ${manwon(m)}까지` : `${manwon(m)}까지`);

/** 지금 고른 조건이 그 쌍의 비싼 쪽일 때만 돌려준다. 원룸이고, 센 것과 같은 보증금이고, 직접 잰 방이 아닐 때다 */
export const stepFor = (steps: Step[], deposit: number, p: { kind: number; deposit: number; monthly: number; own: unknown }) =>
  (p.kind === 1 && !p.own && p.deposit === deposit ? steps.find((s) => s.high.monthly === p.monthly) ?? null : null);
