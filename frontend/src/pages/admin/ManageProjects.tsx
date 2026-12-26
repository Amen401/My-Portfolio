import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { ArrowUpRight, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Link } from 'react-router';
import { apiRequest } from '../../lib/api';
import { useDebouncedValue } from '../../lib/hooks';
import { getSafeAssetUrl, shortId } from '../../lib/url';
import { useToast } from '../../contexts/ToastContext';
import type { Project, ProjectInput, ProjectStatus } from '../../types';
import {
  Button,
  EmptyState,
  ErrorState,
  SkeletonBlock,
  StatusPill,
  inputClass,
  textareaClass,
} from '../../components/ui/Primitives';
import { CustomSelect } from '../../components/ui/CustomSelect';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';

interface FormState {
  title: string;
  description: string;
  status: ProjectStatus;
  imageUrl: string;
  problem: string;
  solution: string;
  featuresText: string;
  techStackText: string;
  liveLink: string;
  githubLink: string;
}

const EMPTY_FORM: FormState = {
  title: '',
  description: '',
  status: 'In Progress',
  imageUrl: '',
  problem: '',
  solution: '',
  featuresText: '',
  techStackText: '',
  liveLink: '',
  githubLink: '',
};

const STATUS_FILTERS: Array<'All' | ProjectStatus> = ['All', 'Completed', 'In Progress', 'Planned'];

export function ManageProjects() {
  const { showToast } = useToast();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 250);
  const [statusFilter, setStatusFilter] = useState<'All' | ProjectStatus>('All');
  const [sortBy, setSortBy] = useState<'newest' | 'title' | 'status'>('newest');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
      if (statusFilter !== 'All') params.set('status', statusFilter);
      const qs = params.toString();
      const data = await apiRequest<Project[]>(`/projects${qs ? `?${qs}` : ''}`);
      setProjects(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load projects.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter]);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (project: Project) => {
    setEditingId(project.id);
    setForm({
      title: project.title,
      description: project.description,
      status: project.status,
      imageUrl: project.imageUrl,
      problem: project.problem,
      solution: project.solution,
      featuresText: project.features.join('\n'),
      techStackText: project.techStack.join(', '),
      liveLink: project.liveLink,
      githubLink: project.githubLink,
    });
    setModalOpen(true);
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.title.trim() || !form.description.trim()) {
      showToast('Title and description are required.', 'error');
      return;
    }

    const payload: ProjectInput = {
      title: form.title.trim(),
      description: form.description.trim(),
      status: form.status,
      imageUrl: form.imageUrl.trim(),
      problem: form.problem.trim(),
      solution: form.solution.trim(),
      features: form.featuresText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      techStack: form.techStackText
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
      liveLink: form.liveLink.trim(),
      githubLink: form.githubLink.trim(),
    };

    setSaving(true);
    try {
      if (editingId) {
        const updated = await apiRequest<Project>(`/projects/${editingId}`, {
          method: 'PUT',
          auth: true,
          body: payload,
        });
        setProjects((prev) => prev.map((item) => (item.id === editingId ? updated : item)));
        showToast('Project updated.', 'success');
      } else {
        const created = await apiRequest<Project>('/projects', {
          method: 'POST',
          auth: true,
          body: payload,
        });
        setProjects((prev) => [created, ...prev]);
        showToast('Project created.', 'success');
      }
      setModalOpen(false);
      window.dispatchEvent(new Event('portfolio:stats-updated'));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save project.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest<void>(`/projects/${deleteTarget.id}`, {
        method: 'DELETE',
        auth: true,
      });
      setProjects((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
      showToast('Project deleted.', 'success');
      window.dispatchEvent(new Event('portfolio:stats-updated'));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete project.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const previewUrl = getSafeAssetUrl(form.imageUrl);

  const displayedProjects = useMemo(() => {
    const order: Record<ProjectStatus, number> = { Completed: 0, 'In Progress': 1, Planned: 2 };
    if (sortBy === 'title') return [...projects].sort((a, b) => a.title.localeCompare(b.title));
    if (sortBy === 'status') return [...projects].sort((a, b) => order[a.status] - order[b.status] || a.title.localeCompare(b.title));
    return projects;
  }, [projects, sortBy]);

  const counts = useMemo(
    () => ({
      total: projects.length,
      completed: projects.filter((p) => p.status === 'Completed').length,
      inProgress: projects.filter((p) => p.status === 'In Progress').length,
      planned: projects.filter((p) => p.status === 'Planned').length,
    }),
    [projects],
  );

  return (
    <div className="space-y-5">
      {!loading && !error ? (
        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[var(--subtle)] tabular-nums">
          <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-[var(--text)]">
            {counts.total} shown
          </span>
          <span className="rounded-full bg-[var(--done-soft)] px-2.5 py-0.5 text-[var(--done)]">
            {counts.completed} completed
          </span>
          <span className="rounded-full bg-[var(--prog-soft)] px-2.5 py-0.5 text-[var(--prog)]">
            {counts.inProgress} in progress
          </span>
          <span className="rounded-full bg-[var(--plan-soft)] px-2.5 py-0.5 text-[var(--plan)]">
            {counts.planned} planned
          </span>
        </div>
      ) : null}

      <div className="glass-toolbar flex flex-wrap items-center justify-between gap-2.5 p-2.5">
        <div className="relative min-w-[190px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--subtle)]" />
          <input
            id="admin-project-search"
            name="search"
            type="search"
            aria-label="Search projects"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search projects..."
            className={`${inputClass} pl-9`}
          />
        </div>
        <div className="inline-flex flex-wrap gap-0.5 rounded-[8px] border border-[var(--border)] bg-[var(--surface-elevated)] p-0.5">
          {STATUS_FILTERS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={statusFilter === option}
              onClick={() => setStatusFilter(option)}
              className={`h-7 cursor-pointer rounded-[6px] px-2.5 text-[11.5px] font-medium transition-colors ${
                statusFilter === option
                  ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              {option}
            </button>
          ))}
        </div>
        <CustomSelect
          ariaLabel="Sort projects"
          value={sortBy}
          onChange={(val) => setSortBy(val as 'newest' | 'title' | 'status')}
          options={[
            { value: 'newest', label: 'Newest' },
            { value: 'title', label: 'Title A–Z' },
            { value: 'status', label: 'Status' },
          ]}
          className="min-w-[116px]"
        />
        <Button variant="primary" onClick={openCreate}>
          <Plus className="h-3.5 w-3.5" />
          New Project
        </Button>
      </div>

      {loading ? (
        <div className="space-y-2.5">
          {Array.from({ length: 4 }).map((_, idx) => (
            <SkeletonBlock key={idx} className="h-16" />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={loadProjects} />
      ) : projects.length === 0 ? (
        <EmptyState
          title="No projects found"
          description="Create your first project or adjust the active search/status filter."
          action={
            <Button variant="primary" size="sm" onClick={openCreate}>
              <Plus className="h-3.5 w-3.5" />
              Add Project
            </Button>
          }
        />
      ) : (
        <div className="panel overflow-hidden">
          <div className="list-scroll max-h-[540px] overflow-x-auto">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead className="sticky top-0 z-10 bg-[var(--surface-elevated-solid)]/95 backdrop-blur-md">
              <tr className="border-b border-[var(--border)] font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--subtle)]">
                <th className="px-5 py-3 font-medium">Project</th>
                <th className="px-3 py-3 font-medium">Status</th>
                <th className="hidden px-3 py-3 font-medium md:table-cell">Stack</th>
                <th className="px-5 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {displayedProjects.map((project) => {
                const thumb = getSafeAssetUrl(project.imageUrl);
                return (
                  <tr key={project.id} className="transition-colors hover:bg-[var(--surface-elevated)]/45">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3.5">
                        <div className="hidden h-10 w-16 shrink-0 overflow-hidden rounded-[6px] border border-[var(--border)] bg-[var(--surface-elevated)] sm:block">
                          {thumb ? (
                            <img src={thumb} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <div className="blueprint-thumb h-full w-full" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate font-display text-[14px] font-semibold text-[var(--text)]">
                            {project.title}
                          </div>
                          <div className="mt-0.5 line-clamp-1 max-w-md text-[12px] text-[var(--muted)]">
                            {shortId(project.id)} · {project.description}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3.5">
                      <StatusPill status={project.status} />
                    </td>
                    <td className="hidden px-3 py-3.5 font-mono text-[11px] text-[var(--subtle)] md:table-cell">
                      {project.techStack.slice(0, 3).join(', ') || '—'}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-1.5">
                        <Link
                          to={`/projects/${project.id}`}
                          aria-label={`Preview ${project.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] transition-all duration-150 hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
                        >
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                        <Button size="sm" onClick={() => openEdit(project)} aria-label={`Edit ${project.title}`}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => setDeleteTarget(project)}
                          aria-label={`Delete ${project.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editingId ? 'Edit Project' : 'New Project'}
        description="Complete project details for the archive and case-study essay."
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-5">
          {/* 01 Basics */}
          <div className="space-y-3.5">
            <div className="border-b border-[var(--border)] pb-1.5 font-mono text-[10.5px] uppercase tracking-[0.08em] text-[var(--subtle)]">
              01 · Basics
            </div>
            <div className="grid gap-3.5 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,0.6fr)]">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="proj-title" className="text-[12px] font-medium text-[var(--muted)]">
                  Title *
                </label>
                <input
                  id="proj-title"
                  required
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="proj-status" className="text-[12px] font-medium text-[var(--muted)]">
                  Status
                </label>
                <CustomSelect
                  id="proj-status"
                  value={form.status}
                  onChange={(val) => setForm((f) => ({ ...f, status: val as ProjectStatus }))}
                  fullWidth
                  options={[
                    { value: 'Completed', label: 'Completed' },
                    { value: 'In Progress', label: 'In Progress' },
                    { value: 'Planned', label: 'Planned' },
                  ]}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="proj-desc" className="text-[12px] font-medium text-[var(--muted)]">
                Short Summary *
              </label>
              <textarea
                id="proj-desc"
                required
                rows={2}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                className={textareaClass}
              />
            </div>
          </div>

          {/* 02 Links & Assets */}
          <div className="space-y-3.5">
            <div className="border-b border-[var(--border)] pb-1.5 font-mono text-[10.5px] uppercase tracking-[0.08em] text-[var(--subtle)]">
              02 · Links &amp; Assets
            </div>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="proj-image" className="text-[12px] font-medium text-[var(--muted)]">
                  Preview Image URL or /media/ path
                </label>
                <input
                  id="proj-image"
                  type="text"
                  value={form.imageUrl}
                  onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
                  placeholder="/media/cover.jpg or https://..."
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="proj-tech" className="text-[12px] font-medium text-[var(--muted)]">
                  Tech Stack (comma-separated)
                </label>
                <input
                  id="proj-tech"
                  value={form.techStackText}
                  onChange={(e) => setForm((f) => ({ ...f, techStackText: e.target.value }))}
                  placeholder="React, Express, PostgreSQL"
                  className={inputClass}
                />
              </div>
            </div>

            {previewUrl ? (
              <div className="overflow-hidden rounded-[10px] border border-[var(--border)] bg-[var(--surface-elevated)]">
                <img src={previewUrl} alt="Preview" className="h-36 w-full object-cover" />
              </div>
            ) : null}

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="proj-live" className="text-[12px] font-medium text-[var(--muted)]">
                  Live Demo URL
                </label>
                <input
                  id="proj-live"
                  type="url"
                  value={form.liveLink}
                  onChange={(e) => setForm((f) => ({ ...f, liveLink: e.target.value }))}
                  placeholder="https://..."
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="proj-github" className="text-[12px] font-medium text-[var(--muted)]">
                  Source Code URL
                </label>
                <input
                  id="proj-github"
                  type="url"
                  value={form.githubLink}
                  onChange={(e) => setForm((f) => ({ ...f, githubLink: e.target.value }))}
                  placeholder="https://github.com/..."
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* 03 Case Study Narrative */}
          <div className="space-y-3.5">
            <div className="border-b border-[var(--border)] pb-1.5 font-mono text-[10.5px] uppercase tracking-[0.08em] text-[var(--subtle)]">
              03 · Case Study Narrative
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="proj-problem" className="text-[12px] font-medium text-[var(--muted)]">
                Problem Statement
              </label>
              <textarea
                id="proj-problem"
                rows={2}
                value={form.problem}
                onChange={(e) => setForm((f) => ({ ...f, problem: e.target.value }))}
                className={textareaClass}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="proj-solution" className="text-[12px] font-medium text-[var(--muted)]">
                Technical Solution
              </label>
              <textarea
                id="proj-solution"
                rows={2}
                value={form.solution}
                onChange={(e) => setForm((f) => ({ ...f, solution: e.target.value }))}
                className={textareaClass}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="proj-features" className="text-[12px] font-medium text-[var(--muted)]">
                Key Features (one per line)
              </label>
              <textarea
                id="proj-features"
                rows={3}
                value={form.featuresText}
                onChange={(e) => setForm((f) => ({ ...f, featuresText: e.target.value }))}
                className={textareaClass}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 border-t border-[var(--border)] pt-4">
            <Button onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Project'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete project?"
        description={`This will permanently remove "${deleteTarget?.title ?? ''}" from your portfolio.`}
        loading={deleting}
      />
    </div>
  );
}
