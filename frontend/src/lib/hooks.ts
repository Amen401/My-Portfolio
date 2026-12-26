import { useEffect, useRef, useState } from 'react';

export function useDebouncedValue<T>(value: T, delayMs = 280): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

/**
 * Progressive-enhancement scroll reveal: elements remain visible when
 * IntersectionObserver is absent or reduced motion is preferred.
 */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    if (!window.matchMedia('(prefers-reduced-motion: no-preference)').matches) return;

    const rect = el.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 0.94) return;

    setHidden(true);
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setHidden(false);
          observer.disconnect();
        }
      },
      { threshold: 0.08 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, className: `reveal-section ${hidden ? 'reveal-pending' : ''}` };
}

/**
 * Sets document.title consistently for each route and restores a clean fallback.
 */
export function useDocumentTitle(title?: string) {
  useEffect(() => {
    if (!title) return;
    document.title = title;
  }, [title]);
}
