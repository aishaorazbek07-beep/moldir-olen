import type { ReactNode } from 'react';

/** Линейные иконки в одном почерке с орнаментом: тонкая линия, скруглённые концы. */
const PATHS: Record<string, ReactNode> = {
  region: (
    <>
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0113 0c0 5.4-6.5 11-6.5 11z" />
      <circle cx="12" cy="10" r="2.4" />
    </>
  ),
  bio: (
    <>
      <circle cx="12" cy="8.5" r="3.6" />
      <path d="M4.8 20c.8-3.8 3.6-5.8 7.2-5.8s6.4 2 7.2 5.8" />
    </>
  ),
  photos: (
    <>
      <rect x="3.5" y="6.5" width="13" height="11" rx="1" />
      <path d="M7.5 4.5h12v10" />
      <path d="M3.5 15l3.6-3.4 3 2.6 2.2-1.8 4.2 3.8" />
    </>
  ),
  poems: (
    <>
      <path d="M6 3.5h9l3.5 3.5v13.5H6z" />
      <path d="M15 3.5V7h3.5M8.8 11h6.6M8.8 14h6.6M8.8 17h4" />
    </>
  ),
  songs: (
    <>
      <path d="M9 17.5V6l10-2.2v11.5" />
      <circle cx="6.6" cy="17.6" r="2.4" />
      <circle cx="16.6" cy="15.4" r="2.4" />
    </>
  ),
  contract: (
    <>
      <path d="M5 3.5h10l4 4V20.5H5z" />
      <path d="M8 16.5c1.2-1.6 2-1.6 2.6 0 .6 1.5 1.4 1.5 2.4-.3.7-1.3 1.4-1.3 2 0" />
      <path d="M8 9h7M8 12h5" />
    </>
  ),
  payment: (
    <>
      <rect x="3" y="6" width="18" height="12.5" rx="1.5" />
      <path d="M3 10h18M6.5 15h4" />
    </>
  ),
  vote: <path d="M12 20s-7-4.4-9.3-8.7A5.2 5.2 0 0112 6.4a5.2 5.2 0 019.3 4.9C19 15.6 12 20 12 20z" />,
  duel: (
    <>
      <path d="M4 4l9 9M4 4h3.6M4 4v3.6M20 4l-9 9M20 4h-3.6M20 4v3.6" />
      <path d="M8.5 15.5l-3 3M15.5 15.5l3 3M6.5 13.5l4 4M17.5 13.5l-4 4" />
    </>
  ),
  poets: (
    <>
      <circle cx="9" cy="8.5" r="3" />
      <circle cx="16.5" cy="9.5" r="2.4" />
      <path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5M14.6 14.4c2.6-.6 5 .8 5.6 4.1" />
    </>
  ),
  books: (
    <>
      <path d="M5 4.5h4.5v15H5zM9.5 4.5H14v15H9.5z" />
      <path d="M14.6 5.6l4.2-1 3 14.2-4.2 1z" />
    </>
  ),
  ticket: (
    <path d="M3.5 8.5a2 2 0 002-2h13a2 2 0 002 2v2a2 2 0 000 3v2a2 2 0 00-2 2h-13a2 2 0 00-2-2v-2a2 2 0 000-3z" />
  ),
  check: <path d="M5 12.5l4.2 4.2L19 7" />,
  play: (
    <>
      <rect x="2.5" y="5" width="19" height="14" rx="4" />
      <path d="M10.2 9.2l5 2.8-5 2.8z" />
    </>
  ),
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = '' }: { name: string; className?: string }) {
  return (
    <svg
      className={`icon ${className}`.trim()}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name] ?? null}
    </svg>
  );
}
