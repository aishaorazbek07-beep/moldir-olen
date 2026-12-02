import { CONTRACT_AUEN } from './contract-auen';
import { CONTRACT_OLEN } from './contract-olen';
import { CONTRACT_OQUSHY } from './contract-oqushy';
import type { Project, ProjectSlug } from './projects';

/** Договоры заказчицы — по одному на проект. */
const CONTRACTS: Record<ProjectSlug, string> = {
  olen: CONTRACT_OLEN,
  oqushy: CONTRACT_OQUSHY,
  auen: CONTRACT_AUEN,
};

/**
 * Договор, который видит человек. Текст из админки важнее (если заказчица его
 * поменяет); пока поле пустое — её договор для этого проекта.
 */
export function contractFor(project: Project, _price: number, custom: string): string {
  if (custom.trim()) return custom.trim();
  return CONTRACTS[project.slug];
}

export interface ContractValues {
  fullName: string;
  birthYear: string;
  birthDate: string;
  age: string;
  school: string;
  grade: string;
  region: string;
  phone: string;
  email: string;
  social: string;
  /** Шығармашылық бағыты — у композиторов. */
  direction: string;
  parentName: string;
  date: string;
  signed: boolean;
  parentSigned: boolean;
  /** Галочки «☐» по порядку их появления в договоре. */
  consents: boolean[];
}

export type FieldKey = Exclude<keyof ContractValues, 'consents'>;
type Party = 'self' | 'parent';

/**
 * Ключ поля по подписи. «Аты-жөні» и «Қолы» встречаются дважды — у ученика и у
 * родителя, — поэтому смотрим, в чьём блоке стоит строка.
 */
function fieldKey(label: string, party: Party): FieldKey | null {
  const l = label.trim().toLowerCase().replace(/\s+/g, ' ');
  if (l === 'аты-жөні') return party === 'parent' ? 'parentName' : 'fullName';
  if (l === 'оқушының аты-жөні' || l === 'қатысушының аты-жөні') return 'fullName';
  if (l === 'ата-анасының аты-жөні') return 'parentName';
  if (l === 'қолы') return party === 'parent' ? 'parentSigned' : 'signed';
  if (l === 'туған жылы') return 'birthYear';
  if (l === 'туған күні') return 'birthDate';
  if (l === 'жасы') return 'age';
  if (l === 'оқитын мектебі' || l === 'мектебі') return 'school';
  if (l === 'сыныбы') return 'grade';
  if (l === 'қала/облыс' || l === 'қала / облыс' || l === 'өңір') return 'region';
  if (l === 'телефон нөмірі' || l === 'байланыс телефоны' || l === 'телефоны' || l === 'телефон') return 'phone';
  if (l === 'электрондық пошта' || l === 'email') return 'email';
  if (l === 'әлеуметтік желідегі парақшасы') return 'social';
  if (l === 'шығармашылық бағыты') return 'direction';
  if (l === 'күні') return 'date';
  return null;
}

const BLANK_LINE = /^([^:\n]{2,60}):\s*_{3,}\s*$/;
const CONSENT_LINE = /^[☐☑□]\s*(.+)$/;

export interface ContractLine {
  kind: 'title' | 'heading' | 'clause' | 'text' | 'party' | 'field' | 'consent' | 'gap';
  text: string;
  num?: string;
  label?: string;
  key?: FieldKey | null;
  /** Номер галочки среди всех «☐» договора. */
  index?: number;
}

/**
 * Разбор договора на строки для «бумаги»: шапка (строки прописными до первой
 * пустой), разделы, пункты, поля «____», галочки «☐» и метки сторон «Оқушы:».
 */
export function parseContract(text: string): ContractLine[] {
  const out: ContractLine[] = [];
  let inTitle = true;
  let party: Party = 'self';
  let consent = 0;

  for (const raw of text.replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trim();
    if (!line) {
      inTitle = false;
      if (out[out.length - 1]?.kind !== 'gap') out.push({ kind: 'gap', text: '' });
      continue;
    }

    const blank = BLANK_LINE.exec(line);
    if (blank) {
      inTitle = false;
      out.push({ kind: 'field', text: line, label: blank[1].trim(), key: fieldKey(blank[1], party) });
      continue;
    }

    const tick = CONSENT_LINE.exec(line);
    if (tick) {
      out.push({ kind: 'consent', text: tick[1], index: consent });
      consent += 1;
      continue;
    }

    if (inTitle) {
      out.push({ kind: 'title', text: line });
      continue;
    }

    // «Оқушы:», «Ата-анасы немесе заңды өкілі:» — начало блока подписей стороны.
    if (/:$/.test(line) && line.length < 60) {
      party = /ата-ана|өкіл/i.test(line) ? 'parent' : 'self';
      out.push({ kind: 'party', text: line.replace(/:$/, '') });
      continue;
    }

    const clause = /^(\d+\.\d+\.)\s+(.*)$/.exec(line);
    if (clause) {
      out.push({ kind: 'clause', num: clause[1], text: clause[2] });
      continue;
    }

    if ((/^\d+\.\s+\S/.test(line) || line === line.toUpperCase()) && line.length < 80) {
      party = 'self';
      out.push({ kind: 'heading', text: line });
      continue;
    }

    out.push({ kind: 'text', text: line });
  }

  return out;
}

/** Сколько галочек согласия в договоре. */
export function consentCount(text: string): number {
  return parseContract(text).filter((l) => l.kind === 'consent').length;
}

/** Какие поля договора нужны: по ним форма решает, что спрашивать. */
export function contractFields(text: string): Set<FieldKey> {
  return new Set(
    parseContract(text)
      .map((l) => l.key)
      .filter((k): k is FieldKey => Boolean(k)),
  );
}

/** Значение поля для текста договора. Подпись в тексте — отметка; рисунок хранится отдельно. */
export function fieldValue(key: FieldKey | null | undefined, v: ContractValues): string {
  if (!key) return '';
  if (key === 'signed' || key === 'parentSigned') return v[key] ? 'электрондық қолтаңба қойылды' : '';
  return v[key];
}

/**
 * Договор с заполненными полями и отмеченными галочками — так он сохраняется
 * в заявке: видно, что именно подписали и с какими данными.
 */
export function fillContract(text: string, v: ContractValues): string {
  return parseContract(text)
    .map((l) => {
      switch (l.kind) {
        case 'gap':
          return '';
        case 'field':
          return `${l.label}: ${fieldValue(l.key, v) || '—'}`;
        case 'consent':
          return `${v.consents[l.index ?? 0] ? '☑' : '☐'} ${l.text}`;
        case 'party':
          return `${l.text}:`;
        case 'clause':
          return `${l.num} ${l.text}`;
        default:
          return l.text;
      }
    })
    .join('\n');
}
