/** 일요일에 시작하는 GenRank 주를 화면 표기(2026-52)로 바꾼다. 그 주 월요일의 ISO 주차와 같다. */
export function weekLabel(weekStart) {
  const monday = new Date(`${weekStart}T00:00:00Z`);
  monday.setUTCDate(monday.getUTCDate() + 1);
  const thursday = new Date(monday); thursday.setUTCDate(monday.getUTCDate() + 3);
  const jan1 = Date.UTC(thursday.getUTCFullYear(), 0, 1);
  const n = Math.floor((thursday - jan1) / 864e5 / 7) + 1;
  return `${thursday.getUTCFullYear()}-${String(n).padStart(2, '0')}`;
}
export const weekText = (weekStart) => { const [y, w] = weekLabel(weekStart).split('-'); return `${y}년 ${Number(w)}주차`; };
