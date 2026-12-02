import { normalizePhone } from './phone';
import type { Project } from './projects';
import { isRegion } from './regions';

/**
 * Проверка заявки. Чистая функция без базы — её же гоняют тесты.
 *
 * Всё, что приходит с телефона, считается непроверенным: форма на сайте
 * не пускает дальше без нужных полей, но запрос можно отправить и мимо неё.
 */

export const PHOTO_COUNT = 3;
/** Фото сжимаются в браузере до ~1400 px; запас на случай старых телефонов. */
export const MAX_PHOTO_BYTES = 1_200_000;
export const MAX_SIGNATURE_BYTES = 400_000;
/** Пустой холст подписи весит около килобайта; настоящая подпись — больше. */
export const MIN_SIGNATURE_BYTES = 1_500;
export const MAX_LINKS = 5;

export const LIMITS = {
  name: { min: 3, max: 120 },
  bio: { min: 30, max: 3000 },
  poems: { min: 40, max: 20000 },
  notes: { max: 5000 },
};

export interface ApplicationPhoto {
  mime: string;
  /** base64 без префикса data: */
  data: string;
}

export interface ApplicationInput {
  region: string;
  fullName: string;
  phone: string;
  bio: string;
  works: string;
  links: string[];
  photos: ApplicationPhoto[];
  signature: string;
}

export type Validation =
  | { ok: true; value: ApplicationInput }
  | { ok: false; error: string };

const PHOTO_RE = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;
const SIGNATURE_RE = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/;

export function base64Bytes(b64: string): number {
  const padding = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  return Math.floor((b64.length * 3) / 4) - padding;
}

function text(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateApplication(project: Project, body: Record<string, unknown>): Validation {
  const region = body.region;
  if (!isRegion(region)) return { ok: false, error: 'Өңірді таңдаңыз' };

  const fullName = text(body.fullName, LIMITS.name.max);
  if (fullName.length < LIMITS.name.min) return { ok: false, error: 'Аты-жөніңізді толық жазыңыз' };

  const phone = normalizePhone(typeof body.phone === 'string' ? body.phone : null);
  if (!phone) return { ok: false, error: 'Телефон нөмірін дұрыс енгізіңіз' };

  const bio = text(body.bio, LIMITS.bio.max);
  if (bio.length < LIMITS.bio.min) {
    return { ok: false, error: `Өмірбаян кемінде ${LIMITS.bio.min} таңбадан тұруы керек` };
  }

  // Ссылки нужны только песням; у стихов их нет — текст пишется прямо в форме.
  const links = Array.isArray(body.links)
    ? body.links
        .map((l) => text(l, 500))
        .filter(Boolean)
        .slice(0, MAX_LINKS)
    : [];
  if (links.some((l) => !isHttpUrl(l))) return { ok: false, error: 'Сілтеме https:// деп басталуы керек' };

  let works: string;
  if (project.works === 'songs') {
    if (links.length === 0) return { ok: false, error: 'Кемінде бір әннің сілтемесін қойыңыз' };
    works = text(body.works, LIMITS.notes.max);
  } else {
    works = text(body.works, LIMITS.poems.max);
    if (works.length < LIMITS.poems.min) return { ok: false, error: 'Өлеңдеріңізді жазыңыз' };
  }

  if (!Array.isArray(body.photos) || body.photos.length !== PHOTO_COUNT) {
    return { ok: false, error: `${PHOTO_COUNT} фотосурет жүктеңіз` };
  }
  const photos: ApplicationPhoto[] = [];
  for (const raw of body.photos) {
    const match = typeof raw === 'string' ? PHOTO_RE.exec(raw) : null;
    if (!match) return { ok: false, error: 'Фотосурет JPEG, PNG не WEBP болуы керек' };
    if (base64Bytes(match[2]) > MAX_PHOTO_BYTES) return { ok: false, error: 'Фотосурет тым үлкен' };
    photos.push({ mime: match[1], data: match[2] });
  }

  const signature = typeof body.signature === 'string' ? body.signature : '';
  const sig = SIGNATURE_RE.exec(signature);
  if (!sig || base64Bytes(sig[1]) < MIN_SIGNATURE_BYTES) {
    return { ok: false, error: 'Келісім шартқа қол қойыңыз' };
  }
  if (base64Bytes(sig[1]) > MAX_SIGNATURE_BYTES) return { ok: false, error: 'Қолтаңба тым үлкен' };

  if (body.agree !== true) return { ok: false, error: 'Келісім шартпен келісетініңізді белгілеңіз' };

  return {
    ok: true,
    value: { region, fullName, phone, bio, works, links, photos, signature },
  };
}

export type ApplicationStatus = 'new' | 'claimed' | 'paid' | 'rejected';

export function isApplicationStatus(value: unknown): value is ApplicationStatus {
  return value === 'new' || value === 'claimed' || value === 'paid' || value === 'rejected';
}
