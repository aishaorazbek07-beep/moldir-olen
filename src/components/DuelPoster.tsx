import Link from 'next/link';
import type { TeamRecord } from '@/lib/content';
import { CityPhoto } from './CityPhoto';
import { RingText } from './details';
import { Sparkles } from './ornament';

const SPARKS: Array<[number, number, number, number]> = [
  [48, 10, 12, 0.3],
  [54, 86, 10, 1.9],
  [8, 12, 9, 2.6],
  [92, 80, 11, 1.1],
];

/**
 * Афиша суперфинала: два города, рассечённые золотой диагональю, в центре —
 * печать VS с кольцом надписи. Язык турнирной афиши, а не карточки.
 */
export function DuelPoster({ teams, kicker }: { teams: TeamRecord[]; kicker: string }) {
  const [a, b] = teams;
  if (!a || !b) return null;

  return (
    <Link className="poster" href="/dauys" aria-label={`${a.name} мен ${b.name}: дауыс беру`}>
      <span className="poster-side a">
        {a.imageUrl ? <CityPhoto src={a.imageUrl} alt="" /> : null}
      </span>
      <span className="poster-side b">
        {b.imageUrl ? <CityPhoto src={b.imageUrl} alt="" /> : null}
      </span>
      <span className="poster-veil" aria-hidden="true" />
      <span className="poster-cut" aria-hidden="true" />

      <span className="poster-kicker">{kicker}</span>

      <span className="poster-vs" aria-hidden="true">
        <RingText text="МӨЛДІР ӨЛЕҢ ✦ СУПЕРФИНАЛ ✦ 2-МАУСЫМ ✦ " className="poster-ring" />
        <b>VS</b>
      </span>

      <span className="poster-name a">{a.name}</span>
      <span className="poster-name b">{b.name}</span>

      <span className="poster-cta">Дауыс беру бетіне өту</span>
      <Sparkles points={SPARKS} />
    </Link>
  );
}
