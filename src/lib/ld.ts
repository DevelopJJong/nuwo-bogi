// 검색 엔진과 AI 검색이 읽는 구조화 데이터. 화면에 보이는 값만 담는다.
import { rent, week } from './data.ts';
import { NAME, SITE } from './site.ts';

export const href = (path: string) => new URL(path, SITE).href;
/** 자료를 계산한 날. 화면 맨 아래에도 적는다 */
export const BUILT = week.built.slice(0, 10);
const ym = (m: string) => `${m.slice(0, 4)}-${m.slice(4)}`;
const from = [{ '@type': 'CreativeWork', name: 'GenRank.com', url: 'https://www.genrank.com/ko-kr' }, { '@type': 'CreativeWork', name: '국토교통부 실거래가', url: 'https://rt.molit.go.kr/' }];
const site = { '@type': 'WebSite', '@id': `${SITE}/#site`, name: NAME, url: href('/') };
export type Asked = { q: string; a: string };

export const siteLd = (say: string) => ({ '@context': 'https://schema.org', '@graph': [
  { ...site, inLanguage: 'ko', dateModified: BUILT },
  { '@type': 'WebApplication', name: NAME, url: href('/'), description: say, applicationCategory: 'LifestyleApplication', operatingSystem: 'Any', browserRequirements: '웹 브라우저', inLanguage: 'ko', dateModified: BUILT, isPartOf: { '@id': site['@id'] }, isBasedOn: from },
] });
/** place: 어느 지역의 계약인지 */
export const datasetLd = ({ path, name, say, place, measured }: { path: string; name: string; say: string; place: string; measured: string[] }) => ({
  '@context': 'https://schema.org', '@type': 'Dataset', name, description: say, url: href(path), inLanguage: 'ko', dateModified: BUILT,
  temporalCoverage: `${ym(rent.months[0])}/${ym(rent.months.at(-1)!)}`, spatialCoverage: { '@type': 'Place', name: place }, variableMeasured: measured,
  creator: { '@type': 'Organization', name: NAME, url: href('/') }, isBasedOn: from,
});
export const listLd = (name: string, all: { name: string; rank: number; path: string | null }[]) => ({
  '@context': 'https://schema.org', '@type': 'ItemList', name, dateModified: BUILT, itemListOrder: 'https://schema.org/ItemListOrderAscending', numberOfItems: all.length,
  itemListElement: all.map((x) => ({ '@type': 'ListItem', position: x.rank, name: x.name, ...(x.path ? { url: href(x.path) } : {}) })),
});
const cm = (mm: number) => ({ '@type': 'QuantitativeValue', value: mm / 10, unitCode: 'CMT', unitText: 'cm' });
/** 크기는 mm */
export const productLd = (p: { path: string; name: string; kind: string; say: string; w: number; d: number; h?: number | null }) => ({
  '@context': 'https://schema.org', '@type': 'Product', name: p.name, category: p.kind, description: p.say, url: href(p.path), width: cm(p.w), depth: cm(p.d), ...(p.h ? { height: cm(p.h) } : {}),
});
export const askedLd = (all: Asked[]) => ({
  '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: 'ko', dateModified: BUILT,
  mainEntity: all.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
});
