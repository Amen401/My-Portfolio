import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowLeft, ArrowRight, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { ApiError, apiRequest } from '../../lib/api';
import { useDocumentTitle } from '../../lib/hooks';
import { formatShortDate, getSafeAssetUrl, getSafeHttpUrl, shortId } from '../../lib/url';
import { useProfile } from '../../contexts/ProfileContext';
import type { Project } from '../../types';
import { ErrorState, SkeletonBlock, StatusPill } from '../../components/ui/Primitives';

export function ProjectDetails() {
  const { id } = useParams<{ id: string }>();
  const { profile } = useProfile();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ status?: number; message: string } | null>(null);

  useDocumentTitle(
    project?.title
      ? `${project.title} · ${profile?.fullName || 'Portfolio'}`
      : `Project Details · ${profile?.fullName || 'Portfolio'}`,
  );

  const loadProject = useCallback(async () => {
    if (!id) {
      setError({ status: 400, message: 'Missing project identifier.' });
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<Project>(`/projects/${encodeURIComponent(id)}`);
      setProject(data);
    } catch (err) {
      if (err instanceof ApiError) {
        setError({ status: err.status, message: err.message });
      } else {
        setError({ message: err instanceof Error ? err.message : 'Unable to load project.' });
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadProject();
  }, [loadProject]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1160px] space-y-6 px-5 py-12 sm:px-6">
        <SkeletonBlock className="h-4 w-32" />
        <SkeletonBlock className="h-14 w-2/3" />
        <SkeletonBlock className="aspect-[16/9] w-full" />
        <SkeletonBlock className="h-44 w-full" />
      </div>
    );
  }

  if (error || !project) {
    const title =
      error?.status === 404
        ? 'Project not found'
        : error?.status === 400
          ? 'Invalid project ID'
          : undefined;
    return (
      <div className="mx-auto max-w-[780px] px-5 py-10 sm:px-6 sm:py-12">
        <Link to="/projects" className="editorial-link mb-6">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Projects
        </Link>
        <ErrorState
          message={title ? `${title}: ${error?.message ?? ''}` : error?.message || 'Unable to load project.'}
          onRetry={error?.status === 404 || error?.status === 400 ? undefined : loadProject}
        />
      </div>
    );
  }

  const imageSrc = getSafeAssetUrl(project.imageUrl);
  const liveUrl = getSafeHttpUrl(project.liveLink);
  const githubUrl = getSafeHttpUrl(project.githubLink);

  const chapters = [
    project.problem ? { id: 'problem', num: '01', label: 'Problem Statement' } : null,
    project.solution ? { id: 'solution', num: '02', label: 'Technical Solution' } : null,
    project.features.length > 0 ? { id: 'features', num: '03', label: 'Key Features' } : null,
  ].filter((item): item is { id: string; num: string; label: string } => Boolean(item));

  return (
    <article className="mx-auto max-w-[1160px] px-5 py-10 sm:px-6 sm:py-12">
      <Link to="/projects" className="editorial-link mb-8">
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Projects
      </Link>

      <header className="mb-8">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <StatusPill status={project.status} />
          <span className="font-mono text-[11px] text-[var(--subtle)]">
            {shortId(project.id)}
          </span>
        </div>

        <h1 className="font-display max-w-4xl text-[clamp(2rem,4.5vw,3.35rem)] font-bold leading-[1.06] tracking-[-0.04em] text-[var(--text)]">
          {project.title}
        </h1>
        <p className="mt-4 max-w-[65ch] text-[15.5px] leading-[1.65] text-[var(--muted)]">
          {project.description}
        </p>

        {liveUrl || githubUrl ? (
          <div className="mt-6 flex flex-wrap gap-3">
            {liveUrl ? (
              <a
                href={liveUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex h-10 items-center gap-1.5 rounded-[8px] border border-[var(--accent-btn)] bg-[var(--accent-btn)] px-4 text-[13px] font-medium text-white transition-colors hover:border-[var(--accent-btn-hover)] hover:bg-[var(--accent-btn-hover)]"
              >
                Live demo
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            ) : null}
            {githubUrl ? (
              <a
                href={githubUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex h-10 items-center gap-1.5 rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-[13px] font-medium text-[var(--text)] shadow-[var(--panel-highlight)] transition-all duration-150 hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)]"
              >
                Source code
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            ) : null}
          </div>
        ) : null}
      </header>

      <div className="mb-10 grid grid-cols-2 divide-x divide-y divide-[var(--border)] rounded-[12px] border border-[var(--border)] bg-[var(--surface)] md:grid-cols-4 md:divide-y-0">
        <div className="px-5 py-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--subtle)]">
            Reference
          </div>
          <div className="mt-1 font-mono text-[12.5px] text-[var(--text)]">{shortId(project.id)}</div>
        </div>
        <div className="px-5 py-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--subtle)]">
            Status
          </div>
          <div className="mt-1 text-[13px] font-medium text-[var(--text)]">{project.status}</div>
        </div>
        <div className="px-5 py-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--subtle)]">
            Updated
          </div>
          <div className="mt-1 font-mono text-[12.5px] text-[var(--text)]">
            {formatShortDate(project.updatedAt)}
          </div>
        </div>
        <div className="px-5 py-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--subtle)]">
            Stack
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {project.techStack.length > 0 ? (
              project.techStack.map((tech) => (
                <span
                  key={tech}
                  className="rounded-[5px] border border-[var(--border)] bg-[var(--surface-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--muted)]"
                >
                  {tech}
                </span>
              ))
            ) : (
              <span className="text-[12.5px] text-[var(--muted)]">—</span>
            )}
          </div>
        </div>
      </div>

      {imageSrc ? (
        <div className="mb-12 overflow-hidden rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-2">
          <img
            src={imageSrc}
            alt={project.title}
            className="aspect-[16/9] w-full rounded-[8px] object-cover"
          />
        </div>
      ) : null}

      {chapters.length > 0 ? (
        <div className="grid gap-10 lg:grid-cols-[220px_minmax(0,1fr)]">
          <nav aria-label="Case study chapters" className="hidden lg:block">
            <div className="sticky top-[88px] space-y-1 border-l border-[var(--border)] pl-4">
              <div className="eyebrow pb-2">Chapters</div>
              {chapters.map((chapter) => (
                <a
                  key={chapter.id}
                  href={`#${chapter.id}`}
                  className="flex items-center gap-2 py-1.5 text-[12.5px] text-[var(--muted)] transition-colors hover:text-[var(--accent)]"
                >
                  <span className="font-mono text-[10.5px] text-[var(--subtle)]">{chapter.num}</span>
                  <span>{chapter.label}</span>
                </a>
              ))}
            </div>
          </nav>

          <div className="max-w-[65ch] space-y-12">
            {project.problem ? (
              <section id="problem" className="scroll-mt-24">
                <span className="eyebrow">01 · Context</span>
                <h2 className="font-display mt-2 text-[22px] font-semibold tracking-[-0.025em]">
                  Problem Statement
                </h2>
                <p className="mt-3 whitespace-pre-line text-[14.5px] leading-[1.75] text-[var(--muted)]">
                  {project.problem}
                </p>
              </section>
            ) : null}

            {project.solution ? (
              <section id="solution" className="scroll-mt-24 border-t border-[var(--border)] pt-10">
                <span className="eyebrow">02 · Approach</span>
                <h2 className="font-display mt-2 text-[22px] font-semibold tracking-[-0.025em]">
                  Technical Solution
                </h2>
                <p className="mt-3 whitespace-pre-line text-[14.5px] leading-[1.75] text-[var(--muted)]">
                  {project.solution}
                </p>
              </section>
            ) : null}

            {project.features.length > 0 ? (
              <section id="features" className="scroll-mt-24 border-t border-[var(--border)] pt-10">
                <span className="eyebrow">03 · Highlights</span>
                <h2 className="font-display mt-2 text-[22px] font-semibold tracking-[-0.025em]">
                  Key Features &amp; Engineering Highlights
                </h2>
                <ul className="list-scroll mt-4 max-h-[360px] space-y-3 pr-2 text-[14.5px] leading-[1.65] text-[var(--muted)]">
                  {project.features.map((feature, idx) => (
                    <li key={`${idx}-${feature}`} className="flex items-start gap-3">
                      <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[var(--done)]" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="mt-14 flex items-center justify-between border-t border-[var(--border)] pt-8">
        <Link to="/projects" className="editorial-link">
          <ArrowLeft className="h-3.5 w-3.5" />
          All projects
        </Link>
        <Link to="/contact" className="editorial-link">
          Discuss a similar project
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}
