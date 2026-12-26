import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Link } from 'react-router';
import { ArrowRight, ArrowUpRight, RotateCcw, Search } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { getSafeHttpUrl, shortId } from '../../lib/url';
import type { Project, ProjectStatus } from '../../types';
import {
  Button,
  EmptyState,
  ErrorState,
  SkeletonBlock,
  StatusPill,
  inputBaseClass,
  inputClass,
} from '../../components/ui/Primitives';
import { ProjectCard } from '../../components/projects/ProjectCard';

const STATUS_OPTIONS: Array<'All' | ProjectStatus> = ['All', 'Completed', 'In Progress', 'Planned'];
type SortOption = 'newest' | 'title' | 'status';
const STATUS_ORDER: Record<ProjectStatus, number> = { Completed: 0, 'In Progress': 1, Planned: 2 };

export function Projects() {
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'All' | ProjectStatus>('All');
  const [selectedTech, setSelectedTech] = useState('All');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [viewMode, setViewMode] = useState<'gallery' | 'index'>('gallery');

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) return;
      event.preventDefault();
      searchInputRef.current?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<Project[]>('/projects');
      setProjects(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load projects.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchProjects();
  }, [fetchProjects]);

  const availableTech = useMemo(() => {
    const set = new Set<string>();
    projects.forEach((project) => project.techStack.forEach((tech) => set.add(tech)));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [projects]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = projects.filter((project) => {
      if (status !== 'All' && project.status !== status) return false;
      if (selectedTech !== 'All' && !project.techStack.includes(selectedTech)) return false;
      if (!query) return true;
      return (
        project.title.toLowerCase().includes(query) ||
        project.description.toLowerCase().includes(query) ||
        project.techStack.some((t) => t.toLowerCase().includes(query))
      );
    });
    if (sortBy === 'title') {
      return [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    if (sortBy === 'status') {
      return [...list].sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || a.title.localeCompare(b.title));
    }
    return list;
  }, [projects, search, status, selectedTech, sortBy]);

  const hasFilters = Boolean(search.trim()) || status !== 'All' || selectedTech !== 'All' || sortBy !== 'newest';

  const resetFilters = () => {
    setSearch('');
    setStatus('All');
    setSelectedTech('All');
    setSortBy('newest');
  };

  return (
    <div className="mx-auto max-w-[1160px] px-5 py-10 sm:px-6 sm:py-14">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow">Archive</span>
          <h1 className="font-display mt-2 text-[clamp(2rem,4vw,3rem)] font-bold leading-none tracking-[-0.04em]">
            Selected work
          </h1>
          <p className="mt-2.5 max-w-xl text-[14px] text-[var(--muted)]">
            Browse engineering projects, filter by lifecycle status or technology, and dive into full case studies.
          </p>
        </div>
        <div className="font-mono text-[11.5px] text-[var(--subtle)] tabular-nums">
          {error ? 'Offline' : `Showing ${filtered.length} of ${projects.length}`}
        </div>
      </div>

      {/* Unified command filter bar */}
      <div className="mb-7 flex flex-wrap items-center gap-2.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-2.5">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--subtle)]" />
          <input
            ref={searchInputRef}
            id="projects-search"
            name="search"
            type="search"
            aria-label="Search projects"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search projects, summaries, or stack..."
            className={`${inputClass} pl-9 pr-9`}
          />
          <kbd
            aria-hidden="true"
            className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded-[4px] border border-[var(--border-strong)] bg-[var(--surface)] px-1.5 font-mono text-[10px] text-[var(--subtle)] sm:inline"
          >
            /
          </kbd>
        </div>

        <div
          role="group"
          aria-label="Filter by status"
          className="inline-flex flex-wrap gap-0.5 rounded-[8px] border border-[var(--border)] bg-[var(--surface-elevated)] p-0.5"
        >
          {STATUS_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={status === option}
              onClick={() => setStatus(option)}
              className={`relative h-7 cursor-pointer rounded-[6px] px-2.5 text-[11.5px] font-medium transition-colors ${
                status === option
                  ? 'text-[var(--text)]'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              {status === option ? (
                <motion.span
                  layoutId="projects-status-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                  className="absolute inset-0 rounded-[6px] bg-[var(--surface)] shadow-sm"
                  aria-hidden="true"
                />
              ) : null}
              <span className="relative z-10">{option}</span>
            </button>
          ))}
        </div>

        <select
          id="projects-tech"
          name="tech"
          aria-label="Filter by technology"
          value={selectedTech}
          onChange={(event) => setSelectedTech(event.target.value)}
          className={`${inputBaseClass} w-auto min-w-[130px] shrink-0`}
        >
          <option value="All">All technologies</option>
          {availableTech.map((tech) => (
            <option key={tech} value={tech}>
              {tech}
            </option>
          ))}
        </select>

        <select
          id="projects-sort"
          name="sort"
          aria-label="Sort projects"
          value={sortBy}
          onChange={(event) => setSortBy(event.target.value as SortOption)}
          className={`${inputBaseClass} w-auto min-w-[116px] shrink-0`}
        >
          <option value="newest">Newest</option>
          <option value="title">Title A–Z</option>
          <option value="status">Status</option>
        </select>

        {hasFilters ? (
          <Button variant="ghost" size="sm" onClick={resetFilters}>
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
        ) : null}

        <div
          role="group"
          aria-label="Switch layout view"
          className="inline-flex gap-0.5 rounded-[8px] border border-[var(--border)] bg-[var(--surface-elevated)] p-0.5"
        >
          <button
            type="button"
            onClick={() => setViewMode('gallery')}
            aria-pressed={viewMode === 'gallery'}
            className={`relative h-7 cursor-pointer rounded-[6px] px-2.5 text-[11.5px] font-medium transition-colors ${
              viewMode === 'gallery'
                ? 'text-[var(--text)]'
                : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            {viewMode === 'gallery' ? (
              <motion.span
                layoutId="projects-view-pill"
                transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                className="absolute inset-0 rounded-[6px] bg-[var(--surface)] shadow-sm"
                aria-hidden="true"
              />
            ) : null}
            <span className="relative z-10">Gallery</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('index')}
            aria-pressed={viewMode === 'index'}
            className={`relative h-7 cursor-pointer rounded-[6px] px-2.5 text-[11.5px] font-medium transition-colors ${
              viewMode === 'index'
                ? 'text-[var(--text)]'
                : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            {viewMode === 'index' ? (
              <motion.span
                layoutId="projects-view-pill"
                transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                className="absolute inset-0 rounded-[6px] bg-[var(--surface)] shadow-sm"
                aria-hidden="true"
              />
            ) : null}
            <span className="relative z-10">Index</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-6 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, idx) => (
            <SkeletonBlock key={idx} className="h-80" />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={fetchProjects} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No matching projects"
          description={
            hasFilters
              ? 'Try clearing or adjusting your active search and filters.'
              : 'No projects have been published yet.'
          }
          action={
            hasFilters ? (
              <Button size="sm" onClick={resetFilters}>
                Reset filters
              </Button>
            ) : undefined
          }
        />
      ) : viewMode === 'gallery' ? (
        <div className="anim-fade-in grid gap-6 md:grid-cols-2">
          {filtered.map((project, idx) => (
            <ProjectCard key={project.id} project={project} index={idx} />
          ))}
        </div>
      ) : (
        <div className="anim-fade-in overflow-hidden rounded-[14px] border border-[var(--border)] bg-[var(--surface)]">
          <div className="hidden grid-cols-[44px_minmax(0,1.4fr)_128px_minmax(0,0.7fr)_96px_20px] items-center gap-4 border-b border-[var(--border)] bg-[var(--surface-elevated)]/70 px-5 py-3 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--subtle)] md:grid">
            <span>No.</span>
            <span>Project</span>
            <span>Status</span>
            <span>Stack</span>
            <span className="text-right">Links</span>
            <span />
          </div>
          {filtered.map((project, idx) => {
            const liveUrl = getSafeHttpUrl(project.liveLink);
            const githubUrl = getSafeHttpUrl(project.githubLink);
            return (
              <div
                key={project.id}
                className="group grid grid-cols-[1fr_auto] items-center gap-3 border-b border-[var(--border)] px-5 py-4 transition-colors last:border-b-0 hover:bg-[var(--surface-elevated)]/65 md:grid-cols-[44px_minmax(0,1.4fr)_128px_minmax(0,0.7fr)_96px_20px] md:gap-4"
              >
                <span className="hidden font-mono text-[11px] text-[var(--accent)] md:inline">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <Link to={`/projects/${project.id}`} className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-display text-[15px] font-semibold text-[var(--text)] transition-colors group-hover:text-[var(--accent)]">
                      {project.title}
                    </span>
                    <span className="md:hidden">
                      <StatusPill status={project.status} />
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[12.5px] text-[var(--muted)]">
                    <span className="mr-1.5 font-mono text-[10px] text-[var(--subtle)]">{shortId(project.id)}</span>
                    {project.description}
                  </p>
                </Link>
                <span className="hidden md:inline-flex">
                  <StatusPill status={project.status} />
                </span>
                <span className="hidden truncate font-mono text-[10.5px] text-[var(--subtle)] md:block">
                  {project.techStack.slice(0, 3).join(' · ') || '—'}
                </span>
                <div className="hidden items-center justify-end gap-2.5 font-mono text-[10.5px] text-[var(--muted)] md:flex">
                  {githubUrl ? (
                    <a
                      href={githubUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-0.5 hover:text-[var(--accent)]"
                    >
                      Code
                      <ArrowUpRight className="h-3 w-3" />
                    </a>
                  ) : null}
                  {liveUrl ? (
                    <a
                      href={liveUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-0.5 hover:text-[var(--accent)]"
                    >
                      Live
                      <ArrowUpRight className="h-3 w-3" />
                    </a>
                  ) : null}
                  {!githubUrl && !liveUrl ? <span className="text-[var(--subtle)]">—</span> : null}
                </div>
                <Link
                  to={`/projects/${project.id}`}
                  aria-label={`Open ${project.title}`}
                  className="flex justify-end text-[var(--subtle)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent)]"
                >
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
