import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from '../models/store.ts';
import { signAuthToken, type AuthenticatedRequest } from '../middleware/auth.ts';
import { env } from '../config/env.ts';
import {
  buildGitHubOAuthUrl,
  exchangeGitHubCode,
  isGitHubOAuthConfigured,
  resolveOAuthMessageOrigin,
} from '../services/github/githubService.ts';
import type { PublicUser } from '../../shared/types.ts';

function toPublicUser(u: {
  id: string;
  name: string;
  email: string;
  githubAccessToken?: string;
  githubUsername?: string;
  githubAvatarUrl?: string;
  createdAt: string;
}): PublicUser {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    githubConnected: Boolean(u.githubAccessToken),
    githubUsername: u.githubUsername,
    githubAvatarUrl: u.githubAvatarUrl,
    createdAt: u.createdAt,
  };
}

export async function register(req: Request, res: Response): Promise<void> {
  try {
    const { name, email, password } = req.body as {
      name?: string;
      email?: string;
      password?: string;
    };

    if (!name || name.trim().length < 2) {
      res.status(400).json({ error: 'Name must be at least 2 characters.' });
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (!password || password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters.' });
      return;
    }

    const existing = await db.findUserByEmail(email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await db.createUser({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      passwordHash,
    });

    const token = signAuthToken(user.id, user.email);
    res.status(201).json({ token, user: toPublicUser(user) });
  } catch (err) {
    console.error('[Auth] Register error:', err);
    res.status(500).json({ error: 'Unable to complete registration.' });
  }
}

export async function login(req: Request, res: Response): Promise<void> {
  try {
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = await db.findUserByEmail(email);
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signAuthToken(user.id, user.email);
    res.json({ token, user: toPublicUser(user) });
  } catch (err) {
    console.error('[Auth] Login error:', err);
    res.status(500).json({ error: 'Unable to sign in.' });
  }
}

export async function getMe(req: AuthenticatedRequest, res: Response): Promise<void> {
  res.json({ user: req.user });
}

/** Returns the GitHub OAuth URL to use as a login/signup entry point */
export async function getGitHubLoginUrl(req: Request, res: Response): Promise<void> {
  if (!isGitHubOAuthConfigured()) {
    res.status(400).json({
      error:
        'GitHub OAuth is not configured on this server (missing GITHUB_CLIENT_ID / GITHUB_CLIENT_SECRET).',
    });
    return;
  }
  // state carries purpose=github_login (no uid needed — user doesn't exist yet)
  const state = jwt.sign({
    purpose: 'github_login',
    nonce: crypto.randomBytes(32).toString('hex'),
    origin: resolveOAuthMessageOrigin(req.query.origin),
  }, env.jwtSecret, { expiresIn: '10m' });
  const url = buildGitHubOAuthUrl(state, true);
  res.json({ url });
}

export async function exchangeGitHubLoginTicket(req: Request, res: Response): Promise<void> {
  const ticket = req.body?.ticket;
  if (typeof ticket !== 'string' || !/^[a-f0-9]{64}$/.test(ticket)) {
    res.status(400).json({ error: 'Invalid or expired GitHub sign-in ticket.' });
    return;
  }
  const userId = await db.consumeOAuthTicket(ticket);
  if (!userId) {
    res.status(400).json({ error: 'GitHub sign-in ticket expired or has already been used.' });
    return;
  }
  const user = await db.findUserById(userId);
  if (!user) {
    res.status(401).json({ error: 'GitHub sign-in account no longer exists.' });
    return;
  }
  res.json({ token: signAuthToken(user.id, user.email), user: toPublicUser(user) });
}

/** OAuth callback for GitHub-as-login flow (creates account if first time, signs in otherwise) */
export async function handleGitHubLoginCallback(req: Request, res: Response): Promise<void> {
  let messageOrigin = env.appUrl;
  try {
    const signedState = String(req.query.state || '');
    const statePayload = jwt.verify(signedState, env.jwtSecret, { maxAge: '10m' }) as { origin?: string };
    messageOrigin = resolveOAuthMessageOrigin(statePayload.origin);
  } catch {
    // Keep the configured app origin for invalid or expired state.
  }

  const sendResult = (payload: Record<string, unknown>, message: string) => {
    res.send(`<!doctype html>
<html>
  <head><title>RepoMind GitHub Sign-In</title></head>
  <body style="background:#0B0F19;color:#F8FAFC;font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;">
    <div style="text-align:center;max-width:420px;padding:24px;border:1px solid rgba(255,255,255,0.1);border-radius:12px;background:#111827;">
      <p style="font-size:15px;margin:0 0 12px 0;">${message}</p>
      <p style="font-size:13px;color:#94A3B8;margin:0;">You may close this window if it does not close automatically.</p>
    </div>
    <script>
      try {
        if (window.opener) {
          window.opener.postMessage(${JSON.stringify(payload)}, ${JSON.stringify(messageOrigin)});
          window.close();
        } else {
          window.location.href = '/dashboard';
        }
      } catch (e) {}
    </script>
  </body>
</html>`);
  };

  try {
    if (req.query.error) {
      sendResult({ type: 'GITHUB_LOGIN_ERROR', error: 'GitHub authorization was cancelled or denied.' }, 'GitHub sign-in was cancelled.');
      return;
    }
    const code = String(req.query.code || '');
    const state = String(req.query.state || '');
    if (!code || !state) {
      sendResult(
        { type: 'GITHUB_LOGIN_ERROR', error: 'Missing authorization code or state.' },
        'GitHub authorization was cancelled.'
      );
      return;
    }

    const decoded = jwt.verify(state, env.jwtSecret, { maxAge: '10m' }) as { purpose?: string; nonce?: string };
    if (decoded.purpose !== 'github_login' || !decoded.nonce) {
      sendResult(
        { type: 'GITHUB_LOGIN_ERROR', error: 'Invalid OAuth state.' },
        'Invalid or expired authorization state.'
      );
      return;
    }

    const gh = await exchangeGitHubCode(code, true);

    // Find existing user by GitHub username, or by any account that has connected this GitHub
    let user = await db.findUserByGithubUsername(gh.username);

    if (!user) {
      // Auto-create account using GitHub profile
      const dummyHash = await bcrypt.hash(gh.accessToken + env.jwtSecret, 10);
      user = await db.createUser({
        name: gh.name,
        email: `${gh.username}@github.oauth`, // placeholder — not a real email
        passwordHash: dummyHash,
        githubAccessToken: gh.accessToken,
        githubUsername: gh.username,
        githubAvatarUrl: gh.avatarUrl,
      });
    } else {
      // Update the access token
      user = (await db.updateUser(user.id, {
        githubAccessToken: gh.accessToken,
        ...(user.email.toLowerCase() === 'engineer@repomind.dev' ? { name: gh.name } : {}),
        githubAvatarUrl: gh.avatarUrl,
      })) ?? user;
    }

    const ticket = await db.createOAuthTicket(user.id, Date.now() + 60_000);
    sendResult(
      { type: 'GITHUB_LOGIN_SUCCESS', ticket, githubUsername: gh.username },
      `Signed in as @${gh.username}.`
    );
  } catch (err) {
    console.error('[Auth] GitHub login callback error:', err);
    sendResult(
      {
        type: 'GITHUB_LOGIN_ERROR',
        error: err instanceof Error ? err.message : 'GitHub sign-in failed.',
      },
      'GitHub sign-in failed. Please try again.'
    );
  }
}

export async function demoLogin(_req: Request, res: Response): Promise<void> {
  try {
    const demoEmail = 'engineer@repomind.dev';
    let user = await db.findUserByEmail(demoEmail);
    if (!user) {
      const passwordHash = await bcrypt.hash('RepoMindDemo!2026', 10);
      user = await db.createUser({
        name: 'Alex Rivera',
        email: demoEmail,
        passwordHash,
      });
    }
    const token = signAuthToken(user.id, user.email);
    res.json({ token, user: toPublicUser(user) });
  } catch (err) {
    console.error('[Auth] Demo login error:', err);
    res.status(500).json({ error: 'Unable to initialize workspace session.' });
  }
}

import crypto from 'crypto';
import { sendPasswordResetEmail } from '../services/email/emailService.ts';

/** POST /api/auth/forgot-password  — sends a reset link by email */
export async function forgotPassword(req: Request, res: Response): Promise<void> {
  // Always return 200 to prevent user enumeration
  const genericOk = { ok: true, message: 'If that email exists, a reset link has been sent.' };

  try {
    const { email } = req.body as { email?: string };
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.json(genericOk);
      return;
    }

    const user = await db.findUserByEmail(email.trim().toLowerCase());
    if (!user) {
      res.json(genericOk);
      return;
    }

    // Generate a secure random token (hex, 48 bytes → 96 chars)
    const resetToken = crypto.randomBytes(48).toString('hex');
    const expiry = new Date(Date.now() + 60 * 60 * 1000).toISOString(); // 1 hour

    await db.updateUser(user.id, {
      passwordResetToken: resetToken,
      passwordResetExpiry: expiry,
    });

    const resetUrl = `${env.appUrl}/reset-password?token=${resetToken}`;

    try {
      await sendPasswordResetEmail({ to: user.email, name: user.name, resetUrl });
    } catch (mailErr) {
      console.error('[Auth] Failed to send reset email:', mailErr);
      res.status(503).json({
        error:
          'Email could not be sent. Check SMTP_USER and SMTP_PASS in your .env file.',
      });
      return;
    }

    res.json(genericOk);
  } catch (err) {
    console.error('[Auth] Forgot password error:', err);
    res.json(genericOk); // still return 200 to avoid enumeration
  }
}

/** POST /api/auth/reset-password  — validates token and sets new password */
export async function resetPassword(req: Request, res: Response): Promise<void> {
  try {
    const { token, password } = req.body as { token?: string; password?: string };

    if (!token || typeof token !== 'string' || token.length < 32) {
      res.status(400).json({ error: 'Invalid or missing reset token.' });
      return;
    }
    if (!password || password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters.' });
      return;
    }

    const user = await db.findUserByResetToken(token);
    if (!user) {
      res.status(400).json({ error: 'Reset link is invalid or has already been used.' });
      return;
    }

    if (!user.passwordResetExpiry || new Date(user.passwordResetExpiry) < new Date()) {
      // Invalidate the expired token
      await db.updateUser(user.id, {
        passwordResetToken: undefined,
        passwordResetExpiry: undefined,
      });
      res.status(400).json({ error: 'Reset link has expired. Please request a new one.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await db.updateUser(user.id, {
      passwordHash,
      passwordResetToken: undefined,
      passwordResetExpiry: undefined,
    });

    // Sign in automatically
    const authToken = signAuthToken(user.id, user.email);
    const updated = await db.findUserById(user.id);
    res.json({
      token: authToken,
      user: updated ? toPublicUser(updated) : toPublicUser(user),
    });
  } catch (err) {
    console.error('[Auth] Reset password error:', err);
    res.status(500).json({ error: 'Unable to reset password.' });
  }
}
