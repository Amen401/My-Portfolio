import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
}

interface CustomSelectProps<T extends string = string> {
  id?: string;
  name?: string;
  value: T;
  onChange: (value: T) => void;
  options: Array<SelectOption<T>>;
  ariaLabel?: string;
  placeholder?: string;
  className?: string;
  fullWidth?: boolean;
  disabled?: boolean;
  align?: 'left' | 'right';
}

interface PopoverCoords {
  top: number;
  left: number;
  minWidth: number;
  maxHeight: number;
  flipped: boolean;
}

const VIEWPORT_MARGIN = 10;
const GAP = 6;
const MAX_MENU_HEIGHT = 240;

/**
 * Accessible custom dropdown select portaled to document.body with fixed
 * viewport-aware positioning so it never opens behind panels or gets clipped.
 */
export function CustomSelect<T extends string = string>({
  id,
  name,
  value,
  onChange,
  options,
  ariaLabel,
  placeholder = 'Select...',
  className = '',
  fullWidth = false,
  disabled = false,
  align = 'left',
}: CustomSelectProps<T>) {
  const generatedId = useId();
  const listboxId = `${id ?? generatedId}-listbox`;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [coords, setCoords] = useState<PopoverCoords | null>(null);

  const selectedIndex = useMemo(
    () => options.findIndex((option) => option.value === value),
    [options, value],
  );
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const popoverWidth = popoverRef.current?.offsetWidth ?? rect.width;
    const estimatedHeight = Math.min(options.length * 36 + 12, MAX_MENU_HEIGHT);
    const spaceBelow = window.innerHeight - rect.bottom - VIEWPORT_MARGIN - GAP;
    const spaceAbove = rect.top - VIEWPORT_MARGIN - GAP;
    const flipped = spaceBelow < Math.min(estimatedHeight, 160) && spaceAbove > spaceBelow;
    const maxHeight = Math.max(120, Math.min(MAX_MENU_HEIGHT, flipped ? spaceAbove : spaceBelow));

    const effectiveWidth = Math.max(rect.width, popoverWidth);
    let left = align === 'right' ? rect.right - effectiveWidth : rect.left;
    left = Math.max(VIEWPORT_MARGIN, Math.min(left, window.innerWidth - effectiveWidth - VIEWPORT_MARGIN));

    const top = flipped
      ? Math.max(VIEWPORT_MARGIN, rect.top - GAP - Math.min(popoverRef.current?.offsetHeight ?? estimatedHeight, maxHeight))
      : rect.bottom + GAP;

    setCoords({ top, left, minWidth: rect.width, maxHeight, flipped });
  }, [align, options.length]);

  useEffect(() => {
    if (!open) return;
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
  }, [open, selectedIndex]);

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
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!containerRef.current?.contains(target) && !popoverRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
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

  useEffect(() => {
    if (!open) return;
    const el = optionRefs.current[activeIndex];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, open]);

  const commit = (index: number) => {
    const option = options[index];
    if (!option) return;
    onChange(option.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (!open) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        setOpen(true);
      }
      return;
    }

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        setActiveIndex((prev) => (prev + 1) % options.length);
        break;
      case 'ArrowUp':
        event.preventDefault();
        setActiveIndex((prev) => (prev - 1 + options.length) % options.length);
        break;
      case 'Home':
        event.preventDefault();
        setActiveIndex(0);
        break;
      case 'End':
        event.preventDefault();
        setActiveIndex(Math.max(options.length - 1, 0));
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        commit(activeIndex);
        break;
      case 'Tab':
        setOpen(false);
        break;
    }
  };

  const popoverNode =
    typeof document !== 'undefined'
      ? createPortal(
          <AnimatePresence>
            {open && coords ? (
              <motion.div
                ref={popoverRef}
                key="select-popover"
                id={listboxId}
                role="listbox"
                aria-label={ariaLabel}
                initial={{ opacity: 0, y: coords.flipped ? 4 : -4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: coords.flipped ? 4 : -4, scale: 0.98 }}
                transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  position: 'fixed',
                  top: coords.top,
                  left: coords.left,
                  minWidth: coords.minWidth,
                  maxHeight: coords.maxHeight,
                  zIndex: 120,
                }}
                className="glass-popover list-scroll overflow-y-auto rounded-[10px] p-1"
              >
                {options.map((option, index) => {
                  const selected = option.value === value;
                  const active = index === activeIndex;
                  return (
                    <button
                      key={option.value}
                      ref={(el) => {
                        optionRefs.current[index] = el;
                      }}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => commit(index)}
                      className={`flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-[7px] px-2.5 py-2 text-left text-[12.5px] transition-colors ${
                        selected
                          ? 'bg-[var(--accent-soft)] font-medium text-[var(--accent)]'
                          : active
                            ? 'bg-[var(--surface-hover)] text-[var(--text)]'
                            : 'text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]'
                      }`}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate whitespace-nowrap">{option.label}</span>
                        {option.description ? (
                          <span className="block truncate text-[10.5px] font-normal text-[var(--subtle)]">
                            {option.description}
                          </span>
                        ) : null}
                      </span>
                      <Check
                        className={`h-3.5 w-3.5 shrink-0 transition-opacity ${
                          selected ? 'opacity-100 text-[var(--accent)]' : 'opacity-0'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </motion.div>
            ) : null}
          </AnimatePresence>,
          document.body,
        )
      : null;

  return (
    <div
      ref={containerRef}
      className={`relative ${fullWidth ? 'w-full' : 'inline-block shrink-0'} ${className}`}
    >
      {name ? <input type="hidden" name={name} value={value} /> : null}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        className={`flex h-9 cursor-pointer items-center justify-between gap-2.5 rounded-[8px] border bg-[var(--input-bg)] px-3 text-[13px] text-[var(--text)] transition-all duration-150 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${
          open
            ? 'border-[var(--accent)] bg-[var(--surface-solid)] shadow-[var(--focus-ring)]'
            : 'border-[var(--border)] hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)]'
        } ${fullWidth ? 'w-full' : 'min-w-[128px]'}`}
      >
        <span className={`truncate ${selectedOption ? 'text-[var(--text)]' : 'text-[var(--subtle)]'}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[var(--subtle)] transition-transform duration-200 ${
            open ? 'rotate-180 text-[var(--accent)]' : ''
          }`}
          aria-hidden="true"
        />
      </button>
      {popoverNode}
    </div>
  );
}
