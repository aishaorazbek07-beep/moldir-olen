import type { CSSProperties } from 'react';
import type { Project } from '@/lib/projects';
import { SPARK } from './ornament';

/**
 * Живые знаки трёх проектов. У каждого своя анимация, взятая из его же мира:
 * строки стиха пишутся сами, созвездие Жетіқарақшы зажигается звезда за звездой,
 * две струны домбры дрожат после щипка.
 *
 * Анимации на чистом CSS: ни одного таймера в JS, при «уменьшить движение»
 * всё замирает в законченном виде.
 */

const VERSE = ['Өлең — жүректің тілі,', 'халықтың үні.', 'Сөз мөлдір болса —', 'жыр мәңгі.'];

/** Мөлдір өлең: строки проявляются слева направо, как будто их пишут. */
export function VerseMotif() {
  return (
    <div className="motif motif-verse" aria-hidden="true">
      {VERSE.map((line, i) => (
        <span key={line} className="vline" style={{ '--i': i } as CSSProperties}>
          {line}
        </span>
      ))}
    </div>
  );
}

/** Жетіқарақшы (Большая Медведица) и Темірқазық — Полярная звезда, на которую она указывает. */
const STARS: Array<[number, number, number]> = [
  [14, 30, 2.4],
  [34, 22, 2.8],
  [52, 30, 2.6],
  [68, 40, 2.4],
  [70, 66, 2.8],
  [96, 70, 3],
  [100, 44, 3.2],
];
const LINKS: Array<[number, number]> = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [5, 6],
  [6, 3],
];
const POLARIS: [number, number] = [108, 8];

/** Мөлдір өлең · оқушылар: созвездие собирается линия за линией. */
export function StarsMotif() {
  return (
    <svg className="motif motif-stars" viewBox="0 0 120 84" aria-hidden="true">
      {LINKS.map(([a, b], i) => (
        <line
          key={`${a}-${b}`}
          className="cline"
          x1={STARS[a][0]}
          y1={STARS[a][1]}
          x2={STARS[b][0]}
          y2={STARS[b][1]}
          pathLength={1}
          style={{ '--i': i } as CSSProperties}
        />
      ))}
      <line
        className="cline pointer"
        x1={STARS[6][0]}
        y1={STARS[6][1]}
        x2={POLARIS[0]}
        y2={POLARIS[1]}
        pathLength={1}
        style={{ '--i': 7 } as CSSProperties}
      />
      {STARS.map(([x, y, r], i) => (
        <circle key={i} className="cstar" cx={x} cy={y} r={r / 2.2} style={{ '--i': i } as CSSProperties} />
      ))}
      <path className="polaris" d={SPARK} transform={`translate(${POLARIS[0]} ${POLARIS[1]}) scale(.62)`} />
    </svg>
  );
}

/** Мөлдір әуен: гриф домбры и две струны, которые дрожат после щипка. */
export function StringsMotif() {
  return (
    <svg className="motif motif-strings" viewBox="0 0 120 84" aria-hidden="true">
      <path className="neck" d="M4 35 H96 M4 49 H96" />
      {[18, 30, 42, 54, 66, 78].map((x) => (
        <line key={x} className="fret" x1={x} y1="33" x2={x} y2="51" />
      ))}
      <ellipse className="body" cx="104" cy="42" rx="13" ry="17" />
      <circle className="hole" cx="104" cy="42" r="4.2" />
      <g className="string s1">
        <path d="M2 39 C40 39 70 39 118 39" />
      </g>
      <g className="string s2">
        <path d="M2 45 C40 45 70 45 118 45" />
      </g>
      {[0, 1, 2].map((i) => (
        // Сдвиг — на обёртке: CSS-анимация transform у самой ноты затёрла бы атрибут.
        <g key={i} transform={`translate(${30 + i * 24} 30)`}>
          <path
            className="note"
            d="M0 0 V-9 L6 -11 V-2 M0 0 a2.4 2 0 1 1 -.1 0 M6 -2 a2.4 2 0 1 1 -.1 0"
            style={{ '--i': i } as CSSProperties}
          />
        </g>
      ))}
    </svg>
  );
}

export function ProjectMotif({ project }: { project: Project }) {
  if (project.tone === 'aqua') return <StarsMotif />;
  if (project.tone === 'violet') return <StringsMotif />;
  return <VerseMotif />;
}
