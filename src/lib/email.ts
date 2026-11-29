import "server-only";

type Email = {
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
};

export const notifyEmail = () => process.env.NOTIFY_EMAIL?.trim() || null;

/** Sends through Resend. Returns false (and sends nothing) when not configured or on failure. */
export async function sendEmail({ to, subject, text, replyTo }: Email) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();
  if (!apiKey || !from) return false;

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject, text, reply_to: replyTo ?? notifyEmail() ?? undefined }),
    });
    if (!response.ok) console.error(`Resend error ${response.status}`);
    return response.ok;
  } catch {
    console.error("Resend request failed");
    return false;
  }
}
