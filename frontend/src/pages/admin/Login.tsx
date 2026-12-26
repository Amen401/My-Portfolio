import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { ArrowLeft, Eye, EyeOff, Lock } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { useDocumentTitle } from '../../lib/hooks';
import { BrandMark, Button, inputClass } from '../../components/ui/Primitives';

export function Login() {
  useDocumentTitle('Sign In · Admin Workspace');
  const { isAuthenticated, login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const stateFrom = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
  const redirectTarget =
    stateFrom && stateFrom.startsWith('/admin') && stateFrom !== '/admin/login'
      ? stateFrom
      : '/admin/dashboard';

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={redirectTarget} replace />;
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!username.trim() || !password) {
      setError('Enter both username and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login(username.trim(), password);
      showToast('Signed in successfully.', 'success');
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Invalid credentials.';
      setError(message);
      showToast(message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="horizon-bg flex items-center justify-center px-5 py-14 sm:px-6 sm:py-20">
      <div className="w-full max-w-[420px] space-y-5">
        <div className="panel anim-rise-1 p-7 sm:p-8">
          <div className="mb-6">
            <BrandMark name="Admin Workspace" />
            <h1 className="font-display mt-5 text-[24px] font-bold tracking-[-0.03em]">
              Welcome back
            </h1>
            <p className="mt-1.5 text-[13.5px] text-[var(--muted)]">
              Sign in with your database admin account to manage portfolio content, tech stack, and visitor inquiries.
            </p>
          </div>

          {error ? (
            <div
              role="alert"
              className="mb-5 rounded-[8px] border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-[12.5px] text-[var(--danger)]"
            >
              {error}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="login-username" className="text-[12px] font-medium text-[var(--muted)]">
                Username / Admin Email
              </label>
              <input
                id="login-username"
                name="username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="admin@example.com"
                disabled={submitting}
                className={inputClass}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="login-password" className="text-[12px] font-medium text-[var(--muted)]">
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="••••••••"
                  disabled={submitting}
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded p-0.5 text-[var(--subtle)] hover:text-[var(--text)]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" variant="primary" size="lg" disabled={submitting} className="mt-2 w-full">
              <Lock className="h-3.5 w-3.5" />
              {submitting ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>

          <p className="mt-5 border-t border-[var(--border)] pt-4 text-[11.5px] leading-relaxed text-[var(--subtle)]">
            Credentials are verified against PostgreSQL <code className="font-mono">profiles</code> and can be changed anytime in Profile &amp; Security after signing in.
          </p>
        </div>

        <div className="text-center">
          <Link to="/" className="editorial-link text-[12.5px]">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to public site
          </Link>
        </div>
      </div>
    </div>
  );
}
