import { region, slugs } from '@/lib/data.ts';

export const dynamic = 'force-static';
export const dynamicParams = false;
export const generateStaticParams = () => slugs.map((s) => ({ file: `${s}.json` }));

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  return Response.json(region((await params).file.replace(/\.json$/, '')));
}
