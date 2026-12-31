// 화면 문구에 쓰는 조사와 돈 표기
const LETTER: Record<string, boolean> = { V: false, L: true, M: true, N: true, R: true };

/** josa('소파', '은/는') → '소파는' */
export function josa(word: string, pair: string) {
  const [has, none] = pair.split('/');
  const c = word.replace(/[\s)\]]+$/, '').at(-1) ?? ''; // 괄호로 끝나면 괄호 안의 마지막 글자로 고른다
  const code = c.charCodeAt(0) - 0xac00;
  const batchim = code >= 0 && code < 11172 ? code % 28 !== 0 : LETTER[c.toUpperCase()] ?? '013678'.includes(c);
  // '으로/로'는 ㄹ 받침 뒤에서도 '로'다
  if (pair === '으로/로' && (code >= 0 && code < 11172 ? code % 28 === 8 : 'L178'.includes(c.toUpperCase()))) return word + none;
  return word + (batchim ? has : none);
}
/** ['TV', '옷장'] → 'TV와 옷장' */
/** '이케아예요', '알로소예요', '제품이에요' */
export const isIt = (word: string) => josa(word, '이에요/예요');
export const list = (words: string[]) => words.length < 2 ? words.join('') : words.slice(0, -1).map((w, i, a) => i === a.length - 1 ? josa(w, '과/와') : `${w},`).join(' ') + ` ${words.at(-1)}`;
/** 단위를 바꿔도 그대로인 글에 쓰는 넓이. '4.4평(14.5㎡)' */
export const bothArea = (m2: number) => `${pyeong(m2)}평(${m2}㎡)`;
/** 바닥 그림을 글로. 놓은 것과 자리를 못 찾은 것 */
export const sayPlan = (name: string, on: string[], left: string[]) => `${name}. ${!on.length ? '아직 놓은 살림이 없어요' : !left.length ? `${josa(list(on), '을/를')} 놓았어요` : `${josa(list(on), '을/를')} 놓았고 ${josa(list(left), '은/는')} 자리를 못 찾았어요`}.`;
export const manwon = (n: number) => n >= 10000 ? `${(n / 10000).toLocaleString('ko')}억 원` : `${n.toLocaleString('ko')}만 원`;
/** mm → '120 x 215cm' */
export const sizeText = (w: number, d: number) => `${w / 10} x ${d / 10}cm`;
export const months = (ym: string[]) => `${ym[0].slice(0, 4)}년 ${+ym[0].slice(4)}월부터 ${+ym.at(-1)!.slice(4)}월까지`;
/** 평균. 소수 첫째 자리까지 */
export const mean = (all: number[]) => Math.round((all.reduce((a, b) => a + b, 0) / all.length) * 10) / 10;
/** ㎡를 평으로. 1평은 약 3.3058㎡ */
export const pyeong = (m2: number) => Math.round((m2 / 3.305785) * 10) / 10;
export const areaText = (m2: number, unit: 'm2' | 'py') => (unit === 'py' ? `${pyeong(m2)}평` : `${m2}㎡`);
