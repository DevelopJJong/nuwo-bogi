// 넓이. 두 단위를 모두 넣어 두고 고른 단위만 보인다(app.css의 data-unit). 어느 페이지에서나 바로 바뀐다.
import { pyeong } from '@/lib/words.ts';

const AFTER = { 를: '을', 는: '은', 가: '이', 로: '으로', 와: '과', 예요: '이에요', 였어요: '이었어요' } as const;
/** j: 바로 뒤에 붙는 말. ㎡와 평에 맞게 바꿔 붙인다(15㎡를, 4.5평을). */
export const Area = ({ v, j }: { v: number; j?: keyof typeof AFTER }) => <><span className="u-m2">{v}㎡{j}</span><span className="u-py">{pyeong(v)}평{j && AFTER[j]}</span></>;
