import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { mapAuthErrorMessage, useAuth } from '../context/AuthContext';
import { DEPARTMENTS } from '../types/cleancanteen';

interface AuthScreenProps {
  onBackToSplash: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onBackToSplash }) => {
  const { signInWithEmail, registerStudent, signInWithGoogle, sendResetEmail } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loginRoleView, setLoginRoleView] = useState<'student' | 'admin'>('student');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Registration fields
  const [fullName, setFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [studentId, setStudentId] = useState('');
  const [department, setDepartment] = useState<string>(DEPARTMENTS[0]);
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');

  // Forgot password modal
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [resetError, setResetError] = useState<string | null>(null);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!loginEmail.trim().includes('@') || loginPassword.length < 6) {
      setError('Please enter a valid college email and a password of at least 6 characters.');
      return;
    }
    setBusy(true);
    try {
      await signInWithEmail(loginEmail, loginPassword);
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!regEmail.trim().includes('@')) {
      setError('Please enter a valid college email address.');
      return;
    }
    if (studentId.trim().length < 3) {
      setError('Please enter your valid college Student ID (e.g. CS24B1042).');
      return;
    }
    if (regPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (regPassword !== regConfirm) {
      setError('Passwords do not match. Please re-enter carefully.');
      return;
    }

    setBusy(true);
    try {
      await registerStudent({
        fullName,
        email: regEmail,
        studentId,
        department,
        password: regPassword,
      });
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError(null);
    setResetMessage(null);
    if (!resetEmail.trim().includes('@')) {
      setResetError('Enter a valid college email address.');
      return;
    }
    setResetBusy(true);
    try {
      await sendResetEmail(resetEmail);
      setResetMessage('Password reset email sent. Please check your campus inbox.');
    } catch (err) {
      setResetError(mapAuthErrorMessage(err));
    } finally {
      setResetBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1215] text-[#1E293B] dark:text-slate-100 flex flex-col justify-center px-4 py-8">
      <div className="w-full max-w-md mx-auto flex flex-col gap-5">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBackToSplash}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back</span>
          </button>
          <span className="text-xs font-medium text-[#0F766E] dark:text-[#14B8A6]">
            Clean Spaces, Healthy Places
          </span>
        </div>

        <header className="flex flex-col items-center text-center gap-2">
          <div className="w-12 h-12 rounded-2xl bg-[#0F766E] text-white flex items-center justify-center shadow-sm">
            <ShieldCheck className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#1E293B] dark:text-white">
            {mode === 'login'
              ? loginRoleView === 'admin'
                ? 'Canteen Admin / Manager Login'
                : 'Student Sign In'
              : 'Student Account Registration'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {mode === 'login'
              ? loginRoleView === 'admin'
                ? 'Authorized canteen managers & sanitation supervisors'
                : 'Report hygiene issues and track cleanup progress'
              : 'Register with your college ID — verified students only'}
          </p>
        </header>

        {/* Auth Mode Switcher */}
        <div
          role="tablist"
          aria-label="Authentication mode"
          className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`min-h-[44px] rounded-lg text-sm font-semibold transition-all cursor-pointer ${
              mode === 'login'
                ? 'bg-white dark:bg-slate-900 text-[#0F766E] dark:text-[#14B8A6] shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-[#1E293B]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`min-h-[44px] rounded-lg text-sm font-semibold transition-all cursor-pointer ${
              mode === 'register'
                ? 'bg-white dark:bg-slate-900 text-[#0F766E] dark:text-[#14B8A6] shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-[#1E293B]'
            }`}
          >
            Register Student
          </button>
        </div>

        {/* Main Form Card */}
        <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-col gap-5">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 text-[#DC2626] dark:text-red-300 text-xs font-medium"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="flex flex-col gap-4">
              {/* Student vs Admin/Manager Login Selector */}
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setLoginRoleView('student')}
                  className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    loginRoleView === 'student'
                      ? 'bg-[#0F766E] text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-[#1E293B]'
                  }`}
                >
                  Student Login
                </button>
                <button
                  type="button"
                  onClick={() => setLoginRoleView('admin')}
                  className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    loginRoleView === 'admin'
                      ? 'bg-[#0F766E] text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-[#1E293B]'
                  }`}
                >
                  Admin / Manager Login
                </button>
              </div>

              {loginRoleView === 'admin' && (
                <p className="text-[11px] text-[#0F766E] dark:text-[#14B8A6] bg-teal-50/70 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 rounded-xl px-3 py-2 leading-relaxed">
                  Admin console access is granted strictly by your verified role in Firebase. Student accounts automatically open the Student Dashboard.
                </p>
              )}

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-[#1E293B] dark:text-slate-200">
                  {loginRoleView === 'admin' ? 'Manager / Admin Email' : 'College Email'}
                </span>
                <div className="relative flex items-center">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="you@college.edu"
                    className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-[#1E293B] dark:text-slate-100 placeholder:text-slate-400 focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/20 focus:outline-none"
                  />
                </div>
              </label>

              <label className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#1E293B] dark:text-slate-200">
                    Password
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setResetEmail(loginEmail);
                      setResetError(null);
                      setResetMessage(null);
                      setForgotOpen(true);
                    }}
                    className="text-xs font-semibold text-[#0F766E] dark:text-[#14B8A6] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative flex items-center">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full min-h-[44px] pl-10 pr-11 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-[#1E293B] dark:text-slate-100 placeholder:text-slate-400 focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/20 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </label>

              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[48px] mt-1 rounded-xl bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 text-white font-semibold text-sm shadow-sm active:scale-[0.98] transition-all cursor-pointer"
              >
                {busy ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="flex flex-col gap-3.5">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-[#1E293B] dark:text-slate-200">
                  Full Name
                </span>
                <div className="relative flex items-center">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Aarav Sharma"
                    className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/20 focus:outline-none"
                  />
                </div>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-[#1E293B] dark:text-slate-200">
                  College Email
                </span>
                <div className="relative flex items-center">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="aarav.sharma@college.edu"
                    className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/20 focus:outline-none"
                  />
                </div>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-[#1E293B] dark:text-slate-200">
                    Student ID
                  </span>
                  <input
                    type="text"
                    required
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    placeholder="CS24B1042"
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-slate-200 dark:border-slate-700 font-mono text-xs uppercase focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/20 focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-[#1E293B] dark:text-slate-200">
                    Department
                  </span>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full min-h-[44px] px-2.5 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/20 focus:outline-none"
                  >
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-[#1E293B] dark:text-slate-200">
                    Password
                  </span>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Min 6 chars"
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/20 focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-[#1E293B] dark:text-slate-200">
                    Confirm
                  </span>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={regConfirm}
                    onChange={(e) => setRegConfirm(e.target.value)}
                    placeholder="Re-enter"
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/20 focus:outline-none"
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[48px] mt-1 rounded-xl bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 text-white font-semibold text-sm shadow-sm active:scale-[0.98] transition-all cursor-pointer"
              >
                {busy ? 'Creating Account...' : 'Create Student Account'}
              </button>
            </form>
          )}

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
            <span className="text-xs text-slate-400">or</span>
            <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
          </div>

          <button
            type="button"
            onClick={handleGoogle}
            disabled={busy}
            className="w-full min-h-[46px] inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-semibold text-[#1E293B] dark:text-slate-100 transition-colors cursor-pointer"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.08.72-2.46 1.15-4.22 1.15-3.24 0-5.99-2.19-6.97-5.13H1.04v3.14C3.05 21.14 7.2 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.03 14.01c-.25-.72-.39-1.5-.39-2.3s.14-1.58.39-2.3V6.27H1.04C.38 7.59 0 9.09 0 11.71s.38 4.12 1.04 5.44l3.99-3.14z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.08 1.19 15.3 0 12 0 7.2 0 3.05 2.86 1.04 7.01l3.99 3.14c.98-2.94 3.73-5.4 6.97-5.4z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center leading-relaxed">
            New accounts start with Student access. Canteen Admin privileges are provisioned strictly by campus administrators.
          </p>
        </section>
      </div>

      {/* Forgot Password Modal */}
      {forgotOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="forgot-title"
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xl flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 id="forgot-title" className="font-display text-lg font-bold text-[#1E293B] dark:text-white">
                Reset Password
              </h2>
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                aria-label="Close modal"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Enter your registered college email and we will send a password reset link.
            </p>
            <form onSubmit={handleResetSubmit} className="flex flex-col gap-3">
              <input
                type="email"
                required
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="you@college.edu"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm focus:border-[#0F766E] focus:outline-none"
              />
              {resetError && (
                <p className="text-xs text-[#DC2626] font-medium">{resetError}</p>
              )}
              {resetMessage && (
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-green-50 dark:bg-green-950/60 text-[#16A34A] dark:text-green-400 text-xs font-medium">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{resetMessage}</span>
                </div>
              )}
              <button
                type="submit"
                disabled={resetBusy}
                className="w-full min-h-[44px] rounded-xl bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
              >
                {resetBusy ? 'Sending...' : 'Send Reset Link'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
