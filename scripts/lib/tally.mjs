// 답변 글과 인용 주소는 빼고, 순위 계산에 필요한 것만 남긴 주별 기록. data/tally/{주 시작일}.json
// AI마다 몇 번째로 무엇을 말했는지와, 확인할 것 목록(topics.mjs)에 있는 이야기를 했는지만 적는다.
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { SPACE, TOPICS } from './topics.mjs';
import { ITEM_QUESTIONS } from './questions.mjs';

export const TALLY = 'data/tally';
const json = (p) => readFile(p, 'utf8').then(JSON.parse, (e) => { if (e.code === 'ENOENT') return null; throw e; });

/** 질문 하나의 결과를 줄인다. 같은 AI가 두 번 나오면 순위 계산과 같이 처음 것만 쓴다. */
export function pack(q, slug) {
  if (q.notMeasured) return { notMeasured: true };
  const topics = [...TOPICS, ...SPACE].filter((t) => ITEM_QUESTIONS[t.q] === slug), seen = new Set();
  return {
    text: q.question.text,
    answers: q.responses.filter((r) => !seen.has(r.model_id) && seen.add(r.model_id)).map((r) => ({
      ai: r.model_id, ...(r.status === 'ok' ? {} : { failed: true }),
      said: r.status === 'ok' ? r.entities.filter((e) => e.rank).map((e) => [e.rank, e.id, e.slug, e.name]) : [],
      ...(topics.length ? { topics: topics.filter((t) => t.words.test(r.response_text ?? '')).map((t) => t.id) } : {}),
    })),
  };
}
/** 줄인 기록을 순위 계산(score.mjs)이 읽는 모양으로 되돌린다. */
export const unpack = (p, slug) => (!p || p.notMeasured ? p ?? null : {
  question: { slug, text: p.text },
  responses: p.answers.map((a) => ({ model_id: a.ai, status: a.failed ? 'failed' : 'ok', topics: a.topics ?? [], entities: a.said.map(([rank, id, s, name]) => ({ rank, id, slug: s, name })) })),
});

/** 파일에서는 이름을 한 번만 적어 크기를 줄인다. 질문마다 한 줄이라 바뀐 곳이 잘 보인다. */
export function write(questions) {
  const names = new Map(), at = ([, id, slug, name]) => { const k = JSON.stringify([id, slug, name]); if (!names.has(k)) names.set(k, names.size); return names.get(k); };
  const lines = Object.keys(questions).sort().map((slug) => { const q = questions[slug]; return `${JSON.stringify(slug)}:${JSON.stringify(q.notMeasured ? q : { ...q, answers: q.answers.map((a) => ({ ...a, said: a.said.map((s) => [s[0], at(s)]) })) })}`; });
  return `{"names":[\n${[...names.keys()].join(',\n')}\n],"questions":{\n${lines.join(',\n')}\n}}\n`;
}
export const parse = ({ names, questions }) => Object.fromEntries(Object.entries(questions).map(([slug, q]) => [slug, q.notMeasured ? q : { ...q, answers: q.answers.map((a) => ({ ...a, said: a.said.map(([rank, i]) => [rank, ...names[i]]) })) }]));

const cache = new Map();
export async function readWeek(week, dir = TALLY) {
  const key = `${dir}/${week}`;
  if (!cache.has(key)) cache.set(key, json(`${key}.json`).then((f) => (f ? parse(f) : {})));
  return cache.get(key);
}
export const weeksIn = async (dir = TALLY) => (await readdir(dir)).map((f) => f.match(/^(\d{4}-\d\d-\d\d)\.json$/)?.[1]).filter(Boolean).sort().reverse();

/** 새로 받은 원본을 기록에 더한다. 전에 적은 질문은 원본이 없어도 그대로 둔다. */
export async function addWeek(week, raw, dir = TALLY) {
  const now = { ...(await readWeek(week, dir)) };
  for (const [slug, q] of Object.entries(raw)) now[slug] = pack(q, slug);
  await writeFile(`${dir}/${week}.json`, write(now));
  cache.set(`${dir}/${week}`, Promise.resolve(now));
}
