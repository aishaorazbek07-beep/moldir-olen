import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, Manrope } from 'next/font/google';
import type { ReactNode } from 'react';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import { Sky } from '@/components/Sky';
import { TabBar } from '@/components/TabBar';
import { loadSettings } from '@/lib/content';
import './globals.css';
import './details.css';

/**
 * Шрифты с казахскими буквами (ә, ғ, қ, ң, ө, ұ, ү, һ, і живут в cyrillic-ext).
 * Cormorant Garamond ближе всего к буквам логотипа, Manrope — спокойный и
 * хорошо читается на телефоне.
 */
const display = Cormorant_Garamond({
  subsets: ['cyrillic', 'cyrillic-ext', 'latin'],
  weight: ['500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-display',
  display: 'swap',
});

const body = Manrope({
  subsets: ['cyrillic', 'cyrillic-ext', 'latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-body',
  display: 'swap',
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://moldir-olen.vercel.app';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Мөлдір әлем | Поэзия мен әуеннің ұлттық жобасы',
    template: '%s | Мөлдір әлем',
  },
  description:
    'Мөлдір әлем: Мөлдір өлең, Мөлдір өлең · оқушылар және Мөлдір әуен жобаларына өтінім тапсырыңыз. 20 өңір, ұлттық сахна.',
  openGraph: {
    title: 'Мөлдір әлем',
    description: 'Поэзия мен әуеннің ұлттық жобасы. Өтінім тапсырыңыз.',
    locale: 'kk_KZ',
    type: 'website',
    images: ['/logo.jpg'],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#080C24',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Подвал общий для всех страниц, поэтому настройки читаются здесь.
  // При недоступной базе loadSettings отдаёт слепок из кода.
  const { settings } = await loadSettings();

  return (
    <html lang="kk" className={`${display.variable} ${body.variable}`}>
      <body>
        {/* Небо живёт в оболочке: при переходах между страницами оно не перезапускается */}
        <Sky />
        <SiteHeader />
        <main id="main">{children}</main>
        <SiteFooter settings={settings} />
        <TabBar />
      </body>
    </html>
  );
}
