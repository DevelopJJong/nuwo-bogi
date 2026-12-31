import { items, week } from '@/lib/data.ts';
import { base, productsOf } from '@/lib/pages.ts';
import { sizeText } from '@/lib/words.ts';
import { Week } from './When.tsx';

/** 계산에 넣은 살림 한 벌. 품목 페이지로 이어진다. */
export function SetList({ title }: { title: string }) {
  return (
    <section className="block" aria-labelledby="set">
      <h2 id="set">{title}</h2>
      <p className="lead">누르면 다른 제품과 크기를 볼 수 있어요.</p>
      <ul className="rows">
        {items.filter((i) => week.fit.set.some((s) => s.item === i.key)).map((i) => { const p = productsOf(i.key).find((x) => x.index === base.chosen[i.key])!; return (
          <li key={i.key}>
            <a href={`/item/${i.key}`}>{i.label}</a>
            <p>{p.choice.drawnAs ?? p.choice.name}, <span className="num">{sizeText(p.choice.w, p.choice.d)}</span></p>
            <p className="sub">AI 추천 {p.choice.rank}위, <a href={i.question.url}>GenRank <Week t={week.text} /></a></p>
          </li>); })}
      </ul>
    </section>
  );
}
