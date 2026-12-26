import { useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { AlertTriangle, Check, Copy, Inbox, RefreshCw } from 'lucide-react';
import type { ProjectStatus } from '../../types';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({
  variant = 'secondary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  const sizeClass =
    size === 'sm'
      ? 'h-8 px-3 text-[12px] rounded-[8px]'
      : size === 'lg'
        ? 'h-11 px-5 text-[13.5px] rounded-[10px]'
        : 'h-9 px-3.5 text-[13px] rounded-[8px]';

  const variantClass =
    variant === 'primary'
      ? 'border-[var(--accent-btn)] bg-[var(--accent-btn)] text-white hover:border-[var(--accent-btn-hover)] hover:bg-[var(--accent-btn-hover)]'
      : variant === 'danger'
        ? 'border-[var(--danger)]/40 bg-[var(--danger-soft)] text-[var(--danger)] hover:border-[var(--danger)] hover:bg-[var(--danger)] hover:text-white'
        : variant === 'ghost'
          ? 'border-transparent bg-transparent text-[var(--muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text)]'
          : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--muted)] hover:bg-[var(--surface-elevated)]';

  return (
    <button
      type={type}
      className={`inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 border font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${sizeClass} ${variantClass} ${className}`}
      {...props}
    />
  );
}

export const inputBaseClass =
  'h-9 rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3 text-[13px] text-[var(--text)] placeholder:text-[var(--subtle)] transition-colors focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none disabled:opacity-60';

export const inputClass = `${inputBaseClass} w-full`;

export const textareaClass =
  'w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3 py-2.5 text-[13px] leading-relaxed text-[var(--text)] placeholder:text-[var(--subtle)] transition-colors focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none disabled:opacity-60';

export function StatusPill({
  status,
}: {
  status: ProjectStatus | 'Unread' | 'Read' | 'Replied' | 'Ignored';
}) {
  const styles =
    status === 'Completed' || status === 'Replied'
      ? 'bg-[var(--done-soft)] text-[var(--done)]'
      : status === 'In Progress'
        ? 'bg-[var(--prog-soft)] text-[var(--prog)]'
        : status === 'Unread'
          ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
          : 'bg-[var(--plan-soft)] text-[var(--plan)]';

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[10.5px] font-medium ${styles}`}
    >
      <span className="h-[5px] w-[5px] rounded-full bg-current" aria-hidden="true" />
      {status}
    </span>
  );
}

export function BrandMark({ name }: { name: string }) {
  return (
    <span className="inline-flex items-center gap-2.5 font-display text-[14.5px] font-semibold tracking-[-0.025em] text-[var(--text)]">
      <span
        className="grid h-7 w-7 shrink-0 place-items-center rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] font-mono text-[11px] font-medium text-[var(--accent)]"
        aria-hidden="true"
      >
        &lt;/&gt;
      </span>
      <span className="truncate">{name}</span>
    </span>
  );
}

export function CopyButton({
  text,
  label,
  className = '',
  onCopied,
}: {
  text: string;
  label?: string;
  className?: string;
  onCopied?: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onCopied?.();
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      aria-label={label ? `Copy ${label}` : `Copy ${text}`}
      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 font-mono text-[11.5px] text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--text)] ${className}`}
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-[var(--done)]" />
          <span className="text-[var(--done)]">Copied</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" />
          <span>{label || text}</span>
        </>
      )}
    </button>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="panel flex flex-col items-center justify-center gap-2.5 px-6 py-14 text-center">
      <span className="grid h-10 w-10 place-items-center rounded-[10px] border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--subtle)]">
        <Inbox className="h-4.5 w-4.5" />
      </span>
      <h3 className="font-display mt-1 text-[16px] font-semibold text-[var(--text)]">{title}</h3>
      <p className="max-w-sm text-[13px] text-[var(--muted)]">{description}</p>
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="panel flex flex-col items-center justify-center gap-2.5 px-6 py-12 text-center"
    >
      <span className="grid h-10 w-10 place-items-center rounded-[10px] bg-[var(--danger-soft)] text-[var(--danger)]">
        <AlertTriangle className="h-4.5 w-4.5" />
      </span>
      <h3 className="font-display mt-1 text-[16px] font-semibold text-[var(--text)]">
        Unable to load content
      </h3>
      <p className="max-w-md text-[13px] text-[var(--muted)]">{message}</p>
      {onRetry ? (
        <Button size="sm" onClick={onRetry} className="mt-2">
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </Button>
      ) : null}
    </div>
  );
}

export function SkeletonBlock({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-[12px] bg-[var(--surface-elevated)] ${className}`} />;
}
