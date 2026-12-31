'use client';
import { useEffect } from 'react';
import { unitStore } from '@/lib/saved.ts';

export function UnitButton() {
  const unit = unitStore.use();
  useEffect(() => { document.documentElement.dataset.unit = unitStore.read(); }, [unit]);
  return <button type="button" className="unit" onClick={() => unitStore.write(unitStore.read() === 'py' ? 'm2' : 'py')}><span className="u-m2">평으로<span className="t"> 보기</span></span><span className="u-py">㎡로<span className="t"> 보기</span></span></button>;
}
