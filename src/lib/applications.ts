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

/**
 * Анкета из раздела 1 договора. У взрослых и у школьников она разная —
 * ровно такая, как в договорах заказчицы.
 */
export interface AdultDetails {
  kind: 'adult';
  birthYear: number;
  email: string;
  /** Әлеуметтік желі — в договоре Мөлдір өлең. */
  social: string;
  /** Шығармашылық бағыты — в договоре Мөлдір әуен. */
  direction: string;
}

export interface StudentDetails {
  kind: 'student';
  birthDate: string;
  age: number;
  school: string;
  grade: string;
  parentName: string;
  /** Согласия родителя: участие, данные, фото и видео. Третье — по желанию (п. 8.3 договора). */
  consents: [boolean, boolean, boolean];
}

export type ApplicationDetails = AdultDetails | StudentDetails;

export interface ApplicationInput {
  region: string;
  fullName: string;
  phone: string;
  bio: string;
  works: string;
  links: string[];
  photos: ApplicationPhoto[];
  signature: string;
  /** Подпись родителя — только у школьников. */
  parentSignature: string;
  details: ApplicationDetails;
}

export type Validation =
  | { ok: true; value: ApplicationInput }
  | { ok: false; error: string };

const PHOTO_RE = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;
const SIGNATURE_RE = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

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

/** Полных лет на дату today. Обе даты — YYYY-MM-DD. */
export function ageOn(birthDate: string, today: string): number | null {
  const b = DATE_RE.exec(birthDate);
  const t = DATE_RE.exec(today);
  if (!b || !t) return null;
  const [by, bm, bd] = [Number(b[1]), Number(b[2]), Number(b[3])];
  const [ty, tm, td] = [Number(t[1]), Number(t[2]), Number(t[3])];
  if (bm < 1 || bm > 12 || bd < 1 || bd > 31) return null;
  let age = ty - by;
  if (tm < bm || (tm === bm && td < bd)) age -= 1;
  return age;
}

/** Сегодняшняя дата в Казахстане, YYYY-MM-DD. */
export function todayKz(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Almaty' }).format(now);
}

export function isEmail(value: string): boolean {
  return EMAIL_RE.test(value);
}

function signatureOk(value: unknown): string | null {
  const signature = typeof value === 'string' ? value : '';
  const sig = SIGNATURE_RE.exec(signature);
  if (!sig) return null;
  const bytes = base64Bytes(sig[1]);
  if (bytes < MIN_SIGNATURE_BYTES || bytes > MAX_SIGNATURE_BYTES) return null;
  return signature;
}

export function validateApplication(
  project: Project,
  body: Record<string, unknown>,
  today: string = todayKz(),
): Validation {
  const region = body.region;
  if (!isRegion(region)) return { ok: false, error: 'Өңірді таңдаңыз' };

  const fullName = text(body.fullName, LIMITS.name.max);
  if (fullName.length < LIMITS.name.min) return { ok: false, error: 'Аты-жөніңізді толық жазыңыз' };

  const phone = normalizePhone(typeof body.phone === 'string' ? body.phone : null);
  if (!phone) return { ok: false, error: 'Телефон нөмірін дұрыс енгізіңіз' };

  const student = project.slug === 'oqushy';
  let details: ApplicationDetails;

  if (student) {
    const birthDate = text(body.birthDate, 10);
    const age = ageOn(birthDate, today);
    if (age === null) return { ok: false, error: 'Туған күнін көрсетіңіз' };
    if (age < 5 || age > 19) return { ok: false, error: 'Оқушының жасы 5 пен 19 аралығында болуы керек' };
    const school = text(body.school, 160);
    if (school.length < 2) return { ok: false, error: 'Оқитын мектебін жазыңыз' };
    const grade = text(body.grade, 20);
    if (!grade) return { ok: false, error: 'Сыныбын жазыңыз' };
    const parentName = text(body.parentName, LIMITS.name.max);
    if (parentName.length < LIMITS.name.min) return { ok: false, error: 'Ата-анасының аты-жөнін жазыңыз' };
    const raw = Array.isArray(body.consents) ? body.consents : [];
    const consents: [boolean, boolean, boolean] = [raw[0] === true, raw[1] === true, raw[2] === true];
    if (!consents[0] || !consents[1]) {
      return { ok: false, error: 'Ата-ананың қатысуға және деректерді өңдеуге келісімі қажет' };
    }
    details = { kind: 'student', birthDate, age, school, grade, parentName, consents };
  } else {
    const birthYear = Number(text(body.birthYear, 4));
    const thisYear = Number(today.slice(0, 4));
    if (!Number.isInteger(birthYear) || birthYear < 1930 || birthYear > thisYear - 8) {
      return { ok: false, error: 'Туған жылын дұрыс жазыңыз' };
    }
    const email = text(body.email, 160);
    if (email && !isEmail(email)) return { ok: false, error: 'Электрондық поштаны дұрыс жазыңыз' };
    // У композиторов в договоре вместо соцсети — творческое направление.
    const songs = project.works === 'songs';
    const social = songs ? '' : text(body.social, 200);
    const direction = songs ? text(body.direction, 120) : '';
    if (songs && direction.length < 2) return { ok: false, error: 'Шығармашылық бағытыңызды жазыңыз' };
    details = { kind: 'adult', birthYear, email, social, direction };
  }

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

  const signature = signatureOk(body.signature);
  if (!signature) {
    return { ok: false, error: student ? 'Оқушы келісім шартқа қол қоюы керек' : 'Келісім шартқа қол қойыңыз' };
  }

  let parentSignature = '';
  if (student) {
    // У школьников согласие — это подпись родителя и его галочки в договоре.
    const ps = signatureOk(body.parentSignature);
    if (!ps) return { ok: false, error: 'Ата-анасы келісім шартқа қол қоюы керек' };
    parentSignature = ps;
  } else if (body.agree !== true) {
    return { ok: false, error: 'Келісім шартпен келісетініңізді белгілеңіз' };
  }

  return {
    ok: true,
    value: { region, fullName, phone, bio, works, links, photos, signature, parentSignature, details },
  };
}

/**
 * Чек об оплате: скриншот из Kaspi (сжат в телефоне) или PDF-чек как есть.
 * Ограничения — с запасом под лимит Vercel на запрос (4,5 МБ вместе с base64).
 */
export const MAX_RECEIPT_IMAGE_BYTES = 1_500_000;
export const MAX_RECEIPT_PDF_BYTES = 2_500_000;
const RECEIPT_RE = /^data:(image\/(?:jpeg|png|webp)|application\/pdf);base64,([A-Za-z0-9+/=]+)$/;

export type Receipt = { mime: string; data: string };

export function parseReceipt(value: unknown): Receipt | { error: string } {
  const match = typeof value === 'string' ? RECEIPT_RE.exec(value) : null;
  if (!match) return { error: 'Төлем чегін жүктеңіз (скриншот немесе PDF)' };
  const bytes = base64Bytes(match[2]);
  const limit = match[1] === 'application/pdf' ? MAX_RECEIPT_PDF_BYTES : MAX_RECEIPT_IMAGE_BYTES;
  if (bytes > limit) return { error: 'Чек файлы тым үлкен' };
  if (bytes < 200) return { error: 'Чек файлы бос' };
  return { mime: match[1], data: match[2] };
}

export type ApplicationStatus = 'new' | 'claimed' | 'paid' | 'rejected';

export function isApplicationStatus(value: unknown): value is ApplicationStatus {
  return value === 'new' || value === 'claimed' || value === 'paid' || value === 'rejected';
}
