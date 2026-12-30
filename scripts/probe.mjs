// 1단계 확인용. 경로마다 한 번씩만 불러 실제 필드를 본다.
// 응답은 data/raw/probe/ 에만 남는다(.gitignore). 키는 어디에도 출력하지 않는다.
//   node --env-file=.env.local scripts/probe.mjs genrank
//   node --env-file=.env.local scripts/probe.mjs rent
import { mkdir, writeFile, access } from 'node:fs/promises';

const OUT = 'data/raw/probe';
const secrets = [process.env.GENRANK_API_KEY, process.env.DATA_GO_KR_KEY].filter(Boolean);
const mask = (s) => secrets.reduce((t, k) => t.replaceAll(k, '***').replaceAll(encodeURIComponent(k), '***'), String(s));
const exists = (p) => access(p).then(() => true, () => false);

const NATIONAL = [
  'realestate-best-general',
  'home-appliances-major-best-refrigerator',
  'electronics-tvs-best-general-4',
  'home-appliances-major-best-washing-machine',
  'home-furniture-best-bed-mattress',
  'furniture-brands-small-apartments-ko',
  'home-furniture-best-sofa',
  'home-appliances-major-transactional-air-conditioner',
  'home-mattresses-best-topper',
  'affordable-mattresses-ko',
  'home-storage-best-gap-storage',
  'home-furniture-best-office-chair',
  'home-appliances-small-best-food-disposer',
  'logistics-moving-transactional-small-moving',
];

const GENRANK = {
  runs: '/runs?language=ko',
  'runs-regional': '/runs?language=ko&scope=regional',
  models: '/models?language=ko',
  regions: '/regions?language=ko',
  'category-questions': '/categories/services-realestate-agents/questions?language=ko&region_id=seoul-gwanak&limit=20',
  'question-refrigerator': '/questions/home-appliances-major-best-refrigerator/results?language=ko',
  'question-regional': '/questions/services-realestate-agents--seoul-gwanak/results?language=ko',
  // 질문 하나마다 1회씩 차감된다. 지시서의 질문 14개 = 14회.
  'questions-national': `/questions/results?language=ko&slugs=${NATIONAL.join(',')}`,
};

const RENT = {
  'rent-villa': ['RTMSDataSvcRHRent', 'getRTMSDataSvcRHRent'],
  'rent-officetel': ['RTMSDataSvcOffiRent', 'getRTMSDataSvcOffiRent'],
};

async function get(name, url, headers, ext) {
  const file = `${OUT}/${name}.${ext}`;
  if (await exists(file)) return console.log(`${name}: 이미 받아 둠`);
  const started = Date.now();
  try {
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(40_000) });
    const body = await res.text();
    const h = (k) => res.headers.get(k) ?? '-';
    console.log(`${name}: ${res.status} ${body.length}자 ${Date.now() - started}ms | 분 ${h('x-ratelimit-remaining')}/${h('x-ratelimit-limit')} 일 ${h('x-quota-remaining')}/${h('x-quota-limit')} 월 ${h('x-quota-month-remaining')}/${h('x-quota-month-limit')}`);
    if (res.ok) await writeFile(file, mask(body));
    else console.log('  ', mask(body).slice(0, 400));
  } catch (e) {
    console.log(`${name}: 실패 ${mask(e.message)}`);
  }
}

await mkdir(OUT, { recursive: true });
const what = process.argv[2];
if (what === 'genrank') {
  const headers = { Authorization: `Bearer ${process.env.GENRANK_API_KEY}` };
  await Promise.all(Object.entries(GENRANK).map(([n, p]) => get(n, `https://www.genrank.com/api/v2${p}`, headers, 'json')));
} else if (what === 'rent') {
  await Promise.all(Object.entries(RENT).map(([n, [svc, op]]) => {
    const q = new URLSearchParams({ serviceKey: process.env.DATA_GO_KR_KEY, LAWD_CD: '11620', DEAL_YMD: '202611', pageNo: '1', numOfRows: '100' });
    return get(n, `https://apis.data.go.kr/1613000/${svc}/${op}?${q}`, {}, 'xml');
  }));
} else {
  console.log('genrank 또는 rent 를 적어 주세요');
}
