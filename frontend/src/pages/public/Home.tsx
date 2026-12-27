import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router';
import { ArrowRight, ChevronLeft, ChevronRight, Download, Pause, Play, User } from 'lucide-react';
import { useProfile } from '../../contexts/ProfileContext';
import { useToast } from '../../contexts/ToastContext';
import { apiRequest } from '../../lib/api';
import { useDocumentTitle, useReveal } from '../../lib/hooks';
import { getSafeAssetUrl, getSafeHttpUrl, getSafeMailto } from '../../lib/url';
import type { Project, PublicStats, TechLogo } from '../../types';
import { CopyButton, ErrorState, SkeletonBlock } from '../../components/ui/Primitives';
import { CountUpMetric, SpotlightPanel, TiltPortrait } from '../../components/ui/MotionPrimitives';
import { EmailIcon, GitHubIcon, LinkedInIcon, TelegramIcon, WebsiteIcon } from '../../components/ui/SocialIcons';
import { ProjectCard } from '../../components/projects/ProjectCard';

export function Home() {
  const { profile, loading: profileLoading, error: profileError, refreshProfile } = useProfile();
  const { showToast } = useToast();
  const prefersReduced = useReducedMotion();
  useDocumentTitle(
    profile?.fullName
      ? `${profile.fullName} — ${profile.profession || 'Software Engineer'}`
      : 'Portfolio — Software Engineer',
  );

  const [projects, setProjects] = useState<Project[]>([]);
  const [techLogos, setTechLogos] = useState<TechLogo[]>([]);
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [loadingData, setLoadingData] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [failedLogos, setFailedLogos] = useState<Record<string, boolean>>({});

  const [marqueePlaying, setMarqueePlaying] = useState(true);
  const [marqueeHovered, setMarqueeHovered] = useState(false);

  const techTrackRef = useRef<HTMLDivElement | null>(null);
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

  const scrollTech = (direction: 'prev' | 'next') => {
    setMarqueePlaying(false);
    const el = techTrackRef.current;
    if (!el) return;
    el.scrollBy({ left: direction === 'next' ? 320 : -320, behavior: 'smooth' });
  };

  const cvHref = getSafeAssetUrl(profile?.cvUrl);
  const avatarSrc = getSafeAssetUrl(profile?.profilePic);
  const publicEmail = getSafeMailto(profile?.contactEmail);

  useEffect(() => {
    setAvatarFailed(false);
  }, [avatarSrc]);

  const githubHref = getSafeHttpUrl(profile?.github);
  const linkedinHref = getSafeHttpUrl(profile?.linkedin);
  const telegramHref = getSafeHttpUrl(profile?.telegram);
  const websiteHref = getSafeHttpUrl(profile?.website);

  const primarySocials: Array<{ label: string; href: string; icon: ReactNode }> = [];
  if (githubHref) primarySocials.push({ label: 'GitHub', href: githubHref, icon: <GitHubIcon className="h-3.5 w-3.5" /> });
  if (linkedinHref) primarySocials.push({ label: 'LinkedIn', href: linkedinHref, icon: <LinkedInIcon className="h-3.5 w-3.5" /> });

  const secondarySocials: Array<{ label: string; href: string; icon: ReactNode }> = [];
  if (telegramHref) secondarySocials.push({ label: 'Telegram', href: telegramHref, icon: <TelegramIcon className="h-3.5 w-3.5" /> });
  if (websiteHref) secondarySocials.push({ label: 'Website', href: websiteHref, icon: <WebsiteIcon className="h-3.5 w-3.5" /> });
  if (publicEmail) secondarySocials.push({ label: 'Email', href: publicEmail, icon: <EmailIcon className="h-3.5 w-3.5" /> });

  const featured = projects.slice(0, 3);
  const useMarquee = marqueePlaying && !prefersReduced && techLogos.length >= 4;

  const renderTechTile = (tech: TechLogo, idx: number, keySuffix: string) => {
    const safeLogo = getSafeHttpUrl(tech.logoUrl);
    return (
      <motion.div
        key={`${tech.id}-${keySuffix}`}
        initial={prefersReduced || keySuffix === 'dup' ? false : { opacity: 0, y: 12 }}
        whileInView={keySuffix === 'dup' ? undefined : { opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 'some' }}
        whileHover={prefersReduced ? undefined : { y: -3, scale: 1.02 }}
        transition={{
          opacity: { duration: 0.35, delay: Math.min(idx * 0.04, 0.35), ease: [0.22, 1, 0.36, 1] },
          y: { type: 'spring', stiffness: 420, damping: 28 },
          scale: { type: 'spring', stiffness: 420, damping: 28 },
        }}
        className="group flex shrink-0 snap-start items-center gap-3 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 shadow-[var(--shadow-card)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)]"
      >
        <span className="tech-icon-plate grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-[7px]">
          {safeLogo && !failedLogos[tech.id] ? (
            <img
              src={safeLogo}
              alt=""
              loading="lazy"
              decoding="async"
              onError={() => setFailedLogos((prev) => ({ ...prev, [tech.id]: true }))}
              className="h-4.5 w-4.5 object-contain transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110"
            />
          ) : (
            <span className="font-mono text-[9.5px] font-medium text-[#1D4ED8]">
              {tech.name.slice(0, 2).toUpperCase()}
            </span>
          )}
        </span>
        <span className="whitespace-nowrap text-[13px] font-medium text-[var(--text)]">
          {tech.name}
        </span>
      </motion.div>
    );
  };

  return (
    <div className="horizon-bg">
      {/* Asymmetric Poster Hero */}
      <section className="mx-auto max-w-[1160px] px-5 pt-8 pb-10 sm:px-6 sm:pt-12 sm:pb-12">
        {profileError && !profile ? (
          <ErrorState message={profileError} onRetry={handleRetry} />
        ) : (
          <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-10">
            <div>
              <div className="anim-rise-1 mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 font-mono text-[10.5px] text-[var(--muted)] shadow-[var(--shadow-card)] backdrop-blur-md">
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--done)] opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--done)]" />
                </span>
                <span>
                  Available for opportunities
                  {profile?.address ? ` · ${profile.address}` : ''}
                </span>
              </div>

              {profileLoading && !profile ? (
                <div className="space-y-3">
                  <SkeletonBlock className="h-12 w-4/5" />
                  <SkeletonBlock className="h-12 w-2/3" />
                  <SkeletonBlock className="mt-4 h-4 w-full" />
                  <SkeletonBlock className="h-4 w-11/12" />
                </div>
              ) : (
                <>
                  <h1 className="anim-rise-2 font-display text-[clamp(2.2rem,4.5vw,3.45rem)] font-bold leading-[1.04] tracking-[-0.04em] text-[var(--text)]">
                    {profile?.profession || 'Software Engineer'}
                  </h1>
                  <p className="anim-rise-3 mt-4 w-full text-[15px] leading-[1.68] text-[var(--muted)]">
                    {profile?.description ||
                      'Designing and engineering resilient web applications with clean architecture, thoughtful interaction, and enduring clarity.'}
                  </p>
                  {profile?.bio ? (
                    <p className="anim-rise-3 mt-3 w-full text-[13.5px] leading-[1.68] text-[var(--subtle)]">
                      {profile.bio}
                    </p>
                  ) : null}
                </>
              )}

              <div className="anim-rise-4 mt-6 flex flex-wrap items-center gap-2.5">
                <Link
                  to="/projects"
                  className="inline-flex h-10 items-center gap-2 rounded-[8px] border border-[var(--accent-btn)] bg-[var(--accent-btn)] px-4 text-[13px] font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] transition-all duration-150 hover:border-[var(--accent-btn-hover)] hover:bg-[var(--accent-btn-hover)]"
                >
                  Explore projects
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                {cvHref ? (
                  <a
                    href={cvHref}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex h-10 items-center gap-2 rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-[13px] font-medium text-[var(--text)] shadow-[var(--panel-highlight)] transition-all duration-150 hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Resume
                  </a>
                ) : null}
              </div>

              {/* Sleek unified social strip: GitHub & LinkedIn prominent + compact icon tiles */}
              {primarySocials.length > 0 || secondarySocials.length > 0 ? (
                <div className="anim-rise-4 mt-5 inline-flex flex-wrap items-center gap-1.5 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-1 shadow-[var(--shadow-card)] backdrop-blur-md">
                  {primarySocials.map((item) => (
                    <a
                      key={item.label}
                      href={item.href}
                      target="_blank"
                      rel="noreferrer noopener"
                      aria-label={item.label}
                      className="inline-flex h-8 items-center gap-1.5 rounded-[7px] px-2.5 text-[12px] font-medium text-[var(--muted)] transition-colors hover:bg-[var(--surface-elevated)] hover:text-[var(--text)]"
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </a>
                  ))}
                  {primarySocials.length > 0 && secondarySocials.length > 0 ? (
                    <span className="mx-0.5 h-4 w-px bg-[var(--border-strong)]" aria-hidden="true" />
                  ) : null}
                  {secondarySocials.map((item) => (
                    <a
                      key={item.label}
                      href={item.href}
                      target={item.href.startsWith('http') ? '_blank' : undefined}
                      rel={item.href.startsWith('http') ? 'noreferrer noopener' : undefined}
                      aria-label={item.label}
                      title={item.label}
                      className="grid h-8 w-8 place-items-center rounded-[7px] text-[var(--muted)] transition-colors hover:bg-[var(--surface-elevated)] hover:text-[var(--accent)]"
                    >
                      {item.icon}
                    </a>
                  ))}
                </div>
              ) : null}
            </div>

            {/* Animated 3D glass portrait card */}
            <div className="relative mx-auto w-full max-w-[320px] lg:mx-0 lg:ml-auto">
              <TiltPortrait>
                <div className="panel overflow-hidden p-2">
                  <div className="relative aspect-[4/4.5] overflow-hidden rounded-[8px] bg-[var(--surface-elevated)]">
                    {avatarSrc && !avatarFailed ? (
                      <motion.img
                        src={avatarSrc}
                        alt={profile?.fullName || 'Profile portrait'}
                        onError={() => setAvatarFailed(true)}
                        initial={prefersReduced ? false : { scale: 1.06 }}
                        animate={{ scale: 1 }}
                        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                        className="h-full w-full object-cover object-top transition-transform duration-500 hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="blueprint-thumb flex h-full flex-col items-center justify-center gap-2 text-[var(--subtle)]">
                        <User className="h-10 w-10 stroke-[1.25]" />
                        <span className="font-mono text-[11px]">
                          {profile?.fullName || 'Owner Portrait'}
                        </span>
                      </div>
                    )}

                    <motion.div
                      initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.55, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute inset-x-2.5 bottom-2.5 rounded-[8px] border border-[var(--border)] bg-[var(--glass-bg)] px-3 py-2 shadow-[var(--panel-highlight)] backdrop-blur-md"
                    >
                      <div className="truncate font-display text-[13px] font-semibold text-[var(--text)]">
                        {profile?.fullName || 'Portfolio Owner'}
                      </div>
                      <div className="truncate font-mono text-[10px] text-[var(--subtle)]">
                        {profile?.address || 'Software Engineering'}
                      </div>
                    </motion.div>
                  </div>
                </div>
              </TiltPortrait>
            </div>
          </div>
        )}
      </section>

      {/* Hairline 4-Column Glass Metrics Ledger with highlighted Years of Experience animation */}
      <section aria-label="Live portfolio metrics" className="border-y border-[var(--border)] bg-[var(--surface)]/75 backdrop-blur-md">
        <div className="mx-auto grid max-w-[1160px] grid-cols-2 divide-x divide-y divide-[var(--border)] sm:grid-cols-4 sm:divide-y-0">
          {[
            { num: '01', label: 'Years Experience', value: profile?.yearsOfExperience || '—', featured: true },
            { num: '02', label: 'Total Projects', value: stats ? String(stats.projects) : loadingData ? '·' : '—', featured: false },
            { num: '03', label: 'Shipped Live', value: stats ? String(stats.completedProjects) : loadingData ? '·' : '—', featured: false },
            { num: '04', label: 'Active Stack', value: stats ? String(stats.techStack) : loadingData ? '·' : '—', featured: false },
          ].map((metric, idx) => (
            <motion.div
              key={metric.num}
              initial={prefersReduced ? false : { opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.4, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
              className={`group relative overflow-hidden px-5 py-5 transition-colors hover:bg-[var(--surface-elevated)]/60 sm:px-6 ${
                metric.featured ? 'bg-[var(--accent-soft)]/35' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-[var(--subtle)]">
                <span>{metric.num} / {metric.label.toUpperCase()}</span>
                {metric.featured ? (
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />
                ) : null}
              </div>
              <div
                className={`font-display tabular-nums mt-1.5 text-[clamp(1.55rem,2.7vw,2.1rem)] font-bold leading-none ${
                  metric.featured ? 'text-[var(--accent)]' : 'text-[var(--text)]'
                }`}
              >
                <CountUpMetric value={metric.value} />
              </div>
              {metric.featured ? (
                <motion.div
                  aria-hidden="true"
                  initial={prefersReduced ? { scaleX: 1 } : { scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{ duration: 0.85, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  style={{ transformOrigin: '0% 50%' }}
                  className="ambient-shimmer mt-3 h-[2px] w-16 rounded-full bg-gradient-to-r from-[var(--accent)] via-[var(--done)] to-[var(--accent)]"
                />
              ) : null}
            </motion.div>
          ))}
        </div>
      </section>

      {/* Compact 3-Column Featured Case Studies */}
      <section
        ref={workReveal.ref}
        className={`mx-auto max-w-[1160px] px-5 py-10 sm:px-6 sm:py-12 ${workReveal.className}`}
      >
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="eyebrow">01 · Selected Work</span>
            <h2 className="font-display mt-1 text-[clamp(1.35rem,2.3vw,1.7rem)] font-bold tracking-[-0.03em] text-[var(--text)]">
              Featured case studies
            </h2>
          </div>
          <Link to="/projects" className="editorial-link text-[12.5px]">
            {dataError ? 'Browse projects' : `All ${stats?.projects ?? projects.length} projects`}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loadingData ? (
          <div className="grid gap-4 md:grid-cols-3">
            <SkeletonBlock className="h-64" />
            <SkeletonBlock className="h-64" />
            <SkeletonBlock className="h-64" />
          </div>
        ) : dataError ? (
          <ErrorState message={dataError} onRetry={handleRetry} />
        ) : featured.length === 0 ? (
          <div className="panel p-8 text-center text-[13px] text-[var(--muted)]">
            No published projects yet. Add your first case study in the Admin Workspace.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((project, idx) => (
              <ProjectCard key={project.id} project={project} index={idx} compact />
            ))}
          </div>
        )}
      </section>

      {/* Horizontally Scrollable & Pauseable Auto-Glide Technologies Strip */}
      <section
        ref={stackReveal.ref}
        className={`border-t border-[var(--border)] bg-[var(--surface)]/55 backdrop-blur-sm ${stackReveal.className}`}
      >
        <div className="mx-auto max-w-[1160px] px-5 py-10 sm:px-6 sm:py-12">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="eyebrow">02 · Capabilities</span>
              <h2 className="font-display mt-1 text-[clamp(1.35rem,2.3vw,1.7rem)] font-bold tracking-[-0.03em]">
                Tools &amp; technologies
              </h2>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="mr-1.5 font-mono text-[10.5px] text-[var(--subtle)]">
                {dataError ? 'Unavailable' : `${techLogos.length} technologies`}
              </span>
              {!prefersReduced && techLogos.length >= 4 ? (
                <button
                  type="button"
                  onClick={() => setMarqueePlaying((prev) => !prev)}
                  aria-label={marqueePlaying ? 'Pause technology auto-scroll' : 'Resume technology auto-scroll'}
                  aria-pressed={!marqueePlaying}
                  title={marqueePlaying ? 'Pause auto-scroll' : 'Auto-scroll'}
                  className="grid h-7 w-7 cursor-pointer place-items-center rounded-[7px] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--muted)] shadow-[var(--panel-highlight)] transition-all duration-150 hover:border-[var(--border-hover)] hover:text-[var(--accent)]"
                >
                  {marqueePlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => scrollTech('prev')}
                aria-label="Scroll technologies left"
                className="grid h-7 w-7 cursor-pointer place-items-center rounded-[7px] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--muted)] shadow-[var(--panel-highlight)] transition-all duration-150 hover:border-[var(--border-hover)] hover:text-[var(--text)]"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => scrollTech('next')}
                aria-label="Scroll technologies right"
                className="grid h-7 w-7 cursor-pointer place-items-center rounded-[7px] border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--muted)] shadow-[var(--panel-highlight)] transition-all duration-150 hover:border-[var(--border-hover)] hover:text-[var(--text)]"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {loadingData ? (
            <div className="flex gap-3 overflow-hidden">
              {Array.from({ length: 6 }).map((_, idx) => (
                <SkeletonBlock key={idx} className="h-14 w-44 shrink-0" />
              ))}
            </div>
          ) : dataError ? (
            <div className="panel p-5 text-[13px] text-[var(--muted)]">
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
            <div className="panel p-6 text-center text-[13px] text-[var(--muted)]">
              No technologies configured yet.
            </div>
          ) : (
            <div
              className="scroll-fade-x"
              onMouseEnter={() => setMarqueeHovered(true)}
              onMouseLeave={() => setMarqueeHovered(false)}
              onFocus={() => setMarqueeHovered(true)}
              onBlur={() => setMarqueeHovered(false)}
            >
              {useMarquee ? (
                <div
                  role="region"
                  aria-label="Auto-scrolling technologies list"
                  className="overflow-hidden px-2 pt-2 pb-3"
                >
                  <div
                    className={`tech-marquee-track tech-marquee-running gap-3 ${
                      marqueeHovered ? 'tech-marquee-paused' : ''
                    }`}
                  >
                    {techLogos.map((tech, idx) => renderTechTile(tech, idx, 'main'))}
                    <div aria-hidden="true" className="contents">
                      {techLogos.map((tech, idx) => renderTechTile(tech, idx, 'dup'))}
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  ref={techTrackRef}
                  role="region"
                  aria-label="Scrollable technologies list"
                  tabIndex={0}
                  className="scrollbar-x-subtle flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pt-2 pb-3.5"
                >
                  {techLogos.map((tech, idx) => renderTechTile(tech, idx, 'manual'))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Compact Closing Collaboration Banner */}
      <section
        ref={ctaReveal.ref}
        className={`mx-auto max-w-[1160px] px-5 pt-4 pb-4 sm:px-6 ${ctaReveal.className}`}
      >
        <SpotlightPanel className="panel flex flex-col justify-between gap-5 p-6 sm:p-8 md:flex-row md:items-center">
          <div className="relative z-10 max-w-lg">
            <span className="eyebrow">03 · Start a conversation</span>
            <h2 className="font-display mt-1.5 text-[clamp(1.45rem,2.6vw,2rem)] font-bold leading-[1.1] tracking-[-0.03em]">
              Let&apos;s build something lasting.
            </h2>
            <p className="mt-1.5 text-[13.5px] text-[var(--muted)]">
              Open to full-stack engineering roles, architecture reviews, and select product builds.
            </p>
          </div>
          <div className="relative z-10 flex flex-wrap items-center gap-2.5">
            <Link
              to="/contact"
              className="inline-flex h-10 items-center gap-2 rounded-[8px] border border-[var(--accent-btn)] bg-[var(--accent-btn)] px-4 text-[13px] font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] transition-all duration-150 hover:border-[var(--accent-btn-hover)] hover:bg-[var(--accent-btn-hover)]"
            >
              Get in touch
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            {profile?.contactEmail ? (
              <CopyButton
                text={profile.contactEmail}
                onCopied={() => showToast('Email copied to clipboard.', 'success')}
                className="h-10 px-3.5"
              />
            ) : null}
          </div>
        </SpotlightPanel>
      </section>
    </div>
  );
}
