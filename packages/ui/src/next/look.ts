// Light or dark. The computer decides until the button is pressed; then the choice is kept.
// `next.html` stamps the same attribute before the first paint.

import { useCallback, useEffect, useState } from 'react';

export type Look = 'light' | 'dark';
const KEY = 'tflw.look';

const stored = (): Look | null => {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'light' || v === 'dark' ? v : null;
  } catch {
    return null;
  }
};

export function useLook(): readonly [Look, () => void] {
  const [look, setLook] = useState<Look>(() => (document.documentElement.dataset['look'] === 'light' ? 'light' : 'dark'));
  useEffect(() => {
    document.documentElement.dataset['look'] = look;
  }, [look]);
  useEffect(() => {
    const light = matchMedia('(prefers-color-scheme: light)');
    const follow = (): void => {
      if (stored() === null) setLook(light.matches ? 'light' : 'dark');
    };
    light.addEventListener('change', follow);
    return () => light.removeEventListener('change', follow);
  }, []);
  const turn = useCallback(() => {
    setLook((was) => {
      const now = was === 'light' ? 'dark' : 'light';
      try {
        localStorage.setItem(KEY, now);
      } catch {
        /* not kept, and still turned */
      }
      return now;
    });
  }, []);
  return [look, turn];
}
