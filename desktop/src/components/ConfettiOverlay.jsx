import React, { useEffect, useRef } from 'react';

export default function ConfettiOverlay({ active, onDone }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ['#06B6D4', '#3B82F6', '#10B981', '#F43F5E', '#F59E0B'];
    const particles = Array.from({ length: 90 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 150,
      vx: (Math.random() - 0.5) * 6,
      vy: 3 + Math.random() * 5,
      size: 6 + Math.random() * 6,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));

    let frame;
    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      });
      if (particles.some((p) => p.y < canvas.height)) {
        frame = requestAnimationFrame(tick);
      } else {
        onDone?.();
      }
    };
    frame = requestAnimationFrame(tick);
    const timeout = setTimeout(() => onDone?.(), 2600);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timeout);
    };
  }, [active, onDone]);

  if (!active) return null;
  return <canvas ref={canvasRef} className="fixed inset-0 z-50 pointer-events-none" />;
}
