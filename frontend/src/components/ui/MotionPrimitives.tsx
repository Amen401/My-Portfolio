import { useEffect, useRef, useState, type ReactNode, type PointerEvent } from 'react';
import { motion, useInView, useScroll, useSpring, useReducedMotion } from 'motion/react';

/**
 * Razor-thin 2px scroll-linked progress hairline pinned at viewport top.
 */
export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 34,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: '0% 50%' }}
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] bg-[var(--accent)]"
    />
  );
}

/**
 * Subtle pointer-tracking radial spotlight surface (CSS vars — zero React re-renders).
 */
export function SpotlightPanel({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${event.clientX - rect.left}px`);
    el.style.setProperty('--my', `${event.clientY - rect.top}px`);
  };

  return (
    <div
      ref={ref}
      onPointerMove={handlePointerMove}
      className={`spotlight-surface relative overflow-hidden ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Animated count-up numeral supporting suffixes like "4+".
 * Immediately displays the final value when reduced motion is preferred.
 */
export function CountUpMetric({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 'some' });
  const prefersReduced = useReducedMotion();

  const match = value.trim().match(/^(\d+)(.*)$/);
  const numericTarget = match ? Number(match[1]) : null;
  const suffix = match ? match[2] : '';

  const [display, setDisplay] = useState<string>(value);

  useEffect(() => {
    if (numericTarget === null || !inView || prefersReduced) {
      setDisplay(value);
      return;
    }

    let rafId = 0;
    const duration = 760;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(eased * numericTarget);
      setDisplay(`${current}${suffix}`);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };

    setDisplay(`0${suffix}`);
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [inView, numericTarget, prefersReduced, suffix, value]);

  return (
    <span ref={ref} className="tabular-nums">
      {display}
    </span>
  );
}

/**
 * Gentle crossfade + micro-lift wrapper for route and view transitions.
 */
export function PageTransition({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
