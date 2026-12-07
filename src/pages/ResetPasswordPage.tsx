import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { api, setStoredToken } from '../lib/api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';

/* ───── Background ───── */
function FloatingOrbs() {
  const orbs = useMemo(
    () =>
      Array.from({ length: 5 }, (_, i) => ({
        id: i,
        size: 200 + Math.random() * 280,
        x: Math.random() * 100,
        y: Math.random() * 100,
        dur: 20 + Math.random() * 12,
        delay: Math.random() * -18,
        opacity: 0.06 + Math.random() * 0.07,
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
              o.id % 2 === 0
                ? 'radial-gradient(circle, rgba(59,130,246,0.5) 0%, transparent 70%)'
                : 'radial-gradient(circle, rgba(99,102,241,0.4) 0%, transparent 70%)',
            filter: 'blur(60px)',
            opacity: o.opacity,
          }}
          animate={{
            x: [0, 30, -20, 15, 0],
            y: [0, -25, 20, -10, 0],
            scale: [1, 1.12, 0.95, 1.08, 1],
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
    </div>
  );
}

/* ───── Glow wrapper ───── */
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

/* ───── Main Page ───── */
export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const { refreshUser } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (!token) {
      setError('Missing reset token. Please use the link from your email.');
    }
  }, [token]);

  const strength = useMemo(() => {
    if (password.length === 0) return null;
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
  }, [password]);

  const passwordsMatch = confirm.length > 0 && password === confirm;
  const passwordsMismatch = confirm.length > 0 && password !== confirm;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.auth.resetPassword({ token, password });
      setStoredToken(res.token);
      await refreshUser();
      setDone(true);
      notify('Password reset successfully. Welcome back!', 'success');
      setTimeout(() => navigate('/dashboard', { replace: true }), 2000);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reset password. Try requesting a new link.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'relative w-full rounded-xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-sm px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500/50 focus:bg-white/[0.05] transition-all duration-200';

  return (
    <div className="min-h-screen bg-[#030712] text-white flex flex-col relative overflow-hidden">
      <FloatingOrbs />
      <GridPattern />

      {/* Header */}
      <motion.header
        className="relative z-10 h-16 px-6 border-b border-white/[0.06] flex items-center justify-between backdrop-blur-sm"
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        <Link
          to="/"
          className="flex items-center gap-2 text-lg font-bold tracking-tight text-white"
        >
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Sparkles className="w-3.5 h-3.5 text-white" />
          </div>
          RepoMind
        </Link>
        <Link
          to="/auth"
          className="text-sm text-blue-300/60 hover:text-blue-200 transition-colors"
        >
          Back to sign in
        </Link>
      </motion.header>

      <main className="relative z-10 flex-1 flex items-center justify-center p-6">
        <motion.div
          className="w-full max-w-[440px]"
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          <div className="relative rounded-3xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-8 shadow-[0_8px_60px_rgba(59,130,246,0.08)]">
            {/* Top glow */}
            <div className="absolute -top-px left-12 right-12 h-px bg-gradient-to-r from-transparent via-blue-500/40 to-transparent" />

            <AnimatePresence mode="wait">
              {done ? (
                /* ── Success ── */
                <motion.div
                  key="done"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{
                    type: 'spring',
                    stiffness: 300,
                    damping: 25,
                  }}
                  className="text-center py-8"
                >
                  {/* Animated checkmark */}
                  <motion.div
                    className="w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-500/15 to-blue-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto mb-6"
                    initial={{ scale: 0, rotate: -20 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{
                      type: 'spring',
                      stiffness: 250,
                      damping: 18,
                      delay: 0.1,
                    }}
                  >
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 0.35, type: 'spring', stiffness: 400 }}
                    >
                      <ShieldCheck className="w-9 h-9 text-emerald-400" />
                    </motion.div>
                  </motion.div>

                  {/* Radiating rings */}
                  {[0, 1, 2].map((i) => (
                    <motion.div
                      key={i}
                      className="absolute left-1/2 top-[40%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-emerald-500/10"
                      initial={{ width: 80, height: 80, opacity: 0.4 }}
                      animate={{
                        width: 200 + i * 80,
                        height: 200 + i * 80,
                        opacity: 0,
                      }}
                      transition={{
                        duration: 2,
                        delay: 0.3 + i * 0.3,
                        ease: 'easeOut',
                      }}
                    />
                  ))}

                  <motion.h1
                    className="text-2xl font-bold text-white mb-2"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                  >
                    Password updated!
                  </motion.h1>
                  <motion.p
                    className="text-sm text-blue-200/40"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                  >
                    Redirecting you to your dashboard…
                  </motion.p>

                  {/* Loading dots */}
                  <div className="flex items-center justify-center gap-1.5 mt-5">
                    {[0, 1, 2].map((i) => (
                      <motion.div
                        key={i}
                        className="w-1.5 h-1.5 rounded-full bg-blue-400/60"
                        animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1.2, 0.8] }}
                        transition={{
                          duration: 1.2,
                          repeat: Infinity,
                          delay: i * 0.2,
                        }}
                      />
                    ))}
                  </div>
                </motion.div>
              ) : (
                /* ── Form ── */
                <motion.div
                  key="form"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                >
                  <h1 className="text-[26px] font-bold text-white leading-tight tracking-tight">
                    Set new password
                  </h1>
                  <p className="mt-2 text-sm text-blue-200/40 leading-relaxed">
                    Choose a strong password for your RepoMind account.
                  </p>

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

                  {!token && !error && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="mt-5 rounded-xl border border-amber-500/20 bg-amber-500/[0.07] px-4 py-3 text-sm text-amber-300"
                    >
                      Invalid link.{' '}
                      <Link
                        to="/forgot-password"
                        className="underline underline-offset-2 hover:text-amber-200"
                      >
                        Request a new one
                      </Link>
                      .
                    </motion.div>
                  )}

                  <form
                    onSubmit={(e) => void handleSubmit(e)}
                    className="mt-7 space-y-5"
                  >
                    {/* New Password */}
                    <div>
                      <label
                        htmlFor="password"
                        className="block text-xs font-medium text-blue-200/50 mb-2 tracking-wide uppercase"
                      >
                        New Password
                      </label>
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
                            placeholder="Min. 8 characters"
                            autoComplete="new-password"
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
                              <span
                                className={`text-xs font-medium ${strength.text}`}
                              >
                                {strength.label}
                              </span>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Confirm Password */}
                    <div>
                      <label
                        htmlFor="confirm"
                        className="block text-xs font-medium text-blue-200/50 mb-2 tracking-wide uppercase"
                      >
                        Confirm Password
                      </label>
                      <GlowInput focused={focusedField === 'confirm'}>
                        <div className="relative">
                          <input
                            id="confirm"
                            type={showConfirm ? 'text' : 'password'}
                            required
                            value={confirm}
                            onChange={(e) => setConfirm(e.target.value)}
                            onFocus={() => setFocusedField('confirm')}
                            onBlur={() => setFocusedField(null)}
                            placeholder="Same as above"
                            autoComplete="new-password"
                            className={`${inputClass} pr-11 ${
                              passwordsMismatch
                                ? '!border-rose-500/30'
                                : passwordsMatch
                                ? '!border-emerald-500/30'
                                : ''
                            }`}
                          />
                          <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                            {passwordsMatch && (
                              <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ type: 'spring', stiffness: 400 }}
                              >
                                <Check className="w-4 h-4 text-emerald-400" />
                              </motion.div>
                            )}
                            <button
                              type="button"
                              tabIndex={-1}
                              onClick={() => setShowConfirm((v) => !v)}
                              className="text-slate-500 hover:text-blue-300 transition-colors"
                            >
                              {showConfirm ? (
                                <EyeOff className="w-4 h-4" />
                              ) : (
                                <Eye className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>
                      </GlowInput>
                      <AnimatePresence>
                        {passwordsMismatch && (
                          <motion.p
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="text-xs mt-1.5 text-rose-400 overflow-hidden"
                          >
                            Passwords don&apos;t match.
                          </motion.p>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Submit */}
                    <motion.button
                      type="submit"
                      disabled={submitting || !token}
                      className="w-full flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white text-sm font-semibold shadow-lg shadow-blue-600/20 transition-all duration-200 disabled:opacity-50 disabled:shadow-none mt-1"
                      whileHover={{
                        scale: 1.01,
                        boxShadow: '0 12px 40px rgba(59,130,246,0.25)',
                      }}
                      whileTap={{ scale: 0.98 }}
                    >
                      {submitting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          <span>Update Password</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </motion.button>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
