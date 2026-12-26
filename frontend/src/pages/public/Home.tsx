import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { ArrowRight, Download, Globe, Mail, Send, User } from 'lucide-react';
import { useProfile } from '../../contexts/ProfileContext';
import { useToast } from '../../contexts/ToastContext';
import { apiRequest } from '../../lib/api';
import { useReveal } from '../../lib/hooks';
import { getSafeAssetUrl, getSafeHttpUrl, getSafeMailto } from '../../lib/url';
import type { Project, PublicStats, TechLogo } from '../../types';
import { CopyButton, ErrorState, SkeletonBlock } from '../../components/ui/Primitives';
import { CountUpMetric, SpotlightPanel } from '../../components/ui/MotionPrimitives';
import { ProjectCard } from '../../components/projects/ProjectCard';

function GitHubIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55v-2.16c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.05 11.05 0 0 1 5.79 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.26 5.67.41.36.78 1.06.78 2.13v3.16c0 .3.21.67.8.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

function LinkedInIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className={className} aria-hidden="true">
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect x="2" y="9" width="4" height="12" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

export function Home() {
  const { profile, loading: profileLoading, error: profileError, refreshProfile } = useProfile();
  const { showToast } = useToast();
  const [projects, setProjects] = useState<Project[]>([]);
  const [techLogos, setTechLogos] = useState<TechLogo[]>([]);
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [loadingData, setLoadingData] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  const workReveal = useReveal<HTMLElement>();
  const stackReveal = useReveal<HTMLElement>();
  const ctaReveal = useReveal<HTMLElement>();

  const loadData = useCallback(async () => {
    setLoadingData(true);
    setDataError(null);
    try {
      const [projectList, techList, publicStats] = await Promise.all([
        apiRequest<Project[]>('/projects'),
        apiRequest<TechLogo[]>('/tech-logos'),
        apiRequest<PublicStats>('/stats/public'),
      ]);
      setProjects(projectList);
      setTechLogos(techList);
      setStats(publicStats);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Unable to load portfolio data.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleRetry = () => {
    if (profileError) void refreshProfile();
    void loadData();
  };

  const cvHref = getSafeHttpUrl(profile?.cvUrl);
  const avatarSrc = getSafeAssetUrl(profile?.profilePic);
  const publicEmail = getSafeMailto(profile?.contactEmail);

  const socials: Array<{ label: string; href: string; icon: ReactNode }> = [];
  const githubHref = getSafeHttpUrl(profile?.github);
  const linkedinHref = getSafeHttpUrl(profile?.linkedin);
  const telegramHref = getSafeHttpUrl(profile?.telegram);
  const websiteHref = getSafeHttpUrl(profile?.website);
  if (githubHref) socials.push({ label: 'GitHub', href: githubHref, icon: <GitHubIcon className="h-3.5 w-3.5" /> });
  if (linkedinHref) socials.push({ label: 'LinkedIn', href: linkedinHref, icon: <LinkedInIcon className="h-3.5 w-3.5" /> });
  if (telegramHref) socials.push({ label: 'Telegram', href: telegramHref, icon: <Send className="h-3.5 w-3.5" /> });
  if (websiteHref) socials.push({ label: 'Website', href: websiteHref, icon: <Globe className="h-3.5 w-3.5" /> });
  if (publicEmail) socials.push({ label: 'Email', href: publicEmail, icon: <Mail className="h-3.5 w-3.5" /> });

  const featured = projects.slice(0, 3);
  const spotlight = featured[0];
  const secondary = featured.slice(1);

  return (
    <div className="horizon-bg">
      {/* Asymmetric Poster Hero */}
      <section className="mx-auto max-w-[1160px] px-5 pt-10 pb-12 sm:px-6 sm:pt-16 sm:pb-16">
        {profileError && !profile ? (
          <ErrorState message={profileError} onRetry={handleRetry} />
        ) : (
          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.28fr)_minmax(290px,0.72fr)] lg:gap-14">
            <div>
              <div className="anim-rise-1 mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1 font-mono text-[11px] text-[var(--muted)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--done)]" aria-hidden="true" />
                <span>
                  Available for opportunities
                  {profile?.address ? ` · ${profile.address}` : ''}
                </span>
              </div>

              {profileLoading && !profile ? (
                <div className="space-y-3">
                  <SkeletonBlock className="h-14 w-4/5" />
                  <SkeletonBlock className="h-14 w-2/3" />
                  <SkeletonBlock className="mt-4 h-5 w-full max-w-lg" />
                </div>
              ) : (
                <>
                  <h1 className="anim-rise-2 font-display text-[clamp(2.35rem,4.9vw,3.85rem)] font-bold leading-[1.03] tracking-[-0.04em] text-[var(--text)]">
                    {profile?.profession || 'Software Engineer'}
                  </h1>
                  <p className="anim-rise-3 mt-5 max-w-[56ch] text-[15.5px] leading-[1.65] text-[var(--muted)]">
                    {profile?.description ||
                      'Designing and engineering resilient web applications with clean architecture, thoughtful interaction, and enduring clarity.'}
                  </p>
                  {profile?.bio ? (
                    <p className="anim-rise-3 mt-3 max-w-[56ch] text-[13.5px] leading-relaxed text-[var(--subtle)]">
                      {profile.bio}
                    </p>
                  ) : null}
                </>
              )}

              <div className="anim-rise-4 mt-8 flex flex-wrap items-center gap-3">
                <Link
                  to="/projects"
                  className="inline-flex h-11 items-center gap-2 rounded-[10px] border border-[var(--accent-btn)] bg-[var(--accent-btn)] px-5 text-[13.5px] font-medium text-white transition-colors hover:border-[var(--accent-btn-hover)] hover:bg-[var(--accent-btn-hover)]"
                >
                  View selected work
                  <ArrowRight className="h-4 w-4" />
                </Link>
                {cvHref ? (
                  <a
                    href={cvHref}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex h-11 items-center gap-2 rounded-[10px] border border-[var(--border-strong)] bg-[var(--surface)] px-5 text-[13.5px] font-medium text-[var(--text)] transition-colors hover:border-[var(--muted)] hover:bg-[var(--surface-elevated)]"
                  >
                    <Download className="h-4 w-4" />
                    Download resume
                  </a>
                ) : null}
              </div>

              {socials.length > 0 ? (
                <div className="anim-rise-4 mt-7 flex flex-wrap items-center gap-2">
                  {socials.map((item) => (
                    <a
                      key={item.label}
                      href={item.href}
                      target={item.href.startsWith('http') ? '_blank' : undefined}
                      rel={item.href.startsWith('http') ? 'noreferrer noopener' : undefined}
                      aria-label={item.label}
                      title={item.label}
                      className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 text-[12px] text-[var(--muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text)]"
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </a>
                  ))}
                </div>
              ) : null}
            </div>

            {/* Editorial portrait + floating glass stat pill */}
            <div className="anim-rise-2 relative mx-auto w-full max-w-[360px] lg:mx-0 lg:ml-auto">
              <div className="overflow-hidden rounded-[18px] border border-[var(--border-strong)] bg-[var(--surface)] p-2 shadow-2xl">
                <div className="relative aspect-[4/4.6] overflow-hidden rounded-[12px] bg-[var(--surface-elevated)]">
                  {avatarSrc ? (
                    <img
                      src={avatarSrc}
                      alt={profile?.fullName || 'Profile portrait'}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <div className="blueprint-thumb flex h-full flex-col items-center justify-center gap-2 text-[var(--subtle)]">
                      <User className="h-10 w-10 stroke-[1.25]" />
                      <span className="font-mono text-[11px]">
                        {profile?.fullName || 'Owner Portrait'}
                      </span>
                    </div>
                  )}

                  <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 rounded-[10px] border border-[var(--border-strong)] bg-[var(--glass-bg)] px-3.5 py-2.5 backdrop-blur-md">
                    <div className="min-w-0">
                      <div className="truncate font-display text-[13.5px] font-semibold text-[var(--text)]">
                        {profile?.fullName || 'Portfolio Owner'}
                      </div>
                      <div className="truncate font-mono text-[10px] text-[var(--subtle)]">
                        {profile?.address || 'Software Engineering'}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-[var(--done-soft)] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--done)]">
                      Open
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Architectural 4-Column Hairline Metrics Ledger */}
      <section aria-label="Live portfolio metrics" className="border-y border-[var(--border)] bg-[var(--surface)]/55">
        <div className="mx-auto grid max-w-[1160px] grid-cols-2 divide-x divide-y divide-[var(--border)] sm:grid-cols-4 sm:divide-y-0">
          {[
            { num: '01', label: 'Years Experience', value: profile?.yearsOfExperience || '—' },
            { num: '02', label: 'Total Projects', value: stats ? String(stats.projects) : loadingData ? '·' : '—' },
            { num: '03', label: 'Shipped Live', value: stats ? String(stats.completedProjects) : loadingData ? '·' : '—' },
            { num: '04', label: 'Active Stack', value: stats ? String(stats.techStack) : loadingData ? '·' : '—' },
          ].map((metric) => (
            <div key={metric.num} className="px-5 py-7 sm:px-7">
              <div className="font-mono text-[10.5px] text-[var(--subtle)]">
                {metric.num} / {metric.label.toUpperCase()}
              </div>
              <div className="font-display tabular-nums mt-2 text-[clamp(1.75rem,3vw,2.4rem)] font-bold leading-none text-[var(--text)]">
                <CountUpMetric value={metric.value} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Selected Work — Magazine Spread */}
      <section
        ref={workReveal.ref}
        className={`mx-auto max-w-[1160px] px-5 py-14 sm:px-6 sm:py-20 ${workReveal.className}`}
      >
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="eyebrow">01 · Selected Work</span>
            <h2 className="font-display mt-2 text-[clamp(1.6rem,3vw,2.2rem)] font-bold tracking-[-0.035em] text-[var(--text)]">
              Featured case studies
            </h2>
          </div>
          <Link to="/projects" className="editorial-link">
            {dataError ? 'Browse archive' : `Explore all ${stats?.projects ?? projects.length} projects`}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loadingData ? (
          <div className="space-y-5">
            <SkeletonBlock className="h-80 w-full" />
            <div className="grid gap-5 md:grid-cols-2">
              <SkeletonBlock className="h-72" />
              <SkeletonBlock className="h-72" />
            </div>
          </div>
        ) : dataError ? (
          <ErrorState message={dataError} onRetry={handleRetry} />
        ) : !spotlight ? (
          <div className="panel p-10 text-center text-[13.5px] text-[var(--muted)]">
            No published projects yet. Add your first case study in the Admin Workspace.
          </div>
        ) : (
          <div className="space-y-6">
            <ProjectCard project={spotlight} index={0} spotlight />
            {secondary.length > 0 ? (
              <div className="grid gap-6 md:grid-cols-2">
                {secondary.map((project, idx) => (
                  <ProjectCard key={project.id} project={project} index={idx + 1} />
                ))}
              </div>
            ) : null}
          </div>
        )}
      </section>

      {/* Capabilities & Tech Stack Wall */}
      <section
        ref={stackReveal.ref}
        className={`border-t border-[var(--border)] bg-[var(--surface)]/55 ${stackReveal.className}`}
      >
        <div className="mx-auto max-w-[1160px] px-5 py-14 sm:px-6 sm:py-20">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="eyebrow">02 · Capabilities</span>
              <h2 className="font-display mt-2 text-[clamp(1.6rem,3vw,2.2rem)] font-bold tracking-[-0.035em]">
                Tools &amp; technologies
              </h2>
            </div>
            <span className="font-mono text-[11px] text-[var(--subtle)]">
              {dataError ? 'Unavailable' : `${techLogos.length} technologies`}
            </span>
          </div>

          {loadingData ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, idx) => (
                <SkeletonBlock key={idx} className="h-16" />
              ))}
            </div>
          ) : dataError ? (
            <div className="panel p-6 text-[13px] text-[var(--muted)]">
              Unable to load technologies right now.{' '}
              <button
                type="button"
                onClick={handleRetry}
                className="cursor-pointer font-medium text-[var(--accent)] underline underline-offset-2"
              >
                Retry
              </button>
            </div>
          ) : techLogos.length === 0 ? (
            <div className="panel p-8 text-center text-[13px] text-[var(--muted)]">
              No technologies configured yet.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {techLogos.map((tech) => {
                const safeLogo = getSafeHttpUrl(tech.logoUrl);
                return (
                  <div
                    key={tech.id}
                    className="group flex items-center gap-3.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-elevated)]"
                  >
                    <span className="tech-icon-plate grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-[8px]">
                      {safeLogo ? (
                        <img
                          src={safeLogo}
                          alt=""
                          loading="lazy"
                          className="h-5 w-5 object-contain transition-transform duration-300 group-hover:scale-110"
                        />
                      ) : (
                        <span className="font-mono text-[10px] font-medium text-[#1d4ed8]">
                          {tech.name.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                    </span>
                    <span className="truncate text-[13.5px] font-medium text-[var(--text)]">
                      {tech.name}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Closing Collaboration Banner */}
      <section
        ref={ctaReveal.ref}
        className={`mx-auto max-w-[1160px] px-5 pt-6 pb-8 sm:px-6 ${ctaReveal.className}`}
      >
        <SpotlightPanel className="panel flex flex-col justify-between gap-6 p-7 sm:p-10 md:flex-row md:items-center">
          <div className="relative z-10 max-w-xl">
            <span className="eyebrow">03 · Start a conversation</span>
            <h2 className="font-display mt-2 text-[clamp(1.7rem,3.4vw,2.5rem)] font-bold leading-[1.08] tracking-[-0.035em]">
              Let&apos;s build something lasting.
            </h2>
            <p className="mt-2.5 text-[14px] text-[var(--muted)]">
              Open to full-stack engineering roles, technical architecture reviews, and select product builds.
            </p>
          </div>
          <div className="relative z-10 flex flex-wrap items-center gap-3">
            <Link
              to="/contact"
              className="inline-flex h-11 items-center gap-2 rounded-[10px] border border-[var(--accent-btn)] bg-[var(--accent-btn)] px-5 text-[13.5px] font-medium text-white transition-colors hover:border-[var(--accent-btn-hover)] hover:bg-[var(--accent-btn-hover)]"
            >
              Get in touch
              <ArrowRight className="h-4 w-4" />
            </Link>
            {profile?.contactEmail ? (
              <CopyButton
                text={profile.contactEmail}
                onCopied={() => showToast('Email copied to clipboard.', 'success')}
                className="h-11 px-4"
              />
            ) : null}
          </div>
        </SpotlightPanel>
      </section>
    </div>
  );
}
