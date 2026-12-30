// 주소와 페이지마다 다른 제목, 설명, 공유 그림
import type { Metadata } from 'next';

export const NAME = '내 보증금으로 누워 보기';
/** 배포 주소. 빌드할 때 SITE_URL로 넣는다. */
export const SITE = (process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3210')).replace(/\/+$/, '');

/** path: '/region/seoul-gwanak' 같은 주소, image: /og/{image}.png */
export const meta = (path: string, title: string, description: string, image: string): Metadata => ({
  title, description, alternates: { canonical: path },
  openGraph: { title, description, url: path, siteName: NAME, locale: 'ko_KR', type: 'website', images: [{ url: `/og/${image}.png`, width: 1200, height: 630, alt: title }] },
  twitter: { card: 'summary_large_image', title, description, images: [`/og/${image}.png`] },
});
