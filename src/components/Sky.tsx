'use client';

import { useEffect, useRef } from 'react';
import { MotionGate } from './MotionGate';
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
  const lightRef = useRef<HTMLDivElement>(null);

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

    // Мягкий свет за курсором — только для мыши. Двигается через transform
    // одного слоя: так браузеру не нужно пересчитывать стили всей страницы.
    const fine = matchMedia('(pointer: fine)').matches;
    let mx = -3000;
    let my = -3000;
    let moving = false;
    const onMove = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
      if (moving) return;
      moving = true;
      requestAnimationFrame(() => {
        moving = false;
        if (lightRef.current) lightRef.current.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
      });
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
      <div className="cursor-light" ref={lightRef} aria-hidden="true" />
      <MotionGate />
      <div className="thread" ref={threadRef} aria-hidden="true" />
    </>
  );
}
