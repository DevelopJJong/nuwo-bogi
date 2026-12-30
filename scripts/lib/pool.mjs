/** 한 번에 n개씩 돌린다. */
export async function pool(items, n, fn) {
  const queue = [...items];
  await Promise.all(Array.from({ length: Math.min(n, queue.length) }, async () => {
    while (queue.length) await fn(queue.shift());
  }));
}
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
