import React, { useState } from 'react';
import {
  AlertCircle,
  Ban,
  Clock,
  KeyRound,
  LogOut,
  MailCheck,
  Play,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { OWNER_EMAIL } from '../../services/firebase';

export const FirebaseSetupRequiredScreen: React.FC = () => {
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex items-center justify-center p-4">
      <div className="w-full max-w-lg surface-card rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-3">
          <div className="h-10 w-12 rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 flex items-center justify-center">
            <Play className="h-5 w-5 text-white fill-white ml-0.5" />
          </div>
          <div>
            <h1 className="text-lg font-bold">StudyHub · Firebase Setup Required</h1>
            <p className="text-xs text-[var(--text-muted)]">Owner: {OWNER_EMAIL}</p>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
          Firebase Authentication & Firestore Security Rules are enabled, but your Firebase Web App
          keys are not yet set in <code className="font-mono text-blue-400">.env.local</code> (or Netlify Environment Variables).
        </p>

        <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-4 text-xs font-mono space-y-1 text-[var(--text-secondary)]">
          <div>VITE_FIREBASE_API_KEY=...</div>
          <div>VITE_FIREBASE_AUTH_DOMAIN=...</div>
          <div>VITE_FIREBASE_PROJECT_ID=...</div>
          <div>VITE_FIREBASE_STORAGE_BUCKET=...</div>
          <div>VITE_FIREBASE_MESSAGING_SENDER_ID=...</div>
          <div>VITE_FIREBASE_APP_ID=...</div>
          <div>VITE_OWNER_EMAIL={OWNER_EMAIL}</div>
        </div>

        <p className="text-xs text-[var(--text-muted)]">
          Copy <code className="font-mono">.env.example</code> to <code className="font-mono">.env.local</code>, paste your keys from Firebase Console → Project Settings, and restart Vite.
        </p>
      </div>
    </div>
  );
};

export const AuthLoginScreen: React.FC = () => {
  const {
    authError,
    clearAuthError,
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
    sendForgotPassword,
  } = useAuth();

  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [infoMsg, setInfoMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInfoMsg('');
    clearAuthError();
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(email, password);
      } else if (mode === 'register') {
        await registerWithEmail(name, email, password);
      } else {
        await sendForgotPassword(email);
        setInfoMsg('Password reset email sent. Check your inbox.');
      }
    } catch {
      // authError handled by context
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex items-center justify-center p-4 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 h-96 w-96 rounded-full bg-blue-600/15 blur-3xl"
      />

      <div className="relative z-10 w-full max-w-md surface-card rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3">
          <div className="h-9 w-11 rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 flex items-center justify-center shadow-md shadow-blue-600/20">
            <Play className="h-4.5 w-4.5 text-white fill-white ml-0.5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">StudyHub</h1>
            <p className="text-xs text-[var(--text-muted)]">Personal Learning Universe</p>
          </div>
        </div>

        <div className="flex rounded-xl bg-[var(--bg-elevated)] p-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              clearAuthError();
            }}
            className={`flex-1 h-8 rounded-lg transition-colors ${
              mode === 'login' ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-secondary)]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              clearAuthError();
            }}
            className={`flex-1 h-8 rounded-lg transition-colors ${
              mode === 'register' ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-secondary)]'
            }`}
          >
            Request Access
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Full Name
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="w-full h-10 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Email Address
            </label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-10 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm focus:outline-none focus:border-blue-500"
            />
          </div>

          {mode !== 'forgot' && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-[var(--text-secondary)]">Password</label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => setMode('forgot')}
                    className="text-[11px] text-blue-400 hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-10 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
          )}

          {authError && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 flex items-start gap-2 text-xs text-rose-400">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          {infoMsg && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-400">
              {infoMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-10 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium shadow-md shadow-blue-600/20 disabled:opacity-50"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : mode === 'register'
              ? 'Create Account'
              : 'Send Reset Link'}
          </button>
        </form>

        {mode === 'forgot' ? (
          <button
            type="button"
            onClick={() => setMode('login')}
            className="w-full text-center text-xs text-blue-400 hover:underline"
          >
            Back to Sign In
          </button>
        ) : (
          <>
            <div className="flex items-center gap-3 text-[11px] text-[var(--text-muted)]">
              <div className="flex-1 h-px bg-[var(--border-subtle)]" />
              <span>OR</span>
              <div className="flex-1 h-px bg-[var(--border-subtle)]" />
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={() => void loginWithGoogle()}
              className="w-full h-10 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-subtle)] text-xs font-medium flex items-center justify-center gap-2"
            >
              <KeyRound className="h-4 w-4 text-blue-400" />
              Continue with Google
            </button>
          </>
        )}

        <p className="text-[11px] text-center text-[var(--text-muted)]">
          New accounts require Owner approval before accessing StudyHub.
        </p>
      </div>
    </div>
  );
};

export const ApprovalStatusScreen: React.FC = () => {
  const { firebaseUser, userRecord, resendVerification, logout } = useAuth();
  const [resent, setResent] = useState(false);

  const status = userRecord?.status || 'pending';

  const config =
    status === 'rejected'
      ? {
          icon: Ban,
          color: 'text-rose-400 bg-rose-500/10 border-rose-500/30',
          title: 'Account Request Rejected',
          desc: 'Your registration request was rejected by the StudyHub administrator. You do not have access to StudyHub.',
        }
      : status === 'revoked'
      ? {
          icon: ShieldAlert,
          color: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
          title: 'Access Revoked',
          desc: 'Your StudyHub access has been revoked by the administrator.',
        }
      : {
          icon: Clock,
          color: 'text-blue-400 bg-blue-500/10 border-blue-500/30',
          title: 'Waiting for Administrator Approval',
          desc: 'Your account is waiting for administrator approval. You will automatically gain access once approved by the owner.',
        };

  const Icon = config.icon;

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex items-center justify-center p-4">
      <div className="w-full max-w-md surface-card rounded-2xl p-6 sm:p-8 text-center space-y-5">
        <div className={`h-14 w-14 rounded-2xl border mx-auto flex items-center justify-center ${config.color}`}>
          <Icon className="h-7 w-7" />
        </div>

        <div className="space-y-1.5">
          <h1 className="text-lg font-bold">{config.title}</h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
            {config.desc}
          </p>
        </div>

        <div className="rounded-xl bg-[var(--bg-elevated)] p-3 text-xs text-left space-y-1">
          <div className="flex justify-between">
            <span className="text-[var(--text-muted)]">Email:</span>
            <span className="font-medium">{firebaseUser?.email}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--text-muted)]">Status:</span>
            <span className="font-mono uppercase text-blue-400">{status}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--text-muted)]">Email Verified:</span>
            <span>{firebaseUser?.emailVerified ? 'Yes' : 'No'}</span>
          </div>
        </div>

        {firebaseUser && !firebaseUser.emailVerified && (
          <button
            type="button"
            onClick={async () => {
              await resendVerification();
              setResent(true);
            }}
            className="w-full h-9 rounded-xl border border-blue-500/30 bg-blue-500/10 text-blue-400 text-xs font-medium inline-flex items-center justify-center gap-1.5"
          >
            <MailCheck className="h-4 w-4" />
            {resent ? 'Verification Email Sent' : 'Resend Verification Email'}
          </button>
        )}

        <button
          type="button"
          onClick={() => void logout()}
          className="w-full h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-subtle)] text-xs font-medium inline-flex items-center justify-center gap-1.5"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );
};

export const OwnerVerifyEmailScreen: React.FC = () => {
  const { firebaseUser, resendVerification, logout } = useAuth();
  const [sent, setSent] = useState(false);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex items-center justify-center p-4">
      <div className="w-full max-w-md surface-card rounded-2xl p-6 sm:p-8 text-center space-y-4">
        <ShieldCheck className="h-10 w-10 text-blue-400 mx-auto" />
        <h1 className="text-lg font-bold">Verify Owner Email</h1>
        <p className="text-xs text-[var(--text-secondary)]">
          Please verify <span className="font-semibold">{firebaseUser?.email}</span> via the link sent to your inbox, then refresh this page to unlock Owner Admin access.
        </p>
        <button
          type="button"
          onClick={async () => {
            await resendVerification();
            setSent(true);
          }}
          className="w-full h-9 rounded-xl bg-blue-600 text-white text-xs font-medium"
        >
          {sent ? 'Verification Sent!' : 'Resend Verification Email'}
        </button>
        <button
          type="button"
          onClick={() => void logout()}
          className="w-full h-9 rounded-xl border border-[var(--border-subtle)] text-xs font-medium"
        >
          Sign Out
        </button>
      </div>
    </div>
  );
};
