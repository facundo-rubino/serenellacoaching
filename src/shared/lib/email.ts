import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

type Email = {
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
};

export const notifyEmail = () => process.env.NOTIFY_EMAIL?.trim() || null;

let transport: Transporter | null = null;

function getTransport() {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return null;

  const port = Number(process.env.SMTP_PORT) || 465;
  transport ??= nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
  return transport;
}

/** Sends through the mailbox SMTP (Hostinger). Returns false (and sends nothing) when not configured or on failure. */
export async function sendEmail({ to, subject, text, replyTo }: Email) {
  const smtp = getTransport();
  if (!smtp) return false;

  try {
    await smtp.sendMail({
      from: process.env.EMAIL_FROM?.trim() || process.env.SMTP_USER,
      to,
      subject,
      text,
      replyTo: replyTo ?? notifyEmail() ?? undefined,
    });
    return true;
  } catch {
    console.error("SMTP send failed");
    return false;
  }
}
