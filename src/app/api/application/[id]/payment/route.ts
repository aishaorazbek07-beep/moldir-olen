import { NextResponse } from 'next/server';
import { claimApplicationPayment } from '@/lib/applications-repo';
import { normalizePhone } from '@/lib/phone';
import { badRequest, readJson } from '@/lib/request';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * «Я оплатил». Сайт не видит, дошли ли деньги по ссылке ИП, поэтому
 * сохраняем, с какого имени и номера платили, — по ним организаторы сверят
 * выписку и отметят заявку оплаченной в админке.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) return badRequest('Өтінім табылмады');

  const body = await readJson<{ token?: unknown; payerName?: unknown; payerPhone?: unknown }>(req);
  const token = typeof body?.token === 'string' ? body.token : '';
  const payerName = typeof body?.payerName === 'string' ? body.payerName.trim().slice(0, 120) : '';
  const payerPhone = normalizePhone(typeof body?.payerPhone === 'string' ? body.payerPhone : null);

  if (!token) return badRequest('Өтінім табылмады');
  if (payerName.length < 3) return badRequest('Төлеушінің аты-жөнін жазыңыз');
  if (!payerPhone) return badRequest('Төлем жасалған нөмірді дұрыс енгізіңіз');

  try {
    const result = await claimApplicationPayment(numericId, token, payerName, payerPhone);
    if (result === 'not_found') return NextResponse.json({ error: 'Өтінім табылмады' }, { status: 404 });
    // Уже проверенная заявка — для человека это успех, менять нечего.
    return NextResponse.json({ ok: true, locked: result === 'locked' });
  } catch {
    return NextResponse.json(
      { error: 'Байланыс үзілді. Сәл кейін қайталаңыз.' },
      { status: 503 },
    );
  }
}
