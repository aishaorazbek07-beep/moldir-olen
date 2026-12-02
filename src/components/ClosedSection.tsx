import Link from 'next/link';
import { Facet, SectionHead } from './frame';
import { Icon } from './icons';
import { Reveal } from './Reveal';

/**
 * Раздел, который пока не работает. Честнее, чем прятать его: человек,
 * пришедший по старой ссылке, видит, что происходит и куда идти дальше.
 */
export function ClosedSection({
  title,
  notice,
  icon = 'ticket',
}: {
  title: string;
  notice: string;
  icon?: string;
}) {
  return (
    <>
      <SectionHead as="h1" title={title} />
      <Reveal>
        <Facet className="closed">
          <Icon name={icon} className="closed-icon" />
          <p className="closed-title">Әзірге жабық</p>
          <p>{notice}</p>
          <div className="closed-actions">
            <Link className="btn btn-gold" href="/otinim">
              Өтінім тапсыру
            </Link>
            <Link className="btn btn-ghost" href="/dauys">
              Дауыс беру
            </Link>
          </div>
        </Facet>
      </Reveal>
    </>
  );
}
