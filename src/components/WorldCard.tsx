import Link from 'next/link';
import type { ProjectSettings } from '@/lib/content';
import type { Project } from '@/lib/projects';
import { PhotoLayer, Seal } from './details';
import { Facet } from './frame';
import { ProjectMotif } from './motifs';
import { Tilt } from './Tilt';

/** Какой участок фото заказчицы лежит под каждым проектом. */
const FOCUS: Record<Project['tone'], string> = {
  gold: '12% 78%', // перо и тёмный шёлк
  aqua: '72% 46%', // снежные вершины
  violet: '96% 60%', // светлый шёлк и цветущие ветви
};

/** Карточка проекта: фото-фактура, живой знак, печать со взносом, кнопка заявки. */
export function WorldCard({ project, conf }: { project: Project; conf: ProjectSettings }) {
  return (
    <Tilt className="world-tilt">
      <Facet as="article" className={`world tone-${project.tone}`}>
        <PhotoLayer className="world-photo" focus={FOCUS[project.tone]} />
        <span className="world-glare" aria-hidden="true" />

        <Link className="world-motif" href={project.path} tabIndex={-1} aria-hidden="true">
          <ProjectMotif project={project} />
        </Link>

        <h3 className="world-name">
          <Link href={project.path}>
            <span className="tone-foil">{project.name}</span>
            {project.suffix ? <small>{project.suffix}</small> : null}
          </Link>
        </h3>
        <p className="world-aud">{project.audience}</p>
        <p className="world-lead">{project.lead}</p>

        <ul className="world-needs" aria-label="Өтінімге не керек">
          <li>20 өңір</li>
          <li>3 фото</li>
          <li>{project.worksTitle}</li>
          <li>Келісім шарт</li>
        </ul>

        <Seal price={conf.price} className="world-seal" />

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
    </Tilt>
  );
}
