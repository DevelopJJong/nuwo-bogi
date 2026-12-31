// 끝난 주의 질문 결과를 받아 data/raw/genrank/{주}/{질문}.json 에 둔다. 이미 받은 것은 다시 받지 않는다.
//   npm run collect:genrank            전국과 지역
//   npm run collect:genrank -- --check 새 주가 끝났는지만 본다(1~2회)
import { mkdir, writeFile, access } from 'node:fs/promises';
import { createClient, QuotaExceeded } from './lib/genrank.mjs';
import { ITEM_QUESTIONS, REGION_LEAVES, WINDOW } from './lib/questions.mjs';
import { LIVING_SLUGS } from '../src/lib/living.ts';
import { weekLabel } from './lib/week.mjs';
import { pool } from './lib/pool.mjs';
import { readWeek } from './lib/tally.mjs';

const ROOT = 'data/raw/genrank';
const exists = (p) => access(p).then(() => true, () => false);
const api = createClient(process.env.GENRANK_API_KEY);
await mkdir(ROOT, { recursive: true });

const doneWeeks = async (scope) => (await api.get('/runs', { scope, weeks: 8 })).runs
  .filter((r) => r.status === 'completed').map((r) => r.week_start).sort().reverse().slice(0, WINDOW);

const [national, regional] = await Promise.all([doneWeeks('national'), doneWeeks('regional')]);
console.log(`끝난 주: 전국 ${weekLabel(national[0])}, 지역 ${weekLabel(regional[0])}`);
if (process.argv.includes('--check')) process.exit(0);

const [models, modelsRegional, regions] = await Promise.all([
  api.get('/models'), api.get('/models', { scope: 'regional' }), api.get('/regions'),
]);
await writeFile(`${ROOT}/models.json`, JSON.stringify({ national: models.models, regional: modelsRegional.models }));
// 화면에 쓰는 질문을 재는 지역은 모두 받는다. 시·도(busan)와 시군구(busan-haeundae)가 섞여 있다.
const places = regions.regions.map((r) => ({ slug: r.slug, level: r.level, name: r.name_ko, leaves: r.leaves.filter((l) => REGION_LEAVES.includes(l.key)) })).filter((r) => r.leaves.length);
await writeFile(`${ROOT}/regions.json`, JSON.stringify(places));

// 새 주부터, 전국부터 받는다. 하루 한도가 끊겨도 첫 화면에 쓸 것이 먼저 모인다.
const jobs = [];
const main = Object.values(ITEM_QUESTIONS), living = LIVING_SLUGS.filter((s) => !main.includes(s));
for (const week of national) for (const slug of main) jobs.push({ week, slug });
for (const week of national) for (const slug of living) jobs.push({ week, slug });
regional.forEach((week, i) => {
  for (const r of places) for (const l of r.leaves) if (l.weeks_measured > i) jobs.push({ week, slug: `${l.key}--${r.slug}` });
});

// 원본이 없어도 주별 기록(data/tally)에 있으면 다시 받지 않는다.
const todo = [];
for (const j of jobs) if (!(await exists(`${ROOT}/${j.week}/${j.slug}.json`)) && !(await readWeek(j.week))[j.slug]) todo.push(j);
for (const w of new Set(todo.map((j) => j.week))) await mkdir(`${ROOT}/${w}`, { recursive: true });
console.log(`받을 것 ${todo.length}개 / 전체 ${jobs.length}개, 오늘 남은 횟수 ${api.state.dayLeft}`);

const pending = []; const failed = []; let got = 0;
// 언급이 0인 칸은 버린다. 답변 원문은 이 폴더 밖으로 나가지 않는다.
const save = async (j, r) => {
  r.cells_4w.cells = r.cells_4w.cells.filter((c) => c.mentions > 0);
  await writeFile(`${ROOT}/${j.week}/${j.slug}.json`, JSON.stringify(r));
  if (++got % 50 === 0) console.log(`  ${got}/${todo.length} (오늘 남은 횟수 ${api.state.dayLeft})`);
};

// 가장 새 주는 한 번에 50개까지 묶어 받는다. 횟수는 질문 수만큼 줄지만 분당 한도에 덜 걸린다.
const single = todo.filter((j) => j.week !== national[0]);
const newest = todo.filter((j) => j.week === national[0]);
while (newest.length) {
  const batch = newest.splice(0, Math.max(1, Math.min(50, api.state.dayLeft ?? 50)));
  try {
    const { results } = await api.get('/questions/results', { slugs: batch.map((j) => j.slug).join(',') });
    for (const j of batch) {
      const r = results.find((x) => x.question.slug === j.slug && x.week_start === j.week);
      if (r) await save(j, r); else single.push(j); // 묶음에 없으면 주를 정해 하나씩 다시 묻는다
    }
  } catch (e) {
    if (e instanceof QuotaExceeded) pending.push(...batch); else single.push(...batch);
  }
}

await pool(single, 8, async (j) => {
  try {
    await save(j, await api.get(`/questions/${j.slug}/results`, { week: j.week }));
  } catch (e) {
    if (e instanceof QuotaExceeded) pending.push(j);
    else if (e.code === 'WEEK_NOT_MEASURED') await writeFile(`${ROOT}/${j.week}/${j.slug}.json`, JSON.stringify({ notMeasured: true }));
    else failed.push({ ...j, error: e.message });
  }
});
await writeFile(`${ROOT}/pending.json`, JSON.stringify({ at: new Date().toISOString(), reason: api.state.stopped, pending, failed }, null, 1));
console.log(`받음 ${got}, 한도로 남김 ${pending.length}, 실패 ${failed.length}, 오늘 남은 횟수 ${api.state.dayLeft}, 이번 달 ${api.state.monthLeft}`);
if (failed.length) console.error(failed.slice(0, 8).map((f) => `${f.week} ${f.slug}: ${f.error}`).join('\n'));
if (pending.length || failed.length) process.exitCode = 2;
