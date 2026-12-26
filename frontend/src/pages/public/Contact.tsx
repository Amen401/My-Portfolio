import { useState, type FormEvent, type ReactNode } from 'react';
import { ArrowRight, ArrowUpRight, CheckCircle2, MapPin, Phone } from 'lucide-react';
import { useProfile } from '../../contexts/ProfileContext';
import { useToast } from '../../contexts/ToastContext';
import { apiRequest } from '../../lib/api';
import { useDocumentTitle } from '../../lib/hooks';
import { getSafeHttpUrl, getSafeMailto, getSafeTel } from '../../lib/url';
import { Button, CopyButton, inputClass, textareaClass } from '../../components/ui/Primitives';
import { EmailIcon, GitHubIcon, LinkedInIcon, TelegramIcon, WebsiteIcon } from '../../components/ui/SocialIcons';

interface FormErrors {
  name?: string;
  email?: string;
  message?: string;
}

const MAX_MESSAGE = 5000;

export function Contact() {
  const { profile } = useProfile();
  const { showToast } = useToast();
  useDocumentTitle(`Contact · ${profile?.fullName || 'Portfolio'}`);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [emailSent, setEmailSent] = useState<boolean | null>(null);

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (!name.trim()) next.name = 'Name is required.';
    else if (name.trim().length > 120) next.name = 'Name must be 120 characters or fewer.';

    if (!email.trim()) next.email = 'Email is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || email.trim().length > 254) {
      next.email = 'Enter a valid email address.';
    }

    if (!message.trim()) next.message = 'Message is required.';
    else if (message.trim().length > MAX_MESSAGE) {
      next.message = `Message must be ${MAX_MESSAGE} characters or fewer.`;
    }
    return next;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const response = await apiRequest<{ emailSent?: boolean }>('/messages', {
        method: 'POST',
        body: { name: name.trim(), email: email.trim(), message: message.trim() },
      });
      setEmailSent(Boolean(response.emailSent));
      setSubmitted(true);
      setName('');
      setEmail('');
      setMessage('');
      showToast('Message received. Thank you for reaching out.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to send message.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const safeEmail = getSafeMailto(profile?.contactEmail);
  const safePhone = getSafeTel(profile?.phone);
  const channels: Array<{
    label: string;
    value: string;
    href: string | null;
    icon: ReactNode;
  }> = [];

  if (safeEmail && profile?.contactEmail) {
    channels.push({ label: 'Email', value: profile.contactEmail, href: safeEmail, icon: <EmailIcon className="h-3.5 w-3.5" /> });
  }
  if (safePhone && profile?.phone) {
    channels.push({ label: 'Phone', value: profile.phone, href: safePhone, icon: <Phone className="h-3.5 w-3.5" /> });
  }
  if (profile?.address) {
    channels.push({ label: 'Location', value: profile.address, href: null, icon: <MapPin className="h-3.5 w-3.5" /> });
  }
  if (getSafeHttpUrl(profile?.github)) {
    channels.push({ label: 'GitHub', value: 'View repositories', href: getSafeHttpUrl(profile?.github), icon: <GitHubIcon className="h-3.5 w-3.5" /> });
  }
  if (getSafeHttpUrl(profile?.linkedin)) {
    channels.push({ label: 'LinkedIn', value: 'Connect on LinkedIn', href: getSafeHttpUrl(profile?.linkedin), icon: <LinkedInIcon className="h-3.5 w-3.5" /> });
  }
  if (getSafeHttpUrl(profile?.telegram)) {
    channels.push({ label: 'Telegram', value: 'Message directly', href: getSafeHttpUrl(profile?.telegram), icon: <TelegramIcon className="h-3.5 w-3.5" /> });
  }
  if (getSafeHttpUrl(profile?.website)) {
    channels.push({ label: 'Website', value: 'Personal site', href: getSafeHttpUrl(profile?.website), icon: <WebsiteIcon className="h-3.5 w-3.5" /> });
  }

  return (
    <div className="mx-auto max-w-[1160px] px-5 py-10 sm:px-6 sm:py-12">
      <div className="panel overflow-hidden lg:grid lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
        {/* Left tonal panel with compact 2-column channel grid */}
        <div className="flex flex-col justify-between gap-7 border-b border-[var(--border)] bg-[var(--surface-elevated)]/55 p-6 sm:p-8 lg:border-b-0 lg:border-r">
          <div>
            <span className="eyebrow">Contact</span>
            <h1 className="font-display mt-2 text-[clamp(1.75rem,3vw,2.35rem)] font-bold leading-[1.08] tracking-[-0.035em]">
              Let&apos;s build something reliable.
            </h1>
            <p className="mt-3 max-w-md text-[13.5px] leading-relaxed text-[var(--muted)]">
              Have a product idea, engineering role, or technical collaboration in mind? Send a message or reach out directly.
            </p>

            {profile?.contactEmail ? (
              <div className="mt-5">
                <CopyButton
                  text={profile.contactEmail}
                  onCopied={() => showToast('Email copied to clipboard.', 'success')}
                />
              </div>
            ) : null}

            {channels.length > 0 ? (
              <div className="list-scroll mt-6 grid max-h-[360px] gap-2.5 pr-1 sm:grid-cols-2">
                {channels.map((channel) => {
                  const content = (
                    <>
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[7px] border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] transition-colors group-hover:text-[var(--accent)]">
                        {channel.icon}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="font-mono text-[9.5px] uppercase tracking-[0.06em] text-[var(--subtle)]">
                          {channel.label}
                        </div>
                        <div className="truncate text-[12px] font-medium text-[var(--text)]">
                          {channel.value}
                        </div>
                      </div>
                      {channel.href?.startsWith('http') ? (
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--subtle)] transition-colors group-hover:text-[var(--accent)]" />
                      ) : null}
                    </>
                  );

                  return channel.href ? (
                    <a
                      key={channel.label}
                      href={channel.href}
                      target={channel.href.startsWith('http') ? '_blank' : undefined}
                      rel={channel.href.startsWith('http') ? 'noreferrer noopener' : undefined}
                      className="group flex items-center gap-2.5 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-2.5 transition-all duration-150 hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)]"
                    >
                      {content}
                    </a>
                  ) : (
                    <div
                      key={channel.label}
                      className="flex items-center gap-2.5 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-2.5"
                    >
                      {content}
                    </div>
                  );
                })}
              </div>
            ) : null}
          </div>

          <div className="flex items-center gap-2 font-mono text-[11px] text-[var(--subtle)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--done)]" aria-hidden="true" />
            <span>Typically replies within 24 hours.</span>
          </div>
        </div>

        {/* Right inquiry form */}
        <div className="p-6 sm:p-8">
          {submitted ? (
            <div className="flex h-full min-h-[320px] flex-col items-start justify-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-[10px] bg-[var(--done-soft)] text-[var(--done)]">
                <CheckCircle2 className="h-5 w-5" />
              </span>
              <h2 className="font-display text-[20px] font-semibold">Inquiry sent</h2>
              <p className="max-w-md text-[13.5px] leading-relaxed text-[var(--muted)]">
                Your message has been saved securely.
                {emailSent === false
                  ? ' Email notification is currently offline, so it is safely queued in the inbox.'
                  : ' Thank you for reaching out — I will reply soon.'}
              </p>
              <Button size="md" onClick={() => setSubmitted(false)} className="mt-2">
                Send another message
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <span className="eyebrow">Direct Inquiry</span>
              <h2 className="font-display mt-1 mb-5 text-[18px] font-semibold tracking-[-0.025em]">
                Send a message
              </h2>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="contact-name" className="text-[12px] font-medium text-[var(--muted)]">
                    Name
                  </label>
                  <input
                    id="contact-name"
                    name="name"
                    autoComplete="name"
                    maxLength={120}
                    value={name}
                    onChange={(event) => {
                      setName(event.target.value);
                      if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                    }}
                    placeholder="Your name"
                    aria-invalid={Boolean(errors.name)}
                    className={inputClass}
                  />
                  {errors.name ? (
                    <span className="text-[11.5px] text-[var(--danger)]">{errors.name}</span>
                  ) : null}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="contact-email" className="text-[12px] font-medium text-[var(--muted)]">
                    Email
                  </label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    maxLength={254}
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                    }}
                    placeholder="you@example.com"
                    aria-invalid={Boolean(errors.email)}
                    className={inputClass}
                  />
                  {errors.email ? (
                    <span className="text-[11.5px] text-[var(--danger)]">{errors.email}</span>
                  ) : null}
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="contact-message" className="text-[12px] font-medium text-[var(--muted)]">
                    Message
                  </label>
                  <span className="font-mono text-[10.5px] text-[var(--subtle)] tabular-nums">
                    {message.length} / {MAX_MESSAGE}
                  </span>
                </div>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={6}
                  maxLength={MAX_MESSAGE}
                  value={message}
                  onChange={(event) => {
                    setMessage(event.target.value);
                    if (errors.message) setErrors((prev) => ({ ...prev, message: undefined }));
                  }}
                  placeholder="Share project scope, timeline, or role details..."
                  aria-invalid={Boolean(errors.message)}
                  className={textareaClass}
                />
                {errors.message ? (
                  <span className="text-[11.5px] text-[var(--danger)]">{errors.message}</span>
                ) : null}
              </div>

              <Button type="submit" variant="primary" size="lg" disabled={submitting} className="mt-5 w-full">
                {submitting ? 'Sending...' : 'Send inquiry'}
                {!submitting ? <ArrowRight className="h-4 w-4" /> : null}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
