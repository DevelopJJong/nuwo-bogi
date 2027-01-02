'use client';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { countTook, flip, tookNote, tookStore } from '@/lib/took.ts';

/** only: 안 챙긴 것만 보는 중. last: 그 사이에 방금 챙긴 것. 잘못 눌렀을 때 바로 풀 수 있게 이름과 체크만 남긴다 */
const View = createContext<{ only: boolean; last: string | null; mark: (slug: string) => void }>({ only: false, last: null, mark: () => {} });

/** 자취 준비 목록. 맨 위에 전체 진행 한 줄과 "안 챙긴 것만 보기"를 둔다. */
export function TookList({ slugs, children }: { slugs: string[]; children: ReactNode }) {
  const [only, setOnly] = useState(false), [last, setLast] = useState<string | null>(null);
  const [say, more] = tookNote(countTook(tookStore.use(), slugs), slugs.length);
  const mark = (slug: string) => { setLast(slug); tookStore.write(flip(tookStore.read(), slug)); };
  return (
    <View.Provider value={{ only, last, mark }}>
      <div className="took">
        <p role="status"><b>{say}</b><span className="sub">{more}</span></p>
        <button type="button" className="dt-chip" aria-pressed={only} onClick={() => { setOnly(!only); setLast(null); }}>안 챙긴 것만 보기</button>
      </div>
      {children}
    </View.Provider>
  );
}

/** 단계 제목 옆의 셈 */
export const TookCount = ({ slugs }: { slugs: string[] }) => <span className="sub num">{slugs.length}가지 중 {countTook(tookStore.use(), slugs)}가지 챙김</span>;

/** 질문 한 줄. 이름 링크와 체크는 따로 눌린다. */
export function TookRow({ slug, name, head, children }: { slug: string; name: string; head: ReactNode; children: ReactNode }) {
  const { only, last, mark } = useContext(View), done = tookStore.use().includes(slug), past = only && done;
  // 화면이 준비되기 전에 누른 체크도 남긴다
  const box = useRef<HTMLInputElement>(null);
  useEffect(() => { if (box.current?.checked && !tookStore.read().includes(slug)) tookStore.write(flip(tookStore.read(), slug)); }, [slug]);
  return (
    <li hidden={past && slug !== last}>
      <div className="took-head">{head}<label><input ref={box} type="checkbox" autoComplete="off" aria-label={`${name} 챙겼어요`} checked={done} onChange={() => mark(slug)} /><span>챙겼어요</span></label></div>
      {!past && children}
    </li>
  );
}

/** 안 챙긴 것만 볼 때 남은 것이 없는 단계 */
export function TookDone({ slugs }: { slugs: string[] }) {
  const { only } = useContext(View), all = countTook(tookStore.use(), slugs) === slugs.length;
  return only && all ? <p className="sub">이 단계는 다 챙겼어요.</p> : null;
}
