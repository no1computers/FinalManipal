import React, { useState } from 'react';
import { ArrowLeft, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { ManipalLogo } from '../../components/BrandElements';
import { useDocumentSeo } from '../../hooks/useDocumentSeo';
import { authApi, setInMemoryAuthToken } from '../../services/cmsApi';
import type { AdminUserPublic } from '../../types/cms';

interface AdminAuthPageProps {
  onAuthenticated: (user: AdminUserPublic) => void;
  onNavigateHome: () => void;
}

export function AdminAuthPage({
  onAuthenticated,
  onNavigateHome,
}: AdminAuthPageProps) {
  const [mode, setMode] = useState<'login' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [resetMessage, setResetMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useDocumentSeo({
    title: 'Admin Login — Online Manipal CMS',
    description: 'Protected Online Manipal Blog & Lead Management Portal.',
    robots: 'noindex,nofollow',
  });

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await authApi.login({ email: email.trim(), password });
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
      const res = await authApi.resetPassword({
        email: email.trim(),
        recoveryCode: recoveryCode.trim(),
        newPassword: password,
      });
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
            Owner Portal
          </span>
        </div>

        <h1 className="font-serif font-semibold text-2xl text-neutral-950">
          {mode === 'login' ? 'Sign In to Online Manipal CMS' : 'Reset Owner Password'}
        </h1>
        <p className="mt-1.5 text-sm text-neutral-600">
          {mode === 'login'
            ? 'Authorized owner access only. Public account registration is permanently disabled.'
            : 'Enter the authorized owner email and backup recovery code to update your password.'}
        </p>

        <div className="mt-4 px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200/80 flex items-center gap-2 text-xs text-neutral-700">
          <ShieldCheck className="w-4 h-4 text-[#F26522] shrink-0" aria-hidden="true" />
          <span>Protected single-owner CMS — only the registered owner account can sign in.</span>
        </div>

        {mode === 'login' && (
          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Owner Email Address
              </label>
              <input
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter authorized owner email"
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
                autoComplete="current-password"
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
          <form onSubmit={handleReset} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Owner Email Address
              </label>
              <input
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter authorized owner email"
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
                autoComplete="new-password"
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
      </div>
    </div>
  );
}
