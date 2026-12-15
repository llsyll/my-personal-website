'use client';

import { useEffect, useRef } from 'react';

export default function PixelWave() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0, height = 0, frame = 0, last = 0, time = 0;
    let visible = false, x = .5, y = .5, gain = 0, target = 0;
    function draw(now: number) {
      frame = 0;
      if (!visible || document.hidden) return;
      if (!reduced.matches) frame = requestAnimationFrame(draw);
      if (last && now - last < 32 && !reduced.matches) return;
      if (!reduced.matches) time += Math.min(60, now - last) * .00065;
      last = now;
      gain += (target - gain) * .12;
      ctx!.clearRect(0, 0, width, height);
      ctx!.fillStyle = getComputedStyle(canvas).color;
      const cols = Math.floor(width / (width < 500 ? 5 : 7));
      const rows = width < 500 ? 16 : 23;
      for (let row = 0; row < rows; row++) {
        const v = row / (rows - 1);
        for (let col = 0; col <= cols; col++) {
          const u = col / cols;
          const edge = Math.sin(Math.PI * u) ** .52;
          const phase = u * 10 - time + v * 3;
          const lift = .22 * Math.sin(phase) + .085 * Math.sin(16*u + time - 4*v);
          const distance = (u - x) * 6;
          const ripple = gain * Math.exp(-distance * distance) * ((y - .5)*.42 + .08*Math.sin(phase*3));
          const h = .5 + edge * ((v-.5)*.36 + lift + ripple);
          const size = (1.5 + v*2) * (.5 + .5*edge);
          ctx!.globalAlpha = (.18 + .82*v) * edge;
          ctx!.fillRect(Math.round(u*(width-4)), Math.round(h*height), size, size);
        }
      }
    }
    function refresh() {
      cancelAnimationFrame(frame);
      last = 0;
      draw(performance.now());
    }
    const resize = new ResizeObserver(() => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const scale = Math.min(devicePixelRatio, 2);
      canvas.width = width * scale;
      canvas.height = height * scale;
      ctx.setTransform(scale,0,0,scale,0,0);
      refresh();
    });
    const view = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      refresh();
    });
    function move(e: PointerEvent) {
      x = e.offsetX / width;
      y = e.offsetY / height;
      target = 1;
    }
    function leave() { target = 0; }
    resize.observe(canvas);
    view.observe(canvas);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerleave', leave);
    document.addEventListener('visibilitychange', refresh);
    reduced.addEventListener('change', refresh);
    return () => {
      resize.disconnect();
      view.disconnect();
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerleave', leave);
      document.removeEventListener('visibilitychange', refresh);
      reduced.removeEventListener('change', refresh);
      cancelAnimationFrame(frame);
    };
  }, []);
  return <canvas ref={ref} className="wave" aria-hidden="true"/>;
}
