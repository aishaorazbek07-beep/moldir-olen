'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

/** Блоки с постоянной анимацией. Вне экрана им незачем тратить кадры. */
const ANIMATED = [
  '.hero',
  '.p-hero',
  '.facet',
  '.motif',
  '.seal',
  '.medals',
  '.poster',
  '.orn-band',
  '.apply-steps',
  '.ribbon',
  '.site-footer',
].join(',');

/**
 * Ставит паузу анимациям, которые сейчас не видны: класс .offscreen
 * останавливает их через animation-play-state. На длинной странице это
 * десятки вращений и бликов, которые иначе крутились бы впустую.
 *
 * После перехода на другую страницу список блоков собирается заново.
 */
export function MotionGate() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) entry.target.classList.toggle('offscreen', !entry.isIntersecting);
      },
      // Небольшой запас, чтобы анимация уже шла, когда блок въезжает в экран.
      { rootMargin: '120px 0px' },
    );

    // Страница дорисовывается после перехода — собираем блоки чуть позже.
    const timer = setTimeout(() => {
      document.querySelectorAll(ANIMATED).forEach((el) => io.observe(el));
    }, 300);

    return () => {
      clearTimeout(timer);
      io.disconnect();
    };
  }, [pathname]);

  return null;
}
