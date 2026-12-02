import type { Metadata } from 'next';
import Link from 'next/link';
import { CountUp } from '@/components/CountUp';
import { Facet, SectionHead } from '@/components/frame';
import { Reveal } from '@/components/Reveal';
import { PROJECT_STATS } from '@/lib/config';

export const metadata: Metadata = {
  title: 'Жоба туралы',
  description: 'Мөлдір өлең — қазақ поэзиясын жаңа биікке көтеретін рухани дода.',
};

export default function JobaPage() {
  return (
    <section className="page-top band">
      <SectionHead
        as="h1"
        title="Поэзия сахнада"
        lead="Қазақ поэзиясын жаңа биікке көтеретін рухани дода. Әр сәрсенбі — жаңа кеш, жаңа жыр, жаңа тартыс."
      />

      <Reveal>
        <div className="facts">
          {PROJECT_STATS.map((stat, i) => (
            <div className="fact-group" key={stat.label}>
              {i > 0 ? <span className="fact-sep" aria-hidden="true" /> : null}
              <div className="fact">
                <CountUp to={stat.value} />
                <span>{stat.label}</span>
              </div>
            </div>
          ))}
        </div>
      </Reveal>

      <Reveal>
        <Facet className="prize">
          <p className="prize-sum">3 000 000 ₸</p>
          <p className="prize-what">және алтын статуэтка</p>
          <p className="prize-note">Бас жүлде жеңімпаз өңірге табысталады</p>
          <Link className="btn btn-gold" href="/moldir-olen">
            Мөлдір өлең туралы
          </Link>
        </Facet>
      </Reveal>
    </section>
  );
}
