import Link from 'next/link';
import { loadSettings } from '@/lib/content';
import { tenge } from '@/lib/format';
import { PROJECTS, projectBySlug, requirements, type ProjectSlug } from '@/lib/projects';
import { ApplySteps, STEP_ICONS } from './ApplySteps';
import { Facet, SectionHead } from './frame';
import { Icon } from './icons';
import { ProjectMotif } from './motifs';
import { Divider, Sparkles } from './ornament';
import { Reveal } from './Reveal';

const SPARKS: Array<[number, number, number, number]> = [
  [8, 20, 12, 0.4],
  [90, 16, 16, 1.6],
  [84, 70, 10, 2.4],
  [14, 76, 9, 3.1],
];

const TOURNAMENT = [
  { href: '/dauys', title: 'Дауыс беру', icon: 'vote' },
  { href: '/duels', title: 'Дуэльдер', icon: 'duel' },
  { href: '/akyndar', title: 'Ақындар', icon: 'poets' },
  { href: '/kitap', title: 'Кітаптар', icon: 'books' },
];

/** Страница проекта: кому, что подготовить, сколько стоит и кнопка заявки. */
export async function ProjectPage({ slug }: { slug: ProjectSlug }) {
  const project = projectBySlug(slug)!;
  const { settings } = await loadSettings();
  const conf = settings.projects[slug];
  const others = PROJECTS.filter((p) => p.slug !== slug);

  const steps = requirements(project).map((r, i) => ({
    ...r,
    icon: i === 3 ? (project.works === 'songs' ? 'songs' : 'poems') : STEP_ICONS[i],
  }));

  return (
    <div className={`project tone-${project.tone}`}>
      <section className="p-hero">
        <div className="p-stage">
          {slug === 'olen' ? (
            <span className="p-logo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.jpg" alt="Мөлдір өлең логотипі" width={589} height={437} />
            </span>
          ) : (
            <div className="p-motif">
              <ProjectMotif project={project} />
            </div>
          )}
          <Sparkles points={SPARKS} />
        </div>

        <p className="p-aud">{project.audience}</p>
        <h1 className="p-title">
          <span className="tone-foil">{project.name}</span>
          {project.suffix ? <small>{project.suffix}</small> : null}
        </h1>
        <Divider />
        <p className="p-lead">{project.lead}</p>

        <div className="p-price">
          <span>Қатысу жарнасы</span>
          <b>{tenge(conf.price)}</b>
        </div>

        <div className="hero-cta">
          {conf.open ? (
            <Link className="btn btn-tone" href={`${project.path}/otinim`}>
              Өтінім тапсыру
            </Link>
          ) : (
            <span className="btn btn-ghost is-static">Қабылдау әзірге жабық</span>
          )}
        </div>
      </section>

      <section className="band">
        <Reveal>
          <Facet className="prose-panel">
            <h2 className="h3">Жоба туралы</h2>
            {project.about.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </Facet>
        </Reveal>
      </section>

      <section className="band">
        <SectionHead title="Не дайындау керек" lead="Өтінім алты қадамнан тұрады. Барлығы телефоннан толтырылады." />
        <ApplySteps steps={steps} />
      </section>

      <section className="band">
        <Reveal>
          <Facet className="pay-panel">
            <Icon name="payment" className="pay-panel-icon" />
            <h2 className="h3">Төлем туралы</h2>
            <p>
              Қатысу жарнасы — <b>{tenge(conf.price)}</b>. Сома тіркелген, басқа сомадағы төлем
              қабылданбайды.
            </p>
            <p>
              Төлем ИП сілтемесі арқылы жасалады. Төлегеннен кейін төлеушінің аты-жөні мен нөмірін
              қалдырасыз, ұйымдастырушылар төлемді тексеріп, өтініміңізді растайды.
            </p>
            {conf.open ? (
              <Link className="btn btn-tone" href={`${project.path}/otinim`}>
                Өтінім тапсыру
              </Link>
            ) : null}
          </Facet>
        </Reveal>
      </section>

      {slug === 'olen' ? (
        <section className="band">
          <SectionHead title="Турнир жалғасуда" lead="2-маусымның дуэльдері, дауыс беру, ақындар мен кітаптар." />
          <div className="tiles">
            {TOURNAMENT.map((tile) => (
              <Reveal key={tile.href}>
                <Link className="tile" href={tile.href}>
                  <Icon name={tile.icon} />
                  <b>{tile.title}</b>
                </Link>
              </Reveal>
            ))}
          </div>
        </section>
      ) : null}

      <section className="band">
        <SectionHead title="Басқа бөлімдер" />
        <div className="others">
          {others.map((p) => (
            <Reveal key={p.slug}>
              <Link className={`other tone-${p.tone}`} href={p.path}>
                <span className="other-motif">
                  <ProjectMotif project={p} />
                </span>
                <span className="other-text">
                  <b className="tone-text">
                    {p.name}
                    {p.suffix ? <small> · {p.suffix}</small> : null}
                  </b>
                  <span>{p.audience}</span>
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>
    </div>
  );
}
