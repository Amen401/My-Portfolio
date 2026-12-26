import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useDebouncedValue } from '../../lib/hooks';
import { getHostnameLabel, getSafeHttpUrl } from '../../lib/url';
import { useToast } from '../../contexts/ToastContext';
import type { TechLogo } from '../../types';
import {
  Button,
  EmptyState,
  ErrorState,
  SkeletonBlock,
  inputClass,
} from '../../components/ui/Primitives';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';

export function ManageTechStack() {
  const { showToast } = useToast();
  const [items, setItems] = useState<TechLogo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 250);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TechLogo | null>(null);
  const [name, setName] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TechLogo | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [failedLogos, setFailedLogos] = useState<Record<string, boolean>>({});
  const [previewFailed, setPreviewFailed] = useState(false);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = debouncedSearch.trim()
        ? `?search=${encodeURIComponent(debouncedSearch.trim())}`
        : '';
      const data = await apiRequest<TechLogo[]>(`/tech-logos${qs}`);
      setItems(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load technologies.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setLogoUrl('');
    setModalOpen(true);
  };

  const openEdit = (item: TechLogo) => {
    setEditing(item);
    setName(item.name);
    setLogoUrl(item.logoUrl);
    setModalOpen(true);
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const safeUrl = getSafeHttpUrl(logoUrl);
    if (!trimmedName) {
      showToast('Technology name is required.', 'error');
      return;
    }
    if (!safeUrl) {
      showToast('Enter a valid http:// or https:// logo URL.', 'error');
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        const updated = await apiRequest<TechLogo>(`/tech-logos/${editing.id}`, {
          method: 'PUT',
          auth: true,
          body: { name: trimmedName, logoUrl: safeUrl },
        });
        setItems((prev) => prev.map((entry) => (entry.id === editing.id ? updated : entry)));
        showToast('Technology updated.', 'success');
      } else {
        const created = await apiRequest<TechLogo>('/tech-logos', {
          method: 'POST',
          auth: true,
          body: { name: trimmedName, logoUrl: safeUrl },
        });
        setItems((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
        showToast('Technology added.', 'success');
      }
      setModalOpen(false);
      window.dispatchEvent(new Event('portfolio:stats-updated'));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save technology.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest<void>(`/tech-logos/${deleteTarget.id}`, {
        method: 'DELETE',
        auth: true,
      });
      setItems((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
      showToast('Technology deleted.', 'success');
      window.dispatchEvent(new Event('portfolio:stats-updated'));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete technology.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const previewSrc = getSafeHttpUrl(logoUrl);

  useEffect(() => {
    setPreviewFailed(false);
  }, [previewSrc]);

  return (
    <div className="space-y-5">
      <div className="glass-toolbar flex flex-wrap items-center justify-between gap-2.5 p-2.5">
        <div className="relative min-w-[190px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--subtle)]" />
          <input
            id="admin-tech-search"
            name="search"
            type="search"
            aria-label="Search technologies"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search technologies..."
            className={`${inputClass} pl-9`}
          />
        </div>
        {!loading && !error ? (
          <span className="font-mono text-[11px] text-[var(--subtle)] tabular-nums">
            {items.length} {items.length === 1 ? 'technology' : 'technologies'}
          </span>
        ) : null}
        <Button variant="primary" onClick={openCreate}>
          <Plus className="h-3.5 w-3.5" />
          Add Technology
        </Button>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <SkeletonBlock key={idx} className="h-24" />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={loadItems} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No technologies found"
          description="Add technologies with valid logo URLs to showcase on your landing page."
          action={
            <Button variant="primary" size="sm" onClick={openCreate}>
              <Plus className="h-3.5 w-3.5" />
              Add Technology
            </Button>
          }
        />
      ) : (
        <div className="list-scroll max-h-[560px] pr-1.5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const safeSrc = getSafeHttpUrl(item.logoUrl);
            return (
              <article key={item.id} className="panel flex items-center justify-between gap-3 p-4">
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="tech-icon-plate grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-[10px]">
                    {safeSrc && !failedLogos[item.id] ? (
                      <img
                        src={safeSrc}
                        alt=""
                        onError={() => setFailedLogos((prev) => ({ ...prev, [item.id]: true }))}
                        className="h-6 w-6 object-contain"
                      />
                    ) : (
                      <span className="font-mono text-[11px] font-medium text-[var(--accent)]">
                        {item.name.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-[15px] font-semibold">
                      {item.name}
                    </h3>
                    <p
                      title={item.logoUrl}
                      className="truncate font-mono text-[10.5px] text-[var(--subtle)]"
                    >
                      {getHostnameLabel(item.logoUrl)}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 gap-1.5">
                  <Button size="sm" onClick={() => openEdit(item)} aria-label={`Edit ${item.name}`}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => setDeleteTarget(item)}
                    aria-label={`Delete ${item.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editing ? 'Edit Technology' : 'Add Technology'}
        description="Draft changes are only written to PostgreSQL when you click Save."
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="tech-name" className="text-[12px] font-medium text-[var(--muted)]">
              Name *
            </label>
            <input
              id="tech-name"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="PostgreSQL"
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="tech-url" className="text-[12px] font-medium text-[var(--muted)]">
              Logo URL (http/https) *
            </label>
            <input
              id="tech-url"
              type="url"
              required
              value={logoUrl}
              onChange={(event) => setLogoUrl(event.target.value)}
              placeholder="https://..."
              className={inputClass}
            />
          </div>
          {previewSrc && !previewFailed ? (
            <div className="flex items-center gap-3 rounded-[10px] border border-[var(--border)] bg-[var(--surface-elevated)] p-3">
              <span className="tech-icon-plate grid h-10 w-10 place-items-center rounded-[8px]">
                <img
                  src={previewSrc}
                  alt="Logo preview"
                  onError={() => setPreviewFailed(true)}
                  className="h-6 w-6 object-contain"
                />
              </span>
              <span className="font-mono text-[11px] text-[var(--subtle)]">Live icon preview</span>
            </div>
          ) : null}
          <div className="flex justify-end gap-2.5 border-t border-[var(--border)] pt-4">
            <Button onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete technology?"
        description={`Remove "${deleteTarget?.name ?? ''}" from your tech stack showcase?`}
        loading={deleting}
      />
    </div>
  );
}
