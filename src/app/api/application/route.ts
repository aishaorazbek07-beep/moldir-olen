import { NextResponse } from 'next/server';
import { validateApplication } from '@/lib/applications';
import { countRecentApplications, insertApplication } from '@/lib/applications-repo';
import { loadSettings } from '@/lib/content';
import { contractFor } from '@/lib/contract';
import { projectBySlug } from '@/lib/projects';
import { badRequest, clientIp, readJson } from '@/lib/request';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Не больше стольких заявок с одного адреса за час — защита от засыпания базы фото. */
const MAX_PER_IP_PER_HOUR = 12;

/**
 * Приём заявки. Пишется после подписи договора, ДО оплаты: так заявка не
 * теряется, если человек ушёл платить и не вернулся, — организаторы увидят
 * её в админке со статусом «без оплаты» и смогут связаться.
 */
export async function POST(req: Request) {
  const body = await readJson<Record<string, unknown>>(req);
  if (!body) return badRequest('Сұраныс дұрыс емес');

  const project = projectBySlug(typeof body.project === 'string' ? body.project : '');
  if (!project) return badRequest('Жоба таңдалмаған');

  const { settings, ok: settingsOk } = await loadSettings();
  const conf = settings.projects[project.slug];
  if (!conf.open) return NextResponse.json({ error: 'Өтінім қабылдау әзірге жабық' }, { status: 403 });

  const checked = validateApplication(project, body);
  if (!checked.ok) return badRequest(checked.error);

  // Без базы заявку не сохранить, а фото и подпись в коде не держат.
  if (!settingsOk) {
    return NextResponse.json(
      { error: 'Өтінімді сақтау мүмкін болмады. Сәл кейін қайталаңыз.' },
      { status: 503 },
    );
  }

  const ip = clientIp(req);

  try {
    if ((await countRecentApplications(ip, 60)) >= MAX_PER_IP_PER_HOUR) {
      return NextResponse.json(
        { error: 'Тым көп өтінім жіберілді. Сәл кейін қайталаңыз.' },
        { status: 429 },
      );
    }

    // Текст договора сохраняется вместе с заявкой: если его потом поменяют
    // в админке, видно, под каким именно текстом человек поставил подпись.
    const contract = contractFor(project, conf.price, conf.contract);
    const created = await insertApplication(project.slug, checked.value, contract, conf.price, ip);

    return NextResponse.json({
      ok: true,
      id: created.id,
      token: created.token,
      amount: conf.price,
      payUrl: conf.payUrl,
    });
  } catch {
    return NextResponse.json(
      { error: 'Өтінімді сақтау мүмкін болмады. Сәл кейін қайталаңыз.' },
      { status: 503 },
    );
  }
}
