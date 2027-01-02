// 월세를 한 칸 낮추면 가운데 방이 더 넓은 곳에서만 보이는 한 줄. 누르면 그 월세로 다시 놓는다.
import { gapOf, isNewer, type Step } from '@/lib/steps.ts';
import { josa, manwon } from '@/lib/words.ts';
import { Area } from './Area.tsx';

export function Wider({ step, gu, onPick }: { step: Step | null; gu: string; onPick: (monthly: number) => void }) {
  if (!step) return null;
  const { low, high } = step;
  return (
    <button type="button" className="wider" onClick={() => onPick(low.monthly)}>
      {josa(gu, '은/는')} 월세를 {manwon(high.monthly - low.monthly)} 낮춘 칸의 가운데 방이 <b><Area v={gapOf(step)} /> 더 넓어요</b>(계약 {low.count.toLocaleString('ko')}건).
      {isNewer(step) && ` 이쪽은 더 새 건물이 많아요(지은 해 가운데 ${high.built}년, 저쪽 ${low.built}년).`} 넓이만 견준 값이에요. <span>월세 {manwon(low.monthly)}으로 보기</span>
    </button>
  );
}
