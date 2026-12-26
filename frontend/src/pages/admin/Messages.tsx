import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Archive,
  ArrowLeft,
  Check,
  Mail,
  RotateCcw,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useDebouncedValue } from '../../lib/hooks';
import { formatShortDate, getSafeMailto } from '../../lib/url';
import { useToast } from '../../contexts/ToastContext';
import type { ContactMessage } from '../../types';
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
import { CustomDatePicker } from '../../components/ui/CustomDatePicker';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';

type ReadFilter = 'all' | 'unread' | 'read';
type ReplyFilter = 'all' | 'replied' | 'pending';

function toLocalDateInput(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function Messages() {
  const { showToast } = useToast();
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 250);
  const [readFilter, setReadFilter] = useState<ReadFilter>('all');
  const [replyFilter, setReplyFilter] = useState<ReplyFilter>('all');
  const [showIgnored, setShowIgnored] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileShowReader, setMobileShowReader] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [smtpConfigured, setSmtpConfigured] = useState<boolean | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ContactMessage | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    apiRequest<{ configured: boolean }>('/messages/email-status', { auth: true })
      .then((res) => {
        if (active) setSmtpConfigured(Boolean(res.configured));
      })
      .catch(() => {
        if (active) setSmtpConfigured(null);
      });
    return () => {
      active = false;
    };
  }, []);

  const loadMessages = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = debouncedSearch.trim()
        ? `?search=${encodeURIComponent(debouncedSearch.trim())}`
        : '';
      const data = await apiRequest<ContactMessage[]>(`/messages${qs}`, { auth: true });
      setMessages(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load inbox.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch]);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  const unreadActiveCount = useMemo(
    () => messages.filter((msg) => !msg.isRead && !msg.isIgnored).length,
    [messages],
  );

  const filtered = useMemo(() => {
    return messages.filter((msg) => {
      if (showIgnored ? !msg.isIgnored : msg.isIgnored) return false;
      if (readFilter === 'unread' && msg.isRead) return false;
      if (readFilter === 'read' && !msg.isRead) return false;
      if (replyFilter === 'replied' && !msg.repliedAt) return false;
      if (replyFilter === 'pending' && Boolean(msg.repliedAt)) return false;

      if (startDate || endDate) {
        const localDay = toLocalDateInput(msg.createdAt);
        if (startDate && localDay < startDate) return false;
        if (endDate && localDay > endDate) return false;
      }
      return true;
    });
  }, [messages, showIgnored, readFilter, replyFilter, startDate, endDate]);

  useEffect(() => {
    if (filtered.length === 0) {
      setSelectedId(null);
      return;
    }
    if (!selectedId || !filtered.some((m) => m.id === selectedId)) {
      setSelectedId(filtered[0]!.id);
    }
  }, [filtered, selectedId]);

  const activeMessage = useMemo(
    () => filtered.find((m) => m.id === selectedId) ?? null,
    [filtered, selectedId],
  );

  const hasFilters =
    Boolean(search.trim()) ||
    readFilter !== 'all' ||
    replyFilter !== 'all' ||
    showIgnored ||
    Boolean(startDate) ||
    Boolean(endDate);

  const resetFilters = () => {
    setSearch('');
    setReadFilter('all');
    setReplyFilter('all');
    setShowIgnored(false);
    setStartDate('');
    setEndDate('');
  };

  const handleMarkRead = async (msg: ContactMessage) => {
    try {
      const updated = await apiRequest<ContactMessage>(`/messages/${msg.id}/read`, {
        method: 'PUT',
        auth: true,
      });
      setMessages((prev) => prev.map((item) => (item.id === msg.id ? updated : item)));
      window.dispatchEvent(new Event('portfolio:stats-updated'));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update message.', 'error');
    }
  };

  const handleToggleIgnore = async (msg: ContactMessage) => {
    try {
      const updated = await apiRequest<ContactMessage>(`/messages/${msg.id}/ignore`, {
        method: 'PUT',
        auth: true,
      });
      setMessages((prev) => prev.map((item) => (item.id === msg.id ? updated : item)));
      showToast(updated.isIgnored ? 'Moved to ignored.' : 'Restored to active inbox.', 'info');
      window.dispatchEvent(new Event('portfolio:stats-updated'));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to toggle ignore state.', 'error');
    }
  };

  const handleSendReply = async (event: FormEvent) => {
    event.preventDefault();
    if (!activeMessage || !replyText.trim()) return;
    setSendingReply(true);
    try {
      const updated = await apiRequest<ContactMessage>(`/messages/${activeMessage.id}/reply`, {
        method: 'POST',
        auth: true,
        body: { replyText: replyText.trim() },
      });
      setMessages((prev) => prev.map((item) => (item.id === activeMessage.id ? updated : item)));
      setReplyText('');
      showToast('Email reply sent.', 'success');
      window.dispatchEvent(new Event('portfolio:stats-updated'));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to send reply.', 'error');
    } finally {
      setSendingReply(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest<void>(`/messages/${deleteTarget.id}`, {
        method: 'DELETE',
        auth: true,
      });
      setMessages((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
      showToast('Message deleted.', 'success');
      window.dispatchEvent(new Event('portfolio:stats-updated'));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete message.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <span className="eyebrow">Inbox</span>
          <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-[var(--accent)] tabular-nums">
            {unreadActiveCount} unread
          </span>
        </div>
        <Button
          size="sm"
          variant={showIgnored ? 'primary' : 'secondary'}
          onClick={() => setShowIgnored((prev) => !prev)}
        >
          <Archive className="h-3.5 w-3.5" />
          {showIgnored ? 'Show Active Inbox' : 'Show Ignored'}
        </Button>
      </div>

      {/* Two-Tier Structured Filter Bar */}
      <div className="glass-toolbar space-y-2.5 p-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--subtle)]" />
            <input
              id="msg-search"
              name="search"
              type="search"
              aria-label="Search messages"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search sender, email, or message..."
              className={`${inputClass} pl-9`}
            />
          </div>
          {hasFilters ? (
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reset filters
            </Button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-2.5">
          <CustomSelect
            ariaLabel="Filter by read status"
            value={readFilter}
            onChange={(val) => setReadFilter(val as ReadFilter)}
            options={[
              { value: 'all', label: 'All read states' },
              { value: 'unread', label: 'Unread only' },
              { value: 'read', label: 'Read only' },
            ]}
            className="min-w-[144px]"
          />
          <CustomSelect
            ariaLabel="Filter by reply status"
            value={replyFilter}
            onChange={(val) => setReplyFilter(val as ReplyFilter)}
            options={[
              { value: 'all', label: 'All replies' },
              { value: 'replied', label: 'Replied' },
              { value: 'pending', label: 'Pending reply' },
            ]}
            className="min-w-[140px]"
          />
          <div className="flex items-center gap-1.5">
            <label htmlFor="msg-date-start" className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--subtle)]">
              From
            </label>
            <CustomDatePicker
              id="msg-date-start"
              ariaLabel="Filter from date"
              value={startDate}
              onChange={setStartDate}
              maxDate={endDate || undefined}
              placeholder="Start date"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <label htmlFor="msg-date-end" className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--subtle)]">
              To
            </label>
            <CustomDatePicker
              id="msg-date-end"
              ariaLabel="Filter to date"
              value={endDate}
              onChange={setEndDate}
              minDate={startDate || undefined}
              placeholder="End date"
              align="right"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
          <SkeletonBlock className="h-[460px]" />
          <SkeletonBlock className="h-[460px]" />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={loadMessages} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No messages match"
          description={
            showIgnored
              ? 'No ignored messages in this view.'
              : 'Inbox is clear or no messages match the current filters.'
          }
          action={
            hasFilters ? (
              <Button size="sm" onClick={resetFilters}>
                Reset filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        /* Split-pane mail client with dedicated mobile list ↔ reader view */
        <div className="panel grid overflow-hidden lg:min-h-[540px] lg:grid-cols-[340px_minmax(0,1fr)]">
          {/* Left message list — scrollable on mobile and desktop */}
          <div
            className={`list-scroll max-h-[460px] divide-y divide-[var(--border)] lg:block lg:max-h-[640px] lg:border-r ${
              mobileShowReader ? 'hidden' : 'block'
            }`}
          >
            {filtered.map((msg) => {
              const selected = msg.id === activeMessage?.id;
              return (
                <button
                  key={msg.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(msg.id);
                    setReplyText('');
                    setMobileShowReader(true);
                  }}
                  className={`block w-full cursor-pointer px-4 py-3.5 text-left transition-colors ${
                    selected
                      ? 'bg-[var(--accent-soft)]'
                      : 'hover:bg-[var(--surface-elevated)]/65'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      {!msg.isRead && !msg.isIgnored ? (
                        <span
                          className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent)]"
                          aria-label="Unread"
                        />
                      ) : null}
                      <span className="truncate font-display text-[13.5px] font-semibold text-[var(--text)]">
                        {msg.name}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-[var(--subtle)]">
                      {formatShortDate(msg.createdAt)}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-[10.5px] text-[var(--subtle)]">
                      {msg.email}
                    </span>
                    {msg.repliedAt ? (
                      <span className="shrink-0 rounded-full bg-[var(--done-soft)] px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-[var(--done)]">
                        Replied
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-[12px] text-[var(--muted)]">
                    {msg.message}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Right reader & SMTP reply composer */}
          <div className={`${mobileShowReader ? 'block' : 'hidden'} lg:block`}>
          <AnimatePresence mode="wait">
          {activeMessage ? (
            <motion.div
              key={activeMessage.id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="flex h-full flex-col justify-between"
            >
              <div className="list-scroll max-h-[460px] p-5 sm:p-6">
                <button
                  type="button"
                  onClick={() => setMobileShowReader(false)}
                  className="mb-4 inline-flex cursor-pointer items-center gap-1.5 text-[12px] font-medium text-[var(--muted)] hover:text-[var(--accent)] lg:hidden"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to inbox
                </button>
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="font-display text-[20px] font-semibold text-[var(--text)]">
                        {activeMessage.name}
                      </h2>
                      <StatusPill
                        status={
                          activeMessage.isIgnored
                            ? 'Ignored'
                            : activeMessage.repliedAt
                              ? 'Replied'
                              : activeMessage.isRead
                                ? 'Read'
                                : 'Unread'
                        }
                      />
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[11px] text-[var(--subtle)]">
                      {getSafeMailto(activeMessage.email) ? (
                        <a
                          href={getSafeMailto(activeMessage.email)!}
                          className="inline-flex items-center gap-1 hover:text-[var(--accent)]"
                        >
                          <Mail className="h-3 w-3" />
                          {activeMessage.email}
                        </a>
                      ) : (
                        <span>{activeMessage.email}</span>
                      )}
                      <span>· {formatShortDate(activeMessage.createdAt)}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {!activeMessage.isRead ? (
                      <Button size="sm" onClick={() => handleMarkRead(activeMessage)}>
                        <Check className="h-3.5 w-3.5" />
                        Mark read
                      </Button>
                    ) : null}
                    <Button size="sm" onClick={() => handleToggleIgnore(activeMessage)}>
                      <Archive className="h-3.5 w-3.5" />
                      {activeMessage.isIgnored ? 'Restore' : 'Ignore'}
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => setDeleteTarget(activeMessage)}
                      aria-label={`Delete message from ${activeMessage.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                <p className="mt-5 max-w-[65ch] whitespace-pre-line text-[14px] leading-[1.7] text-[var(--text)]">
                  {activeMessage.message}
                </p>

                {activeMessage.replyText ? (
                  <div className="mt-6 rounded-[10px] border border-[var(--border)] bg-[var(--surface-elevated)]/70 p-4">
                    <div className="font-mono text-[10.5px] text-[var(--done)]">
                      Previous reply {activeMessage.repliedAt ? `· ${formatShortDate(activeMessage.repliedAt)}` : ''}
                    </div>
                    <p className="mt-1.5 whitespace-pre-line text-[13px] leading-relaxed text-[var(--muted)]">
                      {activeMessage.replyText}
                    </p>
                  </div>
                ) : null}
              </div>

              {/* Inline reply composer */}
              <form
                onSubmit={handleSendReply}
                className="border-t border-[var(--border)] bg-[var(--surface-elevated)]/40 p-5"
              >
                <label htmlFor="inline-reply" className="eyebrow mb-2">
                  {activeMessage.repliedAt ? 'Send follow-up via SMTP' : 'Reply via SMTP'}
                </label>
                {smtpConfigured === false ? (
                  <div
                    role="status"
                    className="mb-2.5 rounded-[8px] border border-[var(--prog-border)] bg-[var(--prog-soft)] px-3 py-2 text-[12px] text-[var(--prog)]"
                  >
                    SMTP email is not configured on the server. Set <code className="font-mono">EMAIL_USER</code> and <code className="font-mono">EMAIL_PASS</code> to enable replies.
                  </div>
                ) : null}
                <textarea
                  id="inline-reply"
                  rows={4}
                  value={replyText}
                  onChange={(event) => setReplyText(event.target.value)}
                  placeholder={`Write a reply to ${activeMessage.name}...`}
                  className={textareaClass}
                />
                <div className="mt-3 flex justify-end">
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={sendingReply || !replyText.trim()}
                  >
                    <Send className="h-3.5 w-3.5" />
                    {sendingReply ? 'Sending...' : activeMessage.repliedAt ? 'Send follow-up' : 'Send reply'}
                  </Button>
                </div>
              </form>
            </motion.div>
          ) : null}
          </AnimatePresence>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete message?"
        description={`Permanently delete the inquiry from "${deleteTarget?.name ?? ''}"?`}
        loading={deleting}
      />
    </div>
  );
}
