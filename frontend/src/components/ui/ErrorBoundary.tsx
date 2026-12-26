import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Top-level React ErrorBoundary preventing blank screens on unexpected runtime errors.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unhandled UI error:', error, info.componentStack);
  }

  private handleReload = () => {
    window.location.reload();
  };

  public render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-5 py-12 text-[var(--text)]">
        <div role="alert" className="panel w-full max-w-md space-y-4 p-6 text-center">
          <span className="mx-auto grid h-11 w-11 place-items-center rounded-[10px] border border-[var(--danger-border)] bg-[var(--danger-soft)] text-[var(--danger)]">
            <AlertTriangle className="h-5 w-5" />
          </span>
          <div>
            <h1 className="font-display text-[19px] font-semibold">Something went wrong</h1>
            <p className="mt-1.5 text-[13px] text-[var(--muted)]">
              An unexpected error interrupted this page. Reloading usually resolves it.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-[8px] border border-[var(--accent-btn)] bg-[var(--accent-btn)] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[var(--accent-btn-hover)]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reload page
            </button>
            <a
              href="/"
              className="inline-flex h-9 items-center rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-[13px] font-medium text-[var(--text)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)]"
            >
              Back to Home
            </a>
          </div>
        </div>
      </div>
    );
  }
}
