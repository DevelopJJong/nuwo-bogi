import { items, week } from '@/lib/data.ts';
import { base, productsOf } from '@/lib/pages.ts';
import { sizeText } from '@/lib/words.ts';

/** 계산에 넣은 살림 한 벌. 품목 페이지로 이어진다. */
export function SetList({ title }: { title: string }) {
  return (
    <section className="block" aria-labelledby="set">
      <h2 id="set">{title}</h2>
      <p className="lead">품목마다 AI 추천 순위가 가장 높은 제품이에요. 누르면 다른 순위와 크기를 볼 수 있어요.</p>
      <ul className="rows">
        {items.map((i) => { const p = productsOf(i.key).find((x) => x.index === base.chosen[i.key])!; return (
          <li key={i.key}>
            <a href={`/item/${i.key}`}>{i.label}</a>
            <p>{p.choice.drawnAs ?? p.choice.name}, <span className="num">{sizeText(p.choice.w, p.choice.d)}</span></p>
            <p className="sub">AI 추천 {p.choice.rank}위, <a href={i.question.url}>GenRank {week.text}</a></p>
          </li>); })}
      </ul>
    </section>
  );
}
