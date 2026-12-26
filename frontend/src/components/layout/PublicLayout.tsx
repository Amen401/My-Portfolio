import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { useProfile } from '../../contexts/ProfileContext';
import { useAuth } from '../../contexts/AuthContext';
import { getSafeHttpUrl, getSafeMailto } from '../../lib/url';
import { BrandMark } from '../ui/Primitives';
import { ScrollProgressBar } from '../ui/MotionPrimitives';
import { ThemeToggle } from './ThemeToggle';

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/projects', label: 'Work', end: false },
  { to: '/contact', label: 'Contact', end: false },
];

export function PublicLayout() {
  const { profile } = useProfile();
  const { isAuthenticated } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  const ownerName = profile?.fullName || 'Portfolio';
  const adminHref = isAuthenticated ? '/admin/dashboard' : '/admin/login';
  const adminLabel = isAuthenticated ? 'Dashboard' : 'Admin';

  const socialLinks = [
    profile?.github ? { label: 'GitHub', href: getSafeHttpUrl(profile.github) } : null,
    profile?.linkedin ? { label: 'LinkedIn', href: getSafeHttpUrl(profile.linkedin) } : null,
    profile?.telegram ? { label: 'Telegram', href: getSafeHttpUrl(profile.telegram) } : null,
    profile?.website ? { label: 'Website', href: getSafeHttpUrl(profile.website) } : null,
    profile?.contactEmail ? { label: 'Email', href: getSafeMailto(profile.contactEmail) } : null,
  ].filter((item): item is { label: string; href: string } => Boolean(item?.href));

  return (
    <div className="relative flex min-h-screen flex-col bg-[var(--bg)] text-[var(--text)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-[8px] focus:bg-[var(--accent-btn)] focus:px-3.5 focus:py-2 focus:text-[12.5px] focus:font-medium focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>
      <div className="grain-overlay" aria-hidden="true" />
      <ScrollProgressBar />

      {/* Floating translucent navigation bar with sliding layoutId pill */}
      <header className="sticky top-0 z-40 px-4 pt-3 sm:px-6">
        <div
          className="mx-auto flex h-[54px] max-w-[1160px] items-center justify-between gap-4 rounded-[14px] border border-[var(--border)] bg-[var(--glass-bg)] px-4 backdrop-blur-xl sm:px-5"
          style={{ boxShadow: 'var(--shadow-float)' }}
        >
          <Link to="/" className="min-w-0">
            <BrandMark name={ownerName} />
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `relative rounded-[8px] px-3.5 py-1.5 text-[13px] transition-colors ${
                    isActive
                      ? 'font-medium text-[var(--text)]'
                      : 'text-[var(--muted)] hover:text-[var(--text)]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive ? (
                      <motion.span
                        layoutId="public-nav-pill"
                        transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                        className="absolute inset-0 rounded-[8px] bg-[var(--surface-elevated)]"
                        aria-hidden="true"
                      />
                    ) : null}
                    <span className="relative z-10">{item.label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to={adminHref}
              className="hidden h-8 items-center rounded-[8px] px-3 text-[12.5px] font-medium text-[var(--muted)] transition-colors hover:bg-[var(--surface-elevated)] hover:text-[var(--text)] md:inline-flex"
            >
              {adminLabel}
            </Link>
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setDrawerOpen((prev) => !prev)}
              aria-label={drawerOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={drawerOpen}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] md:hidden"
            >
              {drawerOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile navigation sheet drawer */}
      <AnimatePresence>
        {drawerOpen ? (
          <motion.div
            key="mobile-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-30 bg-black/55 backdrop-blur-[2px] md:hidden"
            onClick={() => setDrawerOpen(false)}
          >
            <motion.nav
              key="mobile-sheet"
              aria-label="Mobile navigation"
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className="mx-4 mt-[76px] rounded-[14px] border border-[var(--border-strong)] bg-[var(--surface)] p-3 shadow-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex flex-col gap-1">
                {NAV_ITEMS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `rounded-[8px] px-3.5 py-2.5 text-[14px] transition-colors ${
                        isActive
                          ? 'bg-[var(--accent-soft)] font-medium text-[var(--accent)]'
                          : 'text-[var(--muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text)]'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
                <Link
                  to={adminHref}
                  className="mt-1 border-t border-[var(--border)] px-3.5 pt-3 pb-1.5 text-[13px] text-[var(--muted)] hover:text-[var(--text)]"
                >
                  {adminLabel}
                </Link>
              </div>
            </motion.nav>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <main id="main-content" tabIndex={-1} className="relative z-10 flex-1 focus:outline-none">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Architectural footer */}
      <footer className="relative z-10 mt-12 border-t border-[var(--border)]">
        <div className="mx-auto flex max-w-[1160px] flex-col justify-between gap-6 px-5 py-10 sm:flex-row sm:items-center sm:px-6">
          <div className="space-y-1">
            <BrandMark name={ownerName} />
            <p className="font-mono text-[11px] text-[var(--subtle)]">
              © {new Date().getFullYear()} {ownerName} · Engineered with React, Express &amp; PostgreSQL
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[12.5px] text-[var(--muted)]">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="transition-colors hover:text-[var(--text)]"
              >
                {item.label}
              </Link>
            ))}
            {socialLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                target={link.href.startsWith('http') ? '_blank' : undefined}
                rel={link.href.startsWith('http') ? 'noreferrer noopener' : undefined}
                className="font-mono text-[11px] text-[var(--subtle)] transition-colors hover:text-[var(--accent)]"
              >
                {link.label}
              </a>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
