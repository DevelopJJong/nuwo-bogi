// 읽을 질문 목록. 순위와 제품 이름은 여기 적지 않는다. 모두 API 응답에서 나온다.
export const ITEM_QUESTIONS = {
  bed: 'home-furniture-best-bed-mattress',
  fridge: 'home-appliances-major-best-refrigerator',
  washer: 'home-appliances-major-best-washing-machine',
  tv: 'electronics-tvs-best-general-4',
  furniture: 'furniture-brands-small-apartments-ko',
  hanger: 'home-storage-best-shelving-hanger-2',
  sofa: 'home-furniture-best-sofa',
  aircon: 'home-appliances-major-transactional-air-conditioner',
  mattress: 'affordable-mattresses-ko',
  topper: 'home-mattresses-best-topper',
  gap: 'home-storage-best-gap-storage',
  chair: 'home-furniture-best-office-chair',
  disposer: 'home-appliances-small-best-food-disposer',
  town: 'realestate-best-general',
  moving: 'logistics-moving-transactional-small-moving',
  rental: 'realestate-agents-best-studio-rental',
  jeonse: 'realestate-agents-best-studio-rental-2',
};
export const REGION_LEAVES = [
  'services-realestate-agents', 'services-home-cleaning', 'places-dining',
  'places-cafes', 'services-fitness-gyms', 'places-study-cafes',
];
export const WINDOW = 4; // GenRank 점수는 최근 4주 답변으로 낸다
