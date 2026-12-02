'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { EmblemMark } from './ornament';

const NAV = [
  { href: '/moldir-olen', label: 'Мөлдір өлең' },
  { href: '/oqushylar', label: 'Оқушылар' },
  { href: '/moldir-auen', label: 'Мөлдір әуен' },
  { href: '/dauys', label: 'Дауыс беру' },
  { href: '/duels', label: 'Дуэльдер' },
];

/**
 * Шапка: знак и название «Мөлдір әлем». На широком экране — разделы,
 * на телефоне их заменяет нижняя панель, а здесь остаётся только кнопка заявки.
 */
export function SiteHeader() {
  const pathname = usePathname();
  if (pathname.startsWith('/admin')) return null;

  return (
    <header className="site-header">
      <Link className="brand" href="/" aria-label="Мөлдір әлем — басты бет">
        <EmblemMark />
        <span className="brand-name">
          <b>Мөлдір</b> <span>әлем</span>
        </span>
      </Link>

      <nav className="top-nav" aria-label="Бөлімдер">
        {NAV.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={pathname === item.href || pathname.startsWith(`${item.href}/`) ? 'on' : ''}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      <Link className="btn btn-gold btn-sm header-cta" href="/otinim">
        Өтінім тапсыру
      </Link>
    </header>
  );
}
