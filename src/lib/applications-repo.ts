import { randomBytes, timingSafeEqual } from 'node:crypto';
import type { ApplicationDetails, ApplicationInput, ApplicationStatus, Receipt } from './applications';
import { sql } from './db';
import type { ProjectSlug } from './projects';

export interface CreatedApplication {
  id: number;
  token: string;
}

/**
 * Заявка и фото пишутся одной транзакцией: заявка без фотографий в админке
 * выглядела бы как поломка, а не как «человек не дозагрузил».
 */
export async function insertApplication(
  project: ProjectSlug,
  input: ApplicationInput,
  contractText: string,
  amount: number,
  ip: string | null,
): Promise<CreatedApplication> {
  // Токен даёт право дописать оплату к своей заявке — и только к своей.
  const token = randomBytes(16).toString('hex');

  const id = await sql.begin(async (tx) => {
    const rows = await tx<Array<{ id: string }>>`
      insert into applications
        (project, region, full_name, phone, bio, works, links, signature, parent_signature, details,
         contract_text, amount, token, ip)
      values
        (${project}, ${input.region}, ${input.fullName}, ${input.phone}, ${input.bio}, ${input.works},
         ${tx.json(input.links)}, ${input.signature}, ${input.parentSignature},
         ${tx.json(input.details as unknown as Parameters<typeof tx.json>[0])}, ${contractText}, ${amount}, ${token}, ${ip})
      returning id
    `;
    const appId = Number(rows[0].id);

    for (let i = 0; i < input.photos.length; i += 1) {
      const photo = input.photos[i];
      await tx`
        insert into application_photos (application_id, position, mime, data)
        values (${appId}, ${i + 1}, ${photo.mime}, ${photo.data})
      `;
    }

    return appId;
  });

  return { id, token };
}

export async function countRecentApplications(ip: string | null, windowMinutes: number): Promise<number> {
  if (!ip) return 0;
  const rows = await sql<Array<{ total: string }>>`
    select count(*) as total from applications
    where ip = ${ip} and created_at > now() - (${windowMinutes} || ' minutes')::interval
  `;
  return Number(rows[0]?.total ?? 0);
}

/**
 * Чек об оплате лежит рядом с фото участника, под номером 0 (фото — 1, 2, 3).
 * Так для него не понадобилась отдельная таблица и новая миграция.
 */
export const RECEIPT_POSITION = 0;

/**
 * Человек сообщил, что оплатил, и приложил чек. Пишем, с какого имени и номера
 * пришли деньги, и сам чек — по ним организаторы проверят платёж в админке.
 *
 * Уже подтверждённую или отклонённую заявку так не изменить: решение
 * организаторов важнее повторного нажатия на телефоне.
 */
export async function claimApplicationPayment(
  id: number,
  token: string,
  payerName: string,
  payerPhone: string,
  receipt: Receipt,
): Promise<'ok' | 'not_found' | 'locked'> {
  const rows = await sql<Array<{ token: string; status: ApplicationStatus }>>`
    select token, status from applications where id = ${id} limit 1
  `;
  const row = rows[0];
  if (!row || !sameToken(row.token, token)) return 'not_found';
  if (row.status === 'paid' || row.status === 'rejected') return 'locked';

  await sql.begin(async (tx) => {
    await tx`
      update applications
      set payer_name = ${payerName}, payer_phone = ${payerPhone}, status = 'claimed', claimed_at = now()
      where id = ${id}
    `;
    // Повторная отправка заменяет чек: в админке всегда последний.
    await tx`
      insert into application_photos (application_id, position, mime, data)
      values (${id}, ${RECEIPT_POSITION}, ${receipt.mime}, ${receipt.data})
      on conflict (application_id, position) do update set mime = excluded.mime, data = excluded.data
    `;
  });
  return 'ok';
}

function sameToken(a: string, b: string): boolean {
  const x = Buffer.from(a, 'utf8');
  const y = Buffer.from(b, 'utf8');
  return x.length === y.length && timingSafeEqual(x, y);
}

// ---------------------------------------------------------------------------
//  Админка
// ---------------------------------------------------------------------------

export interface ApplicationRow {
  id: number;
  project: ProjectSlug;
  region: string;
  fullName: string;
  phone: string;
  bio: string;
  works: string;
  links: string[];
  signature: string;
  parentSignature: string;
  details: ApplicationDetails | null;
  contractText: string;
  amount: number;
  payerName: string;
  payerPhone: string;
  status: ApplicationStatus;
  photoCount: number;
  /** MIME чека об оплате или пустая строка, если чека нет. */
  receiptMime: string;
  createdAt: string;
  claimedAt: string | null;
}

export async function loadApplications(limit = 300): Promise<ApplicationRow[]> {
  type Row = {
    id: string;
    project: ProjectSlug;
    region: string;
    full_name: string;
    phone: string;
    bio: string;
    works: string;
    links: unknown;
    signature: string;
    parent_signature: string;
    details: unknown;
    contract_text: string;
    amount: number;
    payer_name: string;
    payer_phone: string;
    status: ApplicationStatus;
    photo_count: string;
    receipt_mime: string | null;
    created_at: Date;
    claimed_at: Date | null;
  };

  const rows = await sql<Row[]>`
    select a.id, a.project, a.region, a.full_name, a.phone, a.bio, a.works, a.links, a.signature,
           a.parent_signature, a.details, a.contract_text, a.amount, a.payer_name, a.payer_phone, a.status, a.created_at, a.claimed_at,
           (select count(*) from application_photos p
             where p.application_id = a.id and p.position > ${RECEIPT_POSITION}) as photo_count,
           (select p.mime from application_photos p
             where p.application_id = a.id and p.position = ${RECEIPT_POSITION} limit 1) as receipt_mime
    from applications a
    order by a.created_at desc
    limit ${limit}
  `;

  return rows.map((r) => ({
    id: Number(r.id),
    project: r.project,
    region: r.region,
    fullName: r.full_name,
    phone: r.phone,
    bio: r.bio,
    works: r.works,
    links: asJson<unknown[]>(r.links, Array.isArray)?.map(String) ?? [],
    signature: r.signature,
    parentSignature: r.parent_signature ?? '',
    details: asJson<ApplicationDetails>(r.details, (v) => typeof v === 'object' && v !== null && 'kind' in v),
    contractText: r.contract_text,
    amount: Number(r.amount),
    payerName: r.payer_name,
    payerPhone: r.payer_phone,
    status: r.status,
    photoCount: Number(r.photo_count),
    receiptMime: r.receipt_mime ?? '',
    createdAt: r.created_at.toISOString(),
    claimedAt: r.claimed_at ? r.claimed_at.toISOString() : null,
  }));
}

/**
 * jsonb из базы. Обычно postgres.js отдаёт уже объект; строка бывает у записей,
 * сохранённых строкой, — разбираем и её, чтобы старые заявки не потеряли данные.
 */
function asJson<T>(value: unknown, isShape: (v: unknown) => boolean): T | null {
  let v = value;
  if (typeof v === 'string') {
    try {
      v = JSON.parse(v);
    } catch {
      return null;
    }
  }
  return isShape(v) ? (v as T) : null;
}

export async function loadApplicationPhoto(
  id: number,
  position: number,
): Promise<{ mime: string; data: Buffer } | null> {
  const rows = await sql<Array<{ mime: string; data: string }>>`
    select mime, data from application_photos
    where application_id = ${id} and position = ${position}
    limit 1
  `;
  const row = rows[0];
  if (!row) return null;
  return { mime: row.mime, data: Buffer.from(row.data, 'base64') };
}

export async function setApplicationStatus(id: number, status: ApplicationStatus): Promise<void> {
  await sql`update applications set status = ${status}, reviewed_at = now() where id = ${id}`;
}

/** Обнуление голосов: счётчик начинает считать с этой минуты. Ничего не удаляется. */
export async function resetVotes(): Promise<void> {
  await sql`
    insert into settings (key, value, updated_at)
    values ('votes_since', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), now())
    on conflict (key) do update set value = excluded.value, updated_at = now()
  `;
}
