import { Link } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { useDocumentTitle } from '../../lib/hooks';
import { useProfile } from '../../contexts/ProfileContext';

export function NotFound() {
  const { profile } = useProfile();
  useDocumentTitle(`Page Not Found · ${profile?.fullName || 'Portfolio'}`);

  return (
    <div className="mx-auto flex max-w-[580px] flex-col items-center px-5 py-20 text-center sm:px-6 sm:py-24">
      <span className="font-mono text-[12px] text-[var(--accent)]">ERROR 404</span>
      <h1 className="font-display mt-3 text-[clamp(2rem,5vw,3rem)] font-bold leading-none tracking-[-0.04em]">
        Page not found
      </h1>
      <p className="mt-3 max-w-md text-[14px] text-[var(--muted)]">
        The page you requested does not exist or may have been moved.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link
          to="/"
          className="inline-flex h-10 items-center gap-2 rounded-[8px] border border-[var(--accent-btn)] bg-[var(--accent-btn)] px-4 text-[13px] font-medium text-white transition-colors hover:border-[var(--accent-btn-hover)] hover:bg-[var(--accent-btn-hover)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
        <Link
          to="/projects"
          className="inline-flex h-10 items-center rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-[13px] font-medium text-[var(--text)] shadow-[var(--panel-highlight)] transition-all duration-150 hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)]"
        >
          Browse Projects
        </Link>
      </div>
    </div>
  );
}
