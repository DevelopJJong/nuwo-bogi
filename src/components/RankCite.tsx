// AI 추천 순위에서 나온 숫자 옆에 붙이는 출처. 살림마다 그 질문의 GenRank 페이지로 간다.
import { items, week } from '@/lib/data.ts';
import { label } from '@/lib/pages.ts';
import { Week } from './When.tsx';

/** 좁은 방을 셀 때 놓은 살림의 질문. 옷장과 책상은 같은 질문이라 한 번만 적는다 */
const asked = [...new Map(items.filter((i) => week.fit.set.some((s) => s.item === i.key)).map((i) => [i.question.url, i])).values()]
  .map((i) => ({ url: i.question.url, name: items.filter((x) => x.question.url === i.question.url).length > 1 ? '가구' : label(i.key) }));
export const RankCite = () => <span className="cite">GenRank <Week t={week.text} /> 순위 {asked.map((a, n) => <span key={a.url}>{n > 0 && ', '}<a href={a.url}>{a.name}</a></span>)}</span>;
