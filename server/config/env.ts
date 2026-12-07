import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const defaultAppUrl =
  process.env.NODE_ENV === 'production'
    ? 'https://repomind-ncsk.onrender.com'
    : 'http://localhost:3000';

function isLoopbackHost(hostname: string): boolean {
  return ['localhost', '127.0.0.1', '::1'].includes(hostname.toLowerCase());
}

function normalizeAppUrl(raw: string | undefined): string {
  const cleaned = (raw || defaultAppUrl)
    .trim()
    .replace(/^APP_URL\s*=\s*/i, '')
    .replace(/^['"]|['"]$/g, '')
    .replace(/\/+$/, '');
  try {
    const url = new URL(cleaned);
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error();
    if (process.env.NODE_ENV === 'production' && isLoopbackHost(url.hostname)) throw new Error();
    return url.origin;
  } catch {
    console.warn(`[RepoMind] APP_URL is invalid; OAuth callback URLs will use ${defaultAppUrl}.`);
    return defaultAppUrl;
  }
}

function normalizeGitHubCallbackUrl(raw: string | undefined, appUrl: string): string {
  const fallback = `${appUrl}/auth/github/callback`;
  const cleaned = (raw || '').trim().replace(/^['"]|['"]$/g, '');
  if (!cleaned) return '';

  try {
    const url = new URL(cleaned);
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error();
    if (process.env.NODE_ENV === 'production' && isLoopbackHost(url.hostname)) throw new Error();
    return url.toString();
  } catch {
    console.warn(`[RepoMind] GITHUB_CALLBACK_URL is invalid; using ${fallback}.`);
    return fallback;
  }
}

const globalWithSecret = globalThis as typeof globalThis & { __repomindJwtSecret?: string };

function getJwtSecret(): string {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16) {
    return process.env.JWT_SECRET.trim();
  }
  if (!globalWithSecret.__repomindJwtSecret) {
    globalWithSecret.__repomindJwtSecret = crypto.randomBytes(48).toString('hex');
    console.warn(
      '[RepoMind] JWT_SECRET not configured; generated an ephemeral runtime secret. Set JWT_SECRET in production.'
    );
  }
  return globalWithSecret.__repomindJwtSecret;
}

const appUrl = normalizeAppUrl(process.env.APP_URL);

export const env = {
  port: Number(process.env.PORT || 3000),
  nodeEnv: process.env.NODE_ENV || 'development',
  appUrl,
  mongodbUri: (process.env.MONGODB_URI || '').trim(),
  jwtSecret: getJwtSecret(),
  geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
  githubClientId: (process.env.GITHUB_CLIENT_ID || '').trim(),
  githubClientSecret: (process.env.GITHUB_CLIENT_SECRET || '').trim(),
  githubCallbackUrl: normalizeGitHubCallbackUrl(process.env.GITHUB_CALLBACK_URL, appUrl),
  githubLoginCallbackUrl: (process.env.GITHUB_LOGIN_CALLBACK_URL || '').trim(),
  githubFallbackToken: (process.env.GITHUB_TOKEN || '').trim(),
  // Email / SMTP (use a Google App Password for Gmail)
  smtpHost: (process.env.SMTP_HOST || 'smtp.gmail.com').trim(),
  smtpPort: Number(process.env.SMTP_PORT || 587),
  smtpUser: (process.env.SMTP_USER || '').trim(),
  smtpPass: (process.env.SMTP_PASS || '').trim(),
  smtpFrom: (process.env.SMTP_FROM || '').trim(),
};
