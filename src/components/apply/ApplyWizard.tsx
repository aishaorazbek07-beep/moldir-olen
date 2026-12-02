'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ageOn,
  isEmail,
  isHttpUrl,
  LIMITS,
  MAX_RECEIPT_PDF_BYTES,
  PHOTO_COUNT,
  todayKz,
} from '@/lib/applications';
import { consentCount } from '@/lib/contract';
import { contractValues } from '@/lib/contract-values';
import { tenge } from '@/lib/format';
import { formatPhoneForDisplay, normalizePhone } from '@/lib/phone';
import { projectTitle, type Project } from '@/lib/projects';
import { REGIONS } from '@/lib/regions';
import { Celebrate } from '../Celebrate';
import { Icon } from '../icons';
import { Corners, EmblemMark } from '../ornament';
import { PhoneField } from '../Sheet';
import { ContractPaper } from './ContractPaper';
import { compressPhoto, compressReceipt, readAsDataUrl } from './image';

/**
 * Заявка по шагам — ровно в том порядке, который дала заказчица:
 * өңір → өмірбаян → 3 фото → өлеңдер/әндер → келісім шарт → төлем.
 *
 * Анкета на втором шаге — та, что в разделе 1 её договоров: у взрослых
 * туған жылы, пошта, әлеуметтік желі; у школьников туған күні, мектебі,
 * сыныбы и данные родителя. Договор на пятом шаге заполняется этими
 * данными, подпись ставится прямо в нём (у школьников — две подписи).
 *
 * Заявка уходит на сервер после подписи, ДО оплаты: так она не теряется, если
 * человек ушёл платить и не вернулся. Оплату сайт проверить не может — после
 * неё человек пишет, с какого имени и номера платил, а организаторы сверяют.
 */

type Step = 0 | 1 | 2 | 3 | 4 | 5 | 6;

interface Draft {
  region: string;
  fullName: string;
  phone: string;
  bio: string;
  works: string;
  links: string[];
  // взрослые
  birthYear: string;
  email: string;
  social: string;
  direction: string;
  // школьники
  birthDate: string;
  school: string;
  grade: string;
  parentName: string;
}

const EMPTY_DRAFT: Draft = {
  region: '',
  fullName: '',
  phone: '+7 ',
  bio: '',
  works: '',
  links: ['', '', ''],
  birthYear: '',
  email: '',
  social: '',
  direction: '',
  birthDate: '',
  school: '',
  grade: '',
  parentName: '',
};

export function ApplyWizard({
  project,
  price,
  payUrl,
  payCard,
  contract,
}: {
  project: Project;
  price: number;
  payUrl: string;
  /** Номер карты для перевода (цифры) или пустая строка. */
  payCard: string;
  contract: string;
}) {
  const draftKey = `mo_apply_${project.slug}`;
  const isSongs = project.works === 'songs';
  const student = project.slug === 'oqushy';
  const labels = ['Өңір', student ? 'Оқушы' : 'Өзіңіз', 'Фото', project.worksTitle, 'Шарт', 'Төлем'];
  const today = useMemo(() => todayKz(), []);
  const consentsTotal = useMemo(() => consentCount(contract), [contract]);

  const [step, setStep] = useState<Step>(0);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [photos, setPhotos] = useState<Array<string | null>>([null, null, null]);
  const [photoBusy, setPhotoBusy] = useState<number | null>(null);
  const [signature, setSignature] = useState<string | null>(null);
  const [parentSignature, setParentSignature] = useState<string | null>(null);
  const [consents, setConsents] = useState<boolean[]>([false, false, false]);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ id: number; token: string; payUrl: string } | null>(null);
  const [payer, setPayer] = useState({ name: '', phone: '+7 ' });
  const [payOpened, setPayOpened] = useState(false);
  const [copied, setCopied] = useState(false);
  const [receipt, setReceipt] = useState<string | null>(null);
  const [receiptName, setReceiptName] = useState('');
  const [receiptBusy, setReceiptBusy] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  // Черновик текста переживает обновление страницы. Фото и подписи — нет:
  // они тяжёлые, а подпись должна ставиться осознанно, а не подтягиваться сама.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(draftKey);
      if (saved) setDraft({ ...EMPTY_DRAFT, ...(JSON.parse(saved) as Partial<Draft>) });
    } catch {
      // приватный режим — работаем без черновика
    }
  }, [draftKey]);

  useEffect(() => {
    if (step >= 5) return;
    try {
      localStorage.setItem(draftKey, JSON.stringify(draft));
    } catch {
      // не критично
    }
  }, [draft, draftKey, step]);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  const go = useCallback((next: Step) => {
    setError(null);
    setStep(next);
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, []);

  const age = student ? ageOn(draft.birthDate, today) : null;
  const birthYearNum = Number(draft.birthYear);
  const thisYear = Number(today.slice(0, 4));

  // --- что мешает идти дальше на каждом шаге -------------------------------
  const links = draft.links.map((l) => l.trim()).filter(Boolean);

  const aboutBlocker = (): string | null => {
    if (draft.fullName.trim().length < LIMITS.name.min) {
      return student ? 'Оқушының аты-жөнін толық жазыңыз' : 'Аты-жөніңізді толық жазыңыз';
    }
    if (student) {
      if (age === null) return 'Туған күнін көрсетіңіз';
      if (age < 5 || age > 19) return 'Оқушының жасы 5 пен 19 аралығында болуы керек';
      if (draft.school.trim().length < 2) return 'Оқитын мектебін жазыңыз';
      if (!draft.grade.trim()) return 'Сыныбын жазыңыз';
      if (draft.parentName.trim().length < LIMITS.name.min) return 'Ата-анасының аты-жөнін жазыңыз';
    } else {
      if (!Number.isInteger(birthYearNum) || birthYearNum < 1930 || birthYearNum > thisYear - 8) {
        return 'Туған жылын дұрыс жазыңыз';
      }
      if (draft.email.trim() && !isEmail(draft.email.trim())) return 'Электрондық поштаны дұрыс жазыңыз';
      if (isSongs && draft.direction.trim().length < 2) return 'Шығармашылық бағытыңызды жазыңыз';
    }
    if (!normalizePhone(draft.phone)) return 'Телефон нөмірін толық енгізіңіз';
    if (draft.bio.trim().length < LIMITS.bio.min) return `Өмірбаян кемінде ${LIMITS.bio.min} таңба болсын`;
    return null;
  };

  const contractBlocker = (): string | null => {
    if (!signature) return student ? 'Оқушы келісім шартқа қол қоюы керек' : 'Келісім шартқа қол қойыңыз';
    if (student) {
      if (!parentSignature) return 'Ата-анасы келісім шартқа қол қоюы керек';
      if (consentsTotal > 0 && (!consents[0] || !consents[1])) {
        return 'Ата-ананың қатысуға және деректерді өңдеуге келісімін белгілеңіз';
      }
      return null;
    }
    return agree ? null : 'Шартпен келісетініңізді белгілеңіз';
  };

  const blockers: Record<number, () => string | null> = {
    0: () => (draft.region ? null : 'Өңірді таңдаңыз'),
    1: aboutBlocker,
    2: () => (photos.every(Boolean) ? null : `${PHOTO_COUNT} фотосурет жүктеңіз`),
    3: () =>
      isSongs
        ? links.length === 0
          ? 'Кемінде бір әннің сілтемесін қойыңыз'
          : links.some((l) => !isHttpUrl(l))
            ? 'Сілтеме https:// деп басталуы керек'
            : null
        : draft.works.trim().length < LIMITS.poems.min
          ? 'Өлеңдеріңізді жазыңыз'
          : null,
    4: contractBlocker,
  };

  const next = () => {
    const blocker = blockers[step]?.() ?? null;
    if (blocker) {
      setError(blocker);
      return;
    }
    if (step === 4) {
      void submit();
      return;
    }
    go((step + 1) as Step);
  };

  const pickPhoto = async (index: number, file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Тек фотосурет жүктеуге болады');
      return;
    }
    setError(null);
    setPhotoBusy(index);
    try {
      const data = await compressPhoto(file);
      setPhotos((prev) => prev.map((p, i) => (i === index ? data : p)));
    } catch {
      setError('Бұл суретті ашу мүмкін болмады. Басқа сурет таңдаңыз.');
    } finally {
      setPhotoBusy(null);
    }
  };

  /** Чек: скриншот сжимаем бережно (текст должен читаться), PDF берём как есть. */
  const pickReceipt = async (file: File | undefined) => {
    if (!file) return;
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    if (!isPdf && !file.type.startsWith('image/')) {
      setError('Чек скриншот немесе PDF болуы керек');
      return;
    }
    if (isPdf && file.size > MAX_RECEIPT_PDF_BYTES) {
      setError('PDF тым үлкен. Чектің скриншотын жүктеңіз.');
      return;
    }
    setError(null);
    setReceiptBusy(true);
    try {
      const data = isPdf
        ? (await readAsDataUrl(file)).replace(/^data:[^;]*;/, 'data:application/pdf;')
        : await compressReceipt(file);
      setReceipt(data);
      setReceiptName(isPdf ? file.name : '');
    } catch {
      setError('Бұл файлды ашу мүмкін болмады. Басқасын таңдаңыз.');
    } finally {
      setReceiptBusy(false);
    }
  };

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/application', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project: project.slug,
          region: draft.region,
          fullName: draft.fullName.trim(),
          phone: draft.phone,
          bio: draft.bio.trim(),
          works: draft.works.trim(),
          links,
          photos,
          signature,
          agree,
          ...(student
            ? {
                birthDate: draft.birthDate,
                school: draft.school.trim(),
                grade: draft.grade.trim(),
                parentName: draft.parentName.trim(),
                parentSignature,
                consents,
              }
            : {
                birthYear: draft.birthYear.trim(),
                email: draft.email.trim(),
                social: draft.social.trim(),
                direction: draft.direction.trim(),
              }),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        id?: number;
        token?: string;
        payUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.id || !data.token) {
        setError(data.error ?? 'Өтінімді жіберу мүмкін болмады. Қайталап көріңіз.');
        return;
      }
      // Ссылка — из ответа сервера: её могли поменять в админке, пока человек заполнял форму.
      setCreated({ id: data.id, token: data.token, payUrl: data.payUrl ?? payUrl });
      setPayer({ name: student ? draft.parentName.trim() : draft.fullName.trim(), phone: draft.phone });
      try {
        localStorage.removeItem(draftKey);
      } catch {
        // не критично
      }
      go(5);
    } catch {
      setError('Байланыс үзілді. Интернетті тексеріп, қайталаңыз.');
    } finally {
      setBusy(false);
    }
  };

  const confirmPayment = async () => {
    if (!created) return;
    if (!receipt) return setError('Төлем чегін жүктеңіз');
    if (payer.name.trim().length < 3) return setError('Төлеушінің аты-жөнін жазыңыз');
    if (!normalizePhone(payer.phone)) return setError('Төлем жасалған нөмірді толық енгізіңіз');

    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/application/${created.id}/payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: created.token,
          payerName: payer.name.trim(),
          payerPhone: payer.phone,
          receipt,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Төлемді тіркеу мүмкін болмады');
        return;
      }
      go(6);
    } catch {
      setError('Байланыс үзілді. Интернетті тексеріп, қайталаңыз.');
    } finally {
      setBusy(false);
    }
  };

  // --- разметка ------------------------------------------------------------
  const payLink = created?.payUrl ?? payUrl;
  const card = payCard.replace(/\D/g, '');
  const cardGroups = card.replace(/(\d{4})(?=\d)/g, '$1 ');

  // Копирование: сначала буфер обмена браузера, на старых телефонах — запасной путь.
  const copy = async (text: string) => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        ta.remove();
      } catch {
        ok = false;
      }
    }
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };
  // Ссылка вида wa.me/7701… — значит, платят переводом на Kaspi Gold по этому номеру.
  const waNumber = /^https?:\/\/(?:www\.)?wa\.me\/(\d{10,15})/.exec(payLink)?.[1] ?? null;
  const waPhone = waNumber ? formatPhoneForDisplay(normalizePhone(waNumber) ?? waNumber) : '';
  const waHref = waNumber
    ? `https://wa.me/${waNumber}?text=${encodeURIComponent(
        `Сәлеметсіз бе! «${projectTitle(project)}» жобасына өтінім тапсырдым` +
          (created ? `, өтінім нөмірі ${created.id}` : '') +
          `. Қатысу жарнасын (${tenge(price)}) Kaspi Gold-қа аудардым. Аты-жөні: ${draft.fullName.trim()}.`,
      )}`
    : '';
  const values = contractValues(
    {
      fullName: draft.fullName,
      phone: draft.phone,
      region: draft.region,
      birthYear: draft.birthYear,
      email: draft.email,
      social: draft.social,
      direction: draft.direction,
      birthDate: draft.birthDate,
      age: age ?? '',
      school: draft.school,
      grade: draft.grade,
      parentName: draft.parentName,
    },
    { signed: Boolean(signature), parentSigned: Boolean(parentSignature), consents },
    today,
  );
  const sealed = student
    ? Boolean(signature && parentSignature && consents[0] && consents[1])
    : Boolean(signature && agree);

  return (
    <div className={`wizard tone-${project.tone}`} ref={topRef}>
      <div className="wz-head">
        <Link className="wz-back-link" href={project.path}>
          {projectTitle(project)}
        </Link>
        <h1 className="wz-title">{step < 6 ? 'Өтінім тапсыру' : 'Өтінім қабылданды'}</h1>

        {step < 6 ? (
          <ol className="beads" aria-label="Қадамдар">
            {labels.map((label, i) => (
              <li
                key={label}
                className={i < step ? 'done' : i === step ? 'now' : ''}
                aria-current={i === step ? 'step' : undefined}
              >
                <span className="bead">
                  <span>{i < step ? <Icon name="check" /> : i + 1}</span>
                </span>
                <small>{label}</small>
              </li>
            ))}
          </ol>
        ) : null}
      </div>

      <div className={`wz-panel${step === 4 ? ' is-paper' : ''}`} key={step}>
        <Corners />

        {step === 0 ? (
          <Pane title="Қай өңірдің атынан қатысасыз?" sub="Тізімнен өз өңіріңізді таңдаңыз.">
            <div className="regions" role="radiogroup" aria-label="Өңір">
              {REGIONS.map((region) => (
                <button
                  key={region}
                  type="button"
                  role="radio"
                  aria-checked={draft.region === region}
                  className={`region${draft.region === region ? ' on' : ''}`}
                  onClick={() => {
                    set('region', region);
                    setError(null);
                  }}
                >
                  <span>{region}</span>
                  <i aria-hidden="true" />
                </button>
              ))}
            </div>
          </Pane>
        ) : null}

        {step === 1 ? (
          student ? (
            <Pane title="Оқушы туралы" sub="Келісім шарттың бірінші бөлімі осы мәліметтермен толтырылады.">
              <Field id="ap-name" label="Оқушының аты-жөні">
                <input
                  id="ap-name"
                  type="text"
                  autoComplete="name"
                  placeholder="Әлихан Серікұлы"
                  value={draft.fullName}
                  onChange={(e) => set('fullName', e.target.value)}
                />
              </Field>
              <div className="field-row">
                <Field id="ap-birth" label="Туған күні">
                  <input
                    id="ap-birth"
                    type="date"
                    max={today}
                    value={draft.birthDate}
                    onChange={(e) => set('birthDate', e.target.value)}
                  />
                </Field>
                <Field id="ap-age" label="Жасы">
                  <output id="ap-age" className="auto-value">
                    {age !== null && age >= 0 ? age : '—'}
                  </output>
                </Field>
              </div>
              <Field id="ap-school" label="Оқитын мектебі">
                <input
                  id="ap-school"
                  type="text"
                  placeholder="№ 12 мектеп-гимназия"
                  value={draft.school}
                  onChange={(e) => set('school', e.target.value)}
                />
              </Field>
              <Field id="ap-grade" label="Сыныбы">
                <input
                  id="ap-grade"
                  type="text"
                  inputMode="text"
                  placeholder="7 «Ә»"
                  value={draft.grade}
                  onChange={(e) => set('grade', e.target.value)}
                />
              </Field>
              <Field id="ap-parent" label="Ата-анасының аты-жөні">
                <input
                  id="ap-parent"
                  type="text"
                  placeholder="Сәуле Нұрланқызы"
                  value={draft.parentName}
                  onChange={(e) => set('parentName', e.target.value)}
                />
              </Field>
              <PhoneField
                id="ap-phone"
                label="Байланыс телефоны"
                hint="Ата-анасының нөмірі. WhatsApp тұрғаны жақсы."
                value={draft.phone}
                onChange={(v) => set('phone', v)}
              />
              <BioField value={draft.bio} onChange={(v) => set('bio', v)} student />
            </Pane>
          ) : (
            <Pane title="Өзіңіз туралы" sub="Келісім шарттың бірінші бөлімі осы мәліметтермен толтырылады.">
              <Field id="ap-name" label="Аты-жөніңіз">
                <input
                  id="ap-name"
                  type="text"
                  autoComplete="name"
                  placeholder="Айдана Серікқызы"
                  value={draft.fullName}
                  onChange={(e) => set('fullName', e.target.value)}
                />
              </Field>
              <Field id="ap-year" label="Туған жылы">
                <input
                  id="ap-year"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="1998"
                  value={draft.birthYear}
                  onChange={(e) => set('birthYear', e.target.value.replace(/\D/g, '').slice(0, 4))}
                />
              </Field>
              <PhoneField
                id="ap-phone"
                label="Телефон нөміріңіз"
                hint="WhatsApp тұрған нөмір болғаны жақсы."
                value={draft.phone}
                onChange={(v) => set('phone', v)}
              />
              <Field id="ap-email" label="Электрондық пошта" optional>
                <input
                  id="ap-email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  placeholder="name@mail.kz"
                  value={draft.email}
                  onChange={(e) => set('email', e.target.value)}
                />
              </Field>
              {isSongs ? (
                // В договоре Мөлдір әуен вместо соцсети — творческое направление.
                <Field id="ap-direction" label="Шығармашылық бағыты">
                  <input
                    id="ap-direction"
                    type="text"
                    placeholder="Эстрада, этно, классика, бардтық ән..."
                    value={draft.direction}
                    onChange={(e) => set('direction', e.target.value)}
                  />
                </Field>
              ) : (
                <Field id="ap-social" label="Әлеуметтік желідегі парақшасы" optional>
                  <input
                    id="ap-social"
                    type="text"
                    placeholder="instagram.com/..."
                    value={draft.social}
                    onChange={(e) => set('social', e.target.value)}
                  />
                </Field>
              )}
              <BioField value={draft.bio} onChange={(v) => set('bio', v)} />
            </Pane>
          )
        ) : null}

        {step === 2 ? (
          <Pane
            title="Фотосуреттер"
            sub={`${student ? 'Оқушының' : 'Өзіңіздің'} үш фотосуретін жүктеңіз. Сурет телефонда өзі кішірейеді.`}
          >
            <div className="photos">
              {photos.map((photo, i) => (
                <label key={i} className={`photo-slot${photo ? ' filled' : ''}${photoBusy === i ? ' busy' : ''}`}>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      void pickPhoto(i, e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                  {photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photo} alt={`${i + 1}-фотосурет`} />
                  ) : (
                    <span className="photo-empty">
                      <Icon name="photos" />
                      <b>{i + 1}-фото</b>
                    </span>
                  )}
                  <span className="photo-frame" aria-hidden="true" />
                  {photo ? <span className="photo-change">Ауыстыру</span> : null}
                </label>
              ))}
            </div>
          </Pane>
        ) : null}

        {step === 3 ? (
          isSongs ? (
            <Pane title="Әндер" sub="Әндеріңіздің сілтемесін қойыңыз: YouTube, Google Drive не Instagram.">
              {draft.links.map((link, i) => (
                <Field key={i} id={`ap-link-${i}`} label={`${i + 1}-ән`} optional={i > 0}>
                  <input
                    id={`ap-link-${i}`}
                    type="url"
                    inputMode="url"
                    placeholder="https://"
                    value={link}
                    onChange={(e) =>
                      set(
                        'links',
                        draft.links.map((l, j) => (j === i ? e.target.value : l)),
                      )
                    }
                  />
                </Field>
              ))}
              <Field id="ap-works" label="Ән мәтіндері, авторлар" optional>
                <textarea
                  id="ap-works"
                  rows={5}
                  maxLength={LIMITS.notes.max}
                  placeholder="Сөзі кімдікі, әні кімдікі, қысқаша түсінік."
                  value={draft.works}
                  onChange={(e) => set('works', e.target.value)}
                />
              </Field>
            </Pane>
          ) : (
            <Pane
              title="Өлеңдер"
              sub={`${student ? 'Оқушының өлеңдерін' : 'Өлеңдеріңізді'} осы жерге жазыңыз немесе көшіріп қойыңыз.`}
            >
              <Field id="ap-works" label={student ? 'Оқушының өлеңдері' : 'Өлеңдеріңіз'}>
                <textarea
                  id="ap-works"
                  className="verse-area"
                  rows={12}
                  maxLength={LIMITS.poems.max}
                  placeholder={'Өлеңнің атауы\n\nБірінші шумақ...\n\nЕкінші шумақ...'}
                  value={draft.works}
                  onChange={(e) => set('works', e.target.value)}
                />
                <p className="count">
                  {draft.works.trim().length} / {LIMITS.poems.max}
                </p>
              </Field>
            </Pane>
          )
        ) : null}

        {step === 4 ? (
          <Pane
            title="Келісім шарт"
            sub={
              student
                ? 'Шартты ата-анасымен бірге оқып шығыңыз. Төменде оқушы мен ата-анасы саусақпен қол қояды.'
                : 'Шарт сіздің мәліметтеріңізбен толтырылды. Оқып шығып, төменде саусақпен қол қойыңыз.'
            }
          >
            <ContractPaper
              text={contract}
              values={values}
              sealed={sealed}
              onSign={(who, d) => (who === 'parentSigned' ? setParentSignature(d) : setSignature(d))}
              onConsent={(i, v) => setConsents((prev) => prev.map((c, j) => (j === i ? v : c)))}
            />

            {!student ? (
              <label className={`agree${agree ? ' on' : ''}`}>
                <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                <span className="box" aria-hidden="true">
                  <Icon name="check" />
                </span>
                <span>Келісім шарттың барлық тармақтарымен таныстым және келісемін</span>
              </label>
            ) : null}
          </Pane>
        ) : null}

        {step === 5 ? (
          <Pane title="Қатысу жарнасы" sub="Өтінім сақталды. Енді жарнаны төлеңіз.">
            <div className="medal">
              <span>Төлем сомасы</span>
              <b>{tenge(price)}</b>
              <small>Сома тіркелген, басқа сома қабылданбайды</small>
            </div>

            {payLink ? (
              <>
                {waNumber ? (
                  // Пока нет ссылки ИП: перевод на Kaspi Gold по номеру заказчицы
                  // и сообщение ей в WhatsApp — уже с номером заявки.
                  <div className="gold-pay">
                    <p className="gold-pay-title">Kaspi Gold аударымы</p>

                    {card ? (
                      // Номер карты — крупно, как на самой карте; нажатие копирует его целиком.
                      <button
                        type="button"
                        className={`pay-card${copied ? ' copied' : ''}`}
                        onClick={() => void copy(card)}
                        aria-label="Карта нөмірін көшіру"
                      >
                        <span className="pay-card-chip" aria-hidden="true" />
                        <span className="pay-card-brand">Kaspi Gold</span>
                        <span className="pay-card-num">{cardGroups}</span>
                        <span className="pay-card-hint">{copied ? 'Көшірілді' : 'Басып көшіріңіз'}</span>
                      </button>
                    ) : null}

                    <ol className="gold-steps">
                      {card ? (
                        <li>
                          <span>Карта нөмірін көшіріп, Kaspi-де «Аударымдар» бөлімінен карта нөмірі бойынша аударыңыз.</span>
                        </li>
                      ) : (
                        <>
                          <li>
                            <span>Kaspi-де «Аударымдар» → «Kaspi клиентіне» бөліміне өтіңіз.</span>
                          </li>
                          <li>
                            <span>Нөмір:</span>
                            <b className="gold-phone">{waPhone}</b>
                            <button type="button" className="copy-btn" onClick={() => void copy(`+${waNumber}`)}>
                              {copied ? 'Көшірілді' : 'Көшіру'}
                            </button>
                          </li>
                        </>
                      )}
                      <li>
                        <span>Сомасы:</span>
                        <b>{tenge(price)}</b>
                      </li>
                      <li>
                        <span>Аударған соң төлем чегін төменде жүктеңіз.</span>
                      </li>
                    </ol>

                    {card ? (
                      <button type="button" className="btn btn-tone btn-block copy-card" onClick={() => void copy(card)}>
                        {copied ? 'Карта нөмірі көшірілді' : 'Карта нөмірін көшіру'}
                      </button>
                    ) : null}
                    {/* WhatsApp — для вопросов; чек загружается здесь же, на сайте. */}
                    <a
                      className="btn btn-ghost btn-block wa-btn"
                      href={waHref}
                      target="_blank"
                      rel="noreferrer noopener"
                      onClick={() => setPayOpened(true)}
                    >
                      Сұрақ болса — WhatsApp
                    </a>
                  </div>
                ) : (
                  <a
                    className={`btn btn-tone btn-block${payOpened ? ' is-done' : ''}`}
                    href={payLink}
                    target="_blank"
                    rel="noreferrer noopener"
                    onClick={() => setPayOpened(true)}
                  >
                    {payOpened ? 'Төлем беті ашылды' : `${tenge(price)} төлеу`}
                  </a>
                )}

                <div className={`after-pay${payOpened || receipt ? ' open' : ''}`}>
                  <p className="after-pay-title">Төлегеннен кейін</p>

                  {/* Без чека оплату не подтвердить: организаторы проверяют его в админке. */}
                  <label className={`receipt-slot${receipt ? ' filled' : ''}${receiptBusy ? ' busy' : ''}`}>
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      onChange={(e) => {
                        void pickReceipt(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                    {receipt?.startsWith('data:image/') ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={receipt} alt="Төлем чегі" />
                    ) : (
                      <Icon name={receipt ? 'check' : 'payment'} />
                    )}
                    <span className="receipt-text">
                      <b>{receipt ? 'Чек жүктелді' : 'Төлем чегін жүктеңіз'}</b>
                      <small>
                        {receipt ? (receiptName || 'Ауыстыру үшін басыңыз') : 'Kaspi-дегі чектің скриншоты немесе PDF'}
                      </small>
                    </span>
                  </label>

                  <div className="warn-box receipt-warn" role="note">
                    <b>Назар аударыңыз</b>
                    <p>
                      Чектің орнына басқа файл жіберілсе немесе чек жалған болса, өтінім есепке алынбайды.
                      Әр чекті ұйымдастырушылар Kaspi-дегі түсімдермен салыстырып тексереді.
                    </p>
                  </div>

                  <Field id="pay-name" label="Төлеушінің аты-жөні">
                    <input
                      id="pay-name"
                      type="text"
                      autoComplete="name"
                      value={payer.name}
                      onChange={(e) => setPayer((p) => ({ ...p, name: e.target.value }))}
                    />
                  </Field>
                  <PhoneField
                    id="pay-phone"
                    label="Төлем жасалған нөмір"
                    hint="Kaspi-де көрсетілген нөмір. Осы бойынша төлемді табамыз."
                    value={payer.phone}
                    onChange={(v) => setPayer((p) => ({ ...p, phone: v }))}
                  />
                </div>
              </>
            ) : (
              <p className="note-box">
                Төлем сілтемесін ұйымдастырушылар {draft.phone.trim() || 'сіздің нөміріңізге'} жібереді.
                Өтінім сақталды, ештеңе жоғалмайды.
              </p>
            )}
          </Pane>
        ) : null}

        {step === 6 ? (
          <div className="wz-done">
            <Celebrate />
            <EmblemMark className="done-mark" />
            <h2 className="h3">Рахмет!</h2>
            <p>
              «{projectTitle(project)}» жобасына өтінім қабылданды.
              {payLink
                ? ' Төлем чегі жіберілді. Ұйымдастырушылар оны тексеріп, хабарласады.'
                : ' Ұйымдастырушылар хабарласып, төлем сілтемесін жібереді.'}
            </p>
            {created ? <p className="wz-number">Өтінім нөмірі: {created.id}</p> : null}
            <Link className="btn btn-gold" href="/">
              Басты бетке
            </Link>
          </div>
        ) : null}
      </div>

      {step < 6 ? (
        <div className="wz-bar">
          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}
          <div className="wz-bar-row">
            {step > 0 && step < 5 ? (
              <button className="btn btn-ghost" type="button" onClick={() => go((step - 1) as Step)} disabled={busy}>
                Артқа
              </button>
            ) : null}

            {step < 5 ? (
              <button className="btn btn-tone wz-next" type="button" onClick={next} disabled={busy || photoBusy !== null}>
                {step === 4 ? (busy ? 'Жіберілуде...' : 'Өтінімді жіберу') : 'Келесі'}
              </button>
            ) : payLink ? (
              <button
                className="btn btn-tone wz-next"
                type="button"
                onClick={() => void confirmPayment()}
                disabled={busy || receiptBusy}
              >
                {busy ? 'Жіберілуде...' : 'Чекті жіберу'}
              </button>
            ) : (
              <button className="btn btn-tone wz-next" type="button" onClick={() => go(6)}>
                Түсінікті
              </button>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Pane({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  return (
    <div className="pane">
      <h2 className="pane-title">{title}</h2>
      <p className="pane-sub">{sub}</p>
      {children}
    </div>
  );
}

function Field({
  id,
  label,
  optional,
  children,
}: {
  id: string;
  label: string;
  optional?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="field">
      <label htmlFor={id}>
        {label} {optional ? <em>(міндетті емес)</em> : null}
      </label>
      {children}
    </div>
  );
}

function BioField({ value, onChange, student }: { value: string; onChange: (v: string) => void; student?: boolean }) {
  return (
    <Field id="ap-bio" label={student ? 'Оқушының қысқаша өмірбаяны' : 'Қысқаша өмірбаян'}>
      <textarea
        id="ap-bio"
        rows={6}
        maxLength={LIMITS.bio.max}
        placeholder={
          student
            ? 'Қай жерде туған, немен айналысады, өлеңді қашан жаза бастады.'
            : 'Қай жерде туып-өстіңіз, немен айналысасыз, шығармашылық жолыңыз туралы бірнеше сөйлем.'
        }
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <p className="count">
        {value.trim().length} / {LIMITS.bio.max}
      </p>
    </Field>
  );
}
