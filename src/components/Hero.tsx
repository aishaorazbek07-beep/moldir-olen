import Link from 'next/link';
import { PhotoLayer, RingText } from './details';
import { GoldDust } from './GoldDust';
import { Divider, Emblem, Mountains, Sparkles } from './ornament';

/** Искры вокруг эмблемы: x%, y%, размер, задержка. */
const SPARKS: Array<[number, number, number, number]> = [
  [12, 18, 14, 0],
  [86, 12, 18, 1.2],
  [92, 46, 10, 2.1],
  [6, 54, 12, 0.6],
  [78, 78, 14, 2.8],
  [20, 84, 9, 1.7],
  [50, 2, 11, 3.3],
];

/**
 * Первый экран «Мөлдір әлем».
 *
 * Слои снизу вверх: фото заказчицы, растворённое в ночи; лучи света; золотая
 * пыль; шаңырақ с кольцом надписи; название. Главное событие одно —
 * шаңырақ прорисовывается золотой линией, затем проступает название.
 */
export function Hero({ verse }: { verse: string }) {
  return (
    <section className="hero" id="top">
      <PhotoLayer className="hero-photo" focus="50% 60%" />
      <span className="hero-rays" aria-hidden="true" />
      <GoldDust />

      <div className="hero-stage">
        <RingText text="МӨЛДІР ӘЛЕМ ✦ ПОЭЗИЯ ✦ ӘУЕН ✦ 20 ӨҢІР ✦ ҰЛТТЫҚ ЖОБА ✦ " className="hero-ring" />
        <Emblem className="hero-emblem" />
        <Sparkles points={SPARKS} />
      </div>

      <h1 className="hero-title">
        <span className="ht r1 foil" data-text="Мөлдір">
          Мөлдір
        </span>
        <span className="ht r2 foil">әлем</span>
      </h1>

      <Divider className="hero-divider" />

      <p className="hero-sub">Поэзия мен әуеннің ұлттық жобасы</p>

      {verse ? (
        <p className="hero-verse">
          {verse.split('\n').map((line, i) => (
            <span key={i}>{line}</span>
          ))}
        </p>
      ) : null}

      <div className="hero-cta">
        <Link className="btn btn-gold" href="/otinim">
          Өтінім тапсыру
        </Link>
        <Link className="btn btn-ghost" href="/dauys">
          Дауыс беру
        </Link>
      </div>

      <a className="scroll-cue" href="#alem" aria-label="Бөлімдерге өту">
        <span />
      </a>

      <Mountains />
    </section>
  );
}
