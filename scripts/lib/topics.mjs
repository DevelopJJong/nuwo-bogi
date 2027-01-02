// 확인할 것 목록. AI 답변 원문에서 이 이야기가 나온 답변을 센다. 하나도 없으면 화면에 넣지 않는다.
// needs: 이 살림 가운데 하나라도 방에 놓았을 때 보여 준다. 비어 있으면 늘 보여 준다.
// about: 답변이 실제로 말한 것. "24개 중 9개가 배수구를 말했어요"처럼 쓴다.
export const TOPICS = [
  { id: 'fridge-door', q: 'fridge', needs: ['fridge'], title: '냉장고 문이 열릴 자리까지 재기', about: '문 여는 자리나 방향을', words: /(문|도어)(이|을|를)?[^.\n]{0,8}(열릴|열리는|여는|열 공간|열림|여닫|개폐)/ },
  { id: 'fridge-back', q: 'fridge', needs: ['fridge'], title: '냉장고 뒤와 옆에 띄울 간격 보기', about: '띄울 간격을', words: /(뒤|옆|벽)[^.\n]{0,18}(여유|띄우|띄워|간격|떨어)|방열/ },
  { id: 'fridge-noise', q: 'fridge', needs: ['fridge'], title: '침대 옆이면 냉장고 소음 후기 읽기', about: '소음을', words: /(?<!저|무)소음/ },
  { id: 'washer-drain', q: 'washer', needs: ['washer'], title: '세탁기 배수구 위치 재기', about: '배수 위치를', words: /배수/ },
  { id: 'washer-size', q: 'washer', needs: ['washer'], title: '세탁기 놓을 자리의 폭과 깊이 재기', about: '설치 공간 확인을', words: /실측|설치[^.\n]{0,14}(공간|자리|장소)[^.\n]{0,24}(확인|재|측정|체크)/ },
  { id: 'bed-screw', q: 'bed', needs: ['bed'], title: '침대를 조립한 뒤 나사 조이기', about: '나사나 볼트를', words: /나사|볼트/ },
  { id: 'furniture-assemble', q: 'furniture', needs: ['desk', 'wardrobe'], title: '책상과 옷장을 직접 조립하는지 보기', about: '조립을', words: /조립/ },
  { id: 'furniture-carry', q: 'furniture', needs: ['desk', 'wardrobe'], title: '가구가 엘리베이터에 실리는지 재기', about: '엘리베이터나 반입을', words: /반입|엘리베이터/ },
  { id: 'sofa-cover', q: 'sofa', needs: ['sofa'], title: '소파 커버를 벗겨 빨 수 있는지 보기', about: '커버 분리나 세탁을', words: /커버[^.\n]{0,16}(분리|세탁|벗|교체)/ },
  { id: 'tv-power', q: 'tv', needs: ['tv'], title: 'TV 근처에 콘센트가 있는지 보기', about: '콘센트나 전원 연결을', words: /콘센트|전원[^.\n]{0,8}(연결|케이블|선|코드|필요)/ },
  { id: 'rental-register', q: 'rental', needs: [], title: '계약 전에 등기부등본 떼어 보기', about: '등기를', words: /등기/ },
  { id: 'rental-fee', q: 'rental', needs: [], title: '관리비에 무엇이 들어 있는지 묻기', about: '관리비를', words: /관리비/ },
  { id: 'moving-extra', q: 'moving', needs: [], title: '이사 견적에 추가 비용이 들어 있는지 묻기', about: '추가 비용을', words: /추가 ?(비용|요금|금)|사다리차/ },
];

// 방 크기나 놓을 자리를 재거나 확인하라고 한 답변. 놓을 자리를 가리키는 말 뒤, 같은 문장 안에 재거나 확인하라는 말이 와야 센다.
// 2026년 53주차의 답변 120개를 하나씩 읽고 가려 둔 것과 견줘, 센 답변이 모두 같게 맞췄다. 확인할 것 목록이 아니라 표로 보여 주므로 0개도 남긴다.
const SPOT = /방 ?크기|천장 높이|벽면 폭|공간 ?치수|여유를 미리|(?:설치|배치|놓)(?:할|될|을)? ?(?:벽면|공간|자리|곳|장소)(?! ?(?:및|과|와) 소음)|[둘갈] 자[리라의]|[열릴는닫]{1,2} (?:때 필요한 )?(?:여유 )?공간/;
const MEASURE = /재[ 고보두세는면]|잰다|실측|측정|확인|고려/;
const space = new RegExp(`(?:${SPOT.source})(?:(?![다요]\\. )[^\\n]){0,70}?(?:${MEASURE.source})`);
export const SPACE = ['bed', 'sofa', 'tv', 'fridge', 'hanger'].map((q) => ({ id: `${q}-space`, q, words: space }));

/** weeks: 최근 4주 질문 결과, models: 순위 계산에 쓰는 AI. 순위와 똑같이 AI마다 주에 한 번만 센다. */
export function countTopic(topic, weeks, models) {
  const known = new Set(models.map((m) => m.model_id));
  let answers = 0, said = 0;
  for (const q of weeks) {
    if (!q || q.notMeasured) continue;
    const seen = new Set();
    for (const r of q.responses) {
      if (!known.has(r.model_id) || seen.has(r.model_id)) continue;
      seen.add(r.model_id);
      if (r.status !== 'ok') continue;
      answers++;
      if (r.topics ? r.topics.includes(topic.id) : topic.words.test(r.response_text ?? '')) said++;
    }
  }
  return { answers, said };
}
