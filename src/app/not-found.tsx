import type { Metadata } from 'next';
import { Icon } from '@/components/icons.tsx';

export const metadata: Metadata = { title: '없는 주소예요', robots: { index: false }, alternates: { canonical: null } };
export default function NotFound() {
  return (
    <main className="page">
      <section className="block empty">
        <Icon name="room" size={32} />
        <h1>이 주소에는 페이지가 없어요</h1>
        <p>주소가 바뀌었거나, 순위에서 빠진 제품일 수 있어요. 방에 살림을 놓는 화면은 그대로 쓸 수 있어요.</p>
        <a className="dt-btn dt-btn--primary" href="/">내 방에 놓아 보기</a>
      </section>
    </main>
  );
}
