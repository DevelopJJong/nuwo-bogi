'use client';
import { ShapePlan } from '@/components/Plans.tsx';

/** 화면을 그리다 멈췄을 때 대신 보이는 화면. 머리줄과 아래 출처는 그대로 남는다. 고른 것은 주소에 있어서 화면을 새로 열어도 남는다. */
export default function ErrorPage() {
  return (
    <main className="page">
      <section className="block empty" role="alert">
        <ShapePlan shape="long" />
        <h1>화면을 보여 주지 못했어요</h1>
        <p>화면을 그리다가 문제가 생겼어요. 담아 둔 방은 이 기기에 그대로 있어요.</p>
        <button type="button" className="dt-btn dt-btn--primary" onClick={() => location.reload()}>다시 해 보기</button>
        <a href="/">첫 화면으로 가기</a>
      </section>
    </main>
  );
}
