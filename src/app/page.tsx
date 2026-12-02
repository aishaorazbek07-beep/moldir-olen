import Link from 'next/link';
import { ApplySteps, STEP_ICONS } from '@/components/ApplySteps';
import { Books } from '@/components/Books';
import { CountUp } from '@/components/CountUp';
import { OrnamentBand } from '@/components/details';
import { DuelPoster } from '@/components/DuelPoster';
import { FirstDuel } from '@/components/FirstDuel';
import { Facet, SectionHead } from '@/components/frame';
import { Hero } from '@/components/Hero';
import { Icon } from '@/components/icons';
import { Poets } from '@/components/Poets';
import { Reveal } from '@/components/Reveal';
import { Ribbon } from '@/components/Ribbon';
import { VerseScroll } from '@/components/VerseScroll';
import { WorldCard } from '@/components/WorldCard';
import { loadBooks, loadPoets } from '@/lib/catalog';
import { loadSettings, loadTeams } from '@/lib/content';
import { loadDuels } from '@/lib/duels';
import { PROJECTS } from '@/lib/projects';
import { REGIONS } from '@/lib/regions';

export const dynamic = 'force-dynamic';

const STEPS = [
  { title: 'Өңірді таңдаңыз', text: '20 өңірдің тізімі өзі шығады.' },
  { title: 'Өзіңіз туралы жазыңыз', text: 'Аты-жөні, телефон және қысқаша өмірбаян.' },
  { title: 'Үш фотосурет жүктеңіз', text: 'Телефоннан тікелей, сурет өзі кішірейеді.' },
  { title: 'Шығармаларыңызды жіберіңіз', text: 'Өлеңдердің мәтіні немесе әндердің сілтемесі.' },
  { title: 'Келісім шартқа қол қойыңыз', text: 'Мәтінмен танысып, экранда саусақпен қол қоясыз.' },
  { title: 'Қатысу жарнасын төлеңіз', text: 'ИП сілтемесі арқылы, сома тіркелген.' },
].map((s, i) => ({ ...s, icon: STEP_ICONS[i] }));

const TOURNAMENT = [
  { href: '/dauys', title: 'Дауыс беру', note: 'Ұнаған қалаңызды қолдаңыз', icon: 'vote' },
  { href: '/duels', title: 'Дуэльдер', note: 'Кештер кестесі мен билеттер', icon: 'duel' },
  { href: '/akyndar', title: 'Ақындар', note: 'Додаға қатысушылар', icon: 'poets' },
  { href: '/kitap', title: 'Кітаптар', note: 'Ақындардың жинақтары', icon: 'books' },
];

export default async function HomePage() {
  const [{ settings }, { teams }, { duels }, poets, books] = await Promise.all([
    loadSettings(),
    loadTeams(),
    loadDuels(),
    loadPoets(),
    loadBooks(),
  ]);

  // Табло — только для предстоящей дуэли; прошедшие летние кеши его не занимают.
  const now = Date.now();
  const first = duels.find((d) => new Date(d.startsAt).getTime() > now) ?? null;
  const photoFor = (name: string) =>
    teams.find((t) => t.name === name || name.includes(t.name))?.imageUrl ?? '';
  const prize = settings.heroTags.find((t) => t.includes('₸')) ?? '';

  return (
    <>
      <Hero verse={settings.heroVerse} />

      <OrnamentBand />

      <section id="alem" className="band">
        <SectionHead
          ghost="әлем"
          title="Үш бөлім, бір сахна"
          lead="Ақындарға, жас ақындарға және сазгерлерге. Өзіңізге жақын бөлімді таңдап, өтінім тапсырыңыз."
        />
        <div className="worlds">
          {PROJECTS.map((project) => (
            <Reveal key={project.slug}>
              <WorldCard project={project} conf={settings.projects[project.slug]} />
            </Reveal>
          ))}
        </div>
      </section>

      <Reveal>
        <div className="medals">
          <div className="medal-c">
            <span className="medal-ring" aria-hidden="true" />
            <CountUp to={REGIONS.length} />
            <span>өңір</span>
          </div>
          <div className="medal-c">
            <span className="medal-ring" aria-hidden="true" />
            <CountUp to={PROJECTS.length} />
            <span>бөлім</span>
          </div>
          <div className="medal-c">
            <span className="medal-ring" aria-hidden="true" />
            <CountUp to={STEPS.length} />
            <span>қадам</span>
          </div>
        </div>
        {prize ? (
          <div className="prize-strip">
            <span className="prize-strip-line" aria-hidden="true" />
            <p>
              <b>{prize.replace(/\s*бас жүлде.*/i, '')}</b>
              <span>Мөлдір өлең бас жүлдесі</span>
            </p>
            <span className="prize-strip-line" aria-hidden="true" />
          </div>
        ) : null}
      </Reveal>

      <section className="band">
        <SectionHead ghost="қадам" title="Өтінім қалай тапсырылады" lead="Алты қадам. Барлығы телефоннан толтырылады." />
        <ApplySteps steps={STEPS} />
        <Reveal>
          <div className="center-row">
            <Link className="btn btn-gold" href="/otinim">
              Бөлімді таңдау
            </Link>
          </div>
        </Reveal>
      </section>

      <Ribbon />

      <section className="band">
        <SectionHead ghost="турнир" title="Мөлдір өлең · 2-маусым" lead={settings.aboutText} />

        {first ? (
          <FirstDuel
            duel={first}
            label={settings.firstDuelLabel}
            photoA={photoFor(first.teamA)}
            photoB={photoFor(first.teamB)}
          />
        ) : (
          <Reveal>
            <DuelPoster teams={teams} kicker={settings.voteEyebrow} />
          </Reveal>
        )}

        <div className="tiles">
          {TOURNAMENT.map((tile) => (
            <Reveal key={tile.href}>
              <Link className="tile" href={tile.href}>
                <Icon name={tile.icon} />
                <b>{tile.title}</b>
                <small>{tile.note}</small>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <OrnamentBand className="spaced" />

      <VerseScroll />

      {poets.length > 0 ? (
        <section className="band">
          <Poets poets={poets.slice(0, 4)} title={settings.poetsTitle} lead={settings.poetsLead} />
          {poets.length > 4 ? (
            <div className="center-row">
              <Link className="btn btn-ghost" href="/akyndar">
                Барлық ақындар
              </Link>
            </div>
          ) : null}
        </section>
      ) : null}

      {books.length > 0 ? (
        <section className="band">
          <Books books={books.slice(0, 4)} title={settings.booksTitle} lead={settings.booksLead} />
        </section>
      ) : null}

      <section className="band">
        <Reveal>
          <Facet className="finale">
            <p className="finale-verse">Сөзіңіз бен әуеніңіз елге жетсін.</p>
            <p className="finale-sub">Қабылдау 20 өңірден жүріп жатыр.</p>
            <Link className="btn btn-gold" href="/otinim">
              Өтінім тапсыру
            </Link>
          </Facet>
        </Reveal>
      </section>
    </>
  );
}
