import type { Metadata } from 'next';
import { ProjectPage } from '@/components/ProjectPage';

export const metadata: Metadata = {
  title: 'Мөлдір өлең',
  description: 'Ақындарға арналған ұлттық поэзиялық жоба. Өтінім тапсырыңыз.',
};

export const dynamic = 'force-dynamic';

export default function Page() {
  return <ProjectPage slug="olen" />;
}
