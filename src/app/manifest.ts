import type { MetadataRoute } from 'next';
import { NAME } from '@/lib/site.ts';

export const dynamic = 'force-static';
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: NAME, short_name: '누워 보기', lang: 'ko', start_url: '/', display: 'standalone', background_color: '#f1f3f6', theme_color: '#f1f3f6',
    description: 'AI가 추천한 살림을 내 보증금으로 구할 방에 놓고 누워 봐요.',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
