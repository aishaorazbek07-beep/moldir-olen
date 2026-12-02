'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

const TABS: Array<{ href: string; label: string; icon: ReactNode }> = [
  {
    href: '/',
    label: 'Басты',
    // шаңырақ
    icon: (
      <>
        <circle cx="12" cy="12" r="7.5" />
        <path d="M9.2 5.2c.6 4.4.6 9.2 0 13.6M14.8 5.2c-.6 4.4-.6 9.2 0 13.6M5.2 9.2c4.4.6 9.2.6 13.6 0M5.2 14.8c4.4-.6 9.2-.6 13.6 0" />
      </>
    ),
  },
  {
    href: '/moldir-olen',
    label: 'Өлең',
    // раскрытая книга со строками
    icon: (
      <>
        <path d="M12 6.5c-2.4-1.6-5.4-2-8-1.5v13c2.6-.5 5.6-.1 8 1.5 2.4-1.6 5.4-2 8-1.5V5c-2.6-.5-5.6-.1-8 1.5zM12 6.5v13" />
        <path d="M6.5 9h3M6.5 12h3M14.5 9h3M14.5 12h3" />
      </>
    ),
  },
  {
    href: '/oqushylar',
    label: 'Оқушылар',
    // звезда
    icon: <path d="M12 3.5l2.3 5.3 5.7.5-4.3 3.8 1.3 5.6L12 15.8l-5 2.9 1.3-5.6L4 9.3l5.7-.5z" />,
  },
  {
    href: '/moldir-auen',
    label: 'Әуен',
    // домбыра: корпус и две струны
    icon: (
      <>
        <path d="M8.5 20.5c-3 0-4.5-2-4.5-4.3 0-3.2 3-5.2 5.4-6.6L18 3.5l2.5 2.5-6.1 8.6c-1.4 2.4-3.4 5.9-5.9 5.9z" />
        <path d="M7.5 15.5l9-9M9 17l9-9" />
      </>
    ),
  },
  {
    href: '/dauys',
    label: 'Дауыс',
    icon: <path d="M12 20s-7-4.4-9.3-8.7A5.2 5.2 0 0112 6.4a5.2 5.2 0 019.3 4.9C19 15.6 12 20 12 20z" />,
  },
];

/** Нижняя панель на телефоне. На шагах заявки прячется — там своя панель кнопок. */
export function TabBar() {
  const pathname = usePathname();

  if (pathname.startsWith('/admin')) return null;
  if (/^\/[^/]+\/otinim/.test(pathname)) return null;

  return (
    <nav className="tabbar" aria-label="Негізгі бөлімдер">
      {TABS.map((tab) => {
        const active = isActive(pathname, tab.href);
        return (
          <Link
            key={tab.href}
            className={`tab${active ? ' on' : ''}`}
            href={tab.href}
            aria-current={active ? 'page' : undefined}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
              {tab.icon}
            </svg>
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function isActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}
