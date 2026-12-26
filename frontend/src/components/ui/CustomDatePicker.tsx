import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';

interface CustomDatePickerProps {
  id?: string;
  value: string; // ISO YYYY-MM-DD or ''
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  minDate?: string;
  maxDate?: string;
  align?: 'left' | 'right';
}

interface PopoverCoords {
  top: number;
  left: number;
  flipped: boolean;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const POPOVER_WIDTH = 264;
const ESTIMATED_HEIGHT = 336;
const VIEWPORT_MARGIN = 10;
const GAP = 6;

function parseIso(iso: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

function toIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDisplay(iso: string): string {
  const date = parseIso(iso);
  if (!date) return '';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/**
 * Theme-aware popover calendar date picker portaled to document.body with
 * fixed viewport-aware positioning so it always opens above sibling panels.
 */
export function CustomDatePicker({
  id,
  value,
  onChange,
  placeholder = 'Select date',
  ariaLabel,
  minDate,
  maxDate,
  align = 'left',
}: CustomDatePickerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const todayIso = useMemo(() => toIso(new Date()), []);

  const initialCursor = parseIso(value) ?? new Date();
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(initialCursor.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialCursor.getMonth());
  const [coords, setCoords] = useState<PopoverCoords | null>(null);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const actualHeight = popoverRef.current?.offsetHeight ?? ESTIMATED_HEIGHT;
    const spaceBelow = window.innerHeight - rect.bottom - VIEWPORT_MARGIN - GAP;
    const spaceAbove = rect.top - VIEWPORT_MARGIN - GAP;
    const flipped = spaceBelow < actualHeight && spaceAbove > spaceBelow;

    let left = align === 'right' ? rect.right - POPOVER_WIDTH : rect.left;
    left = Math.max(VIEWPORT_MARGIN, Math.min(left, window.innerWidth - POPOVER_WIDTH - VIEWPORT_MARGIN));

    const top = flipped
      ? Math.max(VIEWPORT_MARGIN, rect.top - GAP - actualHeight)
      : Math.min(rect.bottom + GAP, Math.max(VIEWPORT_MARGIN, window.innerHeight - actualHeight - VIEWPORT_MARGIN));

    setCoords({ top, left, flipped });
  }, [align]);

  useEffect(() => {
    if (!open) return;
    const base = parseIso(value) ?? new Date();
    setViewYear(base.getFullYear());
    setViewMonth(base.getMonth());
  }, [open, value]);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    const rafId = requestAnimationFrame(updatePosition);
    const onScrollOrResize = () => updatePosition();
    window.addEventListener('resize', onScrollOrResize);
    window.addEventListener('scroll', onScrollOrResize, { capture: true, passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onScrollOrResize);
      window.removeEventListener('scroll', onScrollOrResize, { capture: true });
    };
  }, [open, updatePosition, viewMonth, viewYear]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!containerRef.current?.contains(target) && !popoverRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ iso: string; day: number } | null> = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ iso: toIso(new Date(viewYear, viewMonth, d)), day: d });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const stepMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const isDisabledDay = (iso: string) => {
    if (minDate && iso < minDate) return true;
    if (maxDate && iso > maxDate) return true;
    return false;
  };

  const popoverNode =
    typeof document !== 'undefined'
      ? createPortal(
          <AnimatePresence>
            {open && coords ? (
              <motion.div
                ref={popoverRef}
                key="calendar-popover"
                role="dialog"
                aria-label={ariaLabel || 'Choose date'}
                initial={{ opacity: 0, y: coords.flipped ? 4 : -4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: coords.flipped ? 4 : -4, scale: 0.98 }}
                transition={{ duration: 0.15, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  position: 'fixed',
                  top: coords.top,
                  left: coords.left,
                  width: POPOVER_WIDTH,
                  zIndex: 120,
                }}
                className="glass-popover rounded-[12px] p-3"
              >
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => stepMonth(-1)}
                    aria-label="Previous month"
                    className="grid h-7 w-7 cursor-pointer place-items-center rounded-[7px] border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <div className="font-display text-[13px] font-semibold text-[var(--text)]">
                    {MONTHS[viewMonth]} {viewYear}
                  </div>
                  <button
                    type="button"
                    onClick={() => stepMonth(1)}
                    aria-label="Next month"
                    className="grid h-7 w-7 cursor-pointer place-items-center rounded-[7px] border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mb-1 grid grid-cols-7 gap-1 text-center font-mono text-[10px] text-[var(--subtle)]">
                  {WEEKDAYS.map((day) => (
                    <span key={day} className="py-1">
                      {day}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {calendarDays.map((cell, idx) => {
                    if (!cell) return <span key={`empty-${idx}`} />;
                    const selected = cell.iso === value;
                    const isToday = cell.iso === todayIso;
                    const disabled = isDisabledDay(cell.iso);
                    return (
                      <button
                        key={cell.iso}
                        type="button"
                        disabled={disabled}
                        onClick={() => {
                          onChange(cell.iso);
                          setOpen(false);
                          triggerRef.current?.focus();
                        }}
                        className={`grid h-8 w-8 cursor-pointer place-items-center rounded-[7px] text-[12px] tabular-nums transition-colors disabled:cursor-not-allowed disabled:opacity-30 ${
                          selected
                            ? 'bg-[var(--accent-btn)] font-semibold text-white shadow-sm'
                            : isToday
                              ? 'border border-[var(--accent)]/40 bg-[var(--accent-soft)] font-medium text-[var(--accent)]'
                              : 'text-[var(--text)] hover:bg-[var(--surface-hover)]'
                        }`}
                      >
                        {cell.day}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-2.5 flex items-center justify-between border-t border-[var(--border)] pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      onChange('');
                      setOpen(false);
                    }}
                    className="cursor-pointer rounded-[6px] px-2 py-1 text-[11.5px] font-medium text-[var(--muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    disabled={isDisabledDay(todayIso)}
                    onClick={() => {
                      onChange(todayIso);
                      setOpen(false);
                    }}
                    className="cursor-pointer rounded-[6px] px-2 py-1 text-[11.5px] font-medium text-[var(--accent)] transition-colors hover:bg-[var(--accent-soft)] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Today
                  </button>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>,
          document.body,
        )
      : null;

  return (
    <div ref={containerRef} className="relative inline-block shrink-0">
      <div className="flex items-center">
        <button
          ref={triggerRef}
          id={id}
          type="button"
          aria-label={ariaLabel || placeholder}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
          className={`flex h-9 min-w-[144px] cursor-pointer items-center gap-2 rounded-[8px] border bg-[var(--input-bg)] px-2.5 text-[12.5px] transition-all duration-150 focus-visible:outline-none ${
            open
              ? 'border-[var(--accent)] bg-[var(--surface-solid)] shadow-[var(--focus-ring)]'
              : 'border-[var(--border)] hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)]'
          } ${value ? 'pr-7 text-[var(--text)]' : 'text-[var(--subtle)]'}`}
        >
          <Calendar className="h-3.5 w-3.5 shrink-0 text-[var(--subtle)]" aria-hidden="true" />
          <span className="truncate tabular-nums">
            {value ? formatDisplay(value) : placeholder}
          </span>
        </button>
        {value ? (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onChange('');
            }}
            aria-label="Clear date"
            className="absolute right-1.5 grid h-5 w-5 cursor-pointer place-items-center rounded text-[var(--subtle)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
          >
            <X className="h-3 w-3" />
          </button>
        ) : null}
      </div>
      {popoverNode}
    </div>
  );
}
