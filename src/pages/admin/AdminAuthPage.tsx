import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { ManipalLogo } from '../../components/BrandElements';
import { useDocumentSeo } from '../../hooks/useDocumentSeo';
import { authApi, setInMemoryAuthToken } from '../../services/cmsApi';
import type { AdminUserPublic } from '../../types/cms';

interface AdminAuthPageProps {
  hasAdmin: boolean;
  onAuthenticated: (user: AdminUserPublic) => void;
  onNavigateHome: () => void;
}

export function AdminAuthPage({
  hasAdmin,
  onAuthenticated,
  onNavigateHome,
}: AdminAuthPageProps) {
  const [mode, setMode] = useState<'setup' | 'login' | 'reset'>(hasAdmin ? 'login' : 'setup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [createdRecoveryCode, setCreatedRecoveryCode] = useState<string | null>(null);
  const [createdUser, setCreatedUser] = useState<AdminUserPublic | null>(null);
  const [resetMessage, setResetMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setMode((prev) => {
      if (hasAdmin) return prev === 'reset' ? 'reset' : 'login';
      return 'setup';
    });
  }, [hasAdmin]);

  useDocumentSeo({
    title: 'Admin Login — Online Manipal CMS',
    description: 'Protected Online Manipal Blog & Lead Management Portal.',
    robots: 'noindex,nofollow',
  });

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await authApi.setupFirstAdmin({ name, email, password });
      setInMemoryAuthToken(res.token);
      setCreatedRecoveryCode(res.recoveryCode);
      setCreatedUser(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register administrator.');
    } finally {
      setBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await authApi.login({ email, password });
      setInMemoryAuthToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid email or password.');
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResetMessage('');
    setBusy(true);
    try {
      const res = await authApi.resetPassword({ email, recoveryCode, newPassword: password });
      setResetMessage(
        `Password updated. Your new backup recovery code is ${res.newRecoveryCode} — store it safely.`
      );
      setPassword('');
      setRecoveryCode('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-100 flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl border border-neutral-200/90 shadow-xl p-7 sm:p-9">
        <div className="flex items-center justify-between gap-3 mb-6">
          <ManipalLogo compact />
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-orange-50 text-[#D95212] text-[11px] font-semibold">
            <Lock className="w-3 h-3" aria-hidden="true" />
            CMS Portal
          </span>
        </div>

        {createdRecoveryCode && createdUser ? (
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
            </div>
            <h1 className="font-serif font-semibold text-2xl text-neutral-950">
              Super Admin Account Created
            </h1>
            <p className="text-sm text-neutral-600 leading-relaxed">
              Public admin registration is now permanently locked. Save this one-time backup recovery
              code in a secure password manager in case you ever need to reset your password:
            </p>
            <div className="p-4 bg-neutral-950 text-orange-300 font-mono text-sm font-semibold rounded-2xl text-center tracking-wider select-all">
              {createdRecoveryCode}
            </div>
            <button
              type="button"
              onClick={() => onAuthenticated(createdUser)}
              className="w-full py-3 rounded-full bg-[#F26522] hover:bg-[#D95212] text-white text-sm font-semibold transition-colors"
            >
              Continue to CMS Dashboard
            </button>
          </div>
        ) : (
          <>
            <h1 className="font-serif font-semibold text-2xl text-neutral-950">
              {mode === 'setup' && 'One-Time Owner Admin Setup'}
              {mode === 'login' && 'Sign In to Online Manipal CMS'}
              {mode === 'reset' && 'Reset Admin Password'}
            </h1>
            <p className="mt-1.5 text-sm text-neutral-600">
              {mode === 'setup' &&
                'Set up your single owner administrator account once. Public signup and extra user accounts are permanently locked afterward.'}
              {mode === 'login' &&
                'Sign in with your administrator email & password to manage blogs and leads.'}
              {mode === 'reset' &&
                'Enter your admin email and backup recovery code to set a new password.'}
            </p>

            {mode === 'setup' && (
              <form onSubmit={handleSetup} className="mt-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Admissions Editorial Lead"
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F26522]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Admin Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@onlinemanipal.edu"
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F26522]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Password (min 8 chars)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F26522]"
                  />
                </div>
                {error && (
                  <p role="alert" className="text-xs font-medium text-red-600">
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3 rounded-full bg-[#F26522] hover:bg-[#D95212] disabled:opacity-60 text-white text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>{busy ? 'Creating Account...' : 'Create Super Admin Account'}</span>
                </button>
              </form>
            )}

            {mode === 'login' && (
              <form onSubmit={handleLogin} className="mt-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@onlinemanipal.edu"
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F26522]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F26522]"
                  />
                </div>
                {error && (
                  <p role="alert" className="text-xs font-medium text-red-600">
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3 rounded-full bg-[#F26522] hover:bg-[#D95212] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
                >
                  {busy ? 'Signing In...' : 'Sign In'}
                </button>
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setMode('reset');
                    }}
                    className="text-xs font-semibold text-neutral-600 hover:text-[#D95212]"
                  >
                    Forgot password? Reset with recovery code
                  </button>
                </div>
              </form>
            )}

            {mode === 'reset' && (
              <form onSubmit={handleReset} className="mt-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Admin Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F26522]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Backup Recovery Code
                  </label>
                  <input
                    type="text"
                    required
                    value={recoveryCode}
                    onChange={(e) => setRecoveryCode(e.target.value)}
                    placeholder="OM-XXXXXXXX-XXXXXX"
                    className="w-full px-3.5 py-2.5 text-sm font-mono border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F26522]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    New Password (min 8 chars)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F26522]"
                  />
                </div>
                {error && (
                  <p role="alert" className="text-xs font-medium text-red-600">
                    {error}
                  </p>
                )}
                {resetMessage && (
                  <p className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                    {resetMessage}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3 rounded-full bg-neutral-950 hover:bg-neutral-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
                >
                  <KeyRound className="w-4 h-4" aria-hidden="true" />
                  <span>{busy ? 'Resetting...' : 'Reset Password'}</span>
                </button>
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setMode('login');
                    }}
                    className="text-xs font-semibold text-neutral-600 hover:text-[#D95212]"
                  >
                    Back to Sign In
                  </button>
                </div>
              </form>
            )}

            <div className="mt-6 pt-5 border-t border-neutral-100 text-center">
              <button
                type="button"
                onClick={onNavigateHome}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-500 hover:text-neutral-900"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Back to Online Manipal Website</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
