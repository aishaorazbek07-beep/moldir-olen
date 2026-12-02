import { NextResponse } from 'next/server';
import { todayKz, validateApplication } from '@/lib/applications';
import { countRecentApplications, insertApplication } from '@/lib/applications-repo';
import { loadSettings } from '@/lib/content';
import { contractFor, fillContract } from '@/lib/contract';
import { contractValues } from '@/lib/contract-values';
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

  const today = todayKz();
  const checked = validateApplication(project, body, today);
  if (!checked.ok) return badRequest(checked.error);

  // Без базы заявку не сохранить, а фото и подпись в коде не держат.
  if (!settingsOk) {
    return NextResponse.json(
      { error: 'Өтінімді сақтау мүмкін болмады. Сәл кейін қайталаңыз.' },
      { status: 503 },
    );
  }

  const ip = clientIp(req);
  const v = checked.value;
  const d = v.details;

  try {
    if ((await countRecentApplications(ip, 60)) >= MAX_PER_IP_PER_HOUR) {
      return NextResponse.json(
        { error: 'Тым көп өтінім жіберілді. Сәл кейін қайталаңыз.' },
        { status: 429 },
      );
    }

    // Договор сохраняется заполненным — с данными, отметками согласий и датой.
    // Если текст потом поменяют в админке, видно, что именно подписал человек.
    const contract = fillContract(
      contractFor(project, conf.price, conf.contract),
      contractValues(
        {
          fullName: v.fullName,
          phone: v.phone,
          region: v.region,
          ...(d.kind === 'adult'
            ? { birthYear: d.birthYear, email: d.email, social: d.social, direction: d.direction }
            : { birthDate: d.birthDate, age: d.age, school: d.school, grade: d.grade, parentName: d.parentName }),
        },
        {
          signed: true,
          parentSigned: d.kind === 'student',
          consents: d.kind === 'student' ? d.consents : [],
        },
        today,
      ),
    );
    const created = await insertApplication(project.slug, v, contract, conf.price, ip);

    return NextResponse.json({
      ok: true,
      id: created.id,
      token: created.token,
      amount: conf.price,
      payUrl: conf.payUrl,
    });
  } catch (err) {
    console.error('[application] не удалось сохранить', err);
    return NextResponse.json(
      { error: 'Өтінімді сақтау мүмкін болмады. Сәл кейін қайталаңыз.' },
      { status: 503 },
    );
  }
}
