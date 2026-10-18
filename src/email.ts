// Notifications to Marcus (chat leads) via an Apps Script web app (apps-script/lead-notify.gs):
// it emails only its owner, so no sending domain has to be verified.
export async function notifyOwner(
  env: { LEAD_NOTIFY_WEBHOOK?: string; LEAD_NOTIFY_TOKEN?: string },
  subject: string, html: string,
): Promise<{ ok: boolean; detail?: string }> {
  if (!env.LEAD_NOTIFY_WEBHOOK || !env.LEAD_NOTIFY_TOKEN) return { ok: false, detail: "lead notifier not configured" };
  const res = await fetch(env.LEAD_NOTIFY_WEBHOOK, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token: env.LEAD_NOTIFY_TOKEN, subject, html }),
    redirect: "follow", // Apps Script answers via a 302 to googleusercontent.com
  });
  const out = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
  return res.ok && out.ok ? { ok: true } : { ok: false, detail: `apps script ${res.status}: ${out.error ?? "no JSON"}` };
}

// Transactional email to visitors via Resend (double opt-in on the contact page, currently off).
// Needs the sending domain verified in Resend before it can work.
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
