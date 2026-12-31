// 3위 안에 새로 올라왔는데 크기를 찾아 보지 않은 제품을 data/sizes.json 의 pending 에 적는다. 크기를 짐작해 넣지는 않는다.
// 화면에는 "크기 확인 전"으로 나오고, 배치에는 크기를 아는 다음 순위 제품이 들어간다.
import { appendFile, readFile, readdir, writeFile } from 'node:fs/promises';
import { candidates, ITEM_KEYS } from '../src/lib/furnish.ts';

const json = async (p) => JSON.parse(await readFile(p, 'utf8'));
const sizes = await json('data/sizes.json'), week = await json(`data/weeks/${(await readdir('data/weeks')).filter((f) => f.endsWith('.json')).sort().at(-1)}`);
const fresh = ITEM_KEYS.flatMap((item) => candidates(item, week, sizes).slice(0, 3)
  .filter((c) => !c.size && !sizes.pending.some((p) => p.item === item && p.id === c.id))
  .map((c) => ({ item, id: c.id, name: c.name, why: `${week.text}에 ${c.rank}위로 올라왔고 아직 크기를 찾지 않았다.` })));
if (fresh.length) await writeFile('data/sizes.json', `${JSON.stringify({ ...sizes, pending: [...sizes.pending, ...fresh] }, null, 1)}\n`);
const lines = [`${week.text} 결과`, ...fresh.map((p) => `- 크기를 찾을 제품: ${p.name}`)];
console.log(lines.join('\n'));
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, `${lines.join('\n')}\n`);
