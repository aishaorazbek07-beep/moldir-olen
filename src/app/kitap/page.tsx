import type { Metadata } from 'next';
import { Books } from '@/components/Books';
import { ClosedSection } from '@/components/ClosedSection';
import { loadBooks } from '@/lib/catalog';
import { loadSettings } from '@/lib/content';

export const metadata: Metadata = { title: 'Кітап алу' };
export const dynamic = 'force-dynamic';

export default async function BooksPage() {
  const [{ settings }, books] = await Promise.all([loadSettings(), loadBooks()]);

  return (
    <section className="page-top band">
      {books.length === 0 ? (
        <ClosedSection title={settings.booksTitle} notice="Кітаптар тізімі дайындалып жатыр." icon="books" />
      ) : (
        <Books books={books} title={settings.booksTitle} lead={settings.booksLead} />
      )}
    </section>
  );
}
