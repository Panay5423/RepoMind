import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, Eye, EyeOff, Github, KeyRound, Loader2, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { ThemeToggle } from '../components/ThemeToggle.tsx';

type Mode = 'login' | 'register';

/* ───── Animated floating orbs background ───── */
function FloatingOrbs() {
  const orbs = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => ({
        id: i,
        size: 180 + Math.random() * 320,
        x: Math.random() * 100,
        y: Math.random() * 100,
        dur: 18 + Math.random() * 14,
        delay: Math.random() * -20,
        opacity: 0.07 + Math.random() * 0.08,
      })),
    []
  );

  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      {orbs.map((o) => (
        <motion.div
          key={o.id}
          className="absolute rounded-full"
          style={{
            width: o.size,
            height: o.size,
            left: `${o.x}%`,
            top: `${o.y}%`,
            background:
              o.id % 3 === 0
                ? 'radial-gradient(circle, rgba(59,130,246,0.5) 0%, transparent 70%)'
                : o.id % 3 === 1
                ? 'radial-gradient(circle, rgba(99,102,241,0.4) 0%, transparent 70%)'
                : 'radial-gradient(circle, rgba(147,197,253,0.35) 0%, transparent 70%)',
            filter: 'blur(60px)',
            opacity: o.opacity,
          }}
          animate={{
            x: [0, 40, -30, 20, 0],
            y: [0, -35, 25, -15, 0],
            scale: [1, 1.15, 0.95, 1.1, 1],
          }}
          transition={{
            duration: o.dur,
            repeat: Infinity,
            ease: 'easeInOut',
            delay: o.delay,
          }}
        />
      ))}
    </div>
  );
}

/* ───── Animated grid pattern ───── */
function GridPattern() {
  return (
    <div className="fixed inset-0 pointer-events-none" aria-hidden="true">
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(148,163,184,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.5) 1px, transparent 1px)',
          backgroundSize: '60px 60px',
        }}
      />
      {/* Scan line */}
      <motion.div
        className="absolute left-0 right-0 h-px"
        style={{
          background:
            'linear-gradient(90deg, transparent, rgba(59,130,246,0.15), rgba(99,102,241,0.2), rgba(59,130,246,0.15), transparent)',
        }}
        animate={{ top: ['0%', '100%'] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
      />
    </div>
  );
}

/* ───── Glowing input wrapper ───── */
function GlowInput({
  children,
  focused,
}: {
  children: React.ReactNode;
  focused: boolean;
}) {
  return (
    <div className="relative group">
      <AnimatePresence>
        {focused && (
          <motion.div
            className="absolute -inset-px rounded-xl pointer-events-none"
            style={{
              background:
                'linear-gradient(135deg, rgba(59,130,246,0.3), rgba(99,102,241,0.2), rgba(59,130,246,0.1))',
              filter: 'blur(4px)',
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          />
        )}
      </AnimatePresence>
      {children}
    </div>
  );
}

/* ───── Main AuthPage ───── */
export function AuthPage() {
  const [searchParams] = useSearchParams();
  const initialMode: Mode =
    searchParams.get('mode') === 'register' ? 'register' : 'login';
  const nextPath = searchParams.get('next') || '/dashboard';

  const [mode, setMode] = useState<Mode>(initialMode);
  const [name, setName] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [githubLoading, setGithubLoading] = useState(false);
  const [error, setError] = useState('');
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const { login, register, demoLogin, githubLogin, user } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) navigate(nextPath, { replace: true });
  }, [user, navigate, nextPath]);

  const switchMode = useCallback((m: Mode) => {
    setMode(m);
    setError('');
    setShowPassword(false);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'register') {
        await register(name, email, password);
        notify('Account created. Welcome to RepoMind!', 'success');
      } else {
        await login(email, password);
        notify('Signed in successfully.', 'success');
      }
      navigate(nextPath, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGitHub = async () => {
    setError('');
    setGithubLoading(true);
    try {
      await githubLogin();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'GitHub sign-in failed.');
    } finally {
      setGithubLoading(false);
    }
  };

  const handleDemo = async () => {
    setError('');
    setSubmitting(true);
    try {
      await demoLogin();
      notify('Signed into workspace session.', 'success');
      navigate(nextPath, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start session.');
    } finally {
      setSubmitting(false);
    }
  };

  const busy = submitting || githubLoading;

  /* Password strength (register only) */
  const strength = useMemo(() => {
    if (mode !== 'register' || password.length === 0) return null;
    let s = 0;
    if (password.length >= 8) s++;
    if (password.length >= 12) s++;
    if (/[A-Z]/.test(password)) s++;
    if (/[0-9]/.test(password)) s++;
    if (/[^A-Za-z0-9]/.test(password)) s++;
    if (s <= 1) return { label: 'Weak', color: 'bg-rose-500', text: 'text-rose-400', pct: 25 };
    if (s <= 2) return { label: 'Fair', color: 'bg-amber-400', text: 'text-amber-400', pct: 50 };
    if (s <= 3) return { label: 'Good', color: 'bg-blue-400', text: 'text-blue-400', pct: 75 };
    return { label: 'Strong', color: 'bg-emerald-400', text: 'text-emerald-400', pct: 100 };
  }, [mode, password]);

  const inputClass =
    'relative w-full rounded-xl border border-[#DCEAF7] bg-white px-4 py-3 text-sm text-[#172B45] placeholder:text-[#9BB0C7] focus:outline-none focus:border-[#2998E8] focus:ring-2 focus:ring-[#2998E8]/15 transition-all duration-200';

  return (
    <div className="auth-page min-h-screen bg-[#F5F9FF] text-[#172B45] flex flex-col relative overflow-hidden">
      <FloatingOrbs />
      <GridPattern />

      {/* Header */}
      <motion.header
        className="relative z-10 h-16 px-6 border-b border-[#DCEAF7] bg-white/80 flex items-center justify-between backdrop-blur-sm"
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        <Link
          to="/"
          className="flex items-center gap-2 text-lg font-bold tracking-tight text-[#172B45]"
        >
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Sparkles className="w-3.5 h-3.5 text-white" />
          </div>
          RepoMind
        </Link>
        <div className="flex items-center gap-3">
          <ThemeToggle compact />
          <Link
            to="/"
            className="text-sm text-[#71849B] hover:text-[#155AA8] transition-colors"
          >
            ← Back to home
          </Link>
        </div>
      </motion.header>

      <main className="relative z-10 flex-1 flex items-center justify-center p-6">
        <motion.div
          className="w-full max-w-[440px]"
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          {/* ── Glass Card ── */}
          <div className="auth-panel relative rounded-3xl border border-[#DCEAF7] bg-white p-8 shadow-[0_18px_55px_rgba(21,90,168,0.10)]">
            {/* Top glow accent */}
            <div className="absolute -top-px left-12 right-12 h-px bg-gradient-to-r from-transparent via-blue-500/40 to-transparent" />

            {/* Mode Tabs */}
            <div className="relative flex items-center gap-1 p-1 rounded-2xl bg-[#F5F9FF] border border-[#DCEAF7] mb-8">
              <motion.div
                className="absolute top-1 bottom-1 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 shadow-lg shadow-blue-600/25"
                layout
                style={{
                  width: 'calc(50% - 4px)',
                  left: mode === 'login' ? 4 : 'calc(50% + 0px)',
                }}
                transition={{ type: 'spring', stiffness: 400, damping: 32 }}
              />
              {(['login', 'register'] as Mode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => switchMode(m)}
                  className={`relative z-10 flex-1 py-2.5 text-xs font-semibold rounded-xl transition-colors duration-200 ${
                    mode === m ? 'text-white' : 'text-[#71849B] hover:text-[#172B45]'
                  }`}
                >
                  {m === 'login' ? 'Sign In' : 'Create Account'}
                </button>
              ))}
            </div>

            {/* Heading — animated on mode switch */}
            <AnimatePresence mode="wait">
              <motion.div
                key={mode}
                initial={{ opacity: 0, x: mode === 'register' ? 16 : -16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: mode === 'register' ? -16 : 16 }}
                transition={{ duration: 0.25 }}
              >
                <h1 className="text-[26px] font-bold text-[#172B45] leading-tight tracking-tight">
                  {mode === 'login' ? 'Welcome back' : 'Create your account'}
                </h1>
                <p className="mt-2 text-sm text-[#71849B] leading-relaxed">
                  {mode === 'login'
                    ? 'Sign in to access your repositories and AI insights.'
                    : 'Start analyzing GitHub repos and codebases in seconds.'}
                </p>
              </motion.div>
            </AnimatePresence>

            {/* Error */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-5 rounded-xl border border-rose-500/20 bg-rose-500/[0.07] px-4 py-3 text-sm text-rose-300 flex items-start gap-2.5 backdrop-blur-sm">
                    <span className="mt-0.5 shrink-0 text-rose-400">✕</span>
                    <span>{error}</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* GitHub OAuth */}
            <motion.button
              type="button"
              disabled={busy}
              onClick={() => void handleGitHub()}
              className="mt-7 w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl border border-white/[0.08] bg-white/[0.04] hover:bg-white/[0.08] text-white text-sm font-medium transition-all duration-200 disabled:opacity-40 group"
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
            >
              {githubLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Github className="w-[18px] h-[18px] text-white/80 group-hover:text-white transition-colors" />
              )}
              <span>
                {mode === 'login' ? 'Continue with GitHub' : 'Sign up with GitHub'}
              </span>
            </motion.button>

            {/* Divider */}
            <div className="relative my-7">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/[0.06]" />
              </div>
              <div className="relative flex justify-center">
                <span className="px-4 text-xs text-slate-500/80 bg-[#0a0f1c] rounded-full">
                  or continue with email
                </span>
              </div>
            </div>

            {/* Form */}
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              {/* Name (register) */}
              <AnimatePresence>
                {mode === 'register' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.25 }}
                    className="overflow-hidden"
                  >
                    <div className="pb-1">
                      <label
                        htmlFor="name"
                        className="block text-xs font-medium text-blue-200/50 mb-2 tracking-wide uppercase"
                      >
                        Full Name
                      </label>
                      <GlowInput focused={focusedField === 'name'}>
                        <input
                          id="name"
                          type="text"
                          required
                          minLength={2}
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          onFocus={() => setFocusedField('name')}
                          onBlur={() => setFocusedField(null)}
                          placeholder="Alex Rivera"
                          autoComplete="name"
                          className={inputClass}
                        />
                      </GlowInput>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Email */}
              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-medium text-blue-200/50 mb-2 tracking-wide uppercase"
                >
                  Email Address
                </label>
                <GlowInput focused={focusedField === 'email'}>
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onFocus={() => setFocusedField('email')}
                    onBlur={() => setFocusedField(null)}
                    placeholder="you@company.dev"
                    autoComplete="email"
                    className={inputClass}
                  />
                </GlowInput>
              </div>

              {/* Password */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="password"
                    className="text-xs font-medium text-blue-200/50 tracking-wide uppercase"
                  >
                    Password
                  </label>
                  {mode === 'login' ? (
                    <Link
                      to="/forgot-password"
                      className="text-xs text-blue-400/70 hover:text-blue-300 transition-colors"
                    >
                      Forgot password?
                    </Link>
                  ) : (
                    <span className="text-xs text-slate-600">Min. 8 characters</span>
                  )}
                </div>
                <GlowInput focused={focusedField === 'password'}>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onFocus={() => setFocusedField('password')}
                      onBlur={() => setFocusedField(null)}
                      placeholder="••••••••"
                      autoComplete={
                        mode === 'register' ? 'new-password' : 'current-password'
                      }
                      className={`${inputClass} pr-11`}
                    />
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-blue-300 transition-colors"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </GlowInput>

                {/* Strength bar */}
                <AnimatePresence>
                  {strength && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-2.5 flex items-center gap-3">
                        <div className="flex-1 h-1 bg-white/[0.06] rounded-full overflow-hidden">
                          <motion.div
                            className={`h-full rounded-full ${strength.color}`}
                            initial={{ width: 0 }}
                            animate={{ width: `${strength.pct}%` }}
                            transition={{ duration: 0.4, ease: 'easeOut' }}
                          />
                        </div>
                        <span className={`text-xs font-medium ${strength.text}`}>
                          {strength.label}
                        </span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Submit */}
              <motion.button
                type="submit"
                disabled={busy}
                className="w-full flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white text-sm font-semibold shadow-lg shadow-blue-600/20 transition-all duration-200 disabled:opacity-50 disabled:shadow-none mt-2"
                whileHover={{ scale: 1.01, boxShadow: '0 12px 40px rgba(59,130,246,0.25)' }}
                whileTap={{ scale: 0.98 }}
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>
                      {mode === 'login' ? 'Sign In' : 'Create Account'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </motion.button>
            </form>

            {/* Demo Session */}
            <div className="mt-6 pt-6 border-t border-white/[0.05]">
              <motion.button
                type="button"
                disabled={busy}
                onClick={() => void handleDemo()}
                className="w-full flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl border border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.05] text-blue-100/70 text-sm font-medium transition-all duration-200 disabled:opacity-40"
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
              >
                <KeyRound className="w-4 h-4 text-blue-400/60" />
                <span>Instant Workspace Session</span>
              </motion.button>
              <p className="mt-2.5 text-center text-xs text-slate-600 leading-relaxed">
                Creates a JWT session to analyze repositories immediately — no sign-up needed.
              </p>
            </div>
          </div>

          {/* Footer */}
          <motion.p
            className="mt-8 text-center text-xs text-slate-700"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
          >
            By continuing, you agree to our{' '}
            <span className="text-slate-500 hover:text-blue-400 cursor-pointer transition-colors">
              Terms of Service
            </span>{' '}
            and{' '}
            <span className="text-slate-500 hover:text-blue-400 cursor-pointer transition-colors">
              Privacy Policy
            </span>
            .
          </motion.p>
        </motion.div>
      </main>
    </div>
  );
}
