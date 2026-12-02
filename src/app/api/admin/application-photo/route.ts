import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/admin-guard';
import { loadApplicationPhoto } from '@/lib/applications-repo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Фото участника. Только для админки: это личные снимки, наружу они не отдаются. */
export async function GET(req: Request) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const url = new URL(req.url);
  const id = Number(url.searchParams.get('id'));
  const position = Number(url.searchParams.get('pos'));
  if (!Number.isInteger(id) || !Number.isInteger(position)) {
    return NextResponse.json({ error: 'not found' }, { status: 404 });
  }

  try {
    const photo = await loadApplicationPhoto(id, position);
    if (!photo) return NextResponse.json({ error: 'not found' }, { status: 404 });

    const download = url.searchParams.get('download') === '1';
    const ext = photo.mime.split('/')[1] ?? 'jpg';

    return new NextResponse(new Uint8Array(photo.data), {
      headers: {
        'Content-Type': photo.mime,
        'Cache-Control': 'private, max-age=3600',
        ...(download
          ? { 'Content-Disposition': `attachment; filename="otinim-${id}-${position}.${ext}"` }
          : {}),
      },
    });
  } catch {
    return NextResponse.json({ error: 'unavailable' }, { status: 503 });
  }
}
