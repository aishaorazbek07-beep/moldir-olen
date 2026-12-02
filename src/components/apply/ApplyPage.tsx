import Link from 'next/link';
import { loadSettings } from '@/lib/content';
import { contractFor } from '@/lib/contract';
import { projectBySlug, projectTitle, type ProjectSlug } from '@/lib/projects';
import { Facet } from '../frame';
import { ApplyWizard } from './ApplyWizard';

export async function ApplyPage({ slug }: { slug: ProjectSlug }) {
  const project = projectBySlug(slug)!;
  const { settings, ok: dbOk } = await loadSettings();
  const conf = settings.projects[slug];

  // Без базы заявку не сохранить. Честнее сказать сразу, чем дать заполнить
  // пять шагов и показать ошибку на последнем.
  if (!conf.open || !dbOk) {
    return (
      <section className="page-top band">
        <Facet className={`closed tone-${project.tone}`}>
          <h1 className="h3">{projectTitle(project)}</h1>
          <p>{dbOk ? settings.closedNotice : 'Өтінім қабылдау жақында басталады. Сәл кейін қайта кіріңіз.'}</p>
          <Link className="btn btn-ghost" href={project.path}>
            Жоба туралы
          </Link>
        </Facet>
      </section>
    );
  }

  return (
    <section className="page-top">
      <ApplyWizard
        project={project}
        price={conf.price}
        payUrl={conf.payUrl}
        payCard={settings.payCard}
        contract={contractFor(project, conf.price, conf.contract)}
      />
    </section>
  );
}
