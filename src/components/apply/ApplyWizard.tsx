'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { isHttpUrl, LIMITS, PHOTO_COUNT } from '@/lib/applications';
import { tenge } from '@/lib/format';
import { normalizePhone } from '@/lib/phone';
import { projectTitle, type Project } from '@/lib/projects';
import { REGIONS } from '@/lib/regions';
import { Celebrate } from '../Celebrate';
import { Icon } from '../icons';
import { Corners, EmblemMark } from '../ornament';
import { PhoneField } from '../Sheet';
import { compressPhoto } from './image';
import { SignaturePad } from './SignaturePad';

/**
 * Заявка по шагам — ровно в том порядке, который дала заказчица:
 * өңір → өмірбаян → 3 фото → өлеңдер/әндер → келісім шарт → төлем.
 *
 * Имя и телефон в списке заказчицы не было, но без них организаторам не с кем
 * связаться — они стоят на шаге «өмірбаян».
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
}

const EMPTY_DRAFT: Draft = { region: '', fullName: '', phone: '+7 ', bio: '', works: '', links: ['', '', ''] };

export function ApplyWizard({
  project,
  price,
  payUrl,
  contract,
}: {
  project: Project;
  price: number;
  payUrl: string;
  contract: string;
}) {
  const draftKey = `mo_apply_${project.slug}`;
  const isSongs = project.works === 'songs';
  const labels = ['Өңір', 'Өзіңіз', 'Фото', project.worksTitle, 'Шарт', 'Төлем'];

  const [step, setStep] = useState<Step>(0);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [photos, setPhotos] = useState<Array<string | null>>([null, null, null]);
  const [photoBusy, setPhotoBusy] = useState<number | null>(null);
  const [signature, setSignature] = useState<string | null>(null);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ id: number; token: string; payUrl: string } | null>(null);
  const [payer, setPayer] = useState({ name: '', phone: '+7 ' });
  const [payOpened, setPayOpened] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  // Черновик текста переживает обновление страницы. Фото и подпись — нет:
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

  // --- что мешает идти дальше на каждом шаге -------------------------------
  const links = draft.links.map((l) => l.trim()).filter(Boolean);
  const blockers: Record<number, string | null> = {
    0: draft.region ? null : 'Өңірді таңдаңыз',
    1:
      draft.fullName.trim().length < LIMITS.name.min
        ? 'Аты-жөніңізді толық жазыңыз'
        : !normalizePhone(draft.phone)
          ? 'Телефон нөмірін толық енгізіңіз'
          : draft.bio.trim().length < LIMITS.bio.min
            ? `Өмірбаян кемінде ${LIMITS.bio.min} таңба болсын`
            : null,
    2: photos.every(Boolean) ? null : `${PHOTO_COUNT} фотосурет жүктеңіз`,
    3: isSongs
      ? links.length === 0
        ? 'Кемінде бір әннің сілтемесін қойыңыз'
        : links.some((l) => !isHttpUrl(l))
          ? 'Сілтеме https:// деп басталуы керек'
          : null
      : draft.works.trim().length < LIMITS.poems.min
        ? 'Өлеңдеріңізді жазыңыз'
        : null,
    4: !signature ? 'Келісім шартқа қол қойыңыз' : !agree ? 'Шартпен келісетініңізді белгілеңіз' : null,
  };

  const next = () => {
    const blocker = blockers[step];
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
      setPayer({ name: draft.fullName.trim(), phone: draft.phone });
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
    if (payer.name.trim().length < 3) return setError('Төлеушінің аты-жөнін жазыңыз');
    if (!normalizePhone(payer.phone)) return setError('Төлем жасалған нөмірді толық енгізіңіз');

    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/application/${created.id}/payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: created.token, payerName: payer.name.trim(), payerPhone: payer.phone }),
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
  // Первая строка договора — заголовок, остальное — текст.
  const [contractTitle, ...contractBody] = contract.split('\n');
  const today = new Intl.DateTimeFormat('ru-RU', { timeZone: 'Asia/Almaty' }).format(new Date());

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

      <div className="wz-panel" key={step}>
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
          <Pane title="Өзіңіз туралы" sub="Ұйымдастырушылар осы мәліметтер арқылы хабарласады.">
            <div className="field">
              <label htmlFor="ap-name">Аты-жөніңіз</label>
              <input
                id="ap-name"
                type="text"
                autoComplete="name"
                placeholder="Айдана Серікқызы"
                value={draft.fullName}
                onChange={(e) => set('fullName', e.target.value)}
              />
            </div>
            <PhoneField
              id="ap-phone"
              label="Телефон нөміріңіз"
              hint="WhatsApp тұрған нөмір болғаны жақсы."
              value={draft.phone}
              onChange={(v) => set('phone', v)}
            />
            <div className="field">
              <label htmlFor="ap-bio">Қысқаша өмірбаян</label>
              <textarea
                id="ap-bio"
                rows={6}
                maxLength={LIMITS.bio.max}
                placeholder="Қай жерде туып-өстіңіз, немен айналысасыз, шығармашылық жолыңыз туралы бірнеше сөйлем."
                value={draft.bio}
                onChange={(e) => set('bio', e.target.value)}
              />
              <p className="count">
                {draft.bio.trim().length} / {LIMITS.bio.max}
              </p>
            </div>
          </Pane>
        ) : null}

        {step === 2 ? (
          <Pane title="Фотосуреттер" sub="Өзіңіздің үш фотосуретіңізді жүктеңіз. Сурет телефонда өзі кішірейеді.">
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
                <div className="field" key={i}>
                  <label htmlFor={`ap-link-${i}`}>{i + 1}-ән {i > 0 ? <em>(міндетті емес)</em> : null}</label>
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
                </div>
              ))}
              <div className="field">
                <label htmlFor="ap-works">
                  Ән мәтіндері, авторлар <em>(міндетті емес)</em>
                </label>
                <textarea
                  id="ap-works"
                  rows={5}
                  maxLength={LIMITS.notes.max}
                  placeholder="Сөзі кімдікі, әні кімдікі, қысқаша түсінік."
                  value={draft.works}
                  onChange={(e) => set('works', e.target.value)}
                />
              </div>
            </Pane>
          ) : (
            <Pane title="Өлеңдер" sub="Өлеңдеріңізді осы жерге жазыңыз немесе көшіріп қойыңыз.">
              <div className="field">
                <label htmlFor="ap-works">Өлеңдеріңіз</label>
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
              </div>
            </Pane>
          )
        ) : null}

        {step === 4 ? (
          <Pane title="Келісім шарт" sub="Мәтінді оқып шығып, төменде саусақпен қол қойыңыз.">
            <div className="paper">
              <h3 className="paper-title">{contractTitle}</h3>
              <div className="paper-text">{contractBody.join('\n').trim()}</div>

              <div className="paper-sign">
                <div className="paper-who">
                  <span>Қатысушы</span>
                  <b>{draft.fullName.trim() || '—'}</b>
                </div>
                <div className="paper-who">
                  <span>Күні</span>
                  <b>{today}</b>
                </div>
              </div>

              <SignaturePad onChange={setSignature} />
            </div>

            <label className={`agree${agree ? ' on' : ''}`}>
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
              <span className="box" aria-hidden="true">
                <Icon name="check" />
              </span>
              <span>Келісім шартпен таныстым және келісемін</span>
            </label>
          </Pane>
        ) : null}

        {step === 5 ? (
          <Pane title="Қатысу жарнасы" sub="Өтініміңіз сақталды. Енді жарнаны төлеңіз.">
            <div className="medal">
              <span>Төлем сомасы</span>
              <b>{tenge(price)}</b>
              <small>Сома тіркелген, басқа сома қабылданбайды</small>
            </div>

            {payLink ? (
              <>
                <a
                  className={`btn btn-tone btn-block${payOpened ? ' is-done' : ''}`}
                  href={payLink}
                  target="_blank"
                  rel="noreferrer noopener"
                  onClick={() => setPayOpened(true)}
                >
                  {payOpened ? 'Төлем беті ашылды' : `${tenge(price)} төлеу`}
                </a>

                <div className={`after-pay${payOpened ? ' open' : ''}`}>
                  <p className="after-pay-title">Төлегеннен кейін толтырыңыз</p>
                  <div className="field">
                    <label htmlFor="pay-name">Төлеушінің аты-жөні</label>
                    <input
                      id="pay-name"
                      type="text"
                      autoComplete="name"
                      value={payer.name}
                      onChange={(e) => setPayer((p) => ({ ...p, name: e.target.value }))}
                    />
                  </div>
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
                Өтініміңіз сақталды, ештеңе жоғалмайды.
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
              «{projectTitle(project)}» жобасына өтініміңіз қабылданды.
              {payLink
                ? ' Ұйымдастырушылар төлемді тексеріп, сізбен хабарласады.'
                : ' Ұйымдастырушылар сізбен хабарласып, төлем сілтемесін жібереді.'}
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
                disabled={busy}
              >
                {busy ? 'Тіркелуде...' : 'Төледім'}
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
