import { useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, Globe, Mail, MapPin, Phone, Send } from 'lucide-react';
import { useProfile } from '../../contexts/ProfileContext';
import { useToast } from '../../contexts/ToastContext';
import { apiRequest } from '../../lib/api';
import { getSafeHttpUrl, getSafeMailto, getSafeTel } from '../../lib/url';
import { Button, CopyButton, inputClass, textareaClass } from '../../components/ui/Primitives';

interface FormErrors {
  name?: string;
  email?: string;
  message?: string;
}

const MAX_MESSAGE = 5000;

export function Contact() {
  const { profile } = useProfile();
  const { showToast } = useToast();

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
  const channels = [
    safeEmail ? { label: 'EMAIL', value: profile!.contactEmail, href: safeEmail, icon: Mail } : null,
    safePhone ? { label: 'PHONE', value: profile!.phone, href: safePhone, icon: Phone } : null,
    profile?.address ? { label: 'LOCATION', value: profile.address, href: null, icon: MapPin } : null,
    profile?.github && getSafeHttpUrl(profile.github)
      ? { label: 'GITHUB', value: 'GitHub Profile', href: getSafeHttpUrl(profile.github), icon: Globe }
      : null,
    profile?.linkedin && getSafeHttpUrl(profile.linkedin)
      ? { label: 'LINKEDIN', value: 'LinkedIn Profile', href: getSafeHttpUrl(profile.linkedin), icon: Globe }
      : null,
    profile?.telegram && getSafeHttpUrl(profile.telegram)
      ? { label: 'TELEGRAM', value: 'Telegram', href: getSafeHttpUrl(profile.telegram), icon: Send }
      : null,
    profile?.website && getSafeHttpUrl(profile.website)
      ? { label: 'WEBSITE', value: profile.website, href: getSafeHttpUrl(profile.website), icon: Globe }
      : null,
  ].filter(Boolean) as Array<{
    label: string;
    value: string;
    href: string | null;
    icon: typeof Mail;
  }>;

  return (
    <div className="mx-auto max-w-[1160px] px-5 py-10 sm:px-6 sm:py-16">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-14">
        <div className="flex flex-col justify-between gap-8">
          <div>
            <span className="eyebrow">Contact</span>
            <h1 className="font-display mt-2 text-[clamp(2rem,4vw,3rem)] font-bold leading-[1.06] tracking-[-0.04em]">
              Let&apos;s build something reliable.
            </h1>
            <p className="mt-4 max-w-md text-[14.5px] leading-[1.65] text-[var(--muted)]">
              Have a product idea, engineering role, or collaboration in mind? Send a message directly or reach out through any public channel below.
            </p>

            {profile?.contactEmail ? (
              <div className="mt-6">
                <CopyButton
                  text={profile.contactEmail}
                  onCopied={() => showToast('Email copied to clipboard.', 'success')}
                />
              </div>
            ) : null}

            {channels.length > 0 ? (
              <div className="mt-8 divide-y divide-[var(--border)] border-t border-[var(--border)]">
                {channels.map((channel) => {
                  const Icon = channel.icon;
                  return (
                    <div key={channel.label} className="flex items-center gap-3.5 py-3.5 text-[13px]">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[8px] border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]">
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="font-mono text-[10px] tracking-[0.06em] text-[var(--subtle)]">
                          {channel.label}
                        </div>
                        {channel.href ? (
                          <a
                            href={channel.href}
                            target={channel.href.startsWith('http') ? '_blank' : undefined}
                            rel={channel.href.startsWith('http') ? 'noreferrer noopener' : undefined}
                            className="block truncate font-medium transition-colors hover:text-[var(--accent)]"
                          >
                            {channel.value}
                          </a>
                        ) : (
                          <div className="truncate font-medium">{channel.value}</div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : null}
          </div>

          <p className="font-mono text-[11px] text-[var(--subtle)]">
            Typically responds within 24 hours.
          </p>
        </div>

        <div className="panel p-6 sm:p-8">
          {submitted ? (
            <div className="flex min-h-[340px] flex-col items-start justify-center gap-3.5">
              <span className="grid h-12 w-12 place-items-center rounded-[12px] bg-[var(--done-soft)] text-[var(--done)]">
                <CheckCircle2 className="h-6 w-6" />
              </span>
              <h2 className="font-display text-[22px] font-semibold">Inquiry sent</h2>
              <p className="max-w-md text-[14px] leading-relaxed text-[var(--muted)]">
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
              <h2 className="font-display mt-1.5 mb-6 text-[20px] font-semibold tracking-[-0.025em]">
                Send a message
              </h2>

              <div className="grid gap-4 sm:grid-cols-2">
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
