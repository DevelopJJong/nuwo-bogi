![누워보기. AI가 추천한 살림을 방에 놓아 보고, 그 방에 들어가 누워 봐요](.github/readme/cover.png)

# 누워보기

**AI가 추천한 살림을 방에 실제 크기로 놓아 보고, 그 방에 들어가 누워 보는 서비스예요.**

침대에 누운 채로 단추를 켜고 휴대폰을 움직이면, 시선이 따라 움직여 천장과 옆이 보여요. 누워 보는 방은 내 보증금과 월세로 실제 계약된 방들의 가운데 크기예요. 첫 자취방을 구하는 사람이 AI에게 추천받은 침대, 냉장고, 소파를 결제하기 전에, 한 방에 같이 놓아도 되는지 봐요.

### [바로 써 보기: nuwo-bogi.vercel.app](https://nuwo-bogi.vercel.app)

### [시연 영상 보기: YouTube, 1분 40초](https://youtu.be/7JmaAfyqv2c)

### 다시 여는 때

- **방을 보러 갈 때:** 정해 둔 날이 며칠 남았는지와 담아 둔 방이 첫 화면에 보여요. 그날 잴 것을 달력에 넣고, 잰 크기로 다시 놓아 봐요. [`src/components/Again.tsx` 15~16줄](src/components/Again.tsx#L15-L16), [`src/lib/visit.ts` 36줄](src/lib/visit.ts#L36)
- **새 주 순위가 나왔을 때:** 지난번에 놓은 살림 가운데 순위가 바뀐 것이 몇 개인지 알려 줘요. [`src/components/Again.tsx` 14줄](src/components/Again.tsx#L14), [`src/components/Changed.tsx` 10줄](src/components/Changed.tsx#L10)
- **이사 준비를 이어갈 때:** 자취 준비 68가지 가운데 몇 가지를 챙겼는지 보이고, 안 챙긴 것만 골라 볼 수 있어요. [`src/components/Again.tsx` 18줄](src/components/Again.tsx#L18), [`src/lib/took.ts` 4줄](src/lib/took.ts#L4)

<br>

![GenRank에서 받아온 내용. 침대 추천 순위, 자취 준비 질문, 질문 하나에 AI마다 먼저 말한 이름](.github/readme/genrank.png)

GenRank는 매주 여러 AI에게 같은 질문을 하고 답변을 모아요. 그 답변을 [GenRank API](https://www.genrank.com/ko-kr)로 받아와 이렇게 써요.

| GenRank에서 받아온 것 | 이 서비스에서 쓰는 곳 |
|---|---|
| 침대, 냉장고, TV 같은 살림 추천 | 방에 처음 놓는 살림과, 자리가 모자랄 때 바꿔 놓을 제품 |
| 답변에 나온 주의할 점 | 확인 칸과 살림 페이지의 "사기 전에 확인할 것" |
| 이사, 매물 앱, 수납 같은 자취 질문 68개 | 자취 준비 페이지, 질문마다 따로 열리는 페이지, 놓은 방에 맞춘 추천 |
| 지역별 중개업소, 청소, 카페 추천 | 지역 페이지 |

순서는 받아온 답변에 [GenRank가 공개한 식](https://www.genrank.com/methodology?hl=ko)을 그대로 써서 매겼어요. 순위 옆에는 몇 번째 주 자료인지 적고, 누르면 GenRank의 그 질문으로 가요. 질문, 살림, 제품, 지역 페이지에서는 이름을 눌러 GenRank의 그 이름 페이지로도 가요. 받은 값과 계산한 방법은 [아래](#받아온-자료와-쓴-방법)에 모두 적었어요. 출처: [GenRank.com](https://www.genrank.com/ko-kr) 2026년 53주차

### 쓴 GenRank API 경로

모두 `GET`이고 `language=ko`를 붙여요. 주소를 만드는 곳은 [`scripts/lib/genrank.mjs` 21줄](scripts/lib/genrank.mjs#L21) 하나예요. 화면은 API를 부르지 않고, 받아서 저장해 둔 결과만 읽어요.

| 전체 경로 | 부르는 곳 | 화면에서 쓰는 곳 |
|---|---|---|
| `https://www.genrank.com/api/v2/runs?scope=…&weeks=8` | [`scripts/collect-genrank.mjs` 17줄](scripts/collect-genrank.mjs#L17) | 순위 옆에 적는 측정 주. 새 주가 나왔는지 매일 확인 |
| `https://www.genrank.com/api/v2/models`<br>`https://www.genrank.com/api/v2/models?scope=regional` | [`scripts/collect-genrank.mjs` 25줄](scripts/collect-genrank.mjs#L25) | 순위를 매길 때 쓰는 AI별 가중치 |
| `https://www.genrank.com/api/v2/regions` | [`scripts/collect-genrank.mjs` 25줄](scripts/collect-genrank.mjs#L25) | 지역 페이지와 추천 칸의 "AI가 꼽은 곳" |
| `https://www.genrank.com/api/v2/questions/results?slugs=…` | [`scripts/collect-genrank.mjs` 61줄](scripts/collect-genrank.mjs#L61) | 방에 놓는 살림의 순위, 확인할 것, 자취 준비 질문 68개, 지역 추천 |
| `https://www.genrank.com/api/v2/questions/{질문}/results?week=…` | [`scripts/collect-genrank.mjs` 73줄](scripts/collect-genrank.mjs#L73) | 같은 곳. 지난 주 답변을 채워 최근 4주로 순위를 계산 |

### 화면마다 GenRank로 가는 링크

2027년 1월 2일에 빌드한 첫 HTML에서 `https://www.genrank.com`으로 가는 `<a>`를 모두 셌어요. 자바스크립트가 돌기 전에 이미 들어 있는 링크예요. 순위가 바뀌면 수도 달라질 수 있어요.

| 화면 | 보이는 자료 | 링크가 가는 GenRank 페이지 | 링크를 만드는 코드 | 링크 수 |
|---|---|---|---|---:|
| 첫 화면 [`/`](https://nuwo-bogi.vercel.app/) | 놓은 살림의 순위, 좁은 방의 수, 이번 주에 바뀐 순위, 동네에서 AI가 꼽은 곳 | 질문 58, 이름 15, 지역 카테고리 5, GenRank 첫 화면 2 | [`src/components/RankCite.tsx` 9줄](src/components/RankCite.tsx#L9), [`src/components/ItemList.tsx` 35줄](src/components/ItemList.tsx#L35), [`src/components/RegionPicks.tsx` 16줄](src/components/RegionPicks.tsx#L16) | 80 |
| 살림 [`/item/bed`](https://nuwo-bogi.vercel.app/item/bed) | 침대 1~5위, 크기, 답변 수 | 질문 19, 이름 5, GenRank 첫 화면 1 | [`src/app/item/[key]/page.tsx` 41줄](src/app/item/%5Bkey%5D/page.tsx#L41), [`src/app/item/[key]/page.tsx` 60줄](src/app/item/%5Bkey%5D/page.tsx#L60) | 25 |
| 제품 [`/item/bed/쏠앤까사…`](https://nuwo-bogi.vercel.app/item/bed/%EC%8F%A0%EC%95%A4%EA%B9%8C%EC%82%AC-%EB%A3%A8%EB%82%98-%EA%B3%A0%EB%AC%B4%EB%82%98%EB%AC%B4-%EC%9B%90%EB%AA%A9-%ED%8F%89%EC%83%81%ED%98%95) | 그 제품의 순위, 답변 수, 다른 순위와 견준 크기 | 질문 18, 이름 1, GenRank 첫 화면 1 | [`src/app/item/[key]/[product]/page.tsx` 72~73줄](src/app/item/%5Bkey%5D/%5Bproduct%5D/page.tsx#L72-L73) | 20 |
| 자취 준비 [`/ready`](https://nuwo-bogi.vercel.app/ready) | 자취 질문 68개와 질문마다 앞쪽 이름 | 질문 68, GenRank 첫 화면 1 | [`src/app/ready/page.tsx` 37줄](src/app/ready/page.tsx#L37) | 69 |
| 질문 [`/ready/전월세-매물-앱`](https://nuwo-bogi.vercel.app/ready/%EC%A0%84%EC%9B%94%EC%84%B8-%EB%A7%A4%EB%AC%BC-%EC%95%B1) | 1~5위, AI마다 먼저 말한 이름, 지난주와 견준 순위 | 질문 15, 이름 5, GenRank 첫 화면 1 | [`src/app/ready/[ask]/page.tsx` 35줄](src/app/ready/%5Bask%5D/page.tsx#L35), [`src/app/ready/[ask]/page.tsx` 38줄](src/app/ready/%5Bask%5D/page.tsx#L38) | 21 |
| 지역 [`/region/seoul-gwanak`](https://nuwo-bogi.vercel.app/region/seoul-gwanak) | 월세마다 좁은 방의 수, 동네에서 AI가 꼽은 곳 | 질문 12, 이름 16, 지역 카테고리 5, GenRank 첫 화면 1 | [`src/components/RegionPicks.tsx` 16줄](src/components/RegionPicks.tsx#L16), [`src/components/Said.tsx` 7줄](src/components/Said.tsx#L7), [`src/app/region/[slug]/page.tsx` 80줄](src/app/region/%5Bslug%5D/page.tsx#L80) | 34 |

빌드한 뒤 이렇게 셀 수 있어요: `grep -oE '<a [^>]*href="https://www\.genrank\.com[^"]*"' out/index.html | wc -l`

숫자 옆의 질문 링크는 [`src/components/RankCite.tsx` 7~9줄](src/components/RankCite.tsx#L7-L9)에서, 이름 링크는 [`src/lib/genrank.ts` 2줄](src/lib/genrank.ts#L2)에서 만들어요.

```tsx
const asked = [...new Map(items.filter((i) => week.fit.set.some((s) => s.item === i.key)).map((i) => [i.question.url, i])).values()]
  .map((i) => ({ url: i.question.url, name: items.filter((x) => x.question.url === i.question.url).length > 1 ? '가구' : label(i.key) }));
export const RankCite = () => <span className="cite">GenRank <Week t={week.text} /> 순위 {asked.map((a, n) => <span key={a.url}>{n > 0 && ', '}<a href={a.url}>{a.name}</a></span>)}</span>;
```

```ts
export const nameUrl = (slug: string) => `https://www.genrank.com/ko-kr/e/${encodeURIComponent(slug)}`;
```

### 내 컴퓨터에서 실행하기

```bash
npm ci
npm run dev
```

Node.js 22 이상에서 http://localhost:3210 을 열어요. 모아 둔 자료가 들어 있어서 API 키 없이 실행돼요. 자료를 새로 받을 때만 `GENRANK_API_KEY`와 `DATA_GO_KR_KEY`를 `.env.local`에 넣어요([`.env.example` 1~2줄](.env.example#L1-L2)). 나머지 명령은 [아래](#실행하기)에 있어요.

### 비었을 때, 느릴 때, 실패했을 때

| 상황 | 화면에 나오는 글 | 파일과 줄 |
|---|---|---|
| 지역 자료가 1초 넘게 걸릴 때 | "사당 자료를 가져오고 있어요. 아래는 아직 신림 방이에요." | [`src/components/LoadNotice.tsx` 6줄](src/components/LoadNotice.tsx#L6), [`src/components/LoadNotice.tsx` 12줄](src/components/LoadNotice.tsx#L12) |
| 15초가 지나거나 연결이 끊겼을 때 | "사당 자료를 가져오지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요. 아래는 아직 신림 방이에요."와 "다시 가져오기" 단추 | [`src/components/LoadNotice.tsx` 7줄](src/components/LoadNotice.tsx#L7), [`src/components/LoadNotice.tsx` 13줄](src/components/LoadNotice.tsx#L13) |
| 고른 조건으로 맺은 계약이 없을 때 | "신림에는 이 조건으로 맺은 원룸 계약이 없어요"와 "월세 70만 원으로 보기", "직접 잰 크기로 놓기" 단추 | [`src/components/Planner.tsx` 342~345줄](src/components/Planner.tsx#L342-L345) |
| 살림 자리를 찾는 데 1초 넘게 걸릴 때 | "놓을 자리를 찾고 있어요" | [`src/components/Planner.tsx` 132줄](src/components/Planner.tsx#L132), [`src/components/Planner.tsx` 387줄](src/components/Planner.tsx#L387) |
| 3D 방을 여는 동안과 파일을 못 받았을 때 | "방을 세우고 있어요.", "3D를 불러오지 못했어요. 인터넷 연결을 확인해 주세요."와 "다시 열기" 단추 | [`src/lib/open3d.ts` 27~28줄](src/lib/open3d.ts#L27-L28) |
| 브라우저가 3D를 못 그릴 때 | 예시 그림과 "이 방의 모습이 아니라 예시 그림이에요.", "이 브라우저에서는 지금 3D를 그리지 못해요."와 기기에 맞는 방법, "다시 열기" 단추. 컴퓨터에서는 브라우저를 껐다 켜기와 그래픽 가속을, 휴대폰에서는 다른 브라우저를 말해요 | [`src/lib/open3d.ts` 37줄](src/lib/open3d.ts#L37), [`src/components/Room3D.tsx` 148~150줄](src/components/Room3D.tsx#L148-L150) |
| 3D를 여는 중에 다른 오류가 났을 때 | "3D를 여는 중에 문제가 생겼어요. 위에서 놓기는 그대로 쓸 수 있어요."와 "다시 열기" 단추 | [`src/components/Room3D.tsx` 151줄](src/components/Room3D.tsx#L151) |
| 쓰는 중에 3D가 끊겼을 때 | "3D가 잠깐 끊겼어요. 돌아오면 저절로 다시 그려요." 5초가 지나도 안 돌아오면 "3D가 끊긴 뒤 돌아오지 않았어요."와 "다시 열기" 단추 | [`src/lib/open3d.ts` 30~31줄](src/lib/open3d.ts#L30-L31), [`src/components/Room3D.tsx` 93~96줄](src/components/Room3D.tsx#L93-L96) |
| 화면을 그리다 멈췄을 때 | "화면을 보여 주지 못했어요"와 "다시 해 보기" 단추 | [`src/app/error.tsx` 10~12줄](src/app/error.tsx#L10-L12) |

2027년 1월 2일에 빌드한 화면에서 앞의 세 가지를 일부러 일으켜 봤어요. 사당 자료의 응답을 막으니 1.0초에 첫째 글이, 15.0초에 둘째 글과 단추가 떴고, 막은 것을 풀고 단추를 누르니 사당 방이 열렸어요. 신림에서 보증금 300만 원, 월세 90만 원을 고르니 셋째 글이 떴어요. 기다리는 동안 보던 방은 그대로 쓸 수 있고, 모든 글은 [계산 방법 페이지](https://nuwo-bogi.vercel.app/how#wait)에도 있어요.

3D가 안 열리면 까닭을 먼저 갈라요. 브라우저가 WebGL 그림판을 내주지 않은 것과 그 밖의 오류를 나누고([`src/lib/open3d.ts` 6줄](src/lib/open3d.ts#L6), [`src/lib/open3d.ts` 9~19줄](src/lib/open3d.ts#L9-L19)), 가장자리 다듬기와 그림자를 끈 가벼운 설정으로 한 번 더 열어 본 뒤에도 안 되면 안내를 보여 줘요([`src/three/scene.ts` 79~83줄](src/three/scene.ts#L79-L83)). 까닭은 콘솔에 남겨요.

2027년 1월 2일에 Chrome에서 그림판 만들기를 막고, 오류를 일부러 내고, 쓰는 중에 3D를 끊어 봤어요. 안내가 모두 상황에 맞게 떴고, 첫 번째만 막았을 때는 가벼운 설정으로 열렸어요. 끊었다가 돌려놓으면 끊기 전과 같은 그림이 저절로 다시 그려졌고, 돌려놓지 않으면 5.0초에 단추가 떴어요. 실제 휴대폰에서 끊기는 것은 확인하지 못했어요. 까닭을 가르는 시험은 [`tests/open3d.test.mjs`](tests/open3d.test.mjs)에 있어요.

처음 실패했을 때 한 번 더 해 보는 곳이에요. [`src/components/Room3D.tsx` 67~71줄](src/components/Room3D.tsx#L67-L71)

```tsx
    const fail = (e: unknown) => {
      if (gone) return;
      gone = true; console[whyOf(e) === 'webgl' ? 'warn' : 'error'](logOf(e, turn.light), e); close(); setCut(null);
      if (turn.light) setState(whyOf(e)); else { setState('loading'); setTurn({ n: turn.n, light: true }); }
    };
```

지역 자료를 기다릴 때의 글을 만들고 보여 주는 곳이에요. [`src/components/LoadNotice.tsx` 6~7줄](src/components/LoadNotice.tsx#L6-L7), [`src/components/LoadNotice.tsx` 12~13줄](src/components/LoadNotice.tsx#L12-L13)

```tsx
export const slowText = (to: string, now: string) => `${to} 자료를 가져오고 있어요. 아래는 아직 ${now} 방이에요.`;
export const failedText = (to: string, now: string) => `${to} 자료를 가져오지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요. 아래는 아직 ${now} 방이에요.`;

      {load?.state === 'slow' && <p className="notice">{slowText(to, now)}</p>}
      {load?.state === 'failed' && <div className="notice"><p>{failedText(to, now)}</p><button type="button" className="dt-btn dt-btn--weak" onClick={load.again}>다시 가져오기</button></div>}
```

1초와 15초를 재는 곳이에요. [`src/components/Planner.tsx` 145줄](src/components/Planner.tsx#L145)

```tsx
    const late = setTimeout(() => setLoad({ slug: to, state: 'slow', again }), 1000), stop = setTimeout(() => c.abort('late'), 15000);
```

### 휴대폰 화면

무엇을 왜 이 순서로 놓았는지, 색과 글자 크기와 여백을 어떻게 정했는지는 [DESIGN.md](DESIGN.md)에 적었어요. 표의 숫자는 [`scripts/measure.mjs`](scripts/measure.mjs)가 빌드한 화면을 열어 재요. `npm run measure`로 다시 잴 수 있어요.

폭 390px, 높이 844px에서 첫 화면을 열고 스크롤하지 않은 채 잰 자리예요.

| 차례 | 보이는 것 | 위쪽 끝 | 아래쪽 끝 |
| ---: | --- | ---: | ---: |
| 1 | 로고, 평과 ㎡, 계산 방법, 밝기 | 0px | 56px |
| 2 | 제목과 설명 두 줄 | 68px | 175px |
| 3 | 살림을 놓은 방의 3D 그림 | 176px | 343px |
| 4 | GenRank 출처와 "누워서 둘러보기" 단추 | 291px | 339px |
| 5 | 좁은 방의 수를 말하는 문장 | 363px | 411px |
| 6 | 그 숫자에 쓴 GenRank 질문 링크 | 419px | 435px |
| 7 | 다시 올 때 볼 것 네 칸 | 452px | 550px |
| 8 | 고른 지역, 보증금, 월세 | 550px | 603px |
| 9 | 2D와 3D 고르기 | 623px | 671px |
| 10 | 바닥 그림 | 731px | 1024px |
| 11 | 화면 아래에 고정한 메뉴 | 787px | 844px |

여백 단위, 좌우 여백, 글자 크기, 누르는 칸은 이 값을 써요. [`src/styles/tokens.css` 67~69줄](src/styles/tokens.css#L67-L69), [`src/styles/tokens.css` 86줄](src/styles/tokens.css#L86), [`src/styles/tokens.css` 88줄](src/styles/tokens.css#L88), [`src/styles/tokens.css` 96줄](src/styles/tokens.css#L96)

```css
  --fs-caption: 0.8125rem;  /* 13 */
  --fs-small: 0.875rem;     /* 14 */
  --fs-body: 1rem;          /* 16 */
  --touch: 2.75rem;         /* 최소 터치 영역 44 */
  --page-x: 1.25rem;        /* 화면 좌우 여백 20 (태블릿 세로 24, 가로 32) */
  --sp-1: 0.25rem; --sp-2: 0.5rem; --sp-3: 0.75rem; --sp-4: 1rem;
```

폭 390px에서는 한 줄로 쌓고 메뉴를 화면 아래에 붙여요. 폭 820px에서는 본문을 640px로 묶어 가운데에 두고, 폭 1180px에서는 왼쪽에 방, 오른쪽에 메뉴와 칸을 나란히 둬요. [`src/styles/app.css` 616줄](src/styles/app.css#L616), [`src/styles/app.css` 532줄](src/styles/app.css#L532), [`src/styles/app.css` 551줄](src/styles/app.css#L551)

<a id="screen-check"></a>

**화면을 재 본 값**

2027년 1월 2일에 빌드한 화면을 Chrome으로 쟀어요. 휴대폰 크기로 흉내 낸 화면이고, 실제 휴대폰에서 잰 값은 아니에요. 앞의 네 줄은 `npm run measure`가 낸 값이고 페이지마다 나눈 표는 DESIGN.md에 있어요. 나머지는 따로 쟀어요.

| 잰 것 | 값 |
|---|---|
| 폭 320, 390, 820, 1180, 1280px에서 가로 넘침. 일곱 쪽, 밝은 화면과 어두운 화면 | 0px |
| 가장 낮은 글자 대비, 일곱 쪽 | 밝은 화면 4.71, 어두운 화면 5.66 |
| 가장 작은 글자 | 12px |
| 가장 낮은 누르는 칸 | 44px |
| 느린 연결(초당 200KB, CPU 4배 느리게)에서 첫 글자가 보이는 때(세 번 잰 가운데값) | 1.8초 |
| 같은 조건에서 화면이 밀린 정도(CLS) | 0.001 |
| PC 3D를 1920 x 1080으로 돌릴 때 한 장면(Intel UHD 620, 180장면의 가운데값) | 16.7ms, 초당 60번 |

꾸밈 파일에 그라데이션, 이모지, 한쪽 색 띠, 유리 효과는 없어요. 3D 방의 그늘에 쓴 그라데이션 하나와, 세는 명령은 [DESIGN.md](DESIGN.md#쓰지-않은-것)에 적었어요.

### 매주 갱신

- **새 주 확인:** GitHub Actions가 매일 아침 6시 17분쯤 GenRank에 새 주가 나왔는지 보도록 예약했어요. [`.github/workflows/weekly.yml` 7줄](.github/workflows/weekly.yml#L7)
- **새 주가 나오면:** 답변을 받아 저장하고, 순위와 좁은 방의 수를 다시 계산해 올려요. 시험이 실패하면 지난주 결과가 남아요. [`.github/workflows/weekly.yml` 29~68줄](.github/workflows/weekly.yml#L29-L68)

### 페이지마다 다른 제목, 설명, 공유 그림

2027년 1월 2일에 확인한 값이에요. 순위나 계약이 바뀌면 설명도 바뀌어요.

| 주소 | title | description | og:image |
|---|---|---|---|
| `/` | 누워보기: AI 추천 살림으로 해 보는 원룸 가구 배치 | AI가 추천한 침대, 냉장고, 소파를 방에 실제 크기로 놓아 보고 누워 봐요. 방은 내 보증금과 월세로 구할 원룸 크기예요. 출처 GenRank.com, 국토교통부 실거래가. | `/og/home.png` |
| `/how` | 원룸 크기와 살림 자리를 계산한 방법 | 실거래가 계약에서 방 크기를 구하고 AI 추천 살림 6개를 놓는 기준이에요. 쓴 자료, 문 앞과 통로 기준값, 제품 크기 출처를 적었어요. | `/og/how.png` |
| `/ready` | 자취 준비, AI가 추천한 것 68가지 | 원룸 이사 업체, 전월세 앱, 행거, 이불까지 자취를 시작할 때 묻는 68가지에 AI가 먼저 꼽은 이름이에요. 2026년 53주차 GenRank 결과예요. | `/og/ready.png` |
| `/ready/원룸-행거` | 원룸 행거 추천, AI가 먼저 꼽은 이름 | 원룸 행거, AI가 앞쪽에 꼽은 이름은 유니홈 28mm 튼튼한 이동식 행거, 유니홈 30mm 2단 보강형이에요. AI 5개가 먼저 말한 이름을 견줬어요. | `/og/ready-home-storage-best-shelving-hanger-2.png` |
| `/item/bed` | AI가 추천한 원룸 침대 순위와 크기 | AI가 원룸 침대로 꼽은 1위는 쏠앤까사 루나 고무나무 원목 평상형이에요. 5위까지 침대 크기와 좁은 방의 수를 견줬어요. | `/og/item-bed.png` |
| `/item/bed/쏠앤까사-루나-고무나무-원목-평상형` | 쏠앤까사 루나 고무나무 원목 평상형 크기 120 x 215cm | 쏠앤까사 루나 고무나무 원목 평상형 120 x 215cm. 다른 AI 추천 살림과 함께 놓으면 서울 월세 60만 원 방 3,108건 중 257건이 좁아요. | `/og/item-bed-ff67f0fc.png` |
| `/region` | 지역별 원룸 크기, 같은 월세로 얼마나 넓을까요 | 월세 40만 원 원룸의 가운데 크기는 인천 8.3평, 서울 5.7평이에요. 시군구 157곳의 월세별 방 크기를 견줘 봐요. | `/og/region.png` |
| `/region/seoul-gwanak` | 신림 원룸 크기와 AI 추천 살림 배치 | 신림 월세 60만 원 원룸은 가운데 크기가 전용 5.3평이에요. 월세 40만 원 방 51건 중 24건은 AI 추천 살림을 다 놓기에 좁아요. | `/og/region-seoul-gwanak.png` |

페이지는 모두 257개이고, [sitemap.xml](https://nuwo-bogi.vercel.app/sitemap.xml)에 다 들어 있어요([`src/app/sitemap.ts` 7줄](src/app/sitemap.ts#L7)). 제목, 설명, 공유 그림은 [`src/lib/site.ts` 9~12줄](src/lib/site.ts#L9-L12)의 `meta`가 만들어요. 쓰는 곳은 첫 화면 [`src/app/layout.tsx` 19~20줄](src/app/layout.tsx#L19-L20), 살림 [`src/app/item/[key]/page.tsx` 24줄](src/app/item/%5Bkey%5D/page.tsx#L24), 질문 [`src/app/ready/[ask]/page.tsx` 20줄](src/app/ready/%5Bask%5D/page.tsx#L20), 지역 [`src/app/region/[slug]/page.tsx` 24줄](src/app/region/%5Bslug%5D/page.tsx#L24)이에요. 그림은 [`src/app/og/[file]/route.tsx` 21줄](src/app/og/%5Bfile%5D/route.tsx#L21)에서 그려요.

<br>

![01 방 찾기. 첫 화면과, 지역과 월세를 고르는 화면](.github/readme/01-room.png)

지역, 보증금, 월세를 고르면 그 돈으로 실제 계약된 방의 가운데 크기로 바닥을 그려요. 신림에서 보증금 1,000만 원, 월세 40만 원이면 계약 51건의 가운데 크기인 전용 4.4평(14.5㎡)이에요. 원룸, 분리형 원룸, 투룸, 쓰리룸을 고를 수 있어요.

<br>

![02 놓아 보기. AI 추천 살림 목록, 소파가 남은 결과, 침대를 바꿔 다 들어간 방](.github/readme/02-place.png)

AI가 1위로 꼽은 침대, 냉장고, TV, 소파를 놓으면 이 방에서는 소파가 남아요. 침대를 1위(120 × 215cm)에서 3위(110 × 203cm)로 바꾸면 소파까지 들어가요. 살림마다 GenRank의 해당 질문으로 가는 링크가 있어요.

<br>

![03 3D로 체험하기. 밖에서 본 방, 걸어 들어간 방, 침대에 누워 본 방](.github/readme/03-walk.png)

밖에서 돌려 보고, 내 키의 눈높이로 걸어 다니고, 침대에 누워 천장과 옆을 둘러봐요. 휴대폰에서는 "휴대폰을 움직여 둘러보기"를 켜면, 휴대폰을 움직인 만큼 누운 시선이 따라 돌아요. 아이폰은 먼저 허락을 물어요.

<br>

![04 문 열어 보기. 문이 다 열린 방, 침대를 옮긴 바닥 그림, 옷장 문이 걸린 방](.github/readme/04-door.png)

옷장과 냉장고를 누르면 문이 열려요. 침대를 옮겨 문이 걸리면 빨갛게 보이고, 무엇에 걸려 몇 도까지 열리는지 알려 줘요.

<br>

![05 옵션. 방에 있는 옵션, 베란다가 붙은 원룸, 투룸](.github/readme/05-option.png)

빌트인 세탁기, 옷장, 책상, 에어컨처럼 집에 원래 있는 것은 체크하고, 없는 것은 풀어요. 행거, 서랍장, 틈새 수납장도 더 놓을 수 있고, 가진 살림과 방은 직접 잰 크기로 바꿀 수 있어요.

<br>

![06 이어서 할 일. 이 방에 맞춰 더 볼 것과 방 보러 가는 날 잴 것](.github/readme/06-visit.png)

놓아 본 방에서 그날 잴 것만 뽑아 줘요. 날을 정하면 달력에 넣을 수 있고, 그날 잰 크기로 다시 놓아 봐요. 방은 여섯 개까지 담아 견주고, 주소나 그림으로 같이 볼 사람에게 보낼 수 있어요.

<br>

## 다른 참가작과 다른 점

자취방을 다루는 참가작 가운데에는 내 방을 찍어 같은 돈의 동네 방과 크기를 겹쳐 보는 작품도 있어요. 그 작품이 방과 방을 견준다면, 여기서는 AI가 추천한 살림이 그 방에 다 들어가는지 놓아 보고, 남는 살림이 있으면 바꿀 제품을 찾아요.

AI 추천 순위를 보여 주는 데서 멈추지 않아요. 1위로 꼽힌 침대, 냉장고, TV, 소파를 제조사나 판매처가 적은 크기 그대로 한 방에 같이 놓아 봐요.

방은 지어낸 크기가 아니에요. 고른 동네에서 그 보증금과 월세로 실제 계약된 방의 가운데 크기예요. 그래서 같은 살림이라도 신림 40만 원과 사당 60만 원의 결과가 달라요.

다 안 들어가면 5위 안에서 무엇을 바꾸면 되는지 알려 주고, 3D 방에 들어가 걸어 보고 누워 볼 수 있어요.

## 심사 조건과 코드 위치

| 심사 항목 | 조건 | 화면에서 보이는 것 | 코드 |
|---|---|---|---|
| 독창성 | 다른 참가작과 다른 점 | 추천 살림을 실제 계약된 방 크기에 맞춰 같이 놓고, 그 방에 들어가 누워 봐요. 누운 채로 휴대폰을 움직이면 시선이 따라 움직여요. 위의 [다른 참가작과 다른 점](#다른-참가작과-다른-점)에 적었어요 | [`src/components/Room3D.tsx` 18~19줄](src/components/Room3D.tsx#L18-L19), 휴대폰 움직임 [`src/components/Room3D.tsx` 118~128줄](src/components/Room3D.tsx#L118-L128), [`src/lib/tilt.ts` 25~35줄](src/lib/tilt.ts#L25-L35) |
| 데이터의 새 쓰임 | 다른 데이터와 엮기 | 실거래가 계약의 방에 AI 추천 살림을 놓아 보고 좁은 방을 세요 | [`scripts/build-facts.mjs` 117줄](scripts/build-facts.mjs#L117), [`src/components/Fact.tsx` 8줄](src/components/Fact.tsx#L8) |
| 데이터의 새 쓰임 | 핵심 결과를 API 응답으로 | 처음 놓는 살림과 바꿀 제품이 GenRank 1~5위예요 | [`src/lib/data.ts` 77줄](src/lib/data.ts#L77), [`src/lib/swap.ts` 25줄](src/lib/swap.ts#L25) |
| 데이터의 새 쓰임 | 새 사실과 근거 | 첫 화면의 "신림 월세 40만 원 방 51건 중 24건"과 동네별 막대 | [`src/lib/pages.ts` 72줄](src/lib/pages.ts#L72), [`src/components/Narrow.tsx` 8줄](src/components/Narrow.tsx#L8) |
| 사용자와 문제 | 누가 언제 쓰는지 | 첫 화면 제목 아래 첫 줄 | [`src/components/Hero.tsx` 10줄](src/components/Hero.tsx#L10) |
| 사용자와 문제 | 다시 올 이유 | 첫 화면의 이번 주 순위, 방 보러 가는 날, 담아 둔 방. 자취 준비 목록에서 챙긴 것을 체크해 두고 이어서 봐요 | [`src/components/Again.tsx` 9줄](src/components/Again.tsx#L9), [`src/components/Weekly.tsx` 6줄](src/components/Weekly.tsx#L6), [`src/components/Changed.tsx` 10줄](src/components/Changed.tsx#L10), [`src/components/Took.tsx` 9줄](src/components/Took.tsx#L9), [`src/lib/took.ts` 4줄](src/lib/took.ts#L4) |
| 핵심 기능 | 이어서 할 일 | 다른 순위로 바꾸기, 방 담기와 보내기, 그날 잴 것을 달력에 넣기 | [`src/components/Swaps.tsx` 10줄](src/components/Swaps.tsx#L10), [`src/components/Send.tsx` 20줄](src/components/Send.tsx#L20), [`src/lib/visit.ts` 36줄](src/lib/visit.ts#L36) |
| 디자인과 만듦새 | 휴대폰 화면에 맞추기 | 무엇을 왜 이 순서로 놓았는지와 정한 색, 글자 크기, 여백을 [DESIGN.md](DESIGN.md)에 적었어요. 자리, 가로 넘침, 글자 대비, 누르는 칸은 스크립트로 재요. 위의 [휴대폰 화면](#휴대폰-화면)에도 있어요 | [`scripts/measure.mjs`](scripts/measure.mjs), [`src/styles/app.css` 616줄](src/styles/app.css#L616), [`src/styles/tokens.css` 67~73줄](src/styles/tokens.css#L67-L73) |
| 검색 노출 | 첫 HTML에 내용, 페이지마다 제목과 설명 | 지역, 살림, 제품, 자취 질문마다 따로 열리는 주소 | [`src/lib/pages.ts` 147줄](src/lib/pages.ts#L147), [`src/lib/asks.ts` 7줄](src/lib/asks.ts#L7), [`src/lib/site.ts` 9줄](src/lib/site.ts#L9), [`src/app/sitemap.ts` 7줄](src/app/sitemap.ts#L7) |
| 검색 노출 | 공유 그림 | 페이지마다 그 방과 결과, 또는 AI가 꼽은 이름을 그린 그림 | [`src/app/og/[file]/route.tsx` 21줄](src/app/og/%5Bfile%5D/route.tsx#L21) |
| 검색 노출 | 구조화 데이터 | 제품 크기, 순위, 방 크기 자료, 질문과 답 | [`src/lib/ld.ts` 13~32줄](src/lib/ld.ts#L13-L32) |
| GenRank.com 연결 | GenRank 링크와 측정 주 | 순위와 거기서 센 숫자 옆마다 그 질문의 링크와 주, 이름마다 GenRank의 그 이름 페이지. 화면마다 센 수는 위의 [링크 표](#화면마다-genrank로-가는-링크)에 있어요 | [`src/components/RankCite.tsx` 9줄](src/components/RankCite.tsx#L9), [`src/components/When.tsx` 5줄](src/components/When.tsx#L5), [`src/lib/genrank.ts` 2줄](src/lib/genrank.ts#L2) |
| GenRank.com 연결 | 저장과 주간 갱신 | 매일 아침 새 주를 확인하고, 실패하면 지난주 결과를 둬요 | [`.github/workflows/weekly.yml` 7줄](.github/workflows/weekly.yml#L7) |
| 안정성 | 키 숨기기 | 키는 수집할 때만 환경 변수에서 읽어요. 올리기 전에 파일과 커밋 기록을 검사해요 | [`scripts/lib/genrank.mjs` 27줄](scripts/lib/genrank.mjs#L27), [`scripts/check-keys.mjs` 12줄](scripts/check-keys.mjs#L12) |
| 안정성 | 느린 응답과 실패 | "자료를 가져오고 있어요", "다시 가져오기" 단추. 화면이 멈추면 "다시 해 보기" 단추 | [`src/components/LoadNotice.tsx` 12~13줄](src/components/LoadNotice.tsx#L12-L13), [`src/app/error.tsx` 12줄](src/app/error.tsx#L12) |
| 안정성 | 빈 결과 | 계약이 없는 조건이면 가장 가까운 월세를 권해요 | [`src/components/Planner.tsx` 342줄](src/components/Planner.tsx#L342) |
| 안정성 | 저장이 막힌 브라우저 | 이번 방문 동안은 그대로 쓸 수 있어요 | [`src/lib/store.ts` 14줄](src/lib/store.ts#L14) |

## 자료를 엮어 찾은 것

**신림에서 월세 40만 원으로 계약된 원룸 51건 중 24건은 AI 추천 살림을 다 놓기에 좁아요.**

보증금 1,000만 원 이하, 월세 30만 원 초과 40만 원 이하로 맺은 계약이에요. 서울에서 계약이 30건 이상인 동네와 월세를 모두 견줬을 때 좁은 방의 비율이 가장 높았어요. 가장 잘 놓이는 방 모양으로 세어서 적게 잡은 수예요.

**소파 하나를 빼면 좁은 방이 257건에서 118건으로 줄어요.**

서울에서 보증금 1,000만 원 이하, 월세 50만 원 초과 60만 원 이하로 맺은 계약 3,108건에, AI가 1위로 꼽은 살림 6개를 놓는 데 필요한 크기를 견줬어요. 세탁기는 싱크대 아래에 있다고 보고 뺐어요.

| 놓을 살림 | 놓기에 좁은 방 | 비율 |
|---|---:|---:|
| 6개 모두 | 257건 | 8% |
| 소파를 뺀 5개 | 118건 | 4% |

**월세를 10만 원 더 낸 칸의 방이 늘 더 넓지는 않아요.**

- 같은 시군구에서 이웃한 월세 칸 262쌍을 견주니 98쌍은 2㎡ 이상 넓었고, 33쌍은 2㎡ 이상 좁았어요. 좁아진 쌍 가운데 21쌍은 월세가 높은 칸에 더 새 건물이 많았어요. [`scripts/lib/steps.mjs` 43줄](scripts/lib/steps.mjs#L43)
- 놓아 보는 화면에는 이 중 더 확실한 19쌍만 보여요. 계약을 무작위로 10,000번 다시 뽑아도 95% 넘게 월세가 낮은 칸이 더 넓고, 그 칸의 계약 절반 이상이 같은 해에 지은 건물이 아닌 곳이에요. 누르면 월세를 낮춰 다시 놓아요. 표는 [계산 방법 페이지](https://nuwo-bogi.vercel.app/how#wider)에 있어요. [`src/components/Wider.tsx` 6줄](src/components/Wider.tsx#L6)
- 보증금 1,000만 원 이하로 이미 맺은 원룸 계약이고 넓이만 견줬어요. 건물 나이와 위치, 관리비가 비슷한 방끼리 견준 것은 아니고, 지금 그런 방이 있다는 뜻도 아니에요. [`tests/steps.test.mjs` 14줄](tests/steps.test.mjs#L14)

AI 추천 순위는 [GenRank](https://www.genrank.com/ko-kr) 2026년 53주차 기준이에요. 순위나 계약 자료를 새로 받으면 이 숫자도 다시 계산돼요.

## 받아온 자료와 쓴 방법

자료 세 가지를 이어요. **AI가 무엇을 추천하는지**는 GenRank, **그 돈으로 어떤 방을 구하는지**는 국토교통부 실거래가, **그 제품이 얼마나 큰지**는 제조사와 판매처에서 가져와요. 숫자는 2026년 53주차에 만든 자료 기준이에요.

```mermaid
flowchart LR
  A["GenRank API<br>AI 답변에 나온 이름과 차례"] --> D["순위 계산<br>최근 4주"]
  B["국토교통부 실거래가<br>최근 6개월 월세 계약"] --> E["예산별 방 크기"]
  C["제조사와 판매처<br>제품 크기"] --> F["살림의 실제 크기"]
  D --> G["방에 놓아 보기<br>2D, 3D, 문 열기"]
  E --> G
  F --> G
  D --> H["확인할 것, 자취 준비,<br>지역 추천"]
```

### 1. GenRank

**받아온 것**

| API 경로 | 받은 값 |
|---|---|
| `/runs` | 측정이 끝난 주. 새 주가 나왔는지 볼 때 써요 |
| `/models` | 답변한 AI와 가중치. 전국 질문과 지역 질문이 달라요 |
| `/regions` | GenRank가 재는 지역과, 지역마다 잰 질문 |
| `/questions/results` | 가장 새 주의 질문별 답변. 한 번에 50개까지 묶어 받아요 |
| `/questions/{질문}/results` | 지난 주의 답변을 질문 하나씩 |

답변마다 어떤 AI가 어떤 이름을 몇 번째로 말했는지와 답변 글을 받아요. 질문마다 최근 4주, AI 6개의 답변이라 많으면 24개예요.

**계산한 방법**

1. 한 답변에서 r번째로 나온 이름에 `1 / (1 + log10 r) × AI 가중치 × 100`점을 줘요. [GenRank가 공개한 식](https://www.genrank.com/methodology?hl=ko) 그대로예요.
2. 전국 질문의 가중치는 GPT-6 Luna 25%, Naver AI Briefing 23%, Claude Haiku 5.5 19%, Gemini 3.5 Flash-Lite 16%, Google AI Overviews 9%, Naver AI Tab 8%예요.
3. 최근 4주를 평균해서 순서를 매겨요. 화면에는 순위와 함께 "AI 답변 24개 중 4개"처럼 몇 번 나왔는지 적어요.
4. 답변 글에서는 "배수", "나사", "등기" 같은 낱말이 나온 답변을 세어 확인할 것을 만들어요. 한 번도 안 나온 것은 넣지 않아요.
5. 답변 글은 저장소에 올리지 않아요. 누가 무엇을 몇 번째로 말했는지만 [`data/tally`](data/tally)에, 계산한 결과는 [`data/weeks`](data/weeks)에 둬요.

**쓴 곳: 살림과 확인할 것**

| GenRank 질문 | 쓰는 곳 |
|---|---|
| [튼튼하고 삐걱거리지 않는 침대 프레임 추천해 줘](https://www.genrank.com/ko-kr/q/home-furniture-best-bed-mattress) | 침대. 1위를 놓고, 5위 안에서 바꿔요 |
| [1인 가구용 소형 냉장고 추천해 줘](https://www.genrank.com/ko-kr/q/home-appliances-major-best-refrigerator) | 냉장고 |
| [이동식 TV나 스마트 모니터 추천해 줘](https://www.genrank.com/ko-kr/q/electronics-tvs-best-general-4) | TV |
| [패브릭 소파 좋은 브랜드 추천해 줘](https://www.genrank.com/ko-kr/q/home-furniture-best-sofa) | 소파 |
| [원룸이나 작은 집에 좋은 가구 브랜드는?](https://www.genrank.com/ko-kr/q/furniture-brands-small-apartments-ko) | 옷장, 책상 브랜드 |
| [세탁기 건조기 일체형 괜찮은 제품 추천해 줘](https://www.genrank.com/ko-kr/q/home-appliances-major-best-washing-machine) | 세탁건조기. 빌트인 세탁기가 없는 방에 놓아요 |
| [원룸에 달기 좋은 가성비 벽걸이 에어컨 추천해 줘](https://www.genrank.com/ko-kr/q/home-appliances-major-transactional-air-conditioner) | 벽걸이 에어컨의 크기를 고른 근거 |
| [사회초년생이 자취하기 좋은 동네 추천해 줘](https://www.genrank.com/ko-kr/q/realestate-best-general) | 서울 지역 페이지의 "자취하기 좋은 동네" 순위 |
| [사회초년생이 원룸 구할 때 이용하기 좋은 부동산 중개 서비스 추천해 줘](https://www.genrank.com/ko-kr/q/realestate-agents-best-studio-rental) | 계약 전에 확인할 것 |
| [원룸 이사 비용 저렴한 업체 어디야?](https://www.genrank.com/ko-kr/q/logistics-moving-transactional-small-moving) | 이사 견적에서 확인할 것 |

옷장과 책상, 소파는 AI가 브랜드까지만 말해요. 그 브랜드의 제품 하나를 골라 실제 치수로 그리고, 화면에 그렇게 적어요.

<details>
<summary><b>AI 답변에서 센 확인할 것 13가지</b></summary>

| 확인할 것 | 이야기한 답변 |
|---|---|
| 냉장고 문이 열릴 자리까지 재기 | 24개 중 11개 |
| 냉장고 뒤와 옆에 띄울 간격 보기 | 24개 중 4개 |
| 침대 옆이면 냉장고 소음 후기 읽기 | 24개 중 10개 |
| 세탁기 배수구 위치 재기 | 24개 중 7개 |
| 세탁기 놓을 자리의 폭과 깊이 재기 | 24개 중 9개 |
| 침대를 조립한 뒤 나사 조이기 | 24개 중 16개 |
| 책상과 옷장을 직접 조립하는지 보기 | 24개 중 18개 |
| 가구가 엘리베이터에 실리는지 재기 | 24개 중 6개 |
| 소파 커버를 벗겨 빨 수 있는지 보기 | 24개 중 9개 |
| TV 근처에 콘센트가 있는지 보기 | 24개 중 18개 |
| 계약 전에 등기부등본 떼어 보기 | 22개 중 17개 |
| 관리비에 무엇이 들어 있는지 묻기 | 22개 중 13개 |
| 이사 견적에 추가 비용이 들어 있는지 묻기 | 24개 중 21개 |

놓은 살림에 맞는 것만 확인 칸에 보여 줘요. 냉장고를 빼면 냉장고 이야기는 나오지 않아요.

</details>

**쓴 곳: 자취 준비와 이 방에 맞춘 추천**

자취를 준비하며 AI에게 묻는 질문 68개를 받아 [자취 준비](https://nuwo-bogi.vercel.app/ready) 페이지에 차례대로 모았어요. 두 번 이상 나온 이름만 3개까지 적어요. 질문마다 `/ready/원룸-행거` 같은 주소가 따로 있고, 거기에는 5위까지의 순위, AI마다 먼저 말한 이름, 지난주와 달라진 점을 적어요.

질문마다 "챙겼어요"를 체크할 수 있어요. 단계마다 몇 가지를 챙겼는지 보이고, 안 챙긴 것만 골라 볼 수 있어요. 첫 화면에도 얼마나 챙겼는지 보여서 이사 준비를 하다 돌아와 이어서 봐요. 기록은 이 기기에만 남아요.

추천 칸에서는 지금 놓은 방에 맞는 질문을 먼저 보여 줘요. 소파 자리를 못 찾으면 소파베드, 베란다가 있으면 베란다용 선반이 나와요.

<details>
<summary><b>자취 질문 68개 모두 보기</b></summary>

**방 구하기**

- 전월세 매물 앱: [전월세 매물 찾을 때 많이 쓰는 앱 뭐야?](https://www.genrank.com/ko-kr/q/lifestyle-realestate-best-general-2)
- 원룸 중개 서비스: [사회초년생이 원룸 구할 때 이용하기 좋은 부동산 중개 서비스 추천해 줘](https://www.genrank.com/ko-kr/q/realestate-agents-best-studio-rental)
- 전세 사기 걱정을 덜어 주는 중개 서비스: [전세 사기 걱정 덜 수 있는 부동산 중개 서비스 추천해 줘](https://www.genrank.com/ko-kr/q/realestate-agents-best-studio-rental-2)
- 집주인 직거래 앱: [집주인 직거래 매물 많은 부동산 앱 추천해 줘](https://www.genrank.com/ko-kr/q/realestate-agents-transactional-proptech-agent)
- 사회초년생이 자취하기 좋은 동네: [사회초년생이 자취하기 좋은 동네 추천해 줘](https://www.genrank.com/ko-kr/q/realestate-best-general)
- 신혼부부가 살기 좋은 동네: [신혼부부가 살기 좋은 동네 어디야?](https://www.genrank.com/ko-kr/q/realestate-best-general-2)
- 보증금이 적게 드는 셰어하우스: [보증금 적게 드는 셰어하우스 브랜드 추천해 줘](https://www.genrank.com/ko-kr/q/realestate-coliving-transactional-general)
- 직장인이 살기 좋은 기업형 임대주택: [직장인이 살기 좋은 기업형 임대주택 브랜드 추천해 줘](https://www.genrank.com/ko-kr/q/realestate-coliving-best-general-3)

**이사하기**

- 원룸 이사 업체: [원룸 이사 비용 저렴한 업체 어디야?](https://www.genrank.com/ko-kr/q/logistics-moving-transactional-small-moving)
- 포장이사 업체: [포장이사 견적 합리적인 이삿짐센터 추천해 줘](https://www.genrank.com/ko-kr/q/logistics-moving-transactional-packing-moving)
- 반포장이사 업체: [반포장이사 잘하는 업체 추천해 줘](https://www.genrank.com/ko-kr/q/logistics-moving-best-packing-moving-3)
- 보관이사 업체: [보관이사 잘하는 업체 추천해 줘](https://www.genrank.com/ko-kr/q/logistics-moving-best-storage-moving)
- 짐 맡기는 창고: [월 이용료 저렴한 셀프스토리지 어디야?](https://www.genrank.com/ko-kr/q/logistics-storage-transactional-general)
- 방 재는 레이저 거리측정기: [셀프 인테리어용 레이저 거리측정기 추천해 줘](https://www.genrank.com/ko-kr/q/home-tools-best-laser-measure)
- 입주 청소 업체: [입주 청소 비용 합리적인 업체 추천해 줘](https://www.genrank.com/ko-kr/q/home-cleaning-transactional-move-in-cleaning)
- 원룸 방역 업체: [원룸 방역 잘해주는 업체 추천해 줘](https://www.genrank.com/ko-kr/q/home-pest-control-best-one-room)
- 집 인터넷 통신사: [집 인터넷 설치하려는데 어느 통신사가 좋아?](https://www.genrank.com/ko-kr/q/telecom-best-general-3)
- 도어락 교체 업체: [도어락 교체 비용 저렴한 업체 어디야?](https://www.genrank.com/ko-kr/q/home-locksmith-transactional-general)
- 1인 가구 보안 서비스: [1인 가구가 쓰기 좋은 홈시큐리티 서비스 추천해 줘](https://www.genrank.com/ko-kr/q/home-security-best-single-household)
- 에어컨 옮겨 다는 업체: [에어컨 이전 설치 비용 합리적인 업체 추천해 줘](https://www.genrank.com/ko-kr/q/home-hvac-transactional-relocation)
- 가구 조립을 대신 해 주는 서비스: [가구 조립이나 벽걸이 설치 대신 해 주는 서비스 뭐 있어?](https://www.genrank.com/ko-kr/q/furniture-assembly-wall-mounting-services)
- 큰 쓰레기 수거 앱: [큰 쓰레기 버릴 때 쓰기 편한 수거 앱 뭐 있어?](https://www.genrank.com/ko-kr/q/bulky-waste-pickup-apps)
- 중고거래 앱: [중고거래 앱 뭐가 좋아?](https://www.genrank.com/ko-kr/q/ecommerce-best-general-2)

**가구 더 고르기**

- 작은 집에 좋은 가구 브랜드: [원룸이나 작은 집에 좋은 가구 브랜드는?](https://www.genrank.com/ko-kr/q/furniture-brands-small-apartments-ko)
- 소파베드: [손님 왔을 때 펴서 쓰기 좋은 소파베드 추천해 줘](https://www.genrank.com/ko-kr/q/sofa-beds-for-guests)
- 1인용 리클라이너: [1인용 리클라이너 추천해 줘](https://www.genrank.com/ko-kr/q/single-recliner-chairs)
- 원룸 행거: [원룸에 쓰기 좋은 튼튼한 행거 추천해 줘](https://www.genrank.com/ko-kr/q/home-storage-best-shelving-hanger-2)
- 옷장 정리용품: [옷장 공간 활용에 좋은 정리용품 브랜드는?](https://www.genrank.com/ko-kr/q/closet-organizer-brands-maximizing-space)
- 틈새 수납장: [틈새 수납장 괜찮은 거 추천해 줘](https://www.genrank.com/ko-kr/q/home-storage-best-gap-storage)
- 베란다용 조립식 선반: [베란다 창고 정리용 조립식 선반 추천해 줘](https://www.genrank.com/ko-kr/q/home-storage-best-shelving-hanger)
- 벽을 안 뚫는 욕실 선반: [무타공 욕실 선반 추천해 줘](https://www.genrank.com/ko-kr/q/home-storage-best-bathroom-storage)
- 리빙박스: [튼튼한 리빙박스 브랜드 추천해 줘](https://www.genrank.com/ko-kr/q/home-storage-best-living-box)
- 가성비 매트리스: [가성비 좋은 매트리스는?](https://www.genrank.com/ko-kr/q/affordable-mattresses-ko)
- 토퍼: [토퍼 매트리스 추천해 줘](https://www.genrank.com/ko-kr/q/home-mattresses-best-topper)
- 허리에 좋은 의자: [허리에 좋은 사무용 의자 추천해 줘](https://www.genrank.com/ko-kr/q/home-furniture-best-office-chair)
- 높낮이 조절 책상: [높낮이 조절되는 책상 어느 브랜드가 좋아?](https://www.genrank.com/ko-kr/q/height-adjustable-desks)
- 서랍장: [튼튼한 서랍장 브랜드 추천해 줘](https://www.genrank.com/ko-kr/q/sturdy-chest-of-drawers)
- 4인용 식탁: [4인용 식탁 예쁜 브랜드 추천해 줘](https://www.genrank.com/ko-kr/q/home-furniture-best-dining-table)
- 거실장: [거실장 예쁜 브랜드 뭐 있어?](https://www.genrank.com/ko-kr/q/living-room-tv-cabinets)
- 가구와 소품 쇼핑 앱: [가구랑 인테리어 소품 사기 좋은 쇼핑 앱 추천해 줘](https://www.genrank.com/ko-kr/q/ecommerce-shopping-best-general-6)

**가전 더 고르기**

- 원룸 벽걸이 에어컨: [원룸에 달기 좋은 가성비 벽걸이 에어컨 추천해 줘](https://www.genrank.com/ko-kr/q/home-appliances-major-transactional-air-conditioner)
- 창문형 에어컨: [창문형 에어컨 괜찮은 브랜드 추천해 줘](https://www.genrank.com/ko-kr/q/home-air-best-portable)
- 원룸용 소형 정수기: [원룸에 두기 좋은 소형 냉온정수기 추천해 줘](https://www.genrank.com/ko-kr/q/home-water-purifiers-best-general-5)
- 자취방 빔프로젝터: [자취방에서 쓰기 좋은 빔프로젝터 추천해 줘](https://www.genrank.com/ko-kr/q/electronics-projectors-best-general)
- 제습기: [제습기 어디 브랜드가 좋아?](https://www.genrank.com/ko-kr/q/home-air-best-humidity)
- 서큘레이터: [서큘레이터 추천해 줘](https://www.genrank.com/ko-kr/q/home-air-best-fan)
- 온수매트: [온수매트 좋은 브랜드 추천해 줘](https://www.genrank.com/ko-kr/q/home-air-best-heating)
- 가벼운 무선청소기: [가벼운 무선청소기 추천해 줘](https://www.genrank.com/ko-kr/q/home-vacuums-best-cordless-stick-2)
- 5만 원 이하 에어프라이어: [5만원 이하 가성비 에어프라이어 추천해 줘](https://www.genrank.com/ko-kr/q/home-appliances-small-transactional-air-fryer)
- 압력밥솥: [IH 압력밥솥 추천해 줘](https://www.genrank.com/ko-kr/q/home-appliances-small-best-rice-cooker)
- 인덕션: [인덕션 전기레인지 추천해 줘](https://www.genrank.com/ko-kr/q/home-appliances-major-best-induction)
- 1인 가구 음식물처리기: [1인 가구용 음식물처리기 추천해 줘](https://www.genrank.com/ko-kr/q/home-appliances-small-best-food-disposer)
- 의류관리기: [의류관리기 어디 제품이 좋아?](https://www.genrank.com/ko-kr/q/home-appliances-major-best-clothing-care)
- 가전 렌탈 회사: [렌탈료 저렴한 가전 렌탈 회사 뭐 있어?](https://www.genrank.com/ko-kr/q/rental-transactional-general)

**살면서 쓸 것**

- 코인빨래방: [코인빨래방 프랜차이즈 어디가 좋아?](https://www.genrank.com/ko-kr/q/home-laundry-best-general-5)
- 집 앞까지 오는 세탁 서비스: [집 앞까지 수거해 가는 세탁 서비스 추천해 줘](https://www.genrank.com/ko-kr/q/home-laundry-best-general-2)
- 가성비 이불과 침구: [가성비 좋은 침구는?](https://www.genrank.com/ko-kr/q/bedding-brands-offer-value-money-ko)
- 목이 편한 베개: [목 편한 베개 브랜드 추천해 줘](https://www.genrank.com/ko-kr/q/home-bedding-best-pillow)
- 암막 커튼: [암막 커튼 추천해 줘](https://www.genrank.com/ko-kr/q/home-decor-best-curtain)
- 책상 스탠드: [눈 안 아픈 공부용 스탠드 추천해 줘](https://www.genrank.com/ko-kr/q/home-lighting-best-desk-lamp)
- 침실 무드등: [침실 무드등 괜찮은 거 추천해 줘](https://www.genrank.com/ko-kr/q/home-lighting-best-mood-light)
- 작은 집 소품 브랜드: [작은 집 꾸미기에 좋은 인테리어 소품 브랜드는?](https://www.genrank.com/ko-kr/q/home-decor-brands-small-apartments)
- 3만 원 이하 공구 세트: [3만원 이하 가정용 공구 세트 추천해 줘](https://www.genrank.com/ko-kr/q/home-tools-transactional-hand-tools)
- 필터 샤워기: [녹물 걸러주는 필터 샤워기 추천해 줘](https://www.genrank.com/ko-kr/q/home-bath-fixtures-best-general-3)
- 곰팡이 제거제: [곰팡이 제거제 효과 좋은 거 추천해 줘](https://www.genrank.com/ko-kr/q/home-cleaning-best-mold-remover)
- 자취생 간편식: [자취생이 쟁여두기 좋은 가성비 간편식 추천해 줘](https://www.genrank.com/ko-kr/q/food-instant-transactional-solo-meal)
- 자취 요리 채널: [자취 요리 알려주는 채널 추천해 줘](https://www.genrank.com/ko-kr/q/recipes-best-general-3)
- 새벽배송 장보기: [새벽배송 장보기 어디가 좋아?](https://www.genrank.com/ko-kr/q/food-best-general)

</details>

**쓴 곳: 지역 페이지**

부동산 중개업소, 청소, 맛집, 카페, 헬스장, 스터디카페 질문 6가지를 GenRank가 재는 지역 75곳에서 받아요. 시군구 256곳 가운데 57곳은 그 지역의 값을, 80곳은 부산 전체처럼 더 넓은 지역의 값을 쓰고 그렇게 적어요. 잰 값이 없는 119곳에는 추천을 보여 주지 않아요.

### 2. 국토교통부 실거래가

**받아온 것.** 공공데이터포털의 연립다세대, 오피스텔 전월세 자료를 전국 시군구 256곳에서 2026년 7월부터 12월까지 받았어요. 주소는 `https://apis.data.go.kr/1613000/RTMSDataSvcRHRent`(연립다세대)와 `https://apis.data.go.kr/1613000/RTMSDataSvcOffiRent`(오피스텔)이고, 시군구와 달마다 [`scripts/collect-rent.mjs`](scripts/collect-rent.mjs)가 받아요. 모두 234,187건이고, 전용면적, 보증금, 월세, 지은 해를 써요.

**계산한 방법**

1. 재계약은 새로 방을 구하는 값이 아니라서 빼요. 남은 계약은 184,694건이에요.
2. 고른 보증금 이하이고, 월세가 고른 값에서 10만 원 아래까지인 계약을 모아요. 월세 40만 원이면 30만 원 초과 40만 원 이하예요.
3. 계약 기록에는 방 개수가 없어서 전용 33㎡까지를 원룸, 50㎡까지를 투룸, 그보다 크면 쓰리룸으로 봐요.
4. 전용면적을 줄 세워 가운데 값을 구하고, 화장실, 주방, 현관 몫을 뺀 바닥을 그려요.
5. 살림을 다 놓는 데 필요한 가장 작은 크기를 구해서, 그보다 작은 계약을 "좁은 방"으로 세요.

**쓴 곳.** 첫 화면의 방 크기, 지역 페이지의 월세별 크기, "51건 중 적어도 24건은 다 놓기에 좁아요" 같은 문장에 써요. 계약이 10건보다 적으면 적다고 알려요. 공개한 [계약 목록](data/contracts.json.gz)에는 동 이름과 계약 날짜를 넣지 않았어요.

### 3. 제품 크기

**받아온 것.** GenRank에서 AI가 추천한 제품과, 추천한 브랜드에서 고른 제품의 가로, 깊이, 높이, 문을 연 깊이를 제조사나 판매처 페이지에서 하나씩 확인했어요. 확인한 제품은 23개이고, 출처 주소와 확인한 날짜를 [`data/sizes.json`](data/sizes.json)에 함께 적었어요.

**쓴 곳.** 2D와 3D 그림, 문을 여는 자리, 제품끼리 크기 비교에 써요. 믿을 만한 크기를 못 찾은 13개는 짐작해서 넣지 않고 "크기 확인 전"이라고 적은 뒤 계산에서 빼요.

### 4. 방을 그릴 때 참고한 자료

| 참고한 것 | 쓴 곳 |
|---|---|
| LH 행복주택 평면 12개의 면적표 | 분리형 원룸의 주방과 욕실 넓이 |
| 방을 구하는 광고 사진 66곳 | 싱크대 아래 세탁기를 기본으로 두기. 사진은 저장소에 없어요 |
| 광고에 적힌 옵션을 본 원룸 32곳 | 옷장(22곳), 책상(15곳)을 처음부터 있는 것으로 두기 |

직접 고른 광고라 전체 방의 비율은 아니에요. 옵션은 화면에서 켜고 끌 수 있어요. 화장실, 주방, 천장 높이처럼 어림한 값은 모두 [`data/assumptions.json`](data/assumptions.json)과 [계산 방법](https://nuwo-bogi.vercel.app/how) 페이지에 적었어요.

### 5. 새 자료로 바꾸는 방법

GenRank에 새 주가 나왔으면 답변과 계약을 새로 받아 다시 계산하고, 시험과 점검을 모두 통과할 때만 올려요. 계약을 새로 받지 못하면 저장해 둔 목록으로 계산하고, 시험이나 점검이 하나라도 실패하면 지난주 결과가 그대로 남아요. API 키는 자료를 모을 때만 쓰고, 화면과 브라우저 코드에는 들어가지 않아요.

## 자리를 찾는 방법

1. 살림마다 문을 열 자리와 앉을 자리를 두고, 폭 50cm 통로를 남겨요.
2. 벽과 다른 살림에 붙여 가며 여러 순서로 놓아 봐요.
3. 다 놓이지 않으면 하나씩 빼 보고, AI 추천 5위 안에서 바꾸면 들어가는 제품을 찾아요.
4. 문은 경첩에서 1도씩 돌려 다른 살림이나 벽에 처음 닿는 각도를 찾아요.

계산은 화면이 멈추지 않게 따로 돌려요. 3D는 처음 열 때만 받아요. 기준값은 모두 [`data/assumptions.json`](data/assumptions.json)과 서비스의 `/how` 페이지에 공개해요.

## 실행하기

Node.js 22 이상이 필요해요. 모아 둔 자료가 들어 있어서 **API 키 없이 바로 실행돼요.**

```bash
npm ci
npm run dev
```

http://localhost:3210 을 열면 돼요.

| 명령 | 하는 일 |
|---|---|
| `npm run build` | 정적 페이지를 `out/`에 만들기 |
| `npm run preview` | 만든 페이지 보기(http://localhost:3211) |
| `npm test` | 자리 찾기, 문 열기, 숫자, 페이지 확인(빌드한 뒤에) |
| `npm run check:pages` | 모든 페이지의 링크, 제목, 공유 그림 확인 |
| `npm run measure` | 빌드한 화면을 Chrome으로 재서 DESIGN.md의 표 바꾸기 |
| `npm run check:keys` | 파일과 커밋 기록에 키가 없는지 확인 |

<details>
<summary><b>자료를 새로 받을 때</b></summary>

`.env.example`을 `.env.local`로 복사하고 키를 넣어요. `.env.local`은 저장소에 올라가지 않아요.

| 이름 | 쓰는 곳 |
|---|---|
| `GENRANK_API_KEY` | GenRank API |
| `DATA_GO_KR_KEY` | 공공데이터포털 실거래가 API |
| `SITE_URL` | 배포 주소. Vercel에서는 비워 두면 Vercel 주소를 써요 |
| `GOOGLE_SITE_VERIFICATION`, `NAVER_SITE_VERIFICATION` | 검색 등록 확인용 태그. 없으면 태그를 넣지 않아요 |

```bash
npm run collect:genrank
npm run collect:rent
npm run facts
npm run build
```

</details>

3D를 못 여는 브라우저에서는 까닭과 다시 여는 방법을 알려 주고, 위에서 본 그림은 그대로 쓸 수 있어요.

<details>
<summary><b>폴더</b></summary>

| 폴더 | 담긴 것 |
|---|---|
| `src/app` | 페이지. 첫 화면, 지역, 품목, 제품, 계산 방법 |
| `src/components` | 화면 부품 |
| `src/lib` | 자리 찾기, 문 열기, 바꿀 제품 찾기 |
| `src/three` | 3D 방과 살림 |
| `data` | 주별 집계, 계약 집계, 제품 크기, 기준값 |
| `scripts` | 자료 모으기와 검사 |
| `tests` | 테스트 |

</details>

## 미리 알아 둘 것

- 지난 계약 기록이라 지금 나온 매물과 달라요.
- 방 모양과 화장실, 주방 자리는 어림해서 그린 것이고 실제 도면이 아니에요.
- 옷장, 책상, 소파는 AI가 브랜드까지만 추천해요. 그 브랜드의 제품 하나를 골라 실제 치수로 그렸어요.
- 좁은 방은 가장 잘 놓이는 방 모양을 기준으로 셌어요. 이보다 조금 넓은 방도 모양에 따라 다 못 놓을 수 있어요.
- 자리를 못 찾았다고 절대 안 들어간다는 뜻은 아니에요. 직접 옮겨 보면 될 수도 있어요.
- 계약 기록에는 방 개수가 없어요. 전용 33㎡까지를 원룸, 50㎡까지를 투룸으로 봤어요. 분리형인지도 적혀 있지 않아서, 분리형 원룸은 원룸 계약의 크기를 방과 주방으로 나눠 그려요.
- 천장 높이는 230cm로, 옷장 문짝 수와 냉장고 경첩 방향은 어림해서 그려요.
- AI 추천 순위는 AI 답변에 자주, 앞쪽에 나온 정도예요. 제품이 좋다는 보증은 아니에요.

## AI 도구를 쓴 범위

Claude Code로 코드와 시험, 화면 문구 초안, 자료 조사를 했어요. 3D 방과 가구 모양은 Claude의 3D Builds로 만들어 코드로 옮겼고, 화면은 dangto-design 스킬의 규칙을 따랐어요. 주제와 쓰는 사람, 2D로 놓고 3D로 체험하는 순서, 옵션과 집 종류, 첫 화면 구성은 사람이 정했어요.

로고와 앱 아이콘: ChatGPT 이미지 생성

[시연 영상](https://youtu.be/7JmaAfyqv2c)은 실제 서비스를 녹화한 화면이에요. 녹화는 Codex의 Capture로, 편집은 HyperFrames와 FFmpeg로 했고, 자막 배치와 확대, 검수를 AI가 도왔어요.

## 만든 것과 출처

Next.js, React, TypeScript, [three.js](https://threejs.org/), [Pretendard](https://github.com/orioncactus/pretendard)로 만들었어요.

출처: [GenRank.com](https://www.genrank.com/ko-kr) 2026년 53주차, [국토교통부 실거래가](https://rt.molit.go.kr/) 2026년 7월부터 12월까지

시연 영상의 음악: "Montauk Point" Kevin MacLeod ([incompetech.com](https://incompetech.com)), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). 영상 전체에 깔았고, 곡의 두 부분을 잘라 이어 붙인 뒤 끝에서 소리를 줄였어요.
