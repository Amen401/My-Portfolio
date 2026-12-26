import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  Eye,
  EyeOff,
  Globe,
  MapPin,
  Shield,
  ShieldCheck,
  TextQuote,
  User,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { getSafeAssetUrl, getSafeHttpUrl, getSafeMailto } from '../../lib/url';
import { useProfile } from '../../contexts/ProfileContext';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import type { AdminProfile } from '../../types';
import {
  Button,
  ErrorState,
  SkeletonBlock,
  inputClass,
  textareaClass,
} from '../../components/ui/Primitives';
import { EmailIcon, GitHubIcon, LinkedInIcon, TelegramIcon, WebsiteIcon } from '../../components/ui/SocialIcons';

type SettingsTab = 'identity' | 'narratives' | 'connections' | 'security';

const TABS: Array<{ id: SettingsTab; label: string; icon: typeof User }> = [
  { id: 'identity', label: 'Identity', icon: User },
  { id: 'narratives', label: 'Bio & Summary', icon: TextQuote },
  { id: 'connections', label: 'Contact & Socials', icon: Globe },
  { id: 'security', label: 'Security', icon: Shield },
];

export function ProfileSettings() {
  const { refreshProfile } = useProfile();
  const { updateUserName } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<SettingsTab>('identity');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState<AdminProfile | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  // 1. Identity
  const [fullName, setFullName] = useState('');
  const [profession, setProfession] = useState('');
  const [yearsOfExperience, setYearsOfExperience] = useState('');
  const [address, setAddress] = useState('');
  const [profilePic, setProfilePic] = useState('');
  const [cvUrl, setCvUrl] = useState('');
  const [savingIdentity, setSavingIdentity] = useState(false);

  // 2. Narratives
  const [description, setDescription] = useState('');
  const [bio, setBio] = useState('');
  const [savingNarratives, setSavingNarratives] = useState(false);

  // 3. Connections
  const [contactEmail, setContactEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [github, setGithub] = useState('');
  const [linkedin, setLinkedin] = useState('');
  const [telegram, setTelegram] = useState('');
  const [website, setWebsite] = useState('');
  const [savingConnections, setSavingConnections] = useState(false);

  // 4. Credentials (password fields ALWAYS initialize empty)
  const [username, setUsername] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingCredentials, setSavingCredentials] = useState(false);

  const hydrate = (data: AdminProfile) => {
    setFullName(data.fullName);
    setProfession(data.profession);
    setYearsOfExperience(data.yearsOfExperience);
    setAddress(data.address);
    setProfilePic(data.profilePic);
    setCvUrl(data.cvUrl);
    setDescription(data.description);
    setBio(data.bio);
    setContactEmail(data.contactEmail);
    setPhone(data.phone);
    setGithub(data.github);
    setLinkedin(data.linkedin);
    setTelegram(data.telegram);
    setWebsite(data.website);
    setUsername(data.username);
    setSavedSnapshot(data);
  };

  const loadAdminProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<AdminProfile>('/profile/admin', { auth: true });
      hydrate(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load profile settings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAdminProfile();
  }, [loadAdminProfile]);

  const handleIdentity = async (event: FormEvent) => {
    event.preventDefault();
    setSavingIdentity(true);
    try {
      const updated = await apiRequest<AdminProfile>('/profile/identity', {
        method: 'PUT',
        auth: true,
        body: { fullName, profession, yearsOfExperience, address, profilePic, cvUrl },
      });
      hydrate(updated);
      updateUserName(updated.fullName, updated.username);
      await refreshProfile();
      showToast('Identity updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update identity.', 'error');
    } finally {
      setSavingIdentity(false);
    }
  };

  const handleNarratives = async (event: FormEvent) => {
    event.preventDefault();
    setSavingNarratives(true);
    try {
      const updated = await apiRequest<AdminProfile>('/profile/narratives', {
        method: 'PUT',
        auth: true,
        body: { description, bio },
      });
      hydrate(updated);
      await refreshProfile();
      showToast('Bio & summary updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update bio.', 'error');
    } finally {
      setSavingNarratives(false);
    }
  };

  const handleConnections = async (event: FormEvent) => {
    event.preventDefault();
    setSavingConnections(true);
    try {
      const updated = await apiRequest<AdminProfile>('/profile/connections', {
        method: 'PUT',
        auth: true,
        body: { contactEmail, phone, github, linkedin, telegram, website },
      });
      hydrate(updated);
      await refreshProfile();
      showToast('Contact & social links updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update connections.', 'error');
    } finally {
      setSavingConnections(false);
    }
  };

  const handleCredentials = async (event: FormEvent) => {
    event.preventDefault();
    if (!currentPassword) {
      showToast('Enter your current password to confirm changes.', 'error');
      return;
    }
    if (newPassword && newPassword.length < 8) {
      showToast('New password must be at least 8 characters.', 'error');
      return;
    }
    if (newPassword && newPassword !== confirmPassword) {
      showToast('New password and confirmation do not match.', 'error');
      return;
    }

    setSavingCredentials(true);
    try {
      const updated = await apiRequest<AdminProfile>('/profile/credentials', {
        method: 'PUT',
        auth: true,
        body: {
          username: username.trim(),
          currentPassword,
          newPassword: newPassword || undefined,
          confirmPassword: confirmPassword || undefined,
        },
      });
      hydrate(updated);
      updateUserName(updated.fullName, updated.username);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Admin credentials updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update credentials.', 'error');
    } finally {
      setSavingCredentials(false);
    }
  };

  const previewAvatar = getSafeAssetUrl(profilePic);
  const previewCv = getSafeAssetUrl(cvUrl);

  useEffect(() => {
    setAvatarFailed(false);
  }, [previewAvatar]);

  if (loading) {
    return (
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <SkeletonBlock className="h-11 w-full" />
          <SkeletonBlock className="h-96 w-full" />
        </div>
        <SkeletonBlock className="h-[420px] w-full" />
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={loadAdminProfile} />;
  }

  const isDirty = Boolean(
    savedSnapshot &&
      (fullName !== savedSnapshot.fullName ||
        profession !== savedSnapshot.profession ||
        yearsOfExperience !== savedSnapshot.yearsOfExperience ||
        address !== savedSnapshot.address ||
        profilePic !== savedSnapshot.profilePic ||
        cvUrl !== savedSnapshot.cvUrl ||
        description !== savedSnapshot.description ||
        bio !== savedSnapshot.bio ||
        contactEmail !== savedSnapshot.contactEmail ||
        phone !== savedSnapshot.phone ||
        github !== savedSnapshot.github ||
        linkedin !== savedSnapshot.linkedin ||
        telegram !== savedSnapshot.telegram ||
        website !== savedSnapshot.website ||
        username !== savedSnapshot.username ||
        Boolean(newPassword) ||
        Boolean(confirmPassword)),
  );
  const previewSocials = [
    getSafeHttpUrl(github) ? { label: 'GitHub', href: getSafeHttpUrl(github)!, icon: <GitHubIcon className="h-3.5 w-3.5" /> } : null,
    getSafeHttpUrl(linkedin) ? { label: 'LinkedIn', href: getSafeHttpUrl(linkedin)!, icon: <LinkedInIcon className="h-3.5 w-3.5" /> } : null,
    getSafeHttpUrl(telegram) ? { label: 'Telegram', href: getSafeHttpUrl(telegram)!, icon: <TelegramIcon className="h-3.5 w-3.5" /> } : null,
    getSafeHttpUrl(website) ? { label: 'Website', href: getSafeHttpUrl(website)!, icon: <WebsiteIcon className="h-3.5 w-3.5" /> } : null,
    getSafeMailto(contactEmail) ? { label: 'Email', href: getSafeMailto(contactEmail)!, icon: <EmailIcon className="h-3.5 w-3.5" /> } : null,
  ].filter((item): item is { label: string; href: string; icon: React.ReactElement } => Boolean(item));

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
      {/* Full-width tabbed settings forms */}
      <div className="min-w-0 space-y-5">
        <div
          role="tablist"
          aria-label="Profile settings sections"
          className="glass-toolbar flex flex-wrap gap-1 p-1.5"
        >
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`relative inline-flex h-8 cursor-pointer items-center gap-2 rounded-[7px] px-3.5 text-[12.5px] font-medium transition-colors ${
                tab === id
                  ? 'text-[var(--accent)]'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              {tab === id ? (
                <motion.span
                  layoutId="settings-tab-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                  className="absolute inset-0 rounded-[7px] bg-[var(--accent-soft)]"
                  aria-hidden="true"
                />
              ) : null}
              <Icon className="relative z-10 h-3.5 w-3.5" />
              <span className="relative z-10">{label}</span>
            </button>
          ))}
        </div>

        {tab === 'identity' ? (
          <form onSubmit={handleIdentity} className="panel anim-fade-in space-y-5 p-6">
            <div>
              <span className="eyebrow">01 · Identity</span>
              <h2 className="font-display mt-1 text-[18px] font-semibold">Core Identity</h2>
              <p className="text-[12.5px] text-[var(--muted)]">
                Displayed across the hero section, header, footer, and public resume actions.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="prof-name" className="text-[12px] font-medium text-[var(--muted)]">Full Name *</label>
                <input id="prof-name" required value={fullName} onChange={(e) => setFullName(e.target.value)} className={inputClass} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="prof-role" className="text-[12px] font-medium text-[var(--muted)]">Profession *</label>
                <input id="prof-role" required value={profession} onChange={(e) => setProfession(e.target.value)} className={inputClass} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="prof-yoe" className="text-[12px] font-medium text-[var(--muted)]">Years of Experience</label>
                <input id="prof-yoe" value={yearsOfExperience} onChange={(e) => setYearsOfExperience(e.target.value)} placeholder="3+" className={inputClass} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="prof-addr" className="text-[12px] font-medium text-[var(--muted)]">Location</label>
                <input id="prof-addr" value={address} onChange={(e) => setAddress(e.target.value)} className={inputClass} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="prof-pic" className="text-[12px] font-medium text-[var(--muted)]">Profile Photo URL</label>
                <input id="prof-pic" type="text" value={profilePic} onChange={(e) => setProfilePic(e.target.value)} placeholder="/media/portrait.jpg or https://..." className={inputClass} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="prof-cv" className="text-[12px] font-medium text-[var(--muted)]">Resume / CV URL or /path</label>
                <input id="prof-cv" type="text" value={cvUrl} onChange={(e) => setCvUrl(e.target.value)} placeholder="/Pawlos-Gelgelo-Resume.pdf or https://..." className={inputClass} />
              </div>
            </div>
            <div className="flex justify-end border-t border-[var(--border)] pt-4">
              <Button type="submit" variant="primary" disabled={savingIdentity}>
                {savingIdentity ? 'Saving...' : 'Save Identity'}
              </Button>
            </div>
          </form>
        ) : null}

        {tab === 'narratives' ? (
          <form onSubmit={handleNarratives} className="panel anim-fade-in space-y-5 p-6">
            <div>
              <span className="eyebrow">02 · Narratives</span>
              <h2 className="font-display mt-1 text-[18px] font-semibold">Bio &amp; Summary</h2>
              <p className="text-[12.5px] text-[var(--muted)]">
                Shape how visitors understand your focus, engineering principles, and experience.
              </p>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="prof-desc" className="text-[12px] font-medium text-[var(--muted)]">Headline Description *</label>
                <textarea id="prof-desc" required rows={6} value={description} onChange={(e) => setDescription(e.target.value)} className={textareaClass} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="prof-bio" className="text-[12px] font-medium text-[var(--muted)]">Supporting Bio *</label>
                <textarea id="prof-bio" required rows={6} value={bio} onChange={(e) => setBio(e.target.value)} className={textareaClass} />
              </div>
            </div>
            <div className="flex justify-end border-t border-[var(--border)] pt-4">
              <Button type="submit" variant="primary" disabled={savingNarratives}>
                {savingNarratives ? 'Saving...' : 'Save Bio'}
              </Button>
            </div>
          </form>
        ) : null}

        {tab === 'connections' ? (
          <form onSubmit={handleConnections} className="panel anim-fade-in space-y-5 p-6">
            <div>
              <span className="eyebrow">03 · Public Links</span>
              <h2 className="font-display mt-1 text-[18px] font-semibold">Contact &amp; Social Links</h2>
              <p className="text-[12.5px] text-[var(--muted)]">
                Only valid configured links appear publicly. Public contact email stays separate from your admin login.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="prof-email" className="text-[12px] font-medium text-[var(--muted)]">Public Contact Email</label>
                <input id="prof-email" type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} className={inputClass} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="prof-phone" className="text-[12px] font-medium text-[var(--muted)]">Phone</label>
                <input id="prof-phone" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="prof-gh" className="text-[12px] font-medium text-[var(--muted)]">GitHub URL</label>
                <input id="prof-gh" type="url" value={github} onChange={(e) => setGithub(e.target.value)} className={inputClass} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="prof-li" className="text-[12px] font-medium text-[var(--muted)]">LinkedIn URL</label>
                <input id="prof-li" type="url" value={linkedin} onChange={(e) => setLinkedin(e.target.value)} className={inputClass} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="prof-tg" className="text-[12px] font-medium text-[var(--muted)]">Telegram URL</label>
                <input id="prof-tg" type="url" value={telegram} onChange={(e) => setTelegram(e.target.value)} className={inputClass} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="prof-web" className="text-[12px] font-medium text-[var(--muted)]">Website URL</label>
                <input id="prof-web" type="url" value={website} onChange={(e) => setWebsite(e.target.value)} className={inputClass} />
              </div>
            </div>
            <div className="flex justify-end border-t border-[var(--border)] pt-4">
              <Button type="submit" variant="primary" disabled={savingConnections}>
                {savingConnections ? 'Saving...' : 'Save Links'}
              </Button>
            </div>
          </form>
        ) : null}

        {tab === 'security' ? (
          <form onSubmit={handleCredentials} className="panel anim-fade-in space-y-5 p-6">
            <div>
              <span className="eyebrow">04 · Security</span>
              <h2 className="font-display mt-1 text-[18px] font-semibold">Admin Login Credentials</h2>
              <p className="text-[12.5px] text-[var(--muted)]">
                Private login identifier is never exposed publicly. Leave new password blank to preserve your current password.
              </p>
            </div>

            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <div className="space-y-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="cred-user" className="text-[12px] font-medium text-[var(--muted)]">Login Username / Email *</label>
                  <input id="cred-user" required autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} className={inputClass} />
                </div>
                <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface-elevated)]/65 p-4 text-[12px] text-[var(--muted)]">
                  <div className="mb-1.5 flex items-center gap-2 font-medium text-[var(--text)]">
                    <ShieldCheck className="h-4 w-4 text-[var(--done)]" />
                    Security requirements
                  </div>
                  <ul className="space-y-1 text-[11.5px] leading-relaxed">
                    <li>• Current password is required for any credential update.</li>
                    <li>• New passwords must be at least 8 characters long.</li>
                    <li>• Credentials are stored hashed with bcrypt in PostgreSQL.</li>
                  </ul>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="cred-new" className="text-[12px] font-medium text-[var(--muted)]">New Password (min 8 chars)</label>
                  <input id="cred-new" type={showPasswords ? 'text' : 'password'} autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className={inputClass} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="cred-confirm" className="text-[12px] font-medium text-[var(--muted)]">Confirm New Password</label>
                  <input id="cred-confirm" type={showPasswords ? 'text' : 'password'} autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className={inputClass} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="cred-current" className="text-[12px] font-medium text-[var(--muted)]">Current Password *</label>
                    <button
                      type="button"
                      onClick={() => setShowPasswords((prev) => !prev)}
                      className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-[var(--muted)] transition-colors hover:text-[var(--accent)]"
                    >
                      {showPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      {showPasswords ? 'Hide passwords' : 'Show passwords'}
                    </button>
                  </div>
                  <input id="cred-current" type={showPasswords ? 'text' : 'password'} required autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className={inputClass} />
                </div>
              </div>
            </div>

            <div className="flex justify-end border-t border-[var(--border)] pt-4">
              <Button type="submit" variant="primary" disabled={savingCredentials}>
                {savingCredentials ? 'Updating...' : 'Update Credentials'}
              </Button>
            </div>
          </form>
        ) : null}
      </div>

      {/* Sticky Live Public Profile Preview */}
      <aside className="panel space-y-4 p-5 xl:sticky xl:top-[82px]">
        <div className="flex items-center justify-between">
          <span className="eyebrow">Live Preview</span>
          <span
            className={`rounded-full border px-2 py-0.5 font-mono text-[10px] ${
              isDirty
                ? 'border-[var(--prog-border)] bg-[var(--prog-soft)] text-[var(--prog)]'
                : 'border-[var(--done-border)] bg-[var(--done-soft)] text-[var(--done)]'
            }`}
          >
            {isDirty ? 'unsaved changes' : 'synced'}
          </span>
        </div>

        <div className="flex items-center gap-3.5">
          {previewAvatar && !avatarFailed ? (
            <img
              src={previewAvatar}
              alt="Profile preview"
              onError={() => setAvatarFailed(true)}
              className="h-16 w-14 shrink-0 rounded-[10px] border border-[var(--border)] object-cover object-top"
            />
          ) : (
            <span className="grid h-16 w-14 shrink-0 place-items-center rounded-[10px] border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--subtle)]">
              <User className="h-6 w-6 stroke-[1.5]" />
            </span>
          )}
          <div className="min-w-0">
            <h3 className="truncate font-display text-[15.5px] font-semibold text-[var(--text)]">
              {fullName || 'Portfolio Owner'}
            </h3>
            <p className="truncate text-[12px] text-[var(--muted)]">
              {profession || 'Software Engineer'}
            </p>
            {address ? (
              <p className="mt-0.5 inline-flex items-center gap-1 truncate font-mono text-[10.5px] text-[var(--subtle)]">
                <MapPin className="h-3 w-3 shrink-0" />
                {address}
              </p>
            ) : null}
          </div>
        </div>

        {yearsOfExperience ? (
          <div className="flex items-center justify-between rounded-[8px] border border-[var(--border)] bg-[var(--surface-elevated)]/65 px-3 py-2 text-[12px]">
            <span className="text-[var(--muted)]">Experience</span>
            <span className="font-display font-bold tabular-nums text-[var(--text)]">
              {yearsOfExperience}
            </span>
          </div>
        ) : null}

        {description ? (
          <p className="line-clamp-3 text-[12.5px] leading-relaxed text-[var(--muted)]">
            {description}
          </p>
        ) : null}

        {previewSocials.length > 0 ? (
          <div className="flex flex-wrap gap-1.5 border-t border-[var(--border)] pt-3.5">
            {previewSocials.map((item) => (
              <a
                key={item.label}
                href={item.href}
                target={item.href.startsWith('http') ? '_blank' : undefined}
                rel={item.href.startsWith('http') ? 'noreferrer noopener' : undefined}
                aria-label={item.label}
                title={item.label}
                className="grid h-8 w-8 place-items-center rounded-[8px] border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] transition-all duration-150 hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)] hover:text-[var(--accent)]"
              >
                {item.icon}
              </a>
            ))}
          </div>
        ) : null}

        {previewCv ? (
          <a
            href={previewCv}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] text-[12px] font-medium text-[var(--text)] transition-all duration-150 hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)]"
          >
            Test CV link
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        ) : null}
      </aside>
    </div>
  );
}
