// 계산 방법 페이지에 적은 안내 글이 화면에 실제로 뜨는 글과 같은지 본다
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
test('자료가 없거나 늦을 때의 글이 계산 방법 페이지와 화면에서 같다', () => {
  const how = read('app/how/page.tsx');
  for (const [file, texts] of Object.entries({
    'components/LoadNotice.tsx': ['다시 가져오기'],
    'components/Planner.tsx': ['에는 이 조건으로 맺은', '계약이 없어요', '놓을 자리를 찾고 있어요', '금방 끝나요.'],
    'components/Room3D.tsx': ['방을 세우고 있어요.', '3D를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.', '다시 열기'],
    'app/error.tsx': ['화면을 보여 주지 못했어요', '다시 해 보기'],
  })) for (const t of texts) { assert.ok(read(file).includes(t), `${file}: ${t}`); assert.ok(how.includes(t), `how: ${t}`); }
  assert.match(how, /slowText\(/); assert.match(how, /failedText\(/);
  const planner = read('components/Planner.tsx');
  assert.match(planner, /state: 'slow', again \}\), 1000\)/); assert.match(planner, /c\.abort\('late'\), 15000\)/);
});
