import type { ElementType, ReactNode } from 'react';
import { Corners, Divider } from './ornament';

/**
 * Грань — главная форма сайта: срезанные углы, как у огранённого камня
 * («мөлдір» — прозрачный, чистый), и золотая кромка, по которой бежит блик.
 */
export function Facet({
  children,
  className = '',
  as: Tag = 'div',
  corners = true,
}: {
  children: ReactNode;
  className?: string;
  as?: ElementType;
  corners?: boolean;
}) {
  return (
    <Tag className={`facet ${className}`.trim()}>
      <div className="facet-in">
        {corners ? <Corners /> : null}
        {children}
      </div>
    </Tag>
  );
}

/** Заголовок раздела: орнамент вместо надзаголовка, затем заголовок и пояснение. */
export function SectionHead({
  title,
  lead,
  as: Tag = 'h2',
}: {
  title: ReactNode;
  lead?: ReactNode;
  as?: 'h1' | 'h2';
}) {
  return (
    <header className="sec-head">
      <Divider />
      <Tag className="h2">{title}</Tag>
      {lead ? <p className="lead">{lead}</p> : null}
    </header>
  );
}
