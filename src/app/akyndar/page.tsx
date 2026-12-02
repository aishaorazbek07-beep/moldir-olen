import type { Metadata } from 'next';
import { ClosedSection } from '@/components/ClosedSection';
import { Poets } from '@/components/Poets';
import { loadPoets } from '@/lib/catalog';
import { loadSettings } from '@/lib/content';

export const metadata: Metadata = { title: 'Ақындар' };
export const dynamic = 'force-dynamic';

export default async function PoetsPage() {
  const [{ settings }, poets] = await Promise.all([loadSettings(), loadPoets()]);

  return (
    <section className="page-top band">
      {poets.length === 0 ? (
        <ClosedSection title={settings.poetsTitle} notice="Ақындар туралы ақпарат дайындалып жатыр." icon="poets" />
      ) : (
        <Poets poets={poets} title={settings.poetsTitle} lead={settings.poetsLead} />
      )}
    </section>
  );
}
