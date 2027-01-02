// 자취 준비 목록에서 내가 챙긴 질문. 이 기기에만 질문 이름(slug)만 남긴다.
import { makeStore } from './store.ts';

export const tookStore = makeStore<string[]>('nuwo-bogi:took', [], (v): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string'));
export const flip = (took: string[], slug: string) => (took.includes(slug) ? took.filter((x) => x !== slug) : [...took, slug]);
/** 지금 목록에 있는 것만 센다. 사라진 질문은 다음 주에 돌아올 수 있어서 지우지 않고 셈에서만 뺀다 */
export const countTook = (took: string[], slugs: string[]) => slugs.filter((s) => took.includes(s)).length;
/** 첫 화면에 보이는 짧은 말 */
export const tookSay = (n: number, all: number) => (n === 0 ? `${all}가지 챙기기` : n === all ? '다 챙겼어요' : `${all}가지 중 ${n}가지 챙김`);
/** 목록 위에 보이는 전체 진행. 하나도 없을 때, 챙기는 중일 때, 다 챙겼을 때 */
export const tookNote = (n: number, all: number): [string, string] => (
  n === 0 ? ['아직 챙긴 것이 없어요', '끝낸 것에 체크해 두면 다음에 이어서 볼 수 있어요. 이 기기에만 남아요.']
    : n === all ? [`${all}가지를 다 챙겼어요`, '다시 볼 것이 생기면 체크를 풀어 두세요. 이 기기에만 남아요.']
      : [`${all}가지 중 ${n}가지 챙겼어요`, `${all - n}가지 남았어요. 이 기기에만 남아요.`]);
