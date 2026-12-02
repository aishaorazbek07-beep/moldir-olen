import type { Metadata } from 'next';
import { ApplyPage } from '@/components/apply/ApplyPage';

export const metadata: Metadata = {
  title: 'Өтінім · Мөлдір әуен',
  description: 'Мөлдір әуен жобасына өтінім тапсыру.',
};

export const dynamic = 'force-dynamic';

export default function Page() {
  return <ApplyPage slug="auen" />;
}
