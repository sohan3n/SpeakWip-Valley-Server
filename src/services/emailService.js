import { Resend } from "resend";
import { env } from "./../config/env.js";

const resend = env.resendApiKey ? new Resend(env.resendApiKey) : null;

export async function sendVerificationEmail({ to, name, verificationUrl }) {
  // Safe dev fallback so local development never blocks without an SMTP/API key
  if (!resend) {
    console.log(
      `[DEV EMAIL] Verify ${to} (${name}): ${verificationUrl}`
    );
    return { sent: false, devLogged: true };
  }

  await resend.emails.send({
    from: env.fromEmail,
    to,
    subject: "Verify your Speakwip Valley account",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto;">
        <h2 style="color: #1B4332;">Welcome to Speakwip Valley, ${name}!</h2>
        <p>Please verify your email address to complete your account setup:</p>
        <p>
          <a href="${verificationUrl}"
             style="display:inline-block;padding:10px 18px;background:#1B4332;color:#FAF8F3;text-decoration:none;border-radius:6px;">
            Verify Email
          </a>
        </p>
        <p style="font-size:12px;color:#5C615A;">This link expires in 24 hours.</p>
      </div>
    `,
  });

  return { sent: true, devLogged: false };
}