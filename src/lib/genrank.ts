// GenRank에서 그 이름을 모아 보여 주는 페이지. slug는 GenRank API가 답변의 이름마다 주는 값이라 여기서 짓지 않는다.
export const nameUrl = (slug: string) => `https://www.genrank.com/ko-kr/e/${encodeURIComponent(slug)}`;
