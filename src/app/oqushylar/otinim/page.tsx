import type { Metadata } from 'next';
import { ApplyPage } from '@/components/apply/ApplyPage';

export const metadata: Metadata = {
  title: 'Өтінім · Мөлдір өлең · оқушылар',
  description: 'Мөлдір өлең · оқушылар жобасына өтінім тапсыру.',
};

export const dynamic = 'force-dynamic';

export default function Page() {
  return <ApplyPage slug="oqushy" />;
}
