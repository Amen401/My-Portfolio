import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUp, Menu, X } from 'lucide-react';
import { useProfile } from '../../contexts/ProfileContext';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { getSafeHttpUrl, getSafeMailto } from '../../lib/url';
import { BrandMark, CopyButton } from '../ui/Primitives';
import { EmailIcon, GitHubIcon, LinkedInIcon, TelegramIcon, WebsiteIcon } from '../ui/SocialIcons';
import { ScrollProgressBar } from '../ui/MotionPrimitives';
import { ThemeToggle } from './ThemeToggle';

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/projects', label: 'Projects', end: false },
  { to: '/contact', label: 'Contact', end: false },
];

export function PublicLayout() {
  const { profile } = useProfile();
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setDrawerOpen(false);
    if (!location.hash) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [location.pathname, location.hash]);

  const ownerName = profile?.fullName || 'Portfolio';
  const adminHref = isAuthenticated ? '/admin/dashboard' : '/admin/login';
  const adminLabel = isAuthenticated ? 'Dashboard' : 'Admin';

  const socialLinks: Array<{ label: string; href: string; icon: ReactNode }> = [];
  const githubHref = getSafeHttpUrl(profile?.github);
  const linkedinHref = getSafeHttpUrl(profile?.linkedin);
  const telegramHref = getSafeHttpUrl(profile?.telegram);
  const websiteHref = getSafeHttpUrl(profile?.website);
  const emailHref = getSafeMailto(profile?.contactEmail);
  if (githubHref) socialLinks.push({ label: 'GitHub', href: githubHref, icon: <GitHubIcon className="h-3.5 w-3.5" /> });
  if (linkedinHref) socialLinks.push({ label: 'LinkedIn', href: linkedinHref, icon: <LinkedInIcon className="h-3.5 w-3.5" /> });
  if (telegramHref) socialLinks.push({ label: 'Telegram', href: telegramHref, icon: <TelegramIcon className="h-3.5 w-3.5" /> });
  if (websiteHref) socialLinks.push({ label: 'Website', href: websiteHref, icon: <WebsiteIcon className="h-3.5 w-3.5" /> });
  if (emailHref) socialLinks.push({ label: 'Email', href: emailHref, icon: <EmailIcon className="h-3.5 w-3.5" /> });

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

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

      {/* Floating translucent navigation bar */}
      <header className="sticky top-0 z-40 px-4 pt-3 sm:px-6">
        <div
          className="mx-auto flex h-[52px] max-w-[1160px] items-center justify-between gap-4 rounded-[12px] border border-[var(--border)] bg-[var(--glass-bg)] px-4 backdrop-blur-xl sm:px-5"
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
              aria-current={location.pathname === '/admin/login' ? 'page' : undefined}
              className={`hidden h-8 items-center rounded-[8px] px-3 text-[12.5px] font-medium transition-colors md:inline-flex ${
                location.pathname === '/admin/login'
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'text-[var(--muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text)]'
              }`}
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
              className="mx-4 mt-[74px] rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface)] p-3 shadow-2xl"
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

      {/* Redesigned balanced 3-column editorial footer */}
      <footer className="relative z-10 mt-10 border-t border-[var(--border)] bg-[var(--surface)]/55">
        <div className="mx-auto max-w-[1160px] px-5 pt-10 pb-6 sm:px-6">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.7fr)_minmax(0,0.9fr)]">
            <div className="space-y-2.5">
              <BrandMark name={ownerName} />
              <p className="max-w-xs text-[12.5px] leading-relaxed text-[var(--muted)]">
                {profile?.profession || 'Full-Stack Software Engineer'} building reliable web systems, clean APIs, and refined interfaces.
              </p>
              <div className="inline-flex items-center gap-2 font-mono text-[10.5px] text-[var(--subtle)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--done)]" aria-hidden="true" />
                <span>Available for opportunities{profile?.address ? ` · ${profile.address}` : ''}</span>
              </div>
            </div>

            <div>
              <div className="eyebrow mb-3">Navigation</div>
              <ul className="space-y-2 text-[13px] text-[var(--muted)]">
                {NAV_ITEMS.map((item) => (
                  <li key={item.to}>
                    <Link to={item.to} className="transition-colors hover:text-[var(--text)]">
                      {item.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link to={adminHref} className="transition-colors hover:text-[var(--text)]">
                    {adminLabel}
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <div className="eyebrow mb-3">Connect</div>
              {socialLinks.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {socialLinks.map((link) => (
                    <a
                      key={link.label}
                      href={link.href}
                      target={link.href.startsWith('http') ? '_blank' : undefined}
                      rel={link.href.startsWith('http') ? 'noreferrer noopener' : undefined}
                      aria-label={link.label}
                      title={link.label}
                      className="grid h-8 w-8 place-items-center rounded-[8px] border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] shadow-[var(--panel-highlight)] transition-all duration-150 hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)] hover:text-[var(--accent)]"
                    >
                      {link.icon}
                    </a>
                  ))}
                </div>
              ) : null}
              {profile?.contactEmail ? (
                <div className="mt-3">
                  <CopyButton
                    text={profile.contactEmail}
                    onCopied={() => showToast('Email copied to clipboard.', 'success')}
                  />
                </div>
              ) : null}
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-5 font-mono text-[11px] text-[var(--subtle)]">
            <span>© {new Date().getFullYear()} {ownerName} · React, Express &amp; PostgreSQL</span>
            <button
              type="button"
              onClick={scrollToTop}
              className="inline-flex cursor-pointer items-center gap-1 text-[var(--muted)] transition-colors hover:text-[var(--accent)]"
            >
              Back to top
              <ArrowUp className="h-3 w-3" />
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
