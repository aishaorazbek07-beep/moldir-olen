'use client';

import { useMemo } from 'react';
import { fieldValue, parseContract, type ContractValues } from '@/lib/contract';
import { WaxSeal } from '../details';
import { Icon } from '../icons';
import { HORN } from '../ornament';
import { SignaturePad } from './SignaturePad';

/**
 * Договор как документ на бумаге — тот самый текст заказчицы.
 *
 * Поля «____» заполнены тем, что человек ввёл на прошлых шагах; в строках
 * «Қолы» — место для подписи пальцем; строки «☐» — настоящие галочки.
 * Человек подписывает сам договор, а не отдельную форму под ним.
 */
export function ContractPaper({
  text,
  values,
  onSign,
  onConsent,
  sealed,
}: {
  text: string;
  values: ContractValues;
  onSign: (who: 'signed' | 'parentSigned', dataUrl: string | null) => void;
  onConsent: (index: number, value: boolean) => void;
  sealed: boolean;
}) {
  const lines = useMemo(() => parseContract(text), [text]);
  const titles = lines.filter((l) => l.kind === 'title');
  const body = lines.filter((l) => l.kind !== 'title');
  const consentTotal = body.filter((l) => l.kind === 'consent').length;

  return (
    <div className={`paper${sealed ? ' sealed' : ''}`}>
      <header className="pc-head">
        {titles.map((t, i) => (
          <p key={i} className={i === 0 && titles.length > 1 ? 'pc-org' : 'pc-title'}>
            {t.text}
          </p>
        ))}
        <svg className="pc-orn" viewBox="-16 -11 32 22" aria-hidden="true">
          <path d={HORN} fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
        </svg>
      </header>

      {body.map((line, i) => {
        switch (line.kind) {
          case 'gap':
            return <span key={i} className="pc-gap" />;
          case 'heading':
            return (
              <h4 key={i} className="pc-h">
                {line.text}
              </h4>
            );
          case 'clause':
            return (
              <p key={i} className="pc-clause">
                <b>{line.num}</b> {line.text}
              </p>
            );
          case 'party':
            return (
              <p key={i} className="pc-party">
                {line.text}
              </p>
            );
          case 'consent': {
            const idx = line.index ?? 0;
            const checked = Boolean(values.consents[idx]);
            // Последняя галочка (фото и видео) по договору — по желанию родителя.
            const optional = consentTotal === 3 && idx === 2;
            return (
              <label key={i} className={`pc-consent${checked ? ' on' : ''}`}>
                <input type="checkbox" checked={checked} onChange={(e) => onConsent(idx, e.target.checked)} />
                <span className="box" aria-hidden="true">
                  <Icon name="check" />
                </span>
                <span>
                  {line.text}
                  {optional ? <em> (міндетті емес)</em> : null}
                </span>
              </label>
            );
          }
          case 'field': {
            if (line.key === 'signed' || line.key === 'parentSigned') {
              const who = line.key;
              return (
                <div key={i} className="pc-sign">
                  <span className="pc-label">{line.label}:</span>
                  <SignaturePad onChange={(d) => onSign(who, d)} />
                </div>
              );
            }
            const value = fieldValue(line.key, values);
            return (
              <p key={i} className="pc-field">
                <span className="pc-label">{line.label}:</span>
                <b className={`ink${value ? '' : ' empty'}`}>{value || '—'}</b>
              </p>
            );
          }
          default:
            return (
              <p key={i} className="pc-text">
                {line.text}
              </p>
            );
        }
      })}

      {sealed ? <WaxSeal /> : null}
    </div>
  );
}
