// GenRank가 공개한 식: 한 답변에서 r번째로 나온 이름의 점수 = 1 / (1 + log10 r) × AI 가중치 × 100
// 최근 4주 답변의 평균을 낸다. https://www.genrank.com/methodology?hl=ko 3장
export function rankWindow(weeks, models) {
  const weight = new Map(models.map((m) => [m.model_id, m.weight]));
  const by = new Map();
  let answers = 0, latest = null;
  for (const q of weeks) {
    if (!q || q.notMeasured) continue;
    latest ??= q;
    const seenModel = new Set();
    for (const r of q.responses) {
      const w = weight.get(r.model_id);
      if (!w || seenModel.has(r.model_id)) continue;
      seenModel.add(r.model_id);
      if (r.status !== 'ok') continue;
      answers++;
      const seen = new Set();
      for (const e of r.entities) {
        if (!e.rank || seen.has(e.id)) continue;
        seen.add(e.id);
        const o = by.get(e.id) ?? { id: e.id, slug: e.slug, name: e.name, mentions: 0, sum: 0, models: new Set() };
        o.mentions++; o.sum += (w * 100) / (1 + Math.log10(e.rank)); o.models.add(r.model_id);
        by.set(e.id, o);
      }
    }
  }
  const n = weeks.filter((q) => q && !q.notMeasured).length;
  const list = [...by.values()].map(({ sum, models: m, ...o }) => ({ ...o, ai: m.size, score: sum / n }))
    .sort((a, b) => b.score - a.score || b.mentions - a.mentions);
  return { list, answers, weeks: n, asked: n * weight.size, latest };
}
