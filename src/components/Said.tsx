/** AI가 꼽은 이름과, 그 이름이 나온 답변 수. 무엇을 센 것인지 목록 바로 위에 적는다. */
export const Said = ({ answers, top }: { answers: number; top: { name: string; mentions: number }[] }) => <>
  <p className="sub">AI 답변 {answers}개 중 이름이 나온 답변 수예요.</p>
  <ol>{top.map((t) => <li key={t.name}><span>{t.name}</span><span className="sub num">{t.mentions}개</span></li>)}</ol>
</>;
