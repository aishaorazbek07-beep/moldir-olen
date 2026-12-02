import type { Metadata } from 'next';
import { ProjectPage } from '@/components/ProjectPage';

export const metadata: Metadata = {
  title: 'Мөлдір өлең · оқушылар',
  description: 'Мектеп оқушыларына арналған поэзиялық жоба. Өтінім тапсырыңыз.',
};

export const dynamic = 'force-dynamic';

export default function Page() {
  return <ProjectPage slug="oqushy" />;
}
