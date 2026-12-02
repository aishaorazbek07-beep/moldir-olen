import type { ContractValues } from './contract';
import { formatPhoneForDisplay, normalizePhone } from './phone';

/** 2026-12-02 → 02.12.2026 */
export function dotDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : iso;
}

export interface ContractSource {
  fullName: string;
  phone: string;
  region: string;
  birthYear?: string | number;
  birthDate?: string;
  age?: string | number;
  school?: string;
  grade?: string;
  parentName?: string;
  email?: string;
  social?: string;
  direction?: string;
}

/**
 * Значения для полей договора. Одна функция на форму и на сервер: в браузере
 * человек видит ровно тот текст, который потом сохранится с его заявкой.
 */
export function contractValues(
  src: ContractSource,
  marks: { signed: boolean; parentSigned: boolean; consents: boolean[] },
  todayIso: string,
): ContractValues {
  const phone = normalizePhone(src.phone);
  return {
    fullName: src.fullName.trim(),
    birthYear: src.birthYear ? String(src.birthYear) : '',
    birthDate: src.birthDate ? dotDate(src.birthDate) : '',
    age: src.age !== undefined && src.age !== '' ? String(src.age) : '',
    school: (src.school ?? '').trim(),
    grade: (src.grade ?? '').trim(),
    region: src.region,
    phone: phone ? formatPhoneForDisplay(phone) : '',
    email: (src.email ?? '').trim(),
    social: (src.social ?? '').trim(),
    direction: (src.direction ?? '').trim(),
    parentName: (src.parentName ?? '').trim(),
    date: dotDate(todayIso),
    signed: marks.signed,
    parentSigned: marks.parentSigned,
    consents: marks.consents,
  };
}
