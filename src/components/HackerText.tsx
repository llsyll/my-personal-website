'use client';

import { useMotion } from './useMotion';
import { usePathname } from 'next/navigation';
import { useLayoutEffect } from 'react';

const alphabet = '01XZ3579#%+/<>';

/** Mask the unrevealed range without changing text, line breaks or accessible names. */
export default function HackerText() {
  const mode = useMotion();
  const path = usePathname();
  useLayoutEffect(() => {
    if (mode === 'off' || mode === 'pending') return;
    const mask = CSS.highlights && typeof Highlight !== 'undefined' &&
      typeof Highlight.prototype.add === 'function' ? new Highlight() : null;
    if (mask) CSS.highlights.set('pending-text', mask);
    const active = new Map<Element, () => void>();

    function play(el: Element) {
      if (active.has(el) || !(el instanceof HTMLElement)) return;
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const nodes: Text[] = [];
      while (walker.nextNode()) {
        const node = walker.currentNode as Text;
        if (node.data.trim()) nodes.push(node);
      }
      if (!nodes.length) return;
      const range = document.createRange();
      range.setEnd(nodes[nodes.length - 1], nodes[nodes.length - 1].length);
      const length = nodes.reduce((sum, n) => sum + n.length, 0);
      const style = getComputedStyle(el);
      const previousClip = el.style.clipPath;
      const code = document.createElement('span');
      code.className = 'decoding';
      code.setAttribute('aria-hidden', 'true');
      code.style.font = style.font;
      code.style.color = style.color;
      document.body.append(code);
      let frame = 0;
      const stop = () => {
        cancelAnimationFrame(frame);
        if (mask) mask.delete(range);
        else el.style.clipPath = previousClip;
        code.remove();
        active.delete(el);
      };
      active.set(el, stop);
      const start = performance.now();
      let last = -50;
      function tick(now: number) {
        const elapsed = now - start;
        const t = elapsed / Math.min(740, 300 + length * 12);
        if (t >= 1 || !el.isConnected) return stop();
        frame = requestAnimationFrame(tick);
        if (elapsed - last < 34) return;
        last = elapsed;
        let offset = Math.floor(length * t);
        for (const node of nodes) {
          if (offset >= node.length) { offset -= node.length; continue; }
          range.setStart(node, offset);
          break;
        }
        if (mask) mask.add(range);
        else if (el instanceof HTMLElement) {
          // Older mobile browsers can reveal the original text without CSS Highlights.
          el.style.clipPath = 'inset(0 ' + (100 - t * 100) + '% 0 0)';
        }
        const rect = range.getClientRects()[0];
        if (!rect) return;
        code.style.left = (rect.left + scrollX) + 'px';
        code.style.top = (rect.top + scrollY) + 'px';
        code.style.lineHeight = rect.height + 'px';
        code.style.width = rect.width + 'px';
        code.textContent = Array.from({ length: 5 }, () =>
          alphabet[Math.floor(Math.random() * alphabet.length)]).join('');
      }
      tick(start);
    }

    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        play(entry.target);
      }
    });
    const seen = new WeakSet<Element>();
    function scan() {
      document.querySelectorAll('h1,h2,h3,h4,p,li,a,span,time,button,.exp-role,.exp-meta').forEach(el => {
        if (seen.has(el) || el.closest('.motion-toggle,.decoding,svg,[aria-hidden=true]') ||
            el.querySelector('h1,h2,h3,h4,p,li,span,time,button') || !el.textContent?.trim()) return;
        seen.add(el);
        observer.observe(el);
      });
    }
    scan();
    const updates = new MutationObserver(scan);
    updates.observe(document.querySelector('main') || document.body, {childList:true, subtree:true});
    const links = document.querySelectorAll('.mast a, .site-footer a');
    const replay = (e: Event) => play(e.currentTarget as Element);
    links.forEach(link => link.addEventListener('mouseenter', replay));
    const reset = () => active.forEach(stop => stop());
    let width = window.innerWidth;
    const onResize = () => {
      if (width !== window.innerWidth) reset();
      width = window.innerWidth;
    };
    window.addEventListener('resize', onResize);
    return () => {
      reset();
      updates.disconnect();
      observer.disconnect();
      links.forEach(link => link.removeEventListener('mouseenter', replay));
      window.removeEventListener('resize', onResize);
      if (mask) CSS.highlights.delete('pending-text');
    };
  }, [path, mode]);
  return null;
}
