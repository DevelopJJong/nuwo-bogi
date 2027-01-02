import type { MetadataRoute } from 'next';
import { NAME } from '@/lib/site.ts';

export const dynamic = 'force-static';
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: NAME, short_name: '누워보기', lang: 'ko', start_url: '/', display: 'standalone', background_color: '#feeed6', theme_color: '#f1f3f6',
    description: 'AI가 추천한 살림을 방에 놓아 보고 누워 봐요. 방은 내 보증금으로 구할 크기예요.',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
