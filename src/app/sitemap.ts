import type { MetadataRoute } from 'next';
import { week } from '@/lib/data.ts';
import { paths } from '@/lib/pages.ts';
import { SITE } from '@/lib/site.ts';

export const dynamic = 'force-static';
export default function sitemap(): MetadataRoute.Sitemap {
  return paths.map((p) => ({ url: new URL(p, SITE).href, lastModified: week.built.slice(0, 10) }));
}
