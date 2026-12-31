// 자취를 준비하며 AI에게 묻는 것. 질문은 GenRank가 재는 것만 쓰고, 순위와 이름은 모두 API 응답에서 나온다.
// now: 지금 놓은 방이 이럴 때 먼저 보여 준다. 두 번째 값은 화면에 적는 까닭이다.

/** 지금 보고 있는 방 */
export type Now = { kind: 1 | 2 | 3; split: boolean; balcony: boolean; built: boolean; closet: boolean; on: string[]; left: string[] };
export type Ask = { slug: string; name: string; now?: [(r: Now) => boolean, string] };
export type Step = { id: string; name: string; say: string; asks: Ask[] };

const one = (r: Now) => r.kind === 1, more = (r: Now) => r.kind > 1;
const has = (id: string) => (r: Now) => r.on.includes(id);
const out = (id: string) => (r: Now) => r.left.includes(id);
const noWasher = (r: Now) => !r.built && !r.on.includes('washer');

export const LIVING: Step[] = [
  { id: 'find', name: '방 구하기', say: '매물 앱, 중개 서비스, 동네', asks: [
    { slug: 'lifestyle-realestate-best-general-2', name: '전월세 매물 앱' },
    { slug: 'realestate-agents-best-studio-rental', name: '원룸 중개 서비스', now: [one, '원룸을 보고 있어요'] },
    { slug: 'realestate-agents-best-studio-rental-2', name: '전세 사기 걱정을 덜어 주는 중개 서비스' },
    { slug: 'realestate-agents-transactional-proptech-agent', name: '집주인 직거래 앱' },
    { slug: 'realestate-best-general', name: '사회초년생이 자취하기 좋은 동네' },
    { slug: 'realestate-best-general-2', name: '신혼부부가 살기 좋은 동네', now: [more, '둘이 살 집을 찾는다면'] },
    { slug: 'realestate-coliving-transactional-general', name: '보증금이 적게 드는 셰어하우스' },
    { slug: 'realestate-coliving-best-general-3', name: '직장인이 살기 좋은 기업형 임대주택' },
  ] },
  { id: 'move', name: '이사하기', say: '이사 업체, 청소, 인터넷, 도어락', asks: [
    { slug: 'logistics-moving-transactional-small-moving', name: '원룸 이사 업체', now: [one, '원룸으로 이사할 때'] },
    { slug: 'logistics-moving-transactional-packing-moving', name: '포장이사 업체', now: [more, '방이 여러 개라 짐이 많을 때'] },
    { slug: 'logistics-moving-best-packing-moving-3', name: '반포장이사 업체' },
    { slug: 'logistics-moving-best-storage-moving', name: '보관이사 업체' },
    { slug: 'logistics-storage-transactional-general', name: '짐 맡기는 창고', now: [(r) => r.left.length > 1, '방에 다 못 놓은 살림이 있어요'] },
    { slug: 'home-tools-best-laser-measure', name: '방 재는 레이저 거리측정기' },
    { slug: 'home-cleaning-transactional-move-in-cleaning', name: '입주 청소 업체' },
    { slug: 'home-pest-control-best-one-room', name: '원룸 방역 업체' },
    { slug: 'telecom-best-general-3', name: '집 인터넷 통신사' },
    { slug: 'home-locksmith-transactional-general', name: '도어락 교체 업체' },
    { slug: 'home-security-best-single-household', name: '1인 가구 보안 서비스' },
    { slug: 'home-hvac-transactional-relocation', name: '에어컨 옮겨 다는 업체' },
    { slug: 'furniture-assembly-wall-mounting-services', name: '가구 조립을 대신 해 주는 서비스' },
    { slug: 'bulky-waste-pickup-apps', name: '큰 쓰레기 수거 앱' },
    { slug: 'ecommerce-best-general-2', name: '중고거래 앱' },
  ] },
  { id: 'furniture', name: '가구 더 고르기', say: '행거, 의자, 매트리스, 수납장', asks: [
    { slug: 'furniture-brands-small-apartments-ko', name: '작은 집에 좋은 가구 브랜드' },
    { slug: 'sofa-beds-for-guests', name: '소파베드', now: [out('sofa'), '소파 자리를 못 찾았어요'] },
    { slug: 'single-recliner-chairs', name: '1인용 리클라이너', now: [out('sofa'), '소파 대신 한 사람 자리만'] },
    { slug: 'home-storage-best-shelving-hanger-2', name: '원룸 행거', now: [(r) => !r.closet && !r.on.includes('wardrobe'), '옷장이 없는 방이에요'] },
    { slug: 'closet-organizer-brands-maximizing-space', name: '옷장 정리용품', now: [(r) => r.closet, '붙박이장이 있어요'] },
    { slug: 'home-storage-best-gap-storage', name: '틈새 수납장', now: [(r) => r.built, '싱크대 옆 좁은 틈에'] },
    { slug: 'home-storage-best-shelving-hanger', name: '베란다용 조립식 선반', now: [(r) => r.balcony, '베란다가 있어요'] },
    { slug: 'home-storage-best-bathroom-storage', name: '벽을 안 뚫는 욕실 선반' },
    { slug: 'home-storage-best-living-box', name: '리빙박스' },
    { slug: 'affordable-mattresses-ko', name: '가성비 매트리스', now: [has('bed'), '침대 틀에는 매트리스가 없어요'] },
    { slug: 'home-mattresses-best-topper', name: '토퍼', now: [(r) => !r.on.includes('bed'), '침대 없이 지낸다면'] },
    { slug: 'home-furniture-best-office-chair', name: '허리에 좋은 의자', now: [has('desk'), '책상을 놓았어요'] },
    { slug: 'height-adjustable-desks', name: '높낮이 조절 책상' },
    { slug: 'vanity-tables-small-rooms', name: '작은 방 화장대' },
    { slug: 'sturdy-chest-of-drawers', name: '서랍장' },
    { slug: 'home-furniture-best-dining-table', name: '4인용 식탁', now: [more, '거실이 있는 집이에요'] },
    { slug: 'living-room-tv-cabinets', name: '거실장', now: [more, '거실이 있는 집이에요'] },
    { slug: 'ecommerce-shopping-best-general-6', name: '가구와 소품 쇼핑 앱' },
  ] },
  { id: 'appliance', name: '가전 더 고르기', say: '에어컨, 정수기, 청소기', asks: [
    { slug: 'home-appliances-major-transactional-air-conditioner', name: '원룸 벽걸이 에어컨' },
    { slug: 'home-air-best-portable', name: '창문형 에어컨' },
    { slug: 'home-water-purifiers-best-general-5', name: '원룸용 소형 정수기' },
    { slug: 'electronics-projectors-best-general', name: '자취방 빔프로젝터', now: [(r) => !r.on.includes('tv'), 'TV를 안 놓았어요'] },
    { slug: 'home-air-best-humidity', name: '제습기', now: [has('rack'), '방에서 빨래를 말려요'] },
    { slug: 'home-air-best-fan', name: '서큘레이터' },
    { slug: 'home-air-best-heating', name: '온수매트' },
    { slug: 'home-vacuums-best-cordless-stick-2', name: '가벼운 무선청소기' },
    { slug: 'home-appliances-small-transactional-air-fryer', name: '5만 원 이하 에어프라이어' },
    { slug: 'home-appliances-small-best-rice-cooker', name: '압력밥솥' },
    { slug: 'home-appliances-major-best-induction', name: '인덕션' },
    { slug: 'home-appliances-small-best-food-disposer', name: '1인 가구 음식물처리기' },
    { slug: 'home-appliances-major-best-clothing-care', name: '의류관리기' },
    { slug: 'rental-transactional-general', name: '가전 렌탈 회사' },
  ] },
  { id: 'live', name: '살면서 쓸 것', say: '이불, 커튼, 빨래, 끼니', asks: [
    { slug: 'home-laundry-best-general-5', name: '코인빨래방', now: [noWasher, '세탁기가 없는 방이에요'] },
    { slug: 'home-laundry-best-general-2', name: '집 앞까지 오는 세탁 서비스', now: [noWasher, '세탁기가 없는 방이에요'] },
    { slug: 'bedding-brands-offer-value-money-ko', name: '가성비 이불과 침구' },
    { slug: 'home-bedding-best-pillow', name: '목이 편한 베개' },
    { slug: 'home-decor-best-curtain', name: '암막 커튼' },
    { slug: 'home-lighting-best-desk-lamp', name: '책상 스탠드' },
    { slug: 'home-lighting-best-mood-light', name: '침실 무드등' },
    { slug: 'home-decor-brands-small-apartments', name: '작은 집 소품 브랜드' },
    { slug: 'home-tools-transactional-hand-tools', name: '3만 원 이하 공구 세트' },
    { slug: 'home-bath-fixtures-best-general-3', name: '필터 샤워기' },
    { slug: 'home-cleaning-best-mold-remover', name: '곰팡이 제거제' },
    { slug: 'food-instant-transactional-solo-meal', name: '자취생 간편식' },
    { slug: 'recipes-best-general-3', name: '자취 요리 채널' },
    { slug: 'food-best-general', name: '새벽배송 장보기' },
  ] },
];
/** 질문마다 따로 여는 주소. 이름을 바꾸면 주소도 바뀐다 */
export const askPath = (name: string) => `/ready/${name.replace(/\s+/g, '-')}`;
export const LIVING_SLUGS = LIVING.flatMap((s) => s.asks.map((a) => a.slug));

/** 이 방에서 먼저 볼 것. 못 놓은 살림이나 베란다처럼 이 방만의 까닭이 앞에 오고, 방 종류는 뒤에 온다. */
export const fitting = (r: Now) => LIVING.flatMap((s) => s.asks).flatMap((a) => (a.now?.[0](r) ? [{ slug: a.slug, name: a.name, why: a.now[1], plain: [one, more].includes(a.now[0]) }] : []))
  .sort((a, b) => Number(a.plain) - Number(b.plain));
