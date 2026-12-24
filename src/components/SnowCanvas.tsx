import { useEffect, useRef } from 'react';

interface SnowCanvasProps {
  enabled: boolean;
}

interface Flake {
  x: number;
  y: number;
  r: number;
  p: number;
}

export function SnowCanvas({ enabled }: SnowCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
        : false;
    if (!enabled || prefersReduced) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const flakes: Flake[] = Array.from({ length: 70 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1 + Math.random() * 2.5,
      p: Math.random() * Math.PI * 2,
    }));

    let rafId = 0;
    let last = performance.now();

    const draw = (time: number) => {
      const dt = Math.min(50, time - last) / 1000;
      last = time;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#FFFFFF';

      for (const f of flakes) {
        f.y = (f.y + dt * (0.015 + f.r * 0.012)) % 1;
        ctx.globalAlpha = 0.35 + f.r / 6;
        ctx.beginPath();
        ctx.arc(
          f.x * canvas.width + Math.sin(time / 1400 + f.p) * 14,
          f.y * canvas.height,
          f.r,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [enabled]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 h-full w-full"
    />
  );
}
