// 공유 그림. 페이지마다 그 페이지의 방과 결과 문장을 그린다. 빌드할 때 한 번만 만든다.
import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { PAD, Plan } from '@/components/Drawing.tsx';
import { asks } from '@/lib/asks.ts';
import { items, pageSlugs, planner, region, rent, week } from '@/lib/data.ts';
import type { ItemKey } from '@/lib/furnish.ts';
import { base, DEPOSIT, fits, floorOf, HOME, itemStory, label, nameOf, products, still, storyOf, total, withProduct, type Still } from '@/lib/pages.ts';
import { tagsOf } from '@/lib/home.ts';
import { NAME } from '@/lib/site.ts';
import { SVG_STYLE, svgText } from '@/lib/svg.ts';
import { areaText, josa, manwon, sizeText } from '@/lib/words.ts';

export const dynamic = 'force-static';
export const dynamicParams = false;

type Card = { title: string; lines: string[]; view?: Still; names?: { name: string; say: string }[] };
const typical = floorOf(storyOf(HOME).main!.median), { fit } = week, drop = label(fit.drop.item);
const count = `좁은 방이 ${fit.tooSmall}건에서 ${fit.drop.tooSmall}건으로 줄어요`;
const cards: Record<string, () => Card> = {
  home: () => ({ title: 'AI가 추천한 살림, 내 방에 다 들어갈까요?', lines: [`${drop} 하나를 빼면 ${count}`], view: still(typical) }),
  how: () => ({ title: '방 크기와 살림 자리를 이렇게 계산했어요', lines: ['실제 계약의 방 크기에 AI 추천 살림을 실제 치수로 놓아요'], view: still(fit.floor) }),
  ready: () => ({ title: '자취를 시작할 때 AI는 무엇을 추천할까요?', lines: [`방 구하기부터 이사, 살림까지 ${planner.livingCount}가지`], view: still(typical) }),
  ...Object.fromEntries(asks.map((a) => [`ready-${a.slug}`, () => ({ title: `AI가 추천한 ${a.name}`, lines: [`AI 답변 ${a.answers}개에서 앞쪽에 나온 이름`], names: a.top.map((t) => ({ name: t.name, say: `${a.answers}개 중 ${t.mentions}개` })) })])),
  region: () => {
    const l = week.rent.sidos.filter((s) => s.count >= 10 && s.median != null).sort((a, b) => b.median! - a.median!), a = l[0], b = l.at(-1)!;
    return { title: '같은 월세로 구하는 원룸, 지역마다 얼마나 다를까요?', lines: [`월세 ${manwon(week.rent.sidoBudget.monthly)} 원룸의 가운데 크기`, `${a.name} ${areaText(a.median!, 'py')}, ${b.name} ${areaText(b.median!, 'py')}`], view: still(floorOf(b.median!)) };
  },
  ...Object.fromEntries(pageSlugs.map((slug) => [`region-${slug}`, () => {
    const { main } = storyOf(slug), view = still(floorOf(main!.median));
    return { title: `${region(slug).name} 원룸에 AI 추천 살림이 다 들어갈까요?`, lines: [`보증금 ${manwon(DEPOSIT)}, 월세 ${manwon(main!.monthly)}, 전용 ${areaText(main!.median, 'py')}`, fits(view)], view };
  }])),
  ...Object.fromEntries(items.map((i) => [`item-${i.key}`, () => ({ title: `AI가 추천한 ${i.label}, 내 방에 들어갈까요?`, lines: [itemStory(i.key as ItemKey).text], view: still(typical) })])),
  ...Object.fromEntries(products.map((p) => [`item-${p.info.key}-${p.choice.id.slice(0, 8)}`, () => {
    const view = still(typical, withProduct(p));
    return { title: `${josa(nameOf(p), '은/는')} 내 방에 들어갈까요?`, lines: [`AI 추천 ${p.choice.rank}위, ${sizeText(p.choice.w, p.choice.d)}`, fits(view)], view };
  }])),
};
export const generateStaticParams = () => Object.keys(cards).map((k) => ({ file: `${k}.png` }));

const font = (n: string) => readFile(join(process.cwd(), 'node_modules/pretendard/dist/public/static', `Pretendard-${n}.otf`));
const fonts = Promise.all([font('Bold'), font('Medium')]).then(([b, m]) => [{ name: 'Pretendard', data: b, weight: 700 as const, style: 'normal' as const }, { name: 'Pretendard', data: m, weight: 500 as const, style: 'normal' as const }]);

/** 낱말 가운데서 줄이 바뀌지 않게 낱말마다 나눠 놓는다. */
const Words = ({ text, gap }: { text: string; gap: number }) => <div style={{ display: 'flex', flexWrap: 'wrap', columnGap: gap }}>{text.split(' ').map((w, i) => <span key={i}>{w}</span>)}</div>;

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { title, lines, view, names } = cards[(await params).file.replace(/\.png$/, '')]();
  return new ImageResponse(<Frame title={title} lines={lines} from={view ? `GenRank.com ${week.text}, 국토교통부 실거래가` : `GenRank.com ${week.text}`}>{view ? <Room view={view} /> : <Names all={names!} />}</Frame>, { width: 1200, height: 630, fonts: await fonts });
}

function Room({ view }: { view: Still }) {
  const { home, placed, items: all, zones } = view, W = home.w + PAD * 2, H = home.h + PAD * 2, k = Math.min(500 / W, 534 / H);
  const svg = svgText(<Plan id="og" home={home} placed={placed} items={all} zones={zones} bad={[]} blocked={[]} lie={{ tall: 170, on: 'bed' }} />).replace('<defs>', `<style>${SVG_STYLE}</style><defs>`).replace('<svg ', `<svg width="${W * k}" height="${H * k}" `);
  return (
    <div style={{ width: 500, height: 534, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
    <div style={{ position: 'relative', width: W * k, height: H * k, display: 'flex' }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img alt="" width={W * k} height={H * k} src={`data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`} />
      {tagsOf(home, placed).map((t) => <div key={t.id} style={{ position: 'absolute', left: (t.x + PAD) * k - 60, top: (t.y + PAD) * k - 12, width: 120, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, fontWeight: 500 }}>{t.name}</div>)}
      {placed.map((p) => {
        const w = p.rect.w * k, name = label(p.id), size = Math.min(20, (w - 4) / name.length, p.rect.h * k - 2);
        return size >= 13 && p.id !== 'tv' && <div key={p.id} style={{ position: 'absolute', left: (p.rect.x + PAD) * k, top: (p.rect.y + PAD) * k, width: w, height: p.rect.h * k, display: 'flex', alignItems: p.id !== 'bed' ? 'center' : p.turn === 2 ? 'flex-start' : p.turn === 0 ? 'flex-end' : 'center', justifyContent: p.id !== 'bed' ? 'center' : p.turn === 3 ? 'flex-end' : p.turn === 1 ? 'flex-start' : 'center', padding: p.id === 'bed' ? 8 : 0, fontSize: size, fontWeight: 700 }}>{name}</div>;
      })}
    </div>
  </div>
  );
}

/** 질문 페이지의 공유 그림. 방 대신 앞쪽에 꼽힌 이름을 적는다 */
const Names = ({ all }: { all: { name: string; say: string }[] }) => (
  <div style={{ width: 500, height: 534, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
    {all.map((t, i) => (
      <div key={t.name} style={{ display: 'flex', flexDirection: 'column', padding: '26px 0', borderTop: i ? '2px solid #22272f' : '0' }}>
        <div style={{ fontSize: t.name.length > 26 ? 30 : 40, fontWeight: 700, lineHeight: 1.3, letterSpacing: -0.8, display: 'flex' }}><Words text={`${i + 1}위 ${t.name}`} gap={10} /></div>
        <div style={{ fontSize: 26, fontWeight: 500, color: '#4b5563', marginTop: 6 }}>{t.say}</div>
      </div>
    ))}
  </div>
);

function Frame({ title, lines, from, children }: { title: string; lines: string[]; from: string; children: React.ReactNode }) {
  return (
    <div style={{ width: 1200, height: 630, display: 'flex', background: '#ffffff', color: '#22272f', fontFamily: 'Pretendard', padding: 48, justifyContent: 'space-between' }}>
      <div style={{ width: 560, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 28, fontWeight: 500 }}>{NAME}</div>
          <div style={{ fontSize: 56, fontWeight: 700, lineHeight: 1.25, letterSpacing: -1.6, marginTop: 20, display: 'flex' }}><Words text={title} gap={14} /></div>
          <div style={{ display: 'flex', flexDirection: 'column', marginTop: 28, fontSize: 32, fontWeight: 500, lineHeight: 1.4 }}>{lines.map((l) => <Words key={l} text={l} gap={9} />)}</div>
        </div>
        <div style={{ fontSize: 24, fontWeight: 500, color: '#4b5563', display: 'flex' }}><Words text={`출처: ${from}`} gap={7} /></div>
      </div>
      {children}
    </div>
  );
}
