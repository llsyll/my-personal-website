'use client';

import { toggleMotion, useMotion } from './useMotion';
import { useEffect, useRef } from 'react';

const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const clamp = (n: number) => Math.min(1, Math.max(0, n));

// Stable per-cell variation keeps the broken edges moving without frame-to-frame noise.
const grains = Array.from({ length: 997 }, (_, n) => ({
  threshold: ((n * n * 37 + 17*n) % 997) / 997,
  reach: ((n * 419) % 997) / 997,
  angle: n * 2.39996,
}));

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
  const mode = useMotion();
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduced = mode === 'off' || mode === 'pending';
    const touch = matchMedia('(hover: none) and (pointer: coarse)');
    let width = 0, height = 0, cols = 0, rows = 0, center = 0;
    let mask: Uint8ClampedArray = new Uint8ClampedArray();
    // Each cell keeps its own letter and countdown, independent of the wave phase.
    let glyphs: { index: number; remaining: number }[] = [];
    let frame = 0, last = 0, time = 0, visible = false;
    let pointerX = 0, pointerY = 0, power = 0, target = 0;
    let mouseX = 0, mouseY = 0, yaw = 0, pitch = 0;
    let aimX = 0, aimY = 0;
    let rippleX = 0, rippleY = 0, rippleStart = -10;

    const draw = (now: number) => {
      frame = 0;
      if (!visible || document.hidden || !cols) return;
      if (!reduced) frame = requestAnimationFrame(draw);
      if (last && now - last < (target || power > .02 ? 16 : 32) && !reduced) return;
      const dt = Math.min(60, now - last) / 1000;
      last = now;
      const motion = !reduced;
      if (motion) time += dt;
      const ease = 1 - Math.exp(-dt * 9);
      power = motion ? power + (target - power) * ease : 0;
      pointerX += (mouseX - pointerX) * ease;
      pointerY += (mouseY - pointerY) * ease;
      // Give touch screens a moving viewpoint even when no finger is down.
      const idle = touch.matches && !target ? 1 : 0;
      const autoYaw = idle * .19 * Math.sin(time * .92);
      const autoPitch = idle * .13 * Math.sin(time * 1.34);
      yaw = motion ? yaw + (target * aimX * .54 + autoYaw - yaw) * ease : 0;
      pitch = motion ? pitch + (target * aimY * .36 + autoPitch - pitch) * ease : 0;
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
        // Modulate the break across the word so some strokes can regroup between crests.
        const strength = .74 + .26 * Math.sin(phase * 1.35 + x * .095 - 1.6);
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
          const grain = grains[seed];
          const fade = clamp((rows/2 - Math.abs(y))/5);
          const wake = Math.exp(-drift*drift / 35);
          const force = motion ? clamp(wake * strength + .65*lift + .85*Math.abs(ripple)) : 0;
          // The wave breaks each stroke in two ways: gaps in the face and loose
          // characters drawn out along the crest. The original mask stays intact.
          const release = ink && motion ? clamp((force - grain.threshold + .18) * 2.6) : 0;
          const density = motion ? clamp((grain.threshold + .08*Math.sin(phase + grain.angle) - .09)*10) : 1;
          const solid = ink * density * (1.15 - .72*force) * (1 - release);
          const loose = ink * release * (.12 + .68*grain.reach*grain.reach);
          const trail = envelope * (band*(.22 + .2*cursor) + echo*.13);
          const dust = grain.reach > .62 ? trail + lift*.22 + Math.abs(ripple)*.42 : 0;
          const opacity = solid + loose + fade*(dust + (seed < 19 ? .085 : 0));
          if (opacity < .028) continue;

          const angle = grain.angle + phase*.57;
          const scatter = release * (1.2 + 5.8*(1-grain.reach));
          const offsetX = scatter * (.68 + Math.cos(angle));
          const offsetY = scatter * Math.sin(angle);
          // Rotate the glyphs as a shallow relief, then project each point onto the canvas.
          const z = 2*band + 4.4*lift + 3.5*ripple + .9*Math.sin(x*.23 + phase) + scatter*.7;
          const rise = y + .9*band*Math.sin(phase+x*.32) + ripple*1.15 + offsetY;
          const tiltedY = rise*cx + z*sx;
          const tiltedZ = z*cx - rise*sx;
          const depth = (tiltedZ*cy - x*sy) * perspective;
          const zoom = 76 / (76-depth);
          const scale = zoom * (1 - (.105*power + .045*idle*(motion ? 1 : 0))*perspective);
          const projectedX = x*cy + tiltedZ*sy + 1.3*power;
          const px = (center + (x + offsetX + (projectedX-x)*perspective)*scale) * dx;
          const py = (rows/2 + (y + (tiltedY-y)*perspective)*scale) * dy;
          const glyph = glyphs[j*cols + i];
          if (motion) {
            glyph.remaining -= dt * (ink > .55 ? 1 + 4*release : 6);
            if (glyph.remaining <= 0) {
              // Pick any other letter, so a change never repeats the previous glyph.
              const jump = 1 + Math.floor(Math.random() * (letters.length - 1));
              glyph.index = (glyph.index + jump) % letters.length;
              glyph.remaining = .65 + Math.random() * 2.35;
            }
          }
          const char = letters[glyph.index];
          ctx.save();
          ctx.translate(px, py);
          ctx.scale(scale, scale);
          if (ink > .45 && power > .04) {
            ctx.globalAlpha = .22 * power * clamp(solid);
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
      if (glyphs.length !== cols * rows) {
        glyphs = Array.from({ length: cols * rows }, () => ({
          index: Math.floor(Math.random() * letters.length),
          remaining: Math.random() * 2.7,
        }));
      }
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
      const mouse = e.pointerType === 'mouse';
      if (!mouse && e.target !== canvas) return;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      // Tilt across the full viewport. Keep the crest under the pointer on the
      // canvas, then fold it back into view as the pointer travels past an edge.
      const fold = (v: number) => v < 0 ? .5 * Math.tanh(-v)
        : v > 1 ? 1 - .5 * Math.tanh(v - 1) : v;
      mouseX = fold(x) * cols;
      mouseY = fold(y) * rows;
      aimX = mouse ? 2 * e.clientX / window.innerWidth - 1 : 2 * clamp(x) - 1;
      aimY = mouse ? 2 * e.clientY / window.innerHeight - 1 : 2 * clamp(y) - 1;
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
    function releaseTouch(e: PointerEvent) {
      if (e.pointerType !== 'mouse') leave();
    }
    resize.observe(canvas);
    view.observe(canvas);
    document.fonts.ready.then(() => { if (canvas.isConnected) size(); });
    window.addEventListener('pointermove', move, true);
    canvas.addEventListener('pointerdown', tap);
    canvas.addEventListener('pointercancel', leave);
    canvas.addEventListener('pointerup', releaseTouch);
    canvas.addEventListener('pointerleave', releaseTouch);
    document.documentElement.addEventListener('pointerleave', leave);
    window.addEventListener('blur', leave);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      resize.disconnect();
      view.disconnect();
      window.removeEventListener('pointermove', move, true);
      canvas.removeEventListener('pointerdown', tap);
      canvas.removeEventListener('pointercancel', leave);
      canvas.removeEventListener('pointerup', releaseTouch);
      canvas.removeEventListener('pointerleave', releaseTouch);
      document.documentElement.removeEventListener('pointerleave', leave);
      window.removeEventListener('blur', leave);
      document.removeEventListener('visibilitychange', refresh);
      cancelAnimationFrame(frame);
    };
  }, [mode]);
  return (
    <div className="wave-stage">
      <canvas ref={ref} className="wave" aria-hidden="true"/>
      {(mode === 'off' || mode === 'on') && (
        <button className="motion-toggle" onClick={toggleMotion}>
          {mode === 'off' ? '开启动效' : '关闭动效'}
        </button>
      )}
    </div>
  );
}
