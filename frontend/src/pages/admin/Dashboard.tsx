import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useProfile } from '../../contexts/ProfileContext';
import { formatShortDate } from '../../lib/url';
import type { AdminStats, ContactMessage, Project } from '../../types';
import { ErrorState, SkeletonBlock, StatusPill } from '../../components/ui/Primitives';

export function Dashboard() {
  const { profile } = useProfile();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [allProjects, setAllProjects] = useState<Project[]>([]);
  const [allMessages, setAllMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, projectRes, messageRes] = await Promise.all([
        apiRequest<AdminStats>('/stats', { auth: true }),
        apiRequest<Project[]>('/projects'),
        apiRequest<ContactMessage[]>('/messages', { auth: true }),
      ]);
      setStats(statsRes);
      setAllProjects(projectRes);
      setAllMessages(messageRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <SkeletonBlock key={idx} className="h-28" />
          ))}
        </div>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
          <SkeletonBlock className="h-64" />
          <SkeletonBlock className="h-64" />
        </div>
      </div>
    );
  }

  if (error || !stats) {
    return <ErrorState message={error || 'Unable to load metrics.'} onRetry={loadDashboard} />;
  }

  const projects = allProjects;
  const messages = allMessages.filter((item) => !item.isIgnored);

  // Real DB-computed status distributions (zero fabricated data)
  const completedCount = allProjects.filter((p) => p.status === 'Completed').length;
  const inProgressCount = allProjects.filter((p) => p.status === 'In Progress').length;
  const plannedCount = allProjects.filter((p) => p.status === 'Planned').length;
  const projTotal = allProjects.length;

  const unreadMsgCount = allMessages.filter((m) => !m.isRead && !m.isIgnored).length;
  const repliedMsgCount = allMessages.filter((m) => !m.isIgnored && Boolean(m.repliedAt)).length;
  const readPendingMsgCount = allMessages.filter((m) => !m.isIgnored && m.isRead && !m.repliedAt).length;
  const ignoredMsgCount = allMessages.filter((m) => m.isIgnored).length;
  const msgTotal = allMessages.length;

  const pct = (count: number, total: number) => (total > 0 ? Math.round((count / total) * 100) : 0);

  const shippedPercent =
    stats.projects > 0 ? Math.round((stats.completedProjects / stats.projects) * 100) : 0;
  const initials = (profile?.fullName || 'PO')
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-5">
      {/* KPI strip */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="panel p-5">
          <div className="mb-3 flex items-center justify-between text-[12px] text-[var(--subtle)]">
            <span>Total Projects</span>
            <span className="rounded-full bg-[var(--plan-soft)] px-2 py-0.5 font-mono text-[10px] text-[var(--plan)]">
              archive
            </span>
          </div>
          <div className="font-display tabular-nums text-[30px] font-bold leading-none">
            {stats.projects}
          </div>
          <div className="mt-2 font-mono text-[11px] text-[var(--muted)]">Published records</div>
        </div>

        <div className="panel p-5">
          <div className="mb-3 flex items-center justify-between text-[12px] text-[var(--subtle)]">
            <span>Completed</span>
            <span className="rounded-full bg-[var(--done-soft)] px-2 py-0.5 font-mono text-[10px] text-[var(--done)] tabular-nums">
              {shippedPercent}%
            </span>
          </div>
          <div className="font-display tabular-nums text-[30px] font-bold leading-none">
            {stats.completedProjects}
          </div>
          <div className="mt-2 font-mono text-[11px] text-[var(--muted)]">Shipped to live</div>
        </div>

        <div className="panel p-5">
          <div className="mb-3 flex items-center justify-between text-[12px] text-[var(--subtle)]">
            <span>Unread Inbox</span>
            <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10px] text-[var(--accent)]">
              active
            </span>
          </div>
          <div className="font-display tabular-nums text-[30px] font-bold leading-none">
            {stats.unreadMessages}
          </div>
          <div className="mt-2 font-mono text-[11px] text-[var(--muted)]">
            {stats.totalMessages} total (excl. ignored)
          </div>
        </div>

        <div className="panel p-5">
          <div className="mb-3 flex items-center justify-between text-[12px] text-[var(--subtle)]">
            <span>Tech Stack</span>
            <span className="rounded-full bg-[var(--plan-soft)] px-2 py-0.5 font-mono text-[10px] text-[var(--plan)]">
              live
            </span>
          </div>
          <div className="font-display tabular-nums text-[30px] font-bold leading-none">
            {stats.techStack}
          </div>
          <div className="mt-2 font-mono text-[11px] text-[var(--muted)]">Configured logos</div>
        </div>
      </div>

      {/* Real Data Distribution Bars */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="panel p-5">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <div>
              <span className="eyebrow">Lifecycle</span>
              <h2 className="font-display mt-0.5 text-[15.5px] font-semibold">Project status breakdown</h2>
            </div>
            <span className="font-mono text-[11px] text-[var(--subtle)] tabular-nums">
              {projTotal} total
            </span>
          </div>
          {projTotal === 0 ? (
            <p className="py-4 text-[12.5px] text-[var(--muted)]">Add projects to view lifecycle breakdown.</p>
          ) : (
            <>
              <div
                role="img"
                aria-label={`Projects: ${completedCount} completed, ${inProgressCount} in progress, ${plannedCount} planned`}
                className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-elevated)]"
              >
                {completedCount > 0 ? (
                  <div
                    style={{ width: `${(completedCount / projTotal) * 100}%`, backgroundColor: 'var(--done)' }}
                    className="h-full transition-all duration-500"
                  />
                ) : null}
                {inProgressCount > 0 ? (
                  <div
                    style={{ width: `${(inProgressCount / projTotal) * 100}%`, backgroundColor: 'var(--prog)' }}
                    className="h-full transition-all duration-500"
                  />
                ) : null}
                {plannedCount > 0 ? (
                  <div
                    style={{ width: `${(plannedCount / projTotal) * 100}%`, backgroundColor: 'var(--plan)' }}
                    className="h-full transition-all duration-500"
                  />
                ) : null}
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3 text-[12px]">
                {[
                  { label: 'Completed', count: completedCount, color: 'var(--done)' },
                  { label: 'In Progress', count: inProgressCount, color: 'var(--prog)' },
                  { label: 'Planned', count: plannedCount, color: 'var(--plan)' },
                ].map((seg) => (
                  <div key={seg.label} className="rounded-[8px] border border-[var(--border)] bg-[var(--surface-elevated)]/60 px-3 py-2">
                    <div className="flex items-center gap-1.5 text-[11px] text-[var(--muted)]">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: seg.color }} />
                      {seg.label}
                    </div>
                    <div className="mt-1 font-display text-[17px] font-bold tabular-nums text-[var(--text)]">
                      {seg.count}{' '}
                      <span className="font-mono text-[10.5px] font-normal text-[var(--subtle)]">
                        {pct(seg.count, projTotal)}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>

        <section className="panel p-5">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <div>
              <span className="eyebrow">Triage</span>
              <h2 className="font-display mt-0.5 text-[15.5px] font-semibold">Inbox status breakdown</h2>
            </div>
            <span className="font-mono text-[11px] text-[var(--subtle)] tabular-nums">
              {msgTotal} total
            </span>
          </div>
          {msgTotal === 0 ? (
            <p className="py-4 text-[12.5px] text-[var(--muted)]">No messages received yet.</p>
          ) : (
            <>
              <div
                role="img"
                aria-label={`Inbox: ${unreadMsgCount} unread, ${repliedMsgCount} replied, ${readPendingMsgCount} read pending, ${ignoredMsgCount} ignored`}
                className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-elevated)]"
              >
                {unreadMsgCount > 0 ? (
                  <div
                    style={{ width: `${(unreadMsgCount / msgTotal) * 100}%`, backgroundColor: 'var(--accent)' }}
                    className="h-full transition-all duration-500"
                  />
                ) : null}
                {repliedMsgCount > 0 ? (
                  <div
                    style={{ width: `${(repliedMsgCount / msgTotal) * 100}%`, backgroundColor: 'var(--done)' }}
                    className="h-full transition-all duration-500"
                  />
                ) : null}
                {readPendingMsgCount > 0 ? (
                  <div
                    style={{ width: `${(readPendingMsgCount / msgTotal) * 100}%`, backgroundColor: 'var(--prog)' }}
                    className="h-full transition-all duration-500"
                  />
                ) : null}
                {ignoredMsgCount > 0 ? (
                  <div
                    style={{ width: `${(ignoredMsgCount / msgTotal) * 100}%`, backgroundColor: 'var(--plan)' }}
                    className="h-full transition-all duration-500"
                  />
                ) : null}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2.5 text-[12px] sm:grid-cols-4">
                {[
                  { label: 'Unread', count: unreadMsgCount, color: 'var(--accent)' },
                  { label: 'Replied', count: repliedMsgCount, color: 'var(--done)' },
                  { label: 'Awaiting', count: readPendingMsgCount, color: 'var(--prog)' },
                  { label: 'Ignored', count: ignoredMsgCount, color: 'var(--plan)' },
                ].map((seg) => (
                  <div key={seg.label} className="rounded-[8px] border border-[var(--border)] bg-[var(--surface-elevated)]/60 px-2.5 py-2">
                    <div className="flex items-center gap-1.5 text-[11px] text-[var(--muted)]">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: seg.color }} />
                      {seg.label}
                    </div>
                    <div className="mt-1 font-display text-[17px] font-bold tabular-nums text-[var(--text)]">
                      {seg.count}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      </div>

      {/* Main split */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
        <section className="panel p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-[16px] font-semibold">Recent projects</h2>
            <Link to="/admin/manage-projects" className="editorial-link text-[12px]">
              Manage
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {projects.length === 0 ? (
            <p className="py-10 text-center text-[13px] text-[var(--muted)]">No projects yet.</p>
          ) : (
            <div className="list-scroll max-h-[300px] divide-y divide-[var(--border)] pr-1">
              {projects.map((project) => (
                <div
                  key={project.id}
                  className="flex items-center justify-between gap-3 py-3 text-[13px]"
                >
                  <span className="truncate font-medium text-[var(--text)]">{project.title}</span>
                  <div className="flex shrink-0 items-center gap-3">
                    <StatusPill status={project.status} />
                    <Link
                      to={`/projects/${project.id}`}
                      title="Preview case study"
                      aria-label={`Preview ${project.title}`}
                      className="text-[var(--muted)] transition-colors hover:text-[var(--accent)]"
                    >
                      <ArrowUpRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="panel p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-[16px] font-semibold">Recent inquiries</h2>
            <Link to="/admin/messages" className="editorial-link text-[12px]">
              Open inbox
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {messages.length === 0 ? (
            <p className="py-10 text-center text-[13px] text-[var(--muted)]">No active inquiries.</p>
          ) : (
            <div className="list-scroll max-h-[300px] divide-y divide-[var(--border)] pr-1">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className="flex items-center justify-between gap-3 py-3 text-[13px]"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium text-[var(--text)]">{msg.name}</div>
                    <div className="font-mono text-[10.5px] text-[var(--subtle)]">
                      {formatShortDate(msg.createdAt)}
                    </div>
                  </div>
                  <StatusPill
                    status={msg.repliedAt ? 'Replied' : msg.isRead ? 'Read' : 'Unread'}
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Owner Quick Card */}
      <section className="panel flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-center gap-3.5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] bg-[var(--accent-soft)] font-mono text-[12px] font-semibold text-[var(--accent)]">
            {initials}
          </span>
          <div>
            <div className="font-display text-[15px] font-semibold">
              {profile?.fullName || 'Portfolio Owner'}
              {profile?.contactEmail ? ` · ${profile.contactEmail}` : ''}
            </div>
            <div className="text-[12.5px] text-[var(--subtle)]">
              Keep your public identity, CV link, social profiles, and credentials up to date.
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/admin/profile"
            className="inline-flex h-8 items-center rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[12px] font-medium shadow-[var(--panel-highlight)] transition-all duration-150 hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)]"
          >
            Edit Profile
          </Link>
          <Link
            to="/admin/tech-stack"
            className="inline-flex h-8 items-center rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[12px] font-medium shadow-[var(--panel-highlight)] transition-all duration-150 hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)]"
          >
            Manage Tech Stack
          </Link>
        </div>
      </section>
    </div>
  );
}
