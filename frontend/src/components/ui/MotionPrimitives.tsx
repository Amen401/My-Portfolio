import { useEffect, useRef, useState, type ReactNode, type PointerEvent } from 'react';
import { motion, useInView, useScroll, useSpring, useReducedMotion } from 'motion/react';

/**
 * Refined 2px scroll-linked progress hairline that gently appears once scrolling begins.
 */
export function ScrollProgressBar() {
  const { scrollYProgress, scrollY } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 200,
    damping: 32,
    restDelta: 0.001,
  });
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    return scrollY.on('change', (latest) => {
      setVisible(latest > 16);
    });
  }, [scrollY]);

  return (
    <motion.div
      aria-hidden="true"
      initial={false}
      animate={{ opacity: visible ? 1 : 0 }}
      transition={{ duration: 0.2 }}
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] bg-[var(--border)]"
    >
      <motion.div
        style={{
          scaleX,
          transformOrigin: '0% 50%',
          background: 'linear-gradient(90deg, var(--accent) 0%, var(--done) 100%)',
        }}
        className="h-full w-full"
      />
    </motion.div>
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
