// data/raw/genrank 에 받아 둔 원본을 data/tally 의 주별 기록으로 줄인다. 원본이 없으면 있던 기록을 그대로 둔다.
//   npm run tally
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import { addWeek, TALLY } from './lib/tally.mjs';

const RAW = 'data/raw/genrank', json = async (p) => JSON.parse(await readFile(p, 'utf8'));
await mkdir(TALLY, { recursive: true });
const dirs = (await readdir(RAW).catch(() => [])).filter((f) => /^\d{4}-\d\d-\d\d$/.test(f)).sort();
for (const week of dirs) {
  const files = (await readdir(`${RAW}/${week}`)).filter((f) => f.endsWith('.json'));
  await addWeek(week, Object.fromEntries(await Promise.all(files.map(async (f) => [f.slice(0, -5), await json(`${RAW}/${week}/${f}`)]))));
  console.log(`${week}: 질문 ${files.length}개를 더했어요.`);
}
for (const f of ['models.json', 'regions.json']) { const d = await json(`${RAW}/${f}`).catch(() => null); if (d) await writeFile(`${TALLY}/${f}`, `${JSON.stringify(d, null, 1)}\n`); }
