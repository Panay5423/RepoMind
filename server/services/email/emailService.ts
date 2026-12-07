import nodemailer, { type Transporter } from 'nodemailer';
import { env } from '../../config/env.ts';

let transporter: Transporter | null = null;

function getTransporter(): Transporter {
  if (transporter) return transporter;

  if (!env.smtpUser || !env.smtpPass) {
    throw new Error(
      'Email is not configured. Add SMTP_USER and SMTP_PASS (Google App Password) to your .env file.'
    );
  }

  transporter = nodemailer.createTransport({
    host: env.smtpHost,
    port: env.smtpPort,
    secure: env.smtpPort === 465,
    auth: {
      user: env.smtpUser,
      pass: env.smtpPass,
    },
  });

  return transporter;
}

export async function sendPasswordResetEmail(params: {
  to: string;
  name: string;
  resetUrl: string;
}): Promise<void> {
  const { to, name, resetUrl } = params;
  const from = env.smtpFrom || env.smtpUser;

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Reset your RepoMind password</title>
</head>
<body style="margin:0;padding:0;background:#0B0F19;font-family:system-ui,-apple-system,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0B0F19;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="520" cellpadding="0" cellspacing="0" style="background:#111827;border:1px solid rgba(255,255,255,0.08);border-radius:16px;overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="padding:32px 40px 24px;border-bottom:1px solid rgba(255,255,255,0.06);">
              <span style="font-size:22px;font-weight:700;color:#ffffff;letter-spacing:-0.5px;">RepoMind</span>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:36px 40px;">
              <h1 style="margin:0 0 12px;font-size:22px;font-weight:600;color:#f8fafc;">Reset your password</h1>
              <p style="margin:0 0 8px;font-size:14px;color:#94a3b8;line-height:1.6;">
                Hi ${name},
              </p>
              <p style="margin:0 0 28px;font-size:14px;color:#94a3b8;line-height:1.6;">
                We received a request to reset the password for your RepoMind account. Click the button below to choose a new password. This link expires in <strong style="color:#e2e8f0;">1 hour</strong>.
              </p>
              <a href="${resetUrl}"
                style="display:inline-block;padding:13px 28px;background:#2563eb;color:#ffffff;text-decoration:none;border-radius:10px;font-size:14px;font-weight:600;letter-spacing:0.01em;">
                Reset Password
              </a>
              <p style="margin:28px 0 0;font-size:12px;color:#64748b;line-height:1.6;">
                If you didn't request this, you can safely ignore this email — your password won't change.<br/>
                Or copy this URL into your browser:<br/>
                <span style="color:#3b82f6;word-break:break-all;">${resetUrl}</span>
              </p>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding:20px 40px;border-top:1px solid rgba(255,255,255,0.06);">
              <p style="margin:0;font-size:12px;color:#475569;">
                © ${new Date().getFullYear()} RepoMind · AI-powered code intelligence
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `Hi ${name},\n\nReset your RepoMind password by visiting the link below (expires in 1 hour):\n\n${resetUrl}\n\nIf you didn't request this, ignore this email.\n\n— RepoMind`;

  await getTransporter().sendMail({
    from: `"RepoMind" <${from}>`,
    to,
    subject: 'Reset your RepoMind password',
    text,
    html,
  });
}
