import { nameUrl } from '@/lib/genrank.ts';

type Top = { slug?: string; name: string; mentions: number }[];
/** AI가 꼽은 이름과, 그 이름이 나온 답변 수. 무엇을 센 것인지 목록 바로 위에 적는다. slug가 있으면 GenRank의 그 이름 페이지로 간다. */
export const Said = ({ answers, top }: { answers: number; top: Top }) => <>
  <p className="sub">AI 답변 {answers}개 중 이름이 나온 답변 수예요.</p>
  <ol>{top.map((t) => <li key={t.name}>{t.slug ? <a href={nameUrl(t.slug)}>{t.name}</a> : <span>{t.name}</span>}<span className="sub num">{t.mentions}개</span></li>)}</ol>
</>;
