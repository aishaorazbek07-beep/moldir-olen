import Link from 'next/link';
import type { ProjectSettings } from '@/lib/content';
import { tenge } from '@/lib/format';
import type { Project } from '@/lib/projects';
import { Facet } from './frame';
import { ProjectMotif } from './motifs';

/** Карточка проекта: живой знак, название, для кого, взнос и кнопка заявки. */
export function WorldCard({ project, conf }: { project: Project; conf: ProjectSettings }) {
  return (
    <Facet as="article" className={`world tone-${project.tone}`}>
      <Link className="world-motif" href={project.path} tabIndex={-1} aria-hidden="true">
        <ProjectMotif project={project} />
      </Link>

      <h3 className="world-name">
        <Link href={project.path}>
          <span className="tone-text">{project.name}</span>
          {project.suffix ? <small>{project.suffix}</small> : null}
        </Link>
      </h3>
      <p className="world-aud">{project.audience}</p>
      <p className="world-lead">{project.lead}</p>

      <div className="world-price">
        <span>Қатысу жарнасы</span>
        <b>{tenge(conf.price)}</b>
      </div>

      <div className="world-actions">
        {conf.open ? (
          <Link className="btn btn-tone btn-block" href={`${project.path}/otinim`}>
            Өтінім тапсыру
          </Link>
        ) : (
          <span className="btn btn-ghost btn-block is-static">Қабылдау жабық</span>
        )}
        <Link className="text-link" href={project.path}>
          Толығырақ
        </Link>
      </div>
    </Facet>
  );
}
