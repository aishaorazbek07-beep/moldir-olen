import { useId, type CSSProperties } from 'react';
import { tenge } from '@/lib/format';
import { EmblemMark, HORN } from './ornament';

/**
 * Детали второго слоя: то, что превращает схему в вещь.
 *
 * Кольцо из текста, орнаментная лента, печать с взносом, фото-слой. Все
 * собраны из того же золота и того же қошқар мүйіз, что и остальной сайт.
 */

/**
 * Надпись по кругу — как на печати или медали. textLength растягивает буквы
 * ровно на окружность, поэтому кольцо замыкается без зазора при любой длине.
 */
export function RingText({ text, className = '' }: { text: string; className?: string }) {
  const id = useId().replace(/:/g, '');
  const r = 84;
  const circumference = Math.round(2 * Math.PI * r);

  return (
    <svg className={`ring-text ${className}`.trim()} viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <path id={`${id}r`} d={`M100,100 m-${r},0 a${r},${r} 0 1,1 ${r * 2},0 a${r},${r} 0 1,1 -${r * 2},0`} />
      </defs>
      <text>
        <textPath href={`#${id}r`} textLength={circumference} lengthAdjust="spacing">
          {text}
        </textPath>
      </text>
    </svg>
  );
}

/**
 * Лента ою-өрнек: повторяющийся қошқар мүйіз между двумя линиями.
 * По ленте медленно проходит блик — орнамент «дышит», а не стоит наклейкой.
 */
export function OrnamentBand({ className = '' }: { className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <div className={`orn-band ${className}`.trim()} aria-hidden="true">
      <svg width="100%" height="40">
        <defs>
          <pattern id={`${id}p`} width="56" height="40" patternUnits="userSpaceOnUse">
            <path d={HORN} transform="translate(28 21) scale(1.05)" fill="none" stroke="currentColor" strokeWidth=".9" strokeLinecap="round" />
            <path d="M0 21 H7 M49 21 H56" stroke="currentColor" strokeWidth=".7" />
            <path d="M0 18 L3 21 L0 24 Z M56 18 L53 21 L56 24 Z" fill="currentColor" />
          </pattern>
        </defs>
        <line x1="0" y1="4.5" x2="100%" y2="4.5" stroke="currentColor" strokeWidth=".7" />
        <line x1="0" y1="7.5" x2="100%" y2="7.5" stroke="currentColor" strokeWidth=".35" />
        <rect y="8" width="100%" height="27" fill={`url(#${id}p)`} />
        <line x1="0" y1="35.5" x2="100%" y2="35.5" stroke="currentColor" strokeWidth=".35" />
        <line x1="0" y1="38.5" x2="100%" y2="38.5" stroke="currentColor" strokeWidth=".7" />
      </svg>
      <span className="orn-shine" />
    </div>
  );
}

/** Круглая печать со взносом: «50» крупно, «мың ₸» под ним, надпись по кругу. */
export function Seal({ price, className = '' }: { price: number; className?: string }) {
  const thousands = price % 1000 === 0 && price >= 1000;
  return (
    <span className={`seal ${className}`.trim()} aria-label={`Қатысу жарнасы ${tenge(price)}`}>
      <RingText text={`ҚАТЫСУ ЖАРНАСЫ ✦ ${tenge(price)} ✦ `} className="seal-ring" />
      <span className="seal-core">
        <b>{thousands ? price / 1000 : tenge(price)}</b>
        {thousands ? <small>мың ₸</small> : null}
      </span>
    </span>
  );
}

/**
 * Фото заказчицы (горы, шёлк, золотой свет) — фактурой, а не картинкой:
 * приглушено в тон ночи и растворено по краям. Каждый блок берёт свой
 * участок снимка, поэтому одно фото не выглядит повтором.
 */
export function PhotoLayer({ className = '', focus = '50% 50%' }: { className?: string; focus?: string }) {
  return (
    <span className={`photo-layer ${className}`.trim()} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/bg.webp"
        srcSet="/bg-small.webp 900w, /bg.webp 1600w"
        sizes="100vw"
        alt=""
        loading="lazy"
        decoding="async"
        style={{ objectPosition: focus } as CSSProperties}
      />
    </span>
  );
}

/** Золотая печать на договоре после подписи. */
export function WaxSeal() {
  return (
    <span className="wax-seal" aria-hidden="true">
      <RingText text="ҚОЛ ҚОЙЫЛДЫ ✦ МӨЛДІР ӘЛЕМ ✦ " className="wax-ring" />
      <EmblemMark className="wax-mark" />
    </span>
  );
}
