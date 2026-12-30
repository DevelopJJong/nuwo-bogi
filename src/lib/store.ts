// 이 기기에만 남기는 값. 저장이 막힌 브라우저에서는 이번 방문 동안만 남는다.
import { useSyncExternalStore } from 'react';

export function makeStore<T>(key: string, empty: T, ok: (v: unknown) => v is T) {
  let now: T | undefined;
  const subs = new Set<() => void>();
  const read = (): T => {
    if (now !== undefined) return now;
    try { const v: unknown = JSON.parse(localStorage.getItem(key) ?? 'null'); now = ok(v) ? v : empty; } catch { now = empty; }
    return now;
  };
  const write = (v: T) => {
    now = v;
    try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* 저장이 막혀 있다 */ }
    subs.forEach((f) => f());
  };
  const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
  return { read, write, use: () => useSyncExternalStore(sub, read, () => empty) };
}
