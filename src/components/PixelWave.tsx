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
    let mouseX = 0, mouseY = 0, yaw = 0, pitch = 0;
    let rippleX = 0, rippleY = 0, rippleStart = -10;

    const draw = (now: number) => {
      frame = 0;
      if (!visible || document.hidden || !cols) return;
      if (!reduced.matches) frame = requestAnimationFrame(draw);
      if (last && now - last < (target || power > .02 ? 16 : 32) && !reduced.matches) return;
      const dt = Math.min(60, now - last) / 1000;
      last = now;
      const motion = !reduced.matches;
      if (motion) time += dt;
      const ease = 1 - Math.exp(-dt * 9);
      power = motion ? power + (target - power) * ease : 0;
      pointerX += (mouseX - pointerX) * ease;
      pointerY += (mouseY - pointerY) * ease;
      // The first forty columns hold the wordmark. The remaining width bends the ribbon.
      const aimX = Math.tanh((mouseX - center) / 21);
      const aimY = mouseY / rows * 2 - 1;
      yaw = motion ? yaw + (target * aimX * .54 - yaw) * ease : 0;
      pitch = motion ? pitch + (target * aimY * .36 - pitch) * ease : 0;
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const cx = Math.cos(pitch), sx = Math.sin(pitch);
      const age = time - rippleStart;
      const ring = motion ? clamp(1 - age / 1.65) : 0;
      const dx = width / cols, dy = height / rows;
      const phase = time * 1.18;
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < cols; i++) {
        const x = i + .5 - center;
        const seedX = i * 197;
        // Fade perspective beyond the wordmark so the distant crest stays under the cursor.
        const perspective = clamp((48 - x) / 26);
        const cursor = power * Math.exp(-(((i - pointerX) / 16) ** 2));
        const crest = 7.5 * Math.sin(phase + x * .073) + 2.3 * Math.cos(.18*x - phase)
          + 3 * Math.sin(x*.034 - phase*.63);
        const waveY = crest + (pointerY - rows/2 - crest) * cursor;
        const envelope = clamp((cols-i)/12) * (.23 + .77 * Math.exp(-x*x/2900));
        for (let j = 0; j < rows; j++) {
          const y = j + .5 - rows / 2;
          const seed = (seedX + j * (359 + i * 13)) % 997;
          const dist = Math.hypot(i - pointerX, j - pointerY);
          const lift = power * Math.exp(-dist*dist / 54);
          const radius = ring ? Math.hypot(i-rippleX, j-rippleY) - age * 32 : 0;
          const ripple = ring * Math.cos(radius*.57) * Math.exp(-radius*radius/30);
          const drift = y - waveY + ripple * 3;
          const band = Math.exp(-drift*drift / 16);
          const echo = Math.exp(-((drift - 5) ** 2) / 4);
          const ink = mask[(j*cols + i)*4 + 3] / 255;
          const trail = envelope * (band*(.17 + .18*cursor) + echo*.11);
          const fade = clamp((rows/2 - Math.abs(y))/5);
          const opacity = ink*1.24 + fade*(trail + lift*.18 + Math.abs(ripple)*.32 + (seed < 19 ? .085 : 0));
          if (opacity < .028) continue;

          // Rotate the glyphs as a shallow relief, then project each point onto the canvas.
          const z = 2*band + 4.4*lift + 3.5*ripple + .9*Math.sin(x*.23 + phase);
          const rise = y + .58*band*Math.sin(phase+x*.32) + ripple*1.15;
          const tiltedY = rise*cx + z*sx;
          const tiltedZ = z*cx - rise*sx;
          const depth = (tiltedZ*cy - x*sy) * perspective;
          const zoom = 76 / (76-depth);
          const scale = zoom * (1 - .105*power*perspective);
          const projectedX = x*cy + tiltedZ*sy + 1.3*power;
          const px = (center + (x + (projectedX-x)*perspective)*scale) * dx;
          const py = (rows/2 + (y + (tiltedY-y)*perspective)*scale) * dy;
          const tick = Math.floor(time * 6 + seed*.1);
          const char = ink > .55 ? 'NMNXW'[Math.floor(seed + time*.6) % 5] : letters[(seed+tick) % letters.length];
          ctx.save();
          ctx.translate(px, py);
          ctx.scale(scale, scale);
          if (ink > .45 && power > .04) {
            ctx.globalAlpha = .22 * power * ink;
            ctx.fillText(char, -sy*dx*2.6, -sx*dy*2.6);
          }
          ctx.globalAlpha = clamp(opacity * (1 + depth*.018));
          ctx.fillText(char, 0, 0);
          ctx.restore();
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
      const step = Math.min(height / 34, width / 43);
      cols = Math.round(width / step);
      rows = Math.round(height / step);
      // Keep the wider line of the wordmark aligned with the introduction.
      center = 21.5;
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
      mouseX = e.offsetX / width * cols;
      mouseY = e.offsetY / height * rows;
      if (!target) {
        pointerX = mouseX;
        pointerY = mouseY;
      }
      target = 1;
    }
    function tap(e: PointerEvent) {
      move(e);
      rippleX = mouseX;
      rippleY = mouseY;
      rippleStart = time;
    }
    function leave() { target = 0; }
    resize.observe(canvas);
    view.observe(canvas);
    document.fonts.ready.then(() => { if (canvas.isConnected) size(); });
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerdown', tap);
    canvas.addEventListener('pointercancel', leave);
    canvas.addEventListener('pointerleave', leave);
    document.addEventListener('visibilitychange', refresh);
    reduced.addEventListener('change', refresh);
    return () => {
      resize.disconnect();
      view.disconnect();
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerdown', tap);
      canvas.removeEventListener('pointercancel', leave);
      canvas.removeEventListener('pointerleave', leave);
      document.removeEventListener('visibilitychange', refresh);
      reduced.removeEventListener('change', refresh);
      cancelAnimationFrame(frame);
    };
  }, []);
  return <canvas ref={ref} className="wave" aria-hidden="true"/>;
}
