'use client';
import { useEffect } from 'react';

/** 주소의 # 뒤가 접어 둔 칸을 가리키면 펼치고 그 자리로 간다. */
export function OpenHash() {
  useEffect(() => {
    const go = () => {
      const el = document.getElementById(decodeURIComponent(location.hash.slice(1))), fold = el?.closest('details');
      if (!el || !fold) return;
      fold.open = true; el.scrollIntoView();
    };
    go(); addEventListener('hashchange', go);
    return () => removeEventListener('hashchange', go);
  }, []);
  return null;
}
