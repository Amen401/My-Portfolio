import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  FolderKanban,
  Layers,
  LayoutGrid,
  LogOut,
  Mail,
  Menu,
  UserCog,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { apiRequest } from '../../lib/api';
import { useDocumentTitle } from '../../lib/hooks';
import type { AdminStats } from '../../types';
import { BrandMark, Button } from '../ui/Primitives';
import { ThemeToggle } from './ThemeToggle';

const SECTION_META: Array<[string, string, string]> = [
  ['/admin/dashboard', 'Overview', 'Live portfolio metrics and recent activity'],
  ['/admin/manage-projects', 'Projects', 'Create, edit, and publish engineering case studies'],
  ['/admin/tech-stack', 'Tech Stack', 'Manage technologies displayed on the landing page'],
  ['/admin/messages', 'Messages', 'Review inquiries and reply directly via SMTP'],
  ['/admin/profile', 'Profile & Security', 'Update identity, public links, and admin credentials'],
];

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState<number>(0);

  const fetchUnread = useCallback(async () => {
    try {
      const stats = await apiRequest<AdminStats>('/stats', { auth: true });
      setUnreadCount(stats.unreadMessages);
    } catch {
      // Non-blocking badge fetch
    }
  }, []);

  useEffect(() => {
    void fetchUnread();
  }, [fetchUnread, location.pathname]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handler = () => void fetchUnread();
    window.addEventListener('portfolio:stats-updated', handler);
    return () => window.removeEventListener('portfolio:stats-updated', handler);
  }, [fetchUnread]);

  const currentMeta = SECTION_META.find(([prefix]) => location.pathname.startsWith(prefix)) ?? [
    '',
    'Admin',
    '',
  ];
  useDocumentTitle(`${currentMeta[1]} · Admin Workspace`);

  const handleSignOut = () => {
    logout();
    navigate('/admin/login', { replace: true });
  };

  const navLink = (to: string, label: string, Icon: typeof LayoutGrid, badge?: number) => (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `relative flex items-center justify-between gap-2 rounded-[9px] px-3 py-2 text-[13px] transition-colors ${
          isActive
            ? 'font-medium text-[var(--accent)]'
            : 'text-[var(--muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text)]'
        }`
      }
    >
      {({ isActive }) => (
        <>
          {isActive ? (
            <motion.span
              layoutId="admin-nav-pill"
              transition={{ type: 'spring', stiffness: 460, damping: 36 }}
              className="absolute inset-0 rounded-[9px] bg-[var(--accent-soft)]"
              aria-hidden="true"
            />
          ) : null}
          <span className="relative z-10 inline-flex items-center gap-2.5">
            <Icon className="h-4 w-4" />
            {label}
          </span>
          {badge && badge > 0 ? (
            <span className="relative z-10 rounded-full bg-[var(--accent-btn)] px-2 py-0.5 font-mono text-[10px] font-medium text-white tabular-nums">
              {badge}
            </span>
          ) : null}
        </>
      )}
    </NavLink>
  );

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between gap-6 p-4">
      <div>
        <div className="flex items-center justify-between px-1 pb-5">
          <Link to="/admin/dashboard">
            <BrandMark name="Workspace" />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="rounded-[8px] p-1 text-[var(--subtle)] hover:text-[var(--text)] lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="eyebrow px-3 pb-2">Content</div>
        <div className="flex flex-col gap-0.5">
          {navLink('/admin/dashboard', 'Overview', LayoutGrid)}
          {navLink('/admin/manage-projects', 'Projects', FolderKanban)}
          {navLink('/admin/tech-stack', 'Tech Stack', Layers)}
        </div>

        <div className="eyebrow px-3 pb-2 pt-6">Communications</div>
        {navLink('/admin/messages', 'Messages', Mail, unreadCount)}

        <div className="eyebrow px-3 pb-2 pt-6">Account</div>
        {navLink('/admin/profile', 'Profile & Security', UserCog)}
      </div>

      <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface-elevated)]/60 p-3">
        <div className="truncate text-[12.5px] font-medium text-[var(--text)]">
          {user?.fullName || 'Administrator'}
        </div>
        <div className="truncate pb-3 font-mono text-[10.5px] text-[var(--subtle)]">
          {user?.username || 'admin'}
        </div>
        <Button size="sm" onClick={handleSignOut} className="w-full">
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </Button>
      </div>
    </div>
  );

  return (
    <div className="relative flex min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <a
        href="#admin-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-[8px] focus:bg-[var(--accent-btn)] focus:px-3.5 focus:py-2 focus:text-[12.5px] focus:font-medium focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>
      <div className="grain-overlay" aria-hidden="true" />
      <aside className="relative z-10 hidden w-[244px] shrink-0 border-r border-[var(--border)] bg-[var(--surface)] lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      <AnimatePresence>
        {sidebarOpen ? (
          <motion.div
            key="admin-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] lg:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <motion.aside
              key="admin-drawer"
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ type: 'spring', stiffness: 400, damping: 36 }}
              className="h-full w-[256px] border-r border-[var(--border-strong)] bg-[var(--surface)] shadow-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              {sidebarContent}
            </motion.aside>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex min-h-[62px] items-center justify-between gap-4 border-b border-[var(--border)] bg-[var(--glass-bg)] px-5 py-2.5 backdrop-blur-xl sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-display text-[17px] font-semibold tracking-[-0.025em]">
                {currentMeta[1]}
              </h1>
              {currentMeta[2] ? (
                <p className="hidden truncate text-[12px] text-[var(--subtle)] sm:block">
                  {currentMeta[2]}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <Link
              to="/"
              className="inline-flex h-8 items-center gap-1 rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[12px] font-medium text-[var(--text)] shadow-[var(--panel-highlight)] transition-all duration-150 hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)]"
            >
              <span className="hidden sm:inline">Live site</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <ThemeToggle />
          </div>
        </header>

        <main id="admin-main-content" tabIndex={-1} className="w-full flex-1 px-5 py-6 focus:outline-none sm:px-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
