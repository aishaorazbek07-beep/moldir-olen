import type { Metadata } from 'next';
import { Duels } from '@/components/Duels';
import { VoteSection } from '@/components/VoteSection';
import { loadSettings, loadTeams } from '@/lib/content';
import { loadDuels } from '@/lib/duels';
import { loadCounts } from '@/lib/repo';
import { buildTeams } from '@/lib/votes';

export const metadata: Metadata = {
  title: 'Дауыс беру',
  description: 'Финалист қалаларға Kaspi арқылы дауыс беріңіз.',
};

// Счётчики должны быть свежими при каждом заходе — кэшировать нельзя.
export const dynamic = 'force-dynamic';

export default async function DauysPage() {
  const [{ teams }, { settings }, { counts, ok: countsOk }, { duels }] = await Promise.all([
    loadTeams(),
    loadSettings(),
    loadCounts(),
    loadDuels(),
  ]);

  // buildTeams отсекает разбивку «заявлено / подтверждено / корректировка» —
  // на клиент уходит только итоговое число голосов.
  const rows = buildTeams(teams, counts);

  return (
    <section className="page-top band">
      <VoteSection
        initialTeams={rows}
        votePrice={settings.votePrice}
        eyebrow={settings.voteEyebrow}
        title={settings.voteTitle}
        lead={settings.voteLead}
        note={settings.voteNote}
        available={countsOk}
      />

      <div className="band-inner">
        <Duels duels={duels} title={settings.duelsTitle} youtubeUrl={settings.youtubeUrl} />
      </div>
    </section>
  );
}
