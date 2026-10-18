// Transactional email via Resend (double opt-in, chat lead notifications).
export async function sendEmail(
  env: { RESEND_API_KEY?: string; SENDER_EMAIL: string },
  to: string, subject: string, html: string,
): Promise<{ ok: boolean; detail?: string }> {
  if (!env.RESEND_API_KEY) return { ok: false, detail: "RESEND_API_KEY not set" };
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: `Marcus Hernandez <${env.SENDER_EMAIL}>`, to: [to], subject, html }),
  });
  return res.ok ? { ok: true } : { ok: false, detail: `resend ${res.status}: ${await res.text()}` };
}
