import type { Metadata } from 'next';
import { ClosedSection } from '@/components/ClosedSection';
import { Duels } from '@/components/Duels';
import { SectionHead } from '@/components/frame';
import { loadSettings } from '@/lib/content';
import { loadDuels } from '@/lib/duels';

export const metadata: Metadata = { title: 'Дуэльдер' };
export const dynamic = 'force-dynamic';

export default async function DuelsPage() {
  const [{ settings }, { duels }] = await Promise.all([loadSettings(), loadDuels()]);

  return (
    <section className="page-top band">
      {duels.length === 0 ? (
        <ClosedSection title={settings.duelsTitle} notice="Жаңа дуэльдер кестесі жақында жарияланады." icon="duel" />
      ) : (
        <>
          <SectionHead as="h1" title={settings.duelsTitle} lead="Мөлдір өлең кештерінің кестесі." />
          <Duels duels={duels} title="" youtubeUrl={settings.youtubeUrl} />
        </>
      )}
    </section>
  );
}
