import { Area } from './Area.tsx';
import { MiniRoom } from './MiniRoom.tsx';
import { areaText } from '@/lib/words.ts';

/** 같은 비율로 그린 방. 올리거나 누르면 표의 평균보다 얼마나 넓은지 보인다. */
export function SizeCompare({ name, area, most, average }: { name: string; area: number; most: number; average: number }) {
  const gap = Math.round((area / average - 1) * 100);
  return (
    <button type="button" className="cmp">
      <MiniRoom area={area} most={most} say={`${name} 원룸 크기 전용 ${areaText(area, 'py')}`} />
      <span className="tip">평균 <Area v={average} />{gap ? `보다 ${Math.abs(gap)}% ${gap > 0 ? '넓어요' : '좁아요'}` : ' 정도예요'}</span>
    </button>
  );
}
