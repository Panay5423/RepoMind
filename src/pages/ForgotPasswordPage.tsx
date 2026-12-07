import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Loader2, Mail, Send, Sparkles } from 'lucide-react';
import { api } from '../lib/api.ts';

/* ───── Background elements (shared aesthetic) ───── */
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

/* ───── Main Page ───── */
export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [focused, setFocused] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.auth.forgotPassword({ email: email.trim().toLowerCase() });
      setSent(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Something went wrong. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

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
          className="text-sm text-blue-300/60 hover:text-blue-200 transition-colors flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to sign in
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
              {sent ? (
                /* ── Success State ── */
                <motion.div
                  key="sent"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.4 }}
                  className="text-center py-6"
                >
                  {/* Animated icon */}
                  <motion.div
                    className="w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-500/10 to-indigo-500/10 border border-blue-500/20 flex items-center justify-center mx-auto mb-6"
                    initial={{ scale: 0, rotate: -10 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{
                      type: 'spring',
                      stiffness: 300,
                      damping: 20,
                      delay: 0.15,
                    }}
                  >
                    <motion.div
                      animate={{ y: [0, -3, 0] }}
                      transition={{
                        duration: 2.5,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                    >
                      <Mail className="w-8 h-8 text-blue-400" />
                    </motion.div>
                  </motion.div>

                  <motion.h1
                    className="text-2xl font-bold text-white mb-3"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.25 }}
                  >
                    Check your inbox
                  </motion.h1>
                  <motion.p
                    className="text-sm text-blue-200/40 leading-relaxed mb-2"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.35 }}
                  >
                    If <span className="text-blue-300/70 font-medium">{email}</span> is
                    linked to a RepoMind account, we&apos;ve sent a password reset link.
                  </motion.p>
                  <motion.p
                    className="text-xs text-slate-600 mb-7"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                  >
                    Expires in{' '}
                    <span className="text-blue-400/60 font-medium">1 hour</span>.
                    Didn&apos;t get it?{' '}
                    <button
                      onClick={() => setSent(false)}
                      className="text-blue-400/70 hover:text-blue-300 underline underline-offset-2 transition-colors"
                    >
                      Try again
                    </button>
                    .
                  </motion.p>

                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                  >
                    <Link
                      to="/auth"
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white text-sm font-semibold shadow-lg shadow-blue-600/20 transition-all duration-200"
                    >
                      Return to sign in
                    </Link>
                  </motion.div>
                </motion.div>
              ) : (
                /* ── Form State ── */
                <motion.div
                  key="form"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.3 }}
                >
                  <h1 className="text-[26px] font-bold text-white leading-tight tracking-tight">
                    Forgot password?
                  </h1>
                  <p className="mt-2 text-sm text-blue-200/40 leading-relaxed">
                    Enter the email linked to your account and we&apos;ll send you a reset
                    link.
                  </p>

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

                  <form
                    onSubmit={(e) => void handleSubmit(e)}
                    className="mt-7 space-y-5"
                  >
                    <div>
                      <label
                        htmlFor="email"
                        className="block text-xs font-medium text-blue-200/50 mb-2 tracking-wide uppercase"
                      >
                        Email Address
                      </label>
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
                            />
                          )}
                        </AnimatePresence>
                        <input
                          id="email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          onFocus={() => setFocused(true)}
                          onBlur={() => setFocused(false)}
                          placeholder="you@company.dev"
                          autoComplete="email"
                          className="relative w-full rounded-xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-sm px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500/50 focus:bg-white/[0.05] transition-all duration-200"
                        />
                      </div>
                    </div>

                    <motion.button
                      type="submit"
                      disabled={submitting}
                      className="w-full flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white text-sm font-semibold shadow-lg shadow-blue-600/20 transition-all duration-200 disabled:opacity-50 disabled:shadow-none"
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
                          <Send className="w-4 h-4" />
                          <span>Send Reset Link</span>
                        </>
                      )}
                    </motion.button>
                  </form>

                  <p className="mt-6 text-center text-sm text-slate-600">
                    Remembered it?{' '}
                    <Link
                      to="/auth"
                      className="text-blue-400/70 hover:text-blue-300 transition-colors"
                    >
                      Sign in
                    </Link>
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
