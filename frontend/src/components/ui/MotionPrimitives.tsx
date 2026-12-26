import { useEffect, useRef, useState, type ReactNode, type PointerEvent } from 'react';
import {
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';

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
 * Pointer-tracking 3D tilt frame with specular glass sheen and gentle ambient float.
 * Zero React re-renders on pointer move; respects prefers-reduced-motion.
 */
export function TiltPortrait({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();
  const [hovered, setHovered] = useState(false);

  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(30);

  const rotateY = useSpring(useTransform(px, [-0.5, 0.5], [-6, 6]), { stiffness: 220, damping: 22 });
  const rotateX = useSpring(useTransform(py, [-0.5, 0.5], [6, -6]), { stiffness: 220, damping: 22 });
  const glareBg = useTransform(
    [glareX, glareY],
    ([x, y]) =>
      `radial-gradient(280px circle at ${x}% ${y}%, rgba(255,255,255,0.22), transparent 62%)`,
  );

  const handleMove = (event: PointerEvent<HTMLDivElement>) => {
    if (prefersReduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width;
    const ny = (event.clientY - rect.top) / rect.height;
    px.set(nx - 0.5);
    py.set(ny - 0.5);
    glareX.set(Math.round(nx * 100));
    glareY.set(Math.round(ny * 100));
  };

  const handleLeave = () => {
    setHovered(false);
    px.set(0);
    py.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onPointerEnter={() => setHovered(true)}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      initial={prefersReduced ? false : { opacity: 0, scale: 0.96, y: 14 }}
      animate={
        prefersReduced
          ? { opacity: 1 }
          : {
              opacity: 1,
              scale: 1,
              y: hovered ? -3 : [0, -5, 0],
            }
      }
      transition={
        prefersReduced
          ? { duration: 0 }
          : hovered
            ? { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
            : {
                opacity: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
                scale: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
                y: { duration: 6.2, repeat: Infinity, ease: 'easeInOut' },
              }
      }
      style={{ perspective: 950 }}
      className={`relative ${className}`}
    >
      {/* Ambient soft halo rim behind the glass portrait frame */}
      <motion.div
        aria-hidden="true"
        animate={
          prefersReduced
            ? { opacity: 0.45 }
            : { opacity: hovered ? 0.85 : [0.35, 0.62, 0.35], scale: hovered ? 1.03 : 1 }
        }
        transition={
          prefersReduced
            ? { duration: 0 }
            : { duration: 4.5, repeat: hovered ? 0 : Infinity, ease: 'easeInOut' }
        }
        className="pointer-events-none absolute -inset-2 -z-10 rounded-[18px] bg-gradient-to-tr from-[var(--accent)]/25 via-transparent to-[var(--done)]/20 blur-xl"
      />

      <motion.div
        style={prefersReduced ? undefined : { rotateX, rotateY, transformStyle: 'preserve-3d' }}
        className="relative"
      >
        {children}
        {!prefersReduced ? (
          <motion.div
            aria-hidden="true"
            style={{ background: glareBg }}
            animate={{ opacity: hovered ? 1 : 0 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-none absolute inset-0 rounded-[12px]"
          />
        ) : null}
      </motion.div>
    </motion.div>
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
    const duration = 900;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 4);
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
    <motion.span
      ref={ref}
      initial={prefersReduced ? false : { opacity: 0.4, y: 6 }}
      animate={inView || prefersReduced ? { opacity: 1, y: 0 } : undefined}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="inline-block tabular-nums"
    >
      {display}
    </motion.span>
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
