'use client';

import { useSyncExternalStore } from 'react';

const query = '(prefers-reduced-motion: reduce)';
let enabled = false;

function subscribe(notify: () => void) {
  const media = window.matchMedia(query);
  function reset() {
    enabled = false;
    notify();
  }
  media.addEventListener('change', reset);
  window.addEventListener('pixelwave-motion', notify);
  return () => {
    media.removeEventListener('change', reset);
    window.removeEventListener('pixelwave-motion', notify);
  };
}

function snapshot() {
  if (!window.matchMedia(query).matches) return 'default';
  return enabled ? 'on' : 'off';
}

export function useMotion() {
  return useSyncExternalStore(subscribe, snapshot, () => 'pending');
}

export function toggleMotion() {
  enabled = !enabled;
  window.dispatchEvent(new Event('pixelwave-motion'));
}
