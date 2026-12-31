import type { Metadata, Viewport } from 'next';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import '@/styles/tokens.css';
import '@/styles/controls.css';
import '@/styles/app.css';
import { Logo } from '@/components/Logo.tsx';
import { UnitButton } from '@/components/UnitButton.tsx';
import { items, planner, week } from '@/lib/data.ts';
import { regionIndex } from '@/lib/pages.ts';
import { meta, NAME, SITE } from '@/lib/site.ts';

export const metadata: Metadata = {
  metadataBase: new URL(SITE), applicationName: NAME,
  ...meta('/', `${NAME}: AI가 추천한 살림이 방에 다 들어갈까요`,
    `전국 ${planner.regions.length}개 시군구의 실제 계약 기록으로 내 보증금과 월세에 맞는 방 크기를 찾고, AI가 추천한 침대, 냉장고, 소파를 실제 치수로 놓아 봐요. 출처 GenRank.com, 국토교통부 실거래가.`, 'home'),
};
export const viewport: Viewport = {
  viewportFit: 'cover', colorScheme: 'light dark',
  themeColor: [{ media: '(prefers-color-scheme: light)', color: '#f1f3f6' }, { media: '(prefers-color-scheme: dark)', color: '#121418' }],
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <body>
        {/* 고른 넓이 단위를 그리기 전에 맞춰서 글자가 바뀌어 보이지 않게 한다 */}
        <script dangerouslySetInnerHTML={{ __html: "try{document.documentElement.dataset.unit=JSON.parse(localStorage.getItem('nuwo-bogi:unit'))==='py'?'py':'m2'}catch(e){}" }} />
        <header className="top"><div><a href="/" className="brand"><Logo /><strong>{NAME}</strong></a><span className="top-links"><UnitButton /><a href="/how">계산 방법</a></span></div></header>
        {children}
        <footer className="foot">
          <nav aria-label="다른 페이지">
            <h2>살림별로 보기</h2>
            <ul className="links">{items.map((i) => <li key={i.key}><a href={`/item/${i.key}`}>{i.label}</a></li>)}</ul>
            <h2>지역별로 보기</h2>
            <ul className="links">{regionIndex.map((s) => <li key={s.sido}><a href={`/region#${s.id}`}>{s.sido}</a></li>)}</ul>
          </nav>
          <p>출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a> {week.text}, <a href="https://rt.molit.go.kr/">국토교통부 실거래가</a></p>
          <p>AI 추천 순위는 AI 답변에 자주, 앞쪽에 나온 정도예요. 제품이 좋다는 보증은 아니에요.</p>
        </footer>
      </body>
    </html>
  );
}
