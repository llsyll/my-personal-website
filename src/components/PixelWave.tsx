'use client';

import { useEffect, useRef } from 'react';

const letters = 'PIXELWAVENOURC10';
const clamp = (n: number) => Math.min(1, Math.max(0, n));

// Sample the lettering at one pixel per glyph, once per resize.
function wordMask(cols: number, rows: number, center: number) {
  const mask = document.createElement('canvas');
  mask.width = cols;
  mask.height = rows;
  const pen = mask.getContext('2d')!;
  pen.font = '700 16px "Space Grotesk Variable", sans-serif';
  pen.textAlign = 'center';
  pen.fillText('Pixel', center, rows / 2 - 1, cols * .92);
  pen.fillText('Wave', center, rows / 2 + 12, cols * .92);
  return pen.getImageData(0, 0, cols, rows).data;
}

export default function PixelWave() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0, height = 0, cols = 0, rows = 0, center = 0;
    let mask: Uint8ClampedArray = new Uint8ClampedArray();
    let frame = 0, last = 0, time = 0, visible = false;
    let pointerX = 0, pointerY = 0, power = 0, target = 0;

    const draw = (now: number) => {
      frame = 0;
      if (!visible || document.hidden || !cols) return;
      if (!reduced.matches) frame = requestAnimationFrame(draw);
      if (last && now - last < 41 && !reduced.matches) return;
      if (!reduced.matches) time += Math.min(80, now - last) / 1000;
      last = now;
      power += (target - power) * .18;
      ctx.clearRect(0, 0, width, height);
      const dx = width / cols, dy = height / rows;
      const phase = time * 1.24;
      for (let j = 0; j < rows; j++) {
        const y = j - rows / 2;
        const fade = clamp((rows / 2 - Math.abs(y)) / 5);
        for (let i = 0; i < cols; i++) {
          const x = i - center;
          const seed = (i * 197 + j * 359 + i * j * 13) % 997;
          const u = i / cols;
          const edge = fade * (width > 764 ? clamp((u - .35) * 7) * clamp((1-u)*10) : 1);
          if (!edge) continue;

          // A diagonal ribbon passes through the letters and disperses their edges.
          const drift = x * .48 + y + 8 * Math.sin(phase + x * .056) + 2 * Math.cos(.18*x - phase);
          const band = Math.exp(-drift * drift / 18);
          const echo = Math.exp(-((drift - 6) ** 2) / 3);
          const dist = power ? Math.hypot(i - pointerX, j - pointerY) : 100;
          const pulse = power * Math.exp(-dist * dist / 62);
          const shift = Math.round((band * .82 + pulse * 2.4) * Math.sin(.22*x + phase*2));
          const ink = (mask[((j + shift)*cols + i)*4 + 3] || 0) / 255;
          const trail = band * (.13 + .17 * Math.sin(x*.11 + phase)**2) + echo * .10;
          const weight = ink * (1.3 - band*.25 - pulse*.44) + trail + pulse*.23;
          const opacity = edge * (weight > .045 ? weight : seed < 19 ? .11 : 0);
          if (opacity < .025) continue;
          ctx.globalAlpha = clamp(opacity);
          const tick = Math.floor(time * (weight > .65 ? 2 : 7) + seed*.1);
          const char = ink > .55 ? "NMNXW"[Math.floor(seed + time*.6) % 5] : letters[(seed + tick + Math.floor(drift + 1000)) % letters.length];
          ctx.fillText(char, (i+.5)*dx, (j+.5)*dy);
        }
      }
    };
    function refresh() {
      cancelAnimationFrame(frame);
      last = 0;
      draw(performance.now());
    }
    const size = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (!width || !height) return;
      const scale = Math.min(devicePixelRatio, 2);
      canvas.width = width * scale;
      canvas.height = height * scale;
      const step = Math.min(height / 34, width / 48);
      cols = Math.round(width / step);
      rows = Math.round(height / step);
      center = Math.round(cols * (width > 764 ? .68 : .5));
      mask = wordMask(cols, rows, center);
      ctx.setTransform(scale,0,0,scale,0,0);
      ctx.font = Math.round(step*1.21) + 'px "IBM Plex Mono",monospace';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#17191c';
      refresh();
    };
    const resize = new ResizeObserver(size);
    const view = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      refresh();
    });
    function move(e: PointerEvent) {
      pointerX = e.offsetX / width * cols;
      pointerY = e.offsetY / height * rows;
      target = 1;
    }
    function leave() { target = 0; }
    resize.observe(canvas);
    view.observe(canvas);
    document.fonts.ready.then(() => { if (canvas.isConnected) size(); });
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
