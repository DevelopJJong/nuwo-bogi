import type { Metadata } from 'next';
import { Area } from '@/components/Area.tsx';
import { Crumbs } from '@/components/Crumbs.tsx';
import { Footprint } from '@/components/Drawing.tsx';
import { Ld } from '@/components/Ld.tsx';
import { failedText, slowText } from '@/components/LoadNotice.tsx';
import { MiniRoom } from '@/components/MiniRoom.tsx';
import { RankCite } from '@/components/RankCite.tsx';
import { OpenHash } from '@/components/OpenHash.tsx';
import { Still } from '@/components/Still.tsx';
import { items, planner, region, rent, rules, shownSteps, sizes, slugs, week } from '@/lib/data.ts';
import { SAY, WAIT, webglText } from '@/lib/open3d.ts';
import { base, floorOf, HOME, label, productsOf, still, total } from '@/lib/pages.ts';
import { askedLd, datasetLd } from '@/lib/ld.ts';
import { MAKER } from '@/lib/maker.ts';
import { meta } from '@/lib/site.ts';
import { narrowerOf, spanText } from '@/lib/steps.ts';
import { areaText, bothArea, josa, list, manwon, months, sizeText } from '@/lib/words.ts';
import { Day, Months, Week } from '@/components/When.tsx';

const { fit } = week, B = rules.bathKitchenEntry_m2;
export const metadata: Metadata = meta('/how', '원룸 크기와 살림 자리를 계산한 방법', `실거래가 계약에서 방 크기를 구하고 AI 추천 살림 ${total}개를 놓는 기준이에요. 쓴 자료, 문 앞과 통로 기준값, 제품 크기 출처를 적었어요.`, 'how');

/** 자주 묻는 것. 화면과 구조화 데이터에 같은 글을 쓴다 */
const faq = [
  { q: '원룸에 AI 추천 살림을 다 놓으려면 얼마나 넓어야 하나요?', a: `침대, 냉장고, TV, 옷장, 책상, 소파 ${total}개를 다 놓으려면 전용면적 ${bothArea(fit.need)}은 되어야 해요. ${josa(label(fit.drop.item), '을/를')} 빼면 ${bothArea(fit.drop.need)}이면 돼요. 가장 잘 놓이는 방 모양일 때예요.` },
  { q: '방 크기는 어디서 가져왔나요?', a: `국토교통부 실거래가의 ${months(rent.months)} 새 월세 계약에서 가져왔어요. 고른 지역, 보증금, 월세에 맞는 계약을 크기 순서로 세우고 가운데 값을 써요.` },
  { q: 'AI 추천 1위면 좋은 제품인가요?', a: `그런 뜻은 아니에요. 여러 AI가 답변에서 자주, 앞쪽에 말했다는 뜻이에요. GenRank.com의 ${week.text} 답변으로 순서를 매겼어요.` },
  { q: '자리를 못 찾았다고 나오면 정말 안 들어가나요?', a: '그렇지는 않아요. 여러 순서로 놓아 봤지만 모든 방법을 다 해 본 것은 아니에요. 직접 옮기거나 방 모양을 바꾸면 들어갈 수도 있어요.' },
  { q: '순위는 언제 바뀌나요?', a: 'GenRank에 새 주가 나왔는지 매일 아침 확인하고, 나오면 순위와 좁은 방의 수를 다시 계산해요. 실패하면 지난주 결과를 그대로 보여 줘요.' },
];
const parts = [['asked', '자주 묻는 것'], ['data', '쓰는 자료'], ['room', '방 크기'], ['wider', '월세와 넓이'], ['place', '살림 놓기'], ['height', '3D와 높이'], ['doors', '문 열어 보기'], ['narrow', '좁은 방 세기'], ['rank', 'AI 추천 순위'], ['sizes', '제품 크기'], ['wait', '자료가 없거나 늦을 때'], ['limits', '알아 둘 점'], ['keep', '저장하는 것']];
const asked = [...new Map([...items.map((i) => i.question), ...week.checks.map((c) => week.items[c.q]), week.items.town].map((q) => [q.url, q])).values()];
const usesOf = (url: string) => list([...items.filter((i) => i.question.url === url).map((i) => i.label), ...(week.checks.some((c) => week.items[c.q].url === url) ? ['확인할 것'] : []), ...(week.items.town.url === url ? ['지역 페이지'] : [])]);

/** 월세가 한 칸 높은데 더 좁은 곳 가운데 차이가 큰 다섯 곳 */
const { steps } = rent, top5 = narrowerOf(steps).slice(0, 5), guOf = (slug: string) => { const g = week.regions[slug]; return `${g.sido} ${g.gu}`; };
const baths = rules.split_plans.map((p) => p[3]).map((n) => Math.round(n * 10) / 10);
/** 맨 위 그림에 쓰는 냉장고와, 살림이 다 들어가는 가장 작은 쪽의 방 */
const fridge = productsOf('fridge').find((p) => p.index === base.chosen.fridge)!.choice.place!, room = still(floorOf(Math.ceil(fit.need) + 2));
/** 자료가 없거나 늦을 때 화면에 뜨는 글. 3D 글은 open3d.ts에서 화면과 같이 가져오고, 나머지는 LoadNotice.tsx, Planner.tsx에 있는 글과 같은지 tests/notices.test.mjs가 본다 */
const here = region(HOME).name, next = region('seoul-dongjak').name;
const notices = [
  { when: '지역 자료가 1초 넘게 걸릴 때', say: slowText(next, here), then: '그동안 보던 방은 그대로 쓸 수 있어요.' },
  { when: '15초가 지나거나 연결이 끊겼을 때', say: failedText(next, here), then: '“다시 가져오기”를 누르면 그 지역을 다시 불러와요.' },
  { when: '고른 조건으로 맺은 계약이 없을 때', say: `${next}에는 이 조건으로 맺은 원룸 계약이 없어요`, then: '계약이 있는 가장 가까운 월세로 보거나, 직접 잰 크기로 놓을 수 있어요.' },
  { when: '살림 자리를 찾는 데 1초 넘게 걸릴 때', say: '놓을 자리를 찾고 있어요', then: '금방 끝나요.' },
  { when: '3D 방을 여는 동안', say: SAY.loading, then: '안 되면 가벼운 설정으로 한 번 더 열어 봐요. 그때는 그림자가 없고 가장자리가 조금 거칠어요.' },
  { when: '3D 방을 못 불러왔을 때', say: SAY.failed, then: `“${SAY.again}”를 누르면 다시 불러와요. ${SAY.still}` },
  { when: '컴퓨터 브라우저가 3D를 못 그릴 때', say: webglText(false), then: `미리 그려 둔 예시 그림을 같이 보여 줘요. ${SAY.still}` },
  { when: '휴대폰 브라우저가 3D를 못 그릴 때', say: webglText(true), then: `미리 그려 둔 예시 그림을 같이 보여 줘요. ${SAY.still}` },
  { when: '3D를 여는 중에 다른 오류가 났을 때', say: SAY.broken, then: `“${SAY.again}”를 누르면 처음부터 다시 열어요. ${SAY.still}` },
  { when: '쓰는 중에 3D가 끊겼을 때', say: SAY.cut, then: `${WAIT / 1000}초가 지나도 안 돌아오면 “${SAY.gone}”라고 알리고 “${SAY.again}” 단추를 보여 줘요.` },
  { when: '화면을 그리다 멈췄을 때', say: '화면을 보여 주지 못했어요', then: '“다시 해 보기”를 누르면 화면을 새로 열어요.' },
];

export default function How() {
  return (
    <main className="page flat">
      <OpenHash />
      <Crumbs to={[{ name: '계산 방법', path: '/how' }]} />
      <div className="ask"><h1>방 크기와 살림 자리를 이렇게 계산했어요</h1><p className="answer">실제 월세 계약의 가운데 크기 방에 AI가 추천한 살림을 제조사 치수로 놓아요. 겹치지 않고, 문이 열리고, 걸어갈 길이 남아야 들어간 것으로 봐요.</p></div>
      <Ld data={askedLd(faq)} />
      <Ld data={datasetLd({ path: '/how', name: 'AI 추천 살림을 다 놓기에 좁은 원룸의 수', say: `서울 월세 ${manwon(week.rent.budget.monthly)} 원룸 계약 ${week.rent.count.toLocaleString('ko')}건 중 ${fit.tooSmall}건은 AI 추천 살림 ${total}개를 다 놓기에 좁았어요.`, place: '대한민국', measured: ['원룸 전용면적의 가운데 값', `AI 추천 살림 ${total}개를 다 놓기에 좁은 방의 수`] })} />
      <div className="split read">
        <div className="main">
          <ol className="steps">
            <li><div className="step-pic">{[16, 19, 22, 26, 31].map((a) => <MiniRoom key={a} area={a} most={31} say={`전용 ${areaText(a, 'py')} 방`} />)}</div><p><b>계약에서 방 크기를 구해요.</b> 내 예산으로 실제 계약된 방들을 크기 순서로 세우고 가운데 것을 골라요.</p></li>
            <li><div className="step-pic"><Footprint it={fridge} say={`냉장고 폭 ${fridge.w}cm, 깊이 ${fridge.d}cm. 문을 열 자리로 앞에 ${fridge.front}cm를 비웠어요.`} /></div><p><b>문 열 자리를 비워요.</b> 살림은 제조사가 적은 치수로 그리고, 문 앞과 걸어 다닐 길을 남겨요.</p></li>
            <li><div className="step-pic"><Still name="살림이 다 들어가는 방" view={room}>{null}</Still></div><p><b>다 들어가는지 놓아 봐요.</b> 여러 순서로 놓아 보고, 자리를 못 찾은 살림은 못 찾았다고 말해요.</p></li>
          </ol>

          <section className="block asked" aria-labelledby="asked">
            <h2 id="asked">자주 묻는 것</h2>
            <dl>{faq.map((x) => <div key={x.q}><dt>{x.q}</dt><dd>{x.a}</dd></div>)}</dl>
            <p className="sub"><RankCite /></p>
          </section>

          <details className="fold" id="data">
            <summary><h2>쓰는 자료</h2><span className="sub">GenRank.com, 국토교통부 실거래가, 제조사와 판매처</span></summary>
            <p>3가지를 이어요. AI가 무엇을 추천하는지는 GenRank.com, 그 돈으로 어떤 방을 구하는지는 국토교통부 실거래가, 제품이 얼마나 큰지는 제조사와 판매처에서 가져와요.</p>
            <ul className="rows">
              {asked.map((q) => <li key={q.url}><p>“{q.text}”</p><p className="sub">{usesOf(q.url)}에 써요. 답변 {q.answers}개, <a href={q.url}>GenRank <Week t={week.text} /></a></p></li>)}
              <li><p>이사 업체, 전월세 앱, 행거, 에어컨처럼 자취를 준비하며 묻는 질문 {planner.livingCount}개</p><p className="sub"><a href="/ready">자취 준비</a>와 추천 칸에 써요. 질문마다 GenRank 링크가 있어요.</p></li>
              <li><p>지역별 부동산 중개업소, 청소, 맛집, 카페, 헬스장, 스터디카페 질문</p><p className="sub">GenRank가 재는 지역에만 보여 줘요. 시군구를 따로 재지 않는 곳은 부산 전체처럼 더 넓은 지역의 값을 쓰고 그렇게 적어요. 링크와 측정 주는 지역 페이지의 순위 옆에 있어요.</p></li>
              <li><p><Months ym={rent.months} /> 전국 {slugs.length}개 시군구 연립다세대와 오피스텔의 월세 계약</p><p className="sub">새 계약만 쓰고 재계약은 뺐어요. 출처 <a href="https://rt.molit.go.kr/">국토교통부 실거래가</a></p></li>
            </ul>
          </details>

          <details className="fold" id="room">
            <summary><h2>방 크기</h2><span className="sub">실제 계약의 가운데 크기로 그려요</span></summary>
            <p>고른 보증금 이하이고, 월세가 고른 값에서 10만 원 아래까지인 계약을 모아요. 월세 {manwon(40)}이면 30만 원 초과 40만 원 이하예요. 그 계약들의 전용면적을 줄 세워 가운데 값을 써요.</p>
            <p>계약 기록에는 방 개수가 없어요. 그래서 전용면적 <Area v={rules.homes[1].to_m2!} />까지를 원룸, <Area v={rules.homes[2].to_m2!} />까지를 투룸, 그보다 크면 쓰리룸으로 봐요. 넓은 원룸이나 작은 쓰리룸은 다르게 나뉠 수 있어요.</p>
            <p>전용면적에는 화장실과 주방도 들어가요. 원룸은 화장실 <Area v={rules.homes[1].bath} />, 싱크대 <Area v={rules.homes[1].sink!} />, 현관 <Area v={rules.homes[1].entry!} j="를" /> 더한 <Area v={B} j="를" /> 화장실, 주방, 현관으로 그리고, 남은 넓이를 살림 놓을 방으로 그려요. <Area v={B} j="는" /> 어림한 값이에요.</p>
            <p>투룸과 쓰리룸은 화장실 <Area v={rules.homes[2].bath} j="와" /> <Area v={rules.homes[3].bath} j="를" /> 빼고, 남은 넓이를 방 두세 개와 거실 겸 주방으로 나눠요. 거실 벽에 길이 {rules.homes[2].sink_cm}cm, {rules.homes[3].sink_cm}cm 싱크대를 놓고 그 앞 {rules.fixtures.sink.front}cm를 비워요.</p>
            <p>분리형 원룸은 방과 주방 사이에 문이 있는 원룸이에요. 계약 기록에는 분리형인지 적혀 있지 않아서 같은 원룸 계약의 크기를 써요. LH 행복주택 평면 {rules.split_plans.length}개의 면적표를 보니 현관을 더한 주방은 전용면적의 {Math.round(rules.split.part * 100)}%가 가운데였고, 욕실은 집이 커져도 <Area v={Math.min(...baths)} />에서 <Area v={Math.max(...baths)} /> 사이였어요. 그래서 주방을 {Math.round(rules.split.part * 100)}%, 욕실을 좁은 쪽인 <Area v={rules.split.bath} j="로" /> 그려요. 민간 원룸은 이와 다를 수 있어요. 냉장고와 세탁건조기를 주방에 먼저 놓아 봐요.</p>
            <p>계약 기록에는 방 모양도 없어요. 네모, 길쭉, ㄱ자는 고른 대로 같은 넓이로 그린 것이고 실제 도면이 아니에요. 방마다 문은 왼쪽 아래 구석에 있다고 봐요. 방, 거실, 화장실, 싱크대 크기는 직접 잰 값으로 바꿀 수 있어요.</p>
            <p>베란다와 싱크대 아래 세탁기도 계약 기록에 없어서, 직접 켜고 꺼요. 방을 구하는 광고 사진 66곳을 보니 세탁기가 보인 원룸과 투룸에는 싱크대 아래에 있는 집이 많았어요. 그래서 원룸과 투룸은 세탁기가 있는 싱크대로 시작해요. 베란다는 방 위쪽 벽 너머에 깊이 {rules.balcony.deep}cm로 붙이고 방 크기는 줄이지 않아요. 세탁기가 든 싱크대는 가로를 {rules.built.counter}cm까지 늘리고, 원룸에서는 그만큼 화장실을 줄여요. 두 길이는 어림한 값이에요. 세탁기는 <a href={rules.built.source}>빌트인용 제품</a> 크기인 가로 {rules.built.w}cm, 깊이 {rules.built.d}cm로 봐요.</p>
            <p>원룸은 옷장과 책상도 원래 있는 것으로 시작해요. 광고에 적힌 옵션을 본 원룸 32곳 가운데 옷장은 22곳, 책상은 15곳에 있었어요. 직접 고른 광고라 전체 원룸의 비율은 아니에요. 전용면적 <Area v={20} /> 이상이고 벽이 넉넉하면 냉장고를 싱크대 끝에 놓아요.</p>
            <p>벽걸이 에어컨은 가로 {rules.aircon.w}cm, 높이 {rules.aircon.h}cm, 깊이 {rules.aircon.d}cm인 <a href={rules.aircon.source}>{rules.aircon.name}</a> 크기로 창 옆 벽 위쪽에 그려요. 창과 에어컨 자리는 어림한 것이고, 바닥을 차지하지 않아 살림 자리에는 영향을 주지 않아요.</p>
          </details>

          <details className="fold" id="wider">
            <summary><h2>월세를 더 내면 방이 넓어질까요?</h2><span className="sub">넓어진 곳이 더 많지만, 좁아진 곳도 있어요</span></summary>
            <p>원룸 계약을 월세 10만 원마다 칸으로 나누고, 같은 시군구에서 이웃한 두 칸의 가운데 넓이를 견줬어요. {steps.compared}쌍 가운데 {steps.wider}쌍은 월세가 높은 칸이 <Area v={steps.gap} /> 이상 넓었고, {steps.narrower}쌍은 <Area v={steps.gap} /> 이상 좁았어요. 나머지 {steps.compared - steps.wider - steps.narrower}쌍은 차이가 그보다 작았어요.</p>
            <p>좁아진 {steps.narrower}쌍 가운데 {steps.newer}쌍은 월세가 높은 칸에 더 새 건물이 많았어요. 지은 해의 가운데 값으로 견줬어요.</p>
            <p>놓아 보는 화면에는 이 중 더 확실한 {shownSteps.length}쌍만 보여요. 계약을 무작위로 {steps.draws.toLocaleString('ko')}번 다시 뽑아 봤을 때 {Math.round(steps.sure * 100)}% 넘게 월세가 낮은 칸이 더 넓었던 곳이에요. 월세가 낮은 칸의 계약 절반 이상이 같은 해에 지은 건물이면 한 건물에 몰렸을 수 있어서 뺐어요.</p>
            <div className="scroll-x"><table className="rents pairs">
              <caption>좁아진 곳 가운데 차이가 큰 {top5.length}곳</caption>
              <thead><tr><th scope="col">동네</th><th scope="col">월세</th><th scope="col">가운데 넓이</th><th scope="col">계약</th></tr></thead>
              {top5.map((p) => <tbody key={p.slug + p.high.monthly}>{[p.low, p.high].map((c, i) => <tr key={c.monthly}>{i === 0 && <th scope="rowgroup" rowSpan={2}>{guOf(p.slug)}</th>}<td>{spanText(c.monthly)}</td><td><Area v={Math.round(c.median * 10) / 10} /></td><td>{c.count.toLocaleString('ko')}건</td></tr>)}</tbody>)}
            </table></div>
            <ul className="dots">
              <li>넓이만 견줬어요. 건물 나이와 위치, 관리비가 비슷한 방끼리 견준 것은 아니에요.</li>
              <li><Months ym={rent.months} /> 이미 맺은 계약이라 지금 그런 방이 있다는 뜻은 아니에요.</li>
              <li>보증금 {manwon(steps.deposit)} 이하로 맺은 새 계약만 썼어요.</li>
              <li>두 칸 모두 계약이 {steps.least}건 이상인 곳만 견줬어요. 크기가 똑같은 계약이 {Math.round(steps.same * 100)}%를 넘는 칸은 한 건물에 쏠렸을 수 있어서 뺐어요.</li>
            </ul>
          </details>

          <details className="fold" id="place">
            <summary><h2>살림 놓기</h2><span className="sub">겹치지 않게, 문과 통로를 비우고 놓아요</span></summary>
            <p>살림을 벽과 다른 살림에 붙여 가며 여러 순서로 놓아 봐요. 서로 겹치지 않고, 아래 자리를 비우고, 방문에서 모든 살림까지 걸어갈 수 있어야 들어간 것으로 봐요.</p>
            <dl className="facts">
              <div><dt>방문 앞</dt><dd>가로세로 {rules.door_cm}cm를 비워요</dd></div>
              <div><dt>걸어 다닐 길</dt><dd>폭 {rules.walk_cm}cm</dd></div>
              {items.map((i) => <div key={i.key}><dt><a href={`/item/${i.key}`}>{i.label}</a></dt><dd>{rules.items[i.key].why}</dd></div>)}
            </dl>
            <p>가진 살림을 재서 크기를 바꾸거나, 목록에 없는 살림을 더해도 같은 기준으로 놓아요. 붙박이장, 싱크대, 기둥처럼 못 옮기는 것은 고른 자리에 먼저 그리고 나머지를 놓아요. 붙박이장 앞은 문을 여는 자리로 {rules.fixtures.closet.front}cm를 비워요.</p>
            <p>자리를 못 찾으면 “못 찾았어요”라고 말해요. 모든 방법을 다 해 본 것은 아니라서, 손으로 옮기면 들어갈 수도 있어요. 다 못 놓을 때는 {list(['소파', 'TV', '책상'])}처럼 없어도 지낼 수 있는 것부터 빼 봐요.</p>
          </details>

          <details className="fold" id="height">
            <summary><h2>3D와 높이</h2><span className="sub">놓은 자리 그대로 높이를 더해요</span></summary>
            <p>3D 그림은 위에서 본 그림과 같은 자리에 제품 높이를 더해 세운 것이에요. 가로, 깊이, 높이는 제조사나 판매처가 적은 값이고, 색과 생김새는 실제 제품과 달라요.</p>
            <p>살림은 위에서 본 그림에서 놓고, 3D에서는 놓은 그대로 체험해요. 밖에서 돌려 보거나, 넣은 키의 눈높이로 안을 걷거나, 침대에 누워 볼 수 있어요. 걸을 때는 살림과 벽을 지나가지 못하고, 몸이 지날 폭이 없으면 그 앞에서 멈춰요.</p>
            <p>천장 높이는 계약 기록에 없어서 {rules.ceiling}cm로 그려요. 재 본 높이를 넣으면 그 높이로 바꾸고, 천장보다 높은 살림이 있으면 알려요. 매트리스는 침대 크기표에 없어서 두께 {rules.mattress}cm로 그려요. 싱크대는 높이 {rules.fixtures.sink.h}cm예요.</p>
            <p>높이를 확인하지 못한 제품은 어림한 높이로 그리고 그림 아래에 적어요.</p>
          </details>

          <details className="fold" id="doors">
            <summary><h2>문 열어 보기</h2><span className="sub">문이 어디에 걸리는지 찾아요</span></summary>
            <p>문짝을 경첩에서 1도씩 돌리면서 다른 살림이나 벽에 처음 닿는 각도를 찾아요. 90도까지 닿지 않으면 끝까지 열린다고 적고, 그 전에 닿으면 어디에 걸리고 몇 도까지 열리는지 적어요. 한 번에 한 살림씩 열 때 기준이에요.</p>
            <p>옷장은 폭 45cm쯤마다 문짝 하나로, 냉장고는 왼쪽에 경첩이 있는 것으로 어림했어요. 제품마다 문짝 수와 경첩 방향이 달라요. 세탁건조기는 제조사가 적은 문 연 깊이를 써요. 붙박이장은 미닫이문과 여닫이문 중에서 고를 수 있고, 미닫이문은 앞에 걸리지 않아요.</p>
          </details>

          <details className="fold" id="narrow">
            <summary><h2>좁은 방 세기</h2><span className="sub">살림 {total}개에 필요한 크기보다 작은 방을 세요</span></summary>
            <p>세탁기는 싱크대 아래에 있다고 보고 뺐어요. 나머지 품목마다 1위 살림 {total}개를 다 놓은 가장 작은 바닥은 <Area v={fit.floor} j="였어요" />. 여기에 <Area v={B} j="를" /> 더한 전용면적 <Area v={fit.need} />보다 작은 계약을 좁은 방으로 셌어요. 가장 잘 놓이는 방 모양을 기준으로 해서 적게 센 값이에요. 이보다 조금 넓은 방도 모양이 길쭉하면 다 못 놓을 수 있어요.</p>
            <p>서울에서 보증금 {manwon(week.rent.budget.deposit)} 이하, 월세 {week.rent.budget.monthly - 10}만 원 초과 {manwon(week.rent.budget.monthly)} 이하로 맺은 계약 {week.rent.count.toLocaleString('ko')}건 중 {fit.tooSmall}건이 좁은 방이었어요. {label(fit.drop.item)} 하나를 빼면 <Area v={fit.drop.need} />만 있으면 돼서 {fit.drop.tooSmall}건으로 줄어요. <RankCite /></p>
            <p>화장실, 주방, 현관 몫을 다르게 보면 숫자도 달라져요.</p>
            <div className="scroll-x"><table className="rents">
              <thead><tr><th scope="col">어림한 몫</th><th scope="col">{total}개를 다 놓을 때</th><th scope="col">{josa(label(fit.drop.item), '을/를')} 뺄 때</th></tr></thead>
              <tbody>{fit.range.map((r) => <tr key={r.bathKitchenEntry}><th scope="row"><Area v={r.bathKitchenEntry} /></th><td>{r.tooSmall}건</td><td>{r.dropped}건</td></tr>)}</tbody>
            </table></div>
            <p>제품 하나만 바꿨을 때의 건수도 같은 방법으로 셌어요. <a href="/item/fridge">냉장고</a>나 <a href="/item/bed">침대</a>에서 볼 수 있어요.</p>
          </details>

          <details className="fold" id="rank">
            <summary><h2>AI 추천 순위</h2><span className="sub">AI 답변에 자주, 앞쪽에 나온 순서예요</span></summary>
            <p>GenRank는 매주 여러 AI에 같은 질문을 하고 답변을 모아요. 답변에서 먼저 나온 이름일수록 높은 점수를 주고, AI마다 정해진 가중치를 곱해 최근 4주를 평균해요. 저희는 GenRank API로 받은 답변에 <a href="https://www.genrank.com/methodology?hl=ko">GenRank가 공개한 식</a>을 그대로 써서 순서를 매겼어요. 지금 보는 값은 <Week t={week.text} />예요.</p>
            <p>확인할 것은 답변에 그 이야기가 나온 횟수를 낱말로 찾아 센 거예요. 한 번도 안 나온 것은 넣지 않아요.</p>
            <p>순위는 AI가 자주, 앞쪽에 말한 정도예요. 제품이 좋다거나 가게가 믿을 만하다는 보증이 아니에요.</p>
          </details>

          <details className="fold" id="sizes">
            <summary><h2>제품 크기</h2><span className="sub">제조사와 판매처에서 확인한 치수예요</span></summary>
            <p>제조사나 판매처 페이지에서 가로와 깊이를 직접 확인했어요. 그림에는 소수점을 올려서 실제보다 작게 그리지 않아요.</p>
            <ul className="rows">
              {sizes.products.filter((s, i, all) => all.findIndex((x) => x.item === s.item && (x.drawnAs ?? x.name) === (s.drawnAs ?? s.name)) === i).map((s) => <li key={s.item + s.id}><p>{label(s.item)}, {s.drawnAs ?? s.name}</p><p className="sub num"><a href={s.source}>{sizeText(s.w, s.d)}, {s.sourceBy}</a> <Day d={s.checked} /> 확인</p></li>)}
            </ul>
            <h3>크기 확인 전</h3>
            <p className="sub">믿을 만한 크기를 찾지 못해 계산에서 뺐어요. {sizes.pending.map((p) => `${p.name}(${label(p.item)})`).join(', ')}.</p>
            <h3>일반 크기로 그린 것</h3>
            <p className="sub">흔한 크기로 그려요. {planner.extras.map((e) => `${e.label} ${e.place.w} x ${e.place.d}cm`).join(', ')}.</p>
          </details>

          <details className="fold" id="wait" open>
            <summary><h2>자료가 없거나 늦을 때</h2><span className="sub">화면에 이렇게 알려요</span></summary>
            <ul className="rows">{notices.map((n) => <li key={n.when}><p>{n.when}</p><p>“{n.say}”</p>{n.then && <p className="sub">{n.then}</p>}</li>)}</ul>
            <p>화면은 GenRank에 바로 묻지 않고 저장해 둔 결과를 읽어요. 새 주를 받다가 실패하면 지난주 결과를 그대로 보여 주고, 몇 주차 결과인지 순위 옆에 적어요.</p>
          </details>

          <details className="fold" id="limits" open>
            <summary><h2>알아 둘 점</h2><span className="sub">실제 방과 다를 수 있는 점이에요</span></summary>
            <ul className="dots">
              <li>지난 계약 기록이라 지금 나온 매물과 달라요.</li>
              <li>계약 기록에는 붙박이장, 창문, 기둥, 콘센트가 없어요. 방을 보러 갈 때 재서 직접 잰 크기에 넣고, 붙박이장과 기둥은 못 옮기는 자리로 놓아 보세요.</li>
              <li>천장 높이는 계약 기록에 없어요. 재 본 높이를 넣으면 천장보다 높은 살림을 알려 줘요.</li>
              <li>옷장, 책상, 소파는 AI가 브랜드까지만 추천해요. 그 브랜드의 제품 하나로 그렸고, 다른 제품은 크기가 달라요.</li>
              <li>냉장고와 세탁건조기는 뒤와 옆에 띄울 간격이 제품마다 달라요. 설명서의 설치 간격을 확인하세요.</li>
            </ul>
          </details>

          <details className="fold" id="keep">
            <summary><h2>저장하는 것</h2><span className="sub">고른 것은 이 기기에만 남아요</span></summary>
            <p>담아 둔 방, 체크한 것, 지난번에 고른 살림은 이 기기에만 저장해요. <a href="/ready">자취 준비</a>에서 챙겼다고 체크한 것은 질문 이름만 남기고, 목록에서 빠진 질문은 세지 않아요. 보내기로 만든 주소에는 고른 조건이 # 뒤에 들어가고, # 뒤의 내용은 서버로 가지 않아요.</p>
          </details>
          {MAKER.name && MAKER.contact && <section className="block maker" aria-labelledby="maker"><h2 id="maker">만든 사람과 연락할 곳</h2><p>{MAKER.name}, {MAKER.contact}</p></section>}
          <a className="dt-btn dt-btn--primary" href="/">내 방에 놓아 보기</a>
        </div>
        <nav className="toc" aria-label="이 페이지의 차례"><ul>{parts.map(([id, t]) => <li key={id}><a href={`#${id}`}>{t}</a></li>)}</ul></nav>
      </div>
    </main>
  );
}
