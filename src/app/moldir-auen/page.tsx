import type { Metadata } from 'next';
import { ProjectPage } from '@/components/ProjectPage';

export const metadata: Metadata = {
  title: 'Мөлдір әуен',
  description: 'Сазгерлерге арналған жоба. Өтінім тапсырыңыз.',
};

export const dynamic = 'force-dynamic';

export default function Page() {
  return <ProjectPage slug="auen" />;
}
