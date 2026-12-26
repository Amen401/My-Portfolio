import { Link } from 'react-router';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import type { Project } from '../../types';
import { getSafeHttpUrl, shortId } from '../../lib/url';
import { StatusPill } from '../ui/Primitives';
import { SpotlightPanel } from '../ui/MotionPrimitives';
import { ProjectThumb } from './ProjectThumb';

interface ProjectCardProps {
  project: Project;
  index?: number;
  spotlight?: boolean;
  compact?: boolean;
}

export function ProjectCard({
  project,
  index,
  spotlight = false,
  compact = false,
}: ProjectCardProps) {
  const liveUrl = getSafeHttpUrl(project.liveLink);
  const githubUrl = getSafeHttpUrl(project.githubLink);
  const indexLabel = typeof index === 'number' ? String(index + 1).padStart(2, '0') : undefined;

  if (compact) {
    return (
      <SpotlightPanel className="group panel panel-interactive h-full">
        <article className="relative z-10 flex h-full flex-col p-3.5">
          <Link to={`/projects/${project.id}`} className="block">
            <ProjectThumb
              imageUrl={project.imageUrl}
              title={project.title}
              indexLabel={indexLabel ? `NO. ${indexLabel}` : undefined}
              aspectClass="aspect-[16/9]"
            />
          </Link>

          <div className="mt-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {indexLabel ? (
                <span className="font-mono text-[10px] font-medium text-[var(--accent)]">
                  {indexLabel}
                </span>
              ) : null}
              <StatusPill status={project.status} />
            </div>
            <span className="font-mono text-[10px] text-[var(--subtle)]">{shortId(project.id)}</span>
          </div>

          <Link to={`/projects/${project.id}`} className="mt-2 block">
            <h3 className="line-clamp-1 font-display text-[15px] font-semibold tracking-[-0.02em] text-[var(--text)] transition-colors group-hover:text-[var(--accent)]">
              {project.title}
            </h3>
          </Link>

          <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-[var(--muted)]">
            {project.description}
          </p>

          {project.techStack.length > 0 ? (
            <div className="mt-2.5 flex flex-wrap gap-1">
              {project.techStack.slice(0, 3).map((tech) => (
                <span
                  key={tech}
                  className="rounded-[6px] border border-[var(--border)] bg-[var(--surface-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--muted)]"
                >
                  {tech}
                </span>
              ))}
            </div>
          ) : null}

          <div className="mt-auto pt-3">
            <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] pt-2.5">
              <Link to={`/projects/${project.id}`} className="editorial-link text-[12px]">
                Details
                <ArrowRight className="h-3 w-3" />
              </Link>
              <div className="flex items-center gap-2.5 font-mono text-[10.5px] text-[var(--muted)]">
                {githubUrl ? (
                  <a
                    href={githubUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-0.5 hover:text-[var(--accent)]"
                  >
                    Code
                    <ArrowUpRight className="h-2.5 w-2.5" />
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
                    <ArrowUpRight className="h-2.5 w-2.5" />
                  </a>
                ) : null}
              </div>
            </div>
          </div>
        </article>
      </SpotlightPanel>
    );
  }

  if (spotlight) {
    return (
      <SpotlightPanel className="group panel panel-interactive">
        <article className="relative z-10 grid overflow-hidden lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
          <Link to={`/projects/${project.id}`} className="block p-4 sm:p-5">
            <ProjectThumb
              imageUrl={project.imageUrl}
              title={project.title}
              indexLabel={indexLabel ? `NO. ${indexLabel}` : undefined}
              aspectClass="aspect-[16/10] h-full"
            />
          </Link>

          <div className="flex flex-col justify-between gap-6 border-t border-[var(--border)] p-6 lg:border-l lg:border-t-0 lg:p-8">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  {indexLabel ? (
                    <span className="font-mono text-[11px] font-medium text-[var(--accent)]">
                      {indexLabel}
                    </span>
                  ) : null}
                  <StatusPill status={project.status} />
                </div>
                <span className="font-mono text-[10.5px] text-[var(--subtle)]">
                  {shortId(project.id)}
                </span>
              </div>

              <Link to={`/projects/${project.id}`} className="mt-4 block">
                <h3 className="font-display text-[clamp(1.35rem,2.2vw,1.75rem)] font-semibold leading-tight tracking-[-0.03em] text-[var(--text)] transition-colors group-hover:text-[var(--accent)]">
                  {project.title}
                </h3>
              </Link>

              <p className="mt-3 text-[14px] leading-relaxed text-[var(--muted)]">
                {project.description}
              </p>

              {project.techStack.length > 0 ? (
                <div className="mt-5 flex flex-wrap gap-1.5">
                  {project.techStack.slice(0, 6).map((tech) => (
                    <span
                      key={tech}
                      className="rounded-[6px] border border-[var(--border)] bg-[var(--surface-elevated)] px-2 py-0.5 font-mono text-[10.5px] text-[var(--muted)]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-5">
              <Link to={`/projects/${project.id}`} className="editorial-link">
                Read case study
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <div className="flex items-center gap-3 font-mono text-[11px] text-[var(--muted)]">
                {githubUrl ? (
                  <a
                    href={githubUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-0.5 hover:text-[var(--accent)]"
                  >
                    Source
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
              </div>
            </div>
          </div>
        </article>
      </SpotlightPanel>
    );
  }

  return (
    <SpotlightPanel className="group panel panel-interactive h-full">
      <article className="relative z-10 flex h-full flex-col p-4 sm:p-5">
        <Link to={`/projects/${project.id}`} className="block">
          <ProjectThumb
            imageUrl={project.imageUrl}
            title={project.title}
            indexLabel={indexLabel ? `NO. ${indexLabel}` : undefined}
            aspectClass="aspect-[16/10]"
          />
        </Link>

        <div className="mt-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {indexLabel ? (
              <span className="font-mono text-[11px] font-medium text-[var(--accent)]">
                {indexLabel}
              </span>
            ) : null}
            <StatusPill status={project.status} />
          </div>
          <span className="font-mono text-[10.5px] text-[var(--subtle)]">{shortId(project.id)}</span>
        </div>

        <Link to={`/projects/${project.id}`} className="mt-3 block">
          <h3 className="font-display text-[19px] font-semibold leading-snug tracking-[-0.025em] text-[var(--text)] transition-colors group-hover:text-[var(--accent)]">
            {project.title}
          </h3>
        </Link>

        <p className="mt-1.5 line-clamp-2 text-[13.5px] leading-relaxed text-[var(--muted)]">
          {project.description}
        </p>

        {project.techStack.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {project.techStack.slice(0, 4).map((tech) => (
              <span
                key={tech}
                className="rounded-[6px] border border-[var(--border)] bg-[var(--surface-elevated)] px-2 py-0.5 font-mono text-[10.5px] text-[var(--muted)]"
              >
                {tech}
              </span>
            ))}
          </div>
        ) : null}

        <div className="mt-auto pt-5">
          <div className="flex items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
            <Link to={`/projects/${project.id}`} className="editorial-link">
              Case study
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <div className="flex items-center gap-3 font-mono text-[11px] text-[var(--muted)]">
              {githubUrl ? (
                <a
                  href={githubUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-0.5 hover:text-[var(--accent)]"
                >
                  Source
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
            </div>
          </div>
        </div>
      </article>
    </SpotlightPanel>
  );
}
