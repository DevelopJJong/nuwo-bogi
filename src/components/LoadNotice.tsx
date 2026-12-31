// 지역 자료가 늦거나 못 올 때의 안내. 1초가 지나면 가져오는 중이라고 알리고, 15초가 지나거나 연결이 끊기면 다시 가져오기 단추를 보여 준다.
// 시간을 재고 요청을 멈추는 곳은 Planner.tsx의 fetchRegion이다. 그동안 보던 방은 그대로 쓸 수 있다.
export type Load = { slug: string; state: 'waiting' | 'slow' | 'failed'; again: () => void } | null;

/** to: 가져오는 지역, now: 지금 보이는 지역. 계산 방법 페이지에도 같은 글을 쓴다 */
export const slowText = (to: string, now: string) => `${to} 자료를 가져오고 있어요. 아래는 아직 ${now} 방이에요.`;
export const failedText = (to: string, now: string) => `${to} 자료를 가져오지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요. 아래는 아직 ${now} 방이에요.`;

export function LoadNotice({ load, to, now }: { load: Load; to: string; now: string }) {
  return (
    <div role="status">
      {load?.state === 'slow' && <p className="notice">{slowText(to, now)}</p>}
      {load?.state === 'failed' && <div className="notice"><p>{failedText(to, now)}</p><button type="button" className="dt-btn dt-btn--weak" onClick={load.again}>다시 가져오기</button></div>}
    </div>
  );
}
