import type { Metadata } from 'next';
import { SectionHead } from '@/components/frame';
import { Reveal } from '@/components/Reveal';
import { WorldCard } from '@/components/WorldCard';
import { loadSettings } from '@/lib/content';
import { PROJECTS } from '@/lib/projects';

export const metadata: Metadata = {
  title: 'Өтінім тапсыру',
  description: 'Мөлдір өлең, Мөлдір өлең · оқушылар және Мөлдір әуен жобаларына өтінім тапсыру.',
};

export const dynamic = 'force-dynamic';

export default async function OtinimPage() {
  const { settings } = await loadSettings();

  return (
    <section className="page-top band">
      <SectionHead
        as="h1"
        title="Өтінім тапсыру"
        lead="Бөлімді таңдаңыз. Әр бөлімде өтінім алты қадамнан тұрады: өңір, өмірбаян, үш фото, шығармалар, келісім шарт және төлем."
      />
      <div className="worlds">
        {PROJECTS.map((project) => (
          <Reveal key={project.slug}>
            <WorldCard project={project} conf={settings.projects[project.slug]} />
          </Reveal>
        ))}
      </div>
    </section>
  );
}
