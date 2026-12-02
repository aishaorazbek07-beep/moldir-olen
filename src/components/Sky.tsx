'use client';

import { useEffect, useRef } from 'react';
import { Silk } from './ornament';

/**
 * Небо сайта: ночная лазурь, две россыпи мерцающих звёзд, свечение трёх
 * проектов (золото, бирюза, аметист), золотой шёлк и плёночное зерно.
 *
 * Всё неподвижное — фоновыми слоями, мерцание — одной анимацией прозрачности
 * на слой: на телефоне это дешевле сотен отдельных звёзд.
 * Тонкая золотая нить вверху показывает, сколько страницы прочитано.
 */
export function Sky() {
  const threadRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let ticking = false;

    const onScroll = () => {
      if (ticking) return;
      ticking = true;

      requestAnimationFrame(() => {
        ticking = false;
        const bar = threadRef.current;
        if (!bar) return;
        const scrollable = document.documentElement.scrollHeight - innerHeight;
        bar.style.transform = `scaleX(${scrollable > 0 ? Math.min(1, scrollY / scrollable) : 0})`;
        document.documentElement.classList.toggle('scrolled', scrollY > 24);
      });
    };

    addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // Мягкий свет за курсором — только для мыши, на телефоне его нет.
    const fine = matchMedia('(pointer: fine)').matches;
    const onMove = (e: PointerEvent) => {
      document.documentElement.style.setProperty('--mx', `${e.clientX}px`);
      document.documentElement.style.setProperty('--my', `${e.clientY}px`);
    };
    if (fine) addEventListener('pointermove', onMove, { passive: true });

    return () => {
      removeEventListener('scroll', onScroll);
      removeEventListener('pointermove', onMove);
    };
  }, []);

  return (
    <>
      <div className="sky" aria-hidden="true">
        <div className="sky-glow" />
        <div className="sky-stars s1" />
        <div className="sky-stars s2" />
        <div className="sky-stars s3" />
        <Silk className="sky-silk" />
        <div className="sky-grain" />
      </div>
      <div className="cursor-light" aria-hidden="true" />
      <div className="thread" ref={threadRef} aria-hidden="true" />
    </>
  );
}
