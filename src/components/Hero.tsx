type Props = { photo?: string; week: string; bed: boolean; finding: boolean; onLie: () => void };

/** 맨 위에 크게 보이는, 살림을 다 놓은 방의 3D 모습. 바탕이 없는 그림이라 어느 폭에서도 방이 잘리지 않는다. 방을 바꿔도 이 그림은 그대로이고, 단추를 누르면 고른 방에 눕는다. */
export function Hero({ photo, week, bed, finding, onLie }: Props) {
  return (
    <div className="hero">
      {photo && <img src={photo} alt="침대, 소파, 책상, 냉장고를 놓은 원룸을 밖에서 본 3D 모습" width={1100} height={1053} fetchPriority="high" />}
      <h1>AI가 추천한 살림, 내 보증금으로 구할 방에 다 들어갈까요?</h1>
      <a className="hero-from" href="https://www.genrank.com/ko-kr">AI 추천 순위 출처<span><b>GenRank.com</b> {week}</span></a>
      <button type="button" className="hero-go" disabled={!bed} onClick={onLie}>{bed ? '누워서 둘러보기' : finding ? '자리를 찾고 있어요' : '침대를 놓으면 누워 봐요'}</button>
    </div>
  );
}
