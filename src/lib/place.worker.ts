// 자리 찾기는 오래 걸릴 수 있어 화면과 따로 돌린다. 놓은 결과를 먼저 보내고, 바꾸면 들어가는 제품은 그다음에 보낸다.
import { solveHome, type Home } from './home.ts';
import type { Item } from './layout.ts';
import { findSwaps, type Alt } from './swap.ts';

addEventListener('message', (e: MessageEvent<{ key: string; home: Home; items: Item[]; alts?: Alt[] }>) => {
  const { key, home, items, alts } = e.data, solved = solveHome(home, items);
  postMessage({ key, solved });
  if (alts) postMessage({ key, swaps: findSwaps(home, items, solved.left, alts) });
});
