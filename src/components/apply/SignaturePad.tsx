'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Подпись пальцем. Тёмные чернила на «бумаге» договора — так подпись
 * читается и на экране, и в админке, и при печати.
 *
 * Подпись засчитывается, только если линия достаточно длинная: случайное
 * касание при прокрутке подписью не считается.
 */
const MIN_INK = 90;

export function SignaturePad({ onChange }: { onChange: (dataUrl: string | null) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const ink = useRef(0);
  const [hasInk, setHasInk] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const fit = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      // Смена размера стирает холст: подписывать заново честнее, чем растянутая подпись.
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.scale(dpr, dpr);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#18205A';
      ctx.lineWidth = 2.4;
      ink.current = 0;
      setHasInk(false);
      onChange(null);
    };

    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(canvas);
    return () => ro.disconnect();
    // onChange намеренно не в зависимостях: пересоздавать холст из-за новой ссылки нельзя.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    last.current = point(e);
  };

  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current || !last.current) return;
    const ctx = e.currentTarget.getContext('2d');
    if (!ctx) return;

    const p = point(e);
    const from = last.current;
    const mid = { x: (from.x + p.x) / 2, y: (from.y + p.y) / 2 };

    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.quadraticCurveTo(from.x, from.y, mid.x, mid.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();

    ink.current += Math.hypot(p.x - from.x, p.y - from.y);
    last.current = p;
  };

  const up = () => {
    if (!drawing.current) return;
    drawing.current = false;
    last.current = null;

    const enough = ink.current >= MIN_INK;
    setHasInk(enough);
    onChange(enough && canvasRef.current ? canvasRef.current.toDataURL('image/png') : null);
  };

  const clear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    ink.current = 0;
    setHasInk(false);
    onChange(null);
  };

  return (
    <div className={`sign${hasInk ? ' signed' : ''}`}>
      <canvas
        ref={canvasRef}
        className="sign-canvas"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerLeave={up}
        aria-label="Қолтаңба алаңы: саусақпен қол қойыңыз"
        role="img"
      />
      {!hasInk ? <span className="sign-hint">Осы жерге саусақпен қол қойыңыз</span> : null}
      <span className="sign-line" aria-hidden="true" />
      <button className="sign-clear" type="button" onClick={clear}>
        Тазарту
      </button>
    </div>
  );
}
