// 날짜와 측정 주. 읽는 기계도 알 수 있게 <time>으로 감싼다.
import { months } from '@/lib/words.ts';

/** '2026년 53주차' → 2026-W53 */
export const Week = ({ t }: { t: string }) => <time dateTime={t.replace(/^(\d{4})년 (\d+)주차$/, (_, y: string, w: string) => `${y}-W${w.padStart(2, '0')}`)}>{t}</time>;
/** ['202607', …, '202612'] → 2026년 7월부터 12월까지 */
export function Months({ ym }: { ym: string[] }) {
  const [from, to] = months(ym).split('부터 '), iso = (m: string) => `${m.slice(0, 4)}-${m.slice(4)}`;
  return <><time dateTime={iso(ym[0])}>{from}</time>부터 <time dateTime={iso(ym.at(-1)!)}>{to.replace('까지', '')}</time>까지</>;
}
/** '2026-12-30' → 2026. 12. 30 */
export const Day = ({ d }: { d: string }) => <time dateTime={d}>{d.replaceAll('-', '. ')}</time>;
