import { NAME, SITE } from '@/lib/site.ts';
import { Icon } from './icons.tsx';

/** 지금 보는 곳. 검색 결과에도 같은 길이 보이게 한다. */
export function Crumbs({ to }: { to: { name: string; path: string }[] }) {
  const all = [{ name: '누워 보기', path: '/' }, ...to];
  const data = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: all.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: i ? c.name : NAME, item: new URL(c.path, SITE).href })) };
  return (
    <nav aria-label="지금 보는 곳" className="crumbs">
      <ol>{all.map((c, i) => <li key={c.path}>{i > 0 && <Icon name="right" size={16} />}{i < all.length - 1 ? <a href={c.path}>{c.name}</a> : <span aria-current="page">{c.name}</span>}</li>)}</ol>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replaceAll('<', '\\u003c') }} />
    </nav>
  );
}
