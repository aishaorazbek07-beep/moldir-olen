'use client';

import { useEffect, useRef } from 'react';

/**
 * Золотая пыль в первом экране: искры медленно поднимаются и мерцают,
 * крупные вспыхивают четырьмя лучами — как блики на логотипе.
 *
 * Рисуется на одном холсте и останавливается, когда экран прокручен или
 * вкладка скрыта: на телефоне анимация не должна жить вхолостую.
 * При «уменьшить движение» не запускается.
 */
export function GoldDust({ count = 70 }: { count?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // На телефоне пыли меньше и холст в меньшем разрешении: разницы на глаз нет, а кадров больше.
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    const total = innerWidth < 700 ? Math.round(count * 0.55) : count;
    let w = 0;
    let h = 0;

    const resize = () => {
      w = canvas.offsetWidth;
      h = canvas.offsetHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const palette = ['255,236,190', '228,188,106', '255,248,230', '242,208,138'];
    const parts = Array.from({ length: total }, () => spawn(true));

    function spawn(anywhere: boolean) {
      const big = Math.random() < 0.12;
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : h + 10,
        r: big ? 1.6 + Math.random() * 1.4 : 0.4 + Math.random() * 1.1,
        vy: -(0.12 + Math.random() * 0.38),
        sway: Math.random() * Math.PI * 2,
        tw: Math.random() * Math.PI * 2,
        tws: 0.01 + Math.random() * 0.03,
        c: palette[Math.floor(Math.random() * palette.length)],
        big,
      };
    }

    let frame = 0;
    let running = true;

    const draw = () => {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < parts.length; i += 1) {
        const p = parts[i];
        p.y += p.vy;
        p.sway += 0.01;
        p.tw += p.tws;
        const x = p.x + Math.sin(p.sway) * 12;
        // Сверху пыль растворяется, а не обрывается о край.
        const fade = Math.min(1, p.y / (h * 0.35));
        const a = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(p.tw))) * fade;

        if (p.y < -10) parts[i] = spawn(false);

        ctx.fillStyle = `rgba(${p.c},${a})`;
        ctx.beginPath();
        ctx.arc(x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();

        if (p.big && a > 0.75) {
          // вспышка: четыре тонких луча
          const len = p.r * 5 * a;
          ctx.strokeStyle = `rgba(255,244,214,${(a - 0.75) * 3})`;
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.moveTo(x - len, p.y);
          ctx.lineTo(x + len, p.y);
          ctx.moveTo(x, p.y - len);
          ctx.lineTo(x, p.y + len);
          ctx.stroke();
        }
      }
      frame = requestAnimationFrame(draw);
    };

    const start = () => {
      if (running) return;
      running = true;
      frame = requestAnimationFrame(draw);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(frame);
    };

    const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()));
    io.observe(canvas);
    const onVis = () => (document.hidden ? stop() : start());
    document.addEventListener('visibilitychange', onVis);
    addEventListener('resize', resize);

    frame = requestAnimationFrame(draw);

    return () => {
      stop();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      removeEventListener('resize', resize);
    };
  }, [count]);

  return <canvas className="gold-dust" ref={ref} aria-hidden="true" />;
}
