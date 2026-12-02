import type { Metadata } from 'next';
import { ApplySteps } from '@/components/ApplySteps';
import { SectionHead } from '@/components/frame';

export const metadata: Metadata = {
  title: 'Дода форматы',
  description: 'Мөлдір өлең додасы қалай өтеді: іріктеуден суперфиналға дейін.',
};

const STEPS = [
  { title: 'Онлайн іріктеу', text: 'Өтінім тапсырған ақындар арасынан үздіктер таңдалады.', icon: 'poems' },
  { title: 'Дуэль кештері', text: 'Әр кеште екі өңірдің ақындары сахнада бақ сынасады.', icon: 'duel' },
  { title: 'Халық дауысы', text: 'Жеңімпазды көрермен дауысы шешеді, әр дауыс саналады.', icon: 'vote' },
  { title: 'Суперфинал', text: 'Үздік өңірлер бас жүлде үшін кездеседі.', icon: 'ticket' },
];

export default function FormatPage() {
  return (
    <section className="page-top band">
      <SectionHead as="h1" title="Дода қалай өтеді" />
      <ApplySteps steps={STEPS} />
    </section>
  );
}
