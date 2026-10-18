/**
 * marcushq lead notifier — emails chat-assistant leads to the script owner (no Resend, no DNS).
 * Standalone Apps Script deployed as a web app (Execute as: me, Access: anyone).
 * The Worker (src/email.ts → notifyOwner) POSTs { token, subject, html }; the token lives in
 * Script Property NOTIFY_TOKEN and in the Worker secret LEAD_NOTIFY_TOKEN, never in the browser.
 * Email only ever goes to the account the script runs as, so a leaked URL can't send mail elsewhere.
 */
const VERSION = 1; // "ping" returns it, so you can confirm which code the web app runs

function doPost(e) {
  try {
    const req = JSON.parse(e.postData.contents);
    const expected = PropertiesService.getScriptProperties().getProperty('NOTIFY_TOKEN');
    if (!expected || req.token !== expected) return out_({ ok: false, error: 'unauthorized' });
    if (req.action === 'ping') return out_({ ok: true, version: VERSION });
    MailApp.sendEmail({
      to: Session.getEffectiveUser().getEmail(),
      subject: String(req.subject || 'New lead').slice(0, 150),
      htmlBody: String(req.html || '').slice(0, 20000),
    });
    return out_({ ok: true });
  } catch (err) {
    return out_({ ok: false, error: String((err && err.message) || err) });
  }
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** Run once from the editor to grant the send-email permission before deploying. */
function authorize() { MailApp.getRemainingDailyQuota(); }
