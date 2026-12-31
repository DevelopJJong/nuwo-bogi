'use client';
import { useEffect } from 'react';
import { themeStore } from '@/lib/saved.ts';
import { Icon } from './icons.tsx';

const device = () => matchMedia('(prefers-color-scheme: dark)');
const BAR = { light: '#f1f3f6', dark: '#121418' };

/** 밝은 화면과 어두운 화면을 바꾼다. 기기 설정과 같은 쪽을 고르면 다시 기기 설정을 따른다. */
export function ThemeButton() {
  const theme = themeStore.use();
  useEffect(() => {
    const now = themeStore.read(), root = document.documentElement;
    if (now === 'auto') delete root.dataset.theme; else root.dataset.theme = now;
    document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => { m.content = BAR[now === 'auto' ? (m.media.includes('dark') ? 'dark' : 'light') : now]; });
  }, [theme]);
  const turn = () => {
    const now = themeStore.read(), auto = device().matches, dark = !(now === 'auto' ? auto : now === 'dark');
    themeStore.write(dark === auto ? 'auto' : dark ? 'dark' : 'light');
  };
  // 어느 쪽 글자가 보일지는 CSS가 정한다. 그래서 처음 그릴 때부터 맞다.
  return (
    <button type="button" className="unit theme" onClick={turn}>
      <span className="to-dark"><Icon name="moon" /><span className="t">어둡게 보기</span></span>
      <span className="to-light"><Icon name="sun" /><span className="t">밝게 보기</span></span>
    </button>
  );
}
