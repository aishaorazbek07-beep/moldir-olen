import { useId, type CSSProperties } from 'react';

/**
 * Орнаментальная система сайта.
 *
 * Всё нарисовано линиями одной толщины и одним золотом: шаңырақ, қошқар мүйіз,
 * уголки рамок, искры. Так мелкие детали складываются в один почерк, а не в
 * набор украшений из разных наборов.
 */

/** Қошқар мүйіз — пара рогов, закрученных наружу. Центр в (0,0), ширина ~24. */
export const HORN =
  'M0 5 C0 -1 4 -6 8.5 -5.5 C13 -5 13.2 0.6 9.4 1.6 C6.6 2.3 5.6 -1 7.8 -1.8' +
  ' M0 5 C0 -1 -4 -6 -8.5 -5.5 C-13 -5 -13.2 0.6 -9.4 1.6 C-6.6 2.3 -5.6 -1 -7.8 -1.8' +
  ' M0 5 V9 M0 -9.5 L1.8 -7.2 L0 -4.9 L-1.8 -7.2 Z';

/** Четырёхлучевая искра: так блестит золото и так мерцают звёзды на логотипе. */
export const SPARK = 'M0 -10 C0.9 -2.2 2.2 -0.9 10 0 C2.2 0.9 0.9 2.2 0 10 C-0.9 2.2 -2.2 0.9 -10 0 C-2.2 -0.9 -0.9 -2.2 0 -10 Z';

/**
 * Эмблема «Мөлдір әлем»: шаңырақ в солнце из 32 лучей и кольцо орнамента.
 * Шаңырақ — венец юрты и символ дома и мира: «әлем» в одном знаке.
 */
export function Emblem({ className = '' }: { className?: string }) {
  const id = useId().replace(/:/g, '');
  const rays = Array.from({ length: 32 }, (_, i) => i);
  const horns = Array.from({ length: 12 }, (_, i) => i);
  const spokes = Array.from({ length: 24 }, (_, i) => i);
  const bars = [-15, 0, 15];

  return (
    <svg className={`emblem ${className}`.trim()} viewBox="-100 -100 200 200" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}g`} gradientUnits="userSpaceOnUse" x1="-100" y1="-100" x2="100" y2="100">
          <stop offset="0" stopColor="#FFF1C6" />
          <stop offset=".35" stopColor="#E9C274" />
          <stop offset=".7" stopColor="#B4842F" />
          <stop offset="1" stopColor="#F4D896" />
        </linearGradient>
        <radialGradient id={`${id}h`}>
          <stop offset="0" stopColor="#FFE3A0" stopOpacity=".55" />
          <stop offset=".45" stopColor="#E4BC6A" stopOpacity=".16" />
          <stop offset="1" stopColor="#E4BC6A" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}c`}>
          <circle r="40.5" />
        </clipPath>
      </defs>

      <circle className="em-halo" r="78" fill={`url(#${id}h)`} />

      <g className="em-ring" stroke={`url(#${id}g)`} fill="none">
        <circle r="96" strokeWidth=".6" />
        <circle r="92.5" strokeWidth=".9" strokeDasharray=".8 3.2" strokeLinecap="round" />
        {horns.map((i) => (
          <path
            key={i}
            d={HORN}
            strokeWidth="1"
            strokeLinecap="round"
            transform={`rotate(${i * 30}) translate(0 -82) scale(.82)`}
          />
        ))}
        {horns.map((i) => (
          <circle key={`d${i}`} r="1.1" fill="#F2D08A" stroke="none" transform={`rotate(${i * 30 + 15}) translate(0 -82)`} />
        ))}
      </g>

      <g className="em-rays" stroke={`url(#${id}g)`} strokeLinecap="round">
        {rays.map((i) => (
          <line
            key={i}
            className="em-ray"
            x1="0"
            y1="-53"
            x2="0"
            y2={i % 2 ? -63 : -70}
            strokeWidth={i % 2 ? 1 : 1.6}
            transform={`rotate(${i * 11.25})`}
            style={{ '--i': i } as CSSProperties}
          />
        ))}
      </g>

      <g className="em-shanyrak" stroke={`url(#${id}g)`} fill="none" strokeLinecap="round">
        <circle className="em-draw" r="47" strokeWidth="2.2" pathLength={1} />
        <circle className="em-draw d2" r="42.5" strokeWidth="1" pathLength={1} />
        {spokes.map((i) => (
          <line key={i} x1="0" y1="-47" x2="0" y2="-50.5" strokeWidth="1.2" transform={`rotate(${i * 15})`} />
        ))}
        <g clipPath={`url(#${id}c)`} strokeWidth="1.6">
          {bars.map((x) => (
            <path key={`v${x}`} className="em-draw d3" pathLength={1} d={`M${x} -44 Q${x * 1.3} 0 ${x} 44`} />
          ))}
          {bars.map((y) => (
            <path key={`h${y}`} className="em-draw d4" pathLength={1} d={`M-44 ${y} Q0 ${y * 1.3} 44 ${y}`} />
          ))}
        </g>
      </g>

      <g className="em-glints" fill="#FFF4D6">
        <path d={SPARK} transform="translate(-58 -58) scale(.7)" style={{ '--d': '0s' } as CSSProperties} />
        <path d={SPARK} transform="translate(64 -40) scale(.5)" style={{ '--d': '1.4s' } as CSSProperties} />
        <path d={SPARK} transform="translate(46 62) scale(.62)" style={{ '--d': '2.6s' } as CSSProperties} />
        <path d={SPARK} transform="translate(-66 38) scale(.45)" style={{ '--d': '3.5s' } as CSSProperties} />
        <path d={SPARK} transform="scale(.55)" style={{ '--d': '2s' } as CSSProperties} />
      </g>
    </svg>
  );
}

/** Маленькая эмблема для шапки и подвала: только шаңырақ и лучи, без анимации. */
export function EmblemMark({ className = '' }: { className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg className={`emblem-mark ${className}`.trim()} viewBox="-60 -60 120 120" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}m`} gradientUnits="userSpaceOnUse" x1="-60" y1="-60" x2="60" y2="60">
          <stop offset="0" stopColor="#FFF1C6" />
          <stop offset=".5" stopColor="#E2B65E" />
          <stop offset="1" stopColor="#B4842F" />
        </linearGradient>
        <clipPath id={`${id}k`}>
          <circle r="28" />
        </clipPath>
      </defs>
      <g stroke={`url(#${id}m)`} fill="none" strokeLinecap="round">
        {Array.from({ length: 16 }, (_, i) => (
          <line key={i} x1="0" y1="-38" x2="0" y2={i % 2 ? -45 : -52} strokeWidth={i % 2 ? 2 : 3} transform={`rotate(${i * 22.5})`} />
        ))}
        <circle r="33" strokeWidth="3.4" />
        <g clipPath={`url(#${id}k)`} strokeWidth="2.6">
          {[-11, 0, 11].map((x) => (
            <path key={`v${x}`} d={`M${x} -30 Q${x * 1.3} 0 ${x} 30`} />
          ))}
          {[-11, 0, 11].map((y) => (
            <path key={`h${y}`} d={`M-30 ${y} Q0 ${y * 1.3} 30 ${y}`} />
          ))}
        </g>
      </g>
    </svg>
  );
}

/** Разделитель: тонкая линия, в центре қошқар мүйіз, по краям ромбы. */
export function Divider({ className = '' }: { className?: string }) {
  return (
    <div className={`divider ${className}`.trim()} aria-hidden="true">
      <i />
      <svg viewBox="-16 -11 32 22">
        <path d={HORN} fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
      </svg>
      <i />
    </div>
  );
}

/** Орнаментные уголки рамки. Ставятся внутрь блока с position:relative. */
export function Corners() {
  const corner = (
    <svg viewBox="0 0 28 28">
      <path d="M1.5 26.5 V11 Q1.5 1.5 11 1.5 H26.5" />
      <path d="M6.5 20 V12.5 Q6.5 6.5 12.5 6.5 H20" />
      <path d="M11.5 11.5 L13.6 13.6" />
      <circle cx="11" cy="11" r="1.2" />
    </svg>
  );

  return (
    <span className="corners" aria-hidden="true">
      <span className="c tl">{corner}</span>
      <span className="c tr">{corner}</span>
      <span className="c bl">{corner}</span>
      <span className="c br">{corner}</span>
    </span>
  );
}

/** Россыпь искр. Координаты фиксированы: случайные ломали бы гидратацию. */
export function Sparkles({ points }: { points: Array<[number, number, number, number]> }) {
  return (
    <span className="sparkles" aria-hidden="true">
      {points.map(([x, y, size, delay], i) => (
        <svg
          key={i}
          viewBox="-10 -10 20 20"
          style={{ left: `${x}%`, top: `${y}%`, width: size, height: size, animationDelay: `${delay}s` }}
        >
          <path d={SPARK} />
        </svg>
      ))}
    </span>
  );
}

/** Горы у подножия первого экрана — те же, что на логотипе и фоне заказчицы. */
export function Mountains() {
  const id = useId().replace(/:/g, '');
  return (
    <svg className="mountains" viewBox="0 0 1440 260" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}a`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1A2560" />
          <stop offset="1" stopColor="#080C24" />
        </linearGradient>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#121A4A" />
          <stop offset="1" stopColor="#080C24" />
        </linearGradient>
        <linearGradient id={`${id}r`} gradientUnits="userSpaceOnUse" x1="330" y1="0" x2="1010" y2="0">
          <stop offset="0" stopColor="#E4BC6A" stopOpacity="0" />
          <stop offset=".5" stopColor="#FFE3A0" stopOpacity=".9" />
          <stop offset="1" stopColor="#E4BC6A" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        fill={`url(#${id}a)`}
        d="M0 190 L120 150 L210 172 L330 96 L420 140 L520 112 L610 150 L720 70 L800 118 L900 92 L1010 150 L1110 104 L1220 146 L1330 110 L1440 150 V260 H0 Z"
      />
      <path
        className="ridge"
        fill="none"
        stroke={`url(#${id}r)`}
        strokeWidth="1.2"
        d="M330 96 L420 140 L520 112 L610 150 L720 70 L800 118 L900 92 L1010 150"
      />
      <path
        fill={`url(#${id}b)`}
        d="M0 220 L160 186 L300 210 L460 168 L600 204 L760 176 L900 206 L1060 172 L1220 200 L1440 180 V260 H0 Z"
      />
    </svg>
  );
}

/** Золотой шёлк, как лента на логотипе. Медленно колышется. */
export function Silk({ className = '' }: { className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg className={`silk ${className}`.trim()} viewBox="0 0 800 600" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}s`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="800" y2="600">
          <stop offset="0" stopColor="#E4BC6A" stopOpacity="0" />
          <stop offset=".35" stopColor="#F6D892" stopOpacity=".38" />
          <stop offset=".55" stopColor="#C8963C" stopOpacity=".16" />
          <stop offset=".8" stopColor="#E4BC6A" stopOpacity=".1" />
          <stop offset="1" stopColor="#E4BC6A" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path className="silk-a" fill={`url(#${id}s)`} d="M-40 120 C180 40 300 300 520 210 C660 150 720 40 860 60 L860 76 C730 66 680 170 530 236 C300 330 170 80 -40 150 Z" />
      <path className="silk-b" fill={`url(#${id}s)`} d="M-40 420 C160 330 340 520 560 430 C680 380 760 300 860 320 L860 330 C760 320 690 400 570 452 C340 548 170 364 -40 440 Z" />
      <path className="silk-c" fill="none" stroke={`url(#${id}s)`} strokeWidth="1.2" d="M-40 170 C200 80 310 330 540 240 C680 186 740 90 860 104" />
    </svg>
  );
}
