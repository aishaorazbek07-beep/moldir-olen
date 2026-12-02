import type { Metadata } from 'next';
import { ClosedSection } from '@/components/ClosedSection';
import { loadSettings } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Билет алу',
  description: 'Поэзия кештеріне билет.',
};

export const dynamic = 'force-dynamic';

export default async function BiletPage() {
  const { settings } = await loadSettings();

  return (
    <section className="page-top band">
      <ClosedSection title="Билет алу" notice={settings.closedNotice} icon="ticket" />
    </section>
  );
}
