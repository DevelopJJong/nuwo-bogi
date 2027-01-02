// AI 검색이 읽는 안내문. 화면과 같은 저장 결과에서 만든다.
import { items, moves, pageSlugs, planner, rent, week } from '@/lib/data.ts';
import { answerOf, asks } from '@/lib/asks.ts';
import { BUILT, href } from '@/lib/ld.ts';
import { itemAnswer, narrow, total } from '@/lib/pages.ts';
import { NAME } from '@/lib/site.ts';
import { manwon, months } from '@/lib/words.ts';

export const dynamic = 'force-static';
export function GET() {
  const top = narrow.list[0], link = (name: string, path: string, say: string) => `- [${name}](${href(path)}): ${say}`;
  return new Response(`# ${NAME}

> AI가 추천한 살림 한 벌을 방에 실제 크기로 놓아 보고, 3D 방에 들어가 누워 보는 웹 서비스예요. 누운 채로 휴대폰을 움직이면 시선이 따라 움직여요. 방은 내 보증금과 월세로 구할 크기예요. 첫 자취방을 구하는 사람이 살림을 결제하기 전에 써요.

- 방 크기는 국토교통부 실거래가의 월세 계약에서 고른 조건에 맞는 계약의 가운데 전용면적이에요. 실제 도면이 아니에요.
- 살림은 GenRank.com이 잰 AI 답변에서 자주, 앞쪽에 나온 제품이에요. 제품이 좋다는 보증이 아니에요.
- 크기는 제조사나 판매처가 적은 치수예요.
- 자료가 없거나 늦거나 못 불러오면 화면에 그렇게 알리고 다시 가져오기 단추를 보여 줘요. 뜨는 글은 ${href('/how')}#wait 에 있어요.
${top ? `- ${top.name} 월세 ${manwon(top.monthly)} 방 ${top.count}건 중 ${top.small}건은 AI 추천 살림 ${total}개를 다 놓기에 좁아요.\n` : ''}- 월세를 10만 원 더 낸 칸의 가운데 방이 늘 넓지는 않아요. 이웃한 월세 칸 ${rent.steps.compared}쌍 가운데 ${rent.steps.wider}쌍은 ${rent.steps.gap}㎡ 이상 넓었고 ${rent.steps.narrower}쌍은 ${rent.steps.gap}㎡ 이상 좁았어요. 보증금 ${manwon(rent.steps.deposit)} 이하로 이미 맺은 원룸 계약이고 넓이만 견줬어요. 자세한 것은 ${href('/how')}#wider 에 있어요.
## 주요 주소

${link('첫 화면', '/', '지역, 보증금, 월세를 고르고 살림을 놓아 봐요')}
${link('지역별 원룸 크기', '/region', `시군구 ${pageSlugs.length}곳의 월세별 방 크기와 좁은 방의 수`)}
${link('자취 준비', '/ready', `자취를 시작할 때 묻는 ${planner.livingCount}가지에 AI가 꼽은 이름. 챙긴 것을 체크하면 단계마다 몇 가지를 챙겼는지 보이고, 기록은 쓰는 사람의 기기에만 남아요`)}
${link('계산 방법', '/how', '자료, 기준값, 제품 크기 출처, 한계')}

## 살림별 순위와 크기

${items.map((i) => link(i.label, `/item/${i.key}`, itemAnswer(i.key))).join('\n')}

## 자취 질문마다 AI가 꼽은 이름

${asks.map((a) => link(a.name, a.path, answerOf(a))).join('\n')}

## 자료 출처와 측정 주

- [GenRank.com](https://www.genrank.com/ko-kr): AI 추천 순위, ${week.text}${moves ? `. 지난주는 ${moves.week}` : ''}
- [국토교통부 실거래가](https://rt.molit.go.kr/): ${months(rent.months)} 연립다세대와 오피스텔 새 월세 계약
- 계산한 날: ${BUILT}
- 모든 주소: ${href('/sitemap.xml')}
`, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
