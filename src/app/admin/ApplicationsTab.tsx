'use client';

import { useMemo, useState } from 'react';
import type { ApplicationRow } from '@/lib/applications-repo';
import { dateTime, fmt, tenge } from '@/lib/format';
import { formatPhoneForDisplay } from '@/lib/phone';
import { PROJECTS, projectTitle, type ProjectSlug } from '@/lib/projects';

type Send = (payload: Record<string, unknown>, okText?: string) => Promise<boolean>;
type StatusFilter = 'all' | 'new' | 'claimed' | 'paid' | 'rejected';

const STATUS: Record<string, { label: string; cls: string }> = {
  new: { label: 'без оплаты', cls: 'pending' },
  claimed: { label: 'ждёт сверки', cls: 'pending' },
  paid: { label: 'оплачено', cls: 'paid' },
  rejected: { label: 'отклонено', cls: 'bad' },
};

/**
 * Заявки трёх проектов.
 *
 * «Без оплаты» — человек подписал договор, но не сообщил об оплате: ему стоит
 * позвонить. «Ждёт сверки» — сообщил, с какого имени и номера платил; найдите
 * платёж в выписке и нажмите «Оплачено».
 */
export function ApplicationsTab({ apps, busy, send }: { apps: ApplicationRow[]; busy: boolean; send: Send }) {
  const [project, setProject] = useState<ProjectSlug | 'all'>('all');
  const [status, setStatus] = useState<StatusFilter>('claimed');
  const [openId, setOpenId] = useState<number | null>(null);

  const stats = useMemo(
    () =>
      PROJECTS.map((p) => {
        const rows = apps.filter((a) => a.project === p.slug);
        return {
          project: p,
          total: rows.length,
          paid: rows.filter((a) => a.status === 'paid').length,
          claimed: rows.filter((a) => a.status === 'claimed').length,
          paidSum: rows.filter((a) => a.status === 'paid').reduce((s, a) => s + a.amount, 0),
        };
      }),
    [apps],
  );

  const shown = apps.filter(
    (a) => (project === 'all' || a.project === project) && (status === 'all' || a.status === status),
  );

  return (
    <>
      <div className="cards">
        {stats.map((s) => (
          <div className="acard" key={s.project.slug}>
            <span>{projectTitle(s.project)}</span>
            <b>{fmt(s.total)}</b>
            <small>
              оплачено {fmt(s.paid)} на {tenge(s.paidSum)}, ждут сверки {fmt(s.claimed)}
            </small>
          </div>
        ))}
      </div>

      <h2>Заявки</h2>
      <div className="filters">
        {(['all', ...PROJECTS.map((p) => p.slug)] as Array<ProjectSlug | 'all'>).map((slug) => (
          <button key={slug} type="button" className={project === slug ? 'on' : ''} onClick={() => setProject(slug)}>
            {slug === 'all' ? 'Все проекты' : projectTitle(PROJECTS.find((p) => p.slug === slug)!)}
          </button>
        ))}
      </div>
      <div className="filters">
        {(['claimed', 'new', 'paid', 'rejected', 'all'] as StatusFilter[]).map((s) => (
          <button key={s} type="button" className={status === s ? 'on' : ''} onClick={() => setStatus(s)}>
            {s === 'all' ? 'Все' : STATUS[s].label}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="hint">Здесь пока пусто.</p>
      ) : (
        <div className="apps">
          {shown.map((a) => {
            const p = PROJECTS.find((x) => x.slug === a.project)!;
            const open = openId === a.id;
            return (
              <article key={a.id} className={`app${open ? ' open' : ''}`}>
                <button className="app-head" type="button" onClick={() => setOpenId(open ? null : a.id)}>
                  <span className="app-id">№ {a.id}</span>
                  <span className="app-who">
                    <b>{a.fullName}</b>
                    <small>
                      {projectTitle(p)}, {a.region}
                    </small>
                  </span>
                  <span className={`pill ${STATUS[a.status].cls}`}>{STATUS[a.status].label}</span>
                  <span className="app-date">{dateTime(a.createdAt)}</span>
                </button>

                {open ? (
                  <div className="app-body">
                    <div className="app-photos">
                      {Array.from({ length: a.photoCount }, (_, i) => (
                        <a
                          key={i}
                          href={`/api/admin/application-photo?id=${a.id}&pos=${i + 1}&download=1`}
                          title="Скачать"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={`/api/admin/application-photo?id=${a.id}&pos=${i + 1}`} alt={`Фото ${i + 1}`} loading="lazy" />
                        </a>
                      ))}
                    </div>

                    <dl className="app-facts">
                      <dt>Телефон</dt>
                      <dd>
                        <a href={`tel:+7${a.phone.slice(1)}`}>{formatPhoneForDisplay(a.phone)}</a>
                        {' · '}
                        <a href={`https://wa.me/7${a.phone.slice(1)}`} target="_blank" rel="noreferrer">
                          WhatsApp
                        </a>
                      </dd>
                      {a.details?.kind === 'adult' ? (
                        <>
                          <dt>Год рождения</dt>
                          <dd>{a.details.birthYear}</dd>
                          <dt>Почта</dt>
                          <dd>{a.details.email ? <a href={`mailto:${a.details.email}`}>{a.details.email}</a> : '—'}</dd>
                          {a.details.direction ? (
                            <>
                              <dt>Направление</dt>
                              <dd>{a.details.direction}</dd>
                            </>
                          ) : (
                            <>
                              <dt>Соцсеть</dt>
                              <dd>{a.details.social || '—'}</dd>
                            </>
                          )}
                        </>
                      ) : null}
                      {a.details?.kind === 'student' ? (
                        <>
                          <dt>Дата рождения</dt>
                          <dd>
                            {a.details.birthDate} ({a.details.age} лет)
                          </dd>
                          <dt>Школа, класс</dt>
                          <dd>
                            {a.details.school}, {a.details.grade}
                          </dd>
                          <dt>Родитель</dt>
                          <dd>{a.details.parentName}</dd>
                          <dt>Согласия</dt>
                          <dd>
                            участие {a.details.consents[0] ? 'да' : 'нет'}, данные{' '}
                            {a.details.consents[1] ? 'да' : 'нет'}, фото и видео{' '}
                            <b>{a.details.consents[2] ? 'да' : 'нет — не публиковать'}</b>
                          </dd>
                        </>
                      ) : null}
                      <dt>Взнос</dt>
                      <dd>{tenge(a.amount)}</dd>
                      <dt>Плательщик</dt>
                      <dd>
                        {a.payerName
                          ? `${a.payerName}, ${formatPhoneForDisplay(a.payerPhone)}${a.claimedAt ? ` (${dateTime(a.claimedAt)})` : ''}`
                          : 'ещё не сообщил об оплате'}
                      </dd>
                    </dl>

                    <h3>Чек об оплате</h3>
                    {a.receiptMime ? (
                      <div className="app-receipt">
                        {a.receiptMime.startsWith('image/') ? (
                          <a href={`/api/admin/application-photo?id=${a.id}&pos=0`} target="_blank" rel="noreferrer">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={`/api/admin/application-photo?id=${a.id}&pos=0`} alt="Чек об оплате" loading="lazy" />
                          </a>
                        ) : (
                          <a className="mini" href={`/api/admin/application-photo?id=${a.id}&pos=0`} target="_blank" rel="noreferrer">
                            Открыть PDF-чек
                          </a>
                        )}
                        <a className="text-link" href={`/api/admin/application-photo?id=${a.id}&pos=0&download=1`}>
                          Скачать
                        </a>
                      </div>
                    ) : (
                      <p className="hint bad">Чека нет — человек ещё не подтвердил оплату.</p>
                    )}

                    <h3>Биография</h3>
                    <p className="app-text">{a.bio}</p>

                    <h3>{p.worksTitle}</h3>
                    {a.links.length > 0 ? (
                      <ul className="app-links">
                        {a.links.map((l) => (
                          <li key={l}>
                            <a href={l} target="_blank" rel="noreferrer noopener">
                              {l}
                            </a>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    {a.works ? <p className="app-text verse">{a.works}</p> : null}

                    <h3>{a.parentSignature ? 'Подписи под договором' : 'Подпись под договором'}</h3>
                    <div className="app-signs">
                      <figure className="app-sign">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={a.signature} alt="Подпись участника" />
                        <figcaption>{a.parentSignature ? 'Ученик' : 'Участник'}</figcaption>
                      </figure>
                      {a.parentSignature ? (
                        <figure className="app-sign">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={a.parentSignature} alt="Подпись родителя" />
                          <figcaption>Родитель</figcaption>
                        </figure>
                      ) : null}
                    </div>
                    <details className="app-contract">
                      <summary>Текст договора, который подписал участник</summary>
                      <p className="app-text">{a.contractText}</p>
                    </details>

                    <div className="row-actions app-actions">
                      <button
                        className="mini ok"
                        type="button"
                        disabled={busy || a.status === 'paid'}
                        onClick={() => void send({ action: 'application.status', id: a.id, status: 'paid' }, `Заявка № ${a.id}: оплачено`)}
                      >
                        Оплачено
                      </button>
                      <button
                        className="mini no"
                        type="button"
                        disabled={busy || a.status === 'rejected'}
                        onClick={() => void send({ action: 'application.status', id: a.id, status: 'rejected' }, `Заявка № ${a.id} отклонена`)}
                      >
                        Отклонить
                      </button>
                      {a.status === 'paid' || a.status === 'rejected' ? (
                        <button
                          className="mini"
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void send(
                              { action: 'application.status', id: a.id, status: a.payerName ? 'claimed' : 'new' },
                              `Заявка № ${a.id} возвращена на сверку`,
                            )
                          }
                        >
                          Вернуть на сверку
                        </button>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
