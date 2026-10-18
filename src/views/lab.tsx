// Offline-conversions lab: a noindexed test bench for click-ID capture.
// Captures gclid / gbraid / wbraid + UTMs from the landing URL, persists them for
// 90 days ONLY when the visitor has granted ad consent (otherwise they live in
// page memory and travel with a same-page form submit), and posts the lead to
// /api/lab/lead, which forwards it to a Google Sheet CRM via Apps Script.

// Inline client script. Kept dependency-free and small; rendered with
// dangerouslySetInnerHTML because Hono JSX escapes string children.
const LAB_JS = `
(function () {
  var KEY = "ff_click", TTL = 90 * 864e5; // Google Ads click IDs are only useful for ~90 days
  var q = new URLSearchParams(location.search);
  var consentGranted = function () { try { return localStorage.getItem("consent") === "granted"; } catch (e) { return false; } };
  var pick = function (k) { var v = q.get(k); return v && v.length <= 200 ? v : ""; };

  var fresh = null;
  if (pick("gclid") || pick("gbraid") || pick("wbraid")) {
    fresh = {
      gclid: pick("gclid"), gbraid: pick("gbraid"), wbraid: pick("wbraid"),
      utm_source: pick("utm_source"), utm_medium: pick("utm_medium"), utm_campaign: pick("utm_campaign"),
      landing_page: location.pathname, click_ts: new Date().toISOString()
    };
  }
  var stored = null;
  try { stored = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) {}
  if (stored && (Date.now() - Date.parse(stored.click_ts) > TTL)) { try { localStorage.removeItem(KEY); } catch (e) {} stored = null; }

  // Latest click wins (matches Google Ads last-click crediting of the click ID).
  var touch = fresh || stored, source = fresh ? "url" : stored ? "stored" : "none";
  var persist = function () { if (fresh && consentGranted()) { try { localStorage.setItem(KEY, JSON.stringify(fresh)); } catch (e) {} } };
  persist();
  // Consent granted later via the banner on this page: persist the click then.
  var acc = document.getElementById("consent-accept");
  if (acc) acc.addEventListener("click", function () { setTimeout(function () { persist(); render(); }, 0); });

  var $ = function (id) { return document.getElementById(id); };
  function render() {
    var granted = consentGranted();
    var rows = [
      ["gclid", touch && touch.gclid], ["gbraid", touch && touch.gbraid], ["wbraid", touch && touch.wbraid],
      ["utm_source", touch && touch.utm_source], ["utm_medium", touch && touch.utm_medium], ["utm_campaign", touch && touch.utm_campaign],
      ["click time", touch && touch.click_ts], ["came from", source === "url" ? "this page's URL" : source === "stored" ? "first-party storage (earlier click)" : "no ad click"],
      ["ad consent", granted ? "Granted: click IDs stored for 90 days" : "Not granted: kept in page memory only, nothing stored"]
    ];
    $("capture-state").innerHTML = rows.map(function (r) {
      return "<tr><th>" + r[0] + "</th><td><code>" + String(r[1] || "—").replace(/[<>&]/g, "") + "</code></td></tr>";
    }).join("");
  }
  render();

  var form = $("lab-form");
  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var fd = new FormData(form), granted = consentGranted();
    var body = {
      first_name: fd.get("first_name"), email: fd.get("email"), phone: fd.get("phone"), interest: fd.get("interest"),
      website: fd.get("website"), // honeypot
      gclid: touch ? touch.gclid : "", gbraid: touch ? touch.gbraid : "", wbraid: touch ? touch.wbraid : "",
      utm_source: touch ? touch.utm_source : "", utm_medium: touch ? touch.utm_medium : "", utm_campaign: touch ? touch.utm_campaign : "",
      landing_page: touch ? touch.landing_page : location.pathname, click_ts: touch ? touch.click_ts : "",
      id_source: source, consent_ad_user_data: granted ? "Granted" : "Denied"
    };
    $("lab-submit").disabled = true;
    fetch("/api/lab/lead", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (!res.ok) throw new Error(res.j.error || "failed");
        // Enhanced conversions: user data goes to the dataLayer ONLY with consent; the
        // Google Ads tag in GTM hashes it (SHA-256) before sending.
        var evt = { event: "lab_lead_submit", lead_id: res.j.lead_id, click_id_present: !!(body.gclid || body.gbraid || body.wbraid) };
        if (granted) evt.user_data = { email: body.email, phone_number: body.phone || undefined };
        window.dataLayer = window.dataLayer || []; window.dataLayer.push(evt);
        form.style.display = "none"; // .form sets display, which overrides the hidden attribute
        $("lab-result").hidden = false;
        $("lab-lead-id").textContent = res.j.lead_id;
      })
      .catch(function (e) { $("lab-error").textContent = "Couldn't submit: " + e.message; $("lab-submit").disabled = false; });
  });
})();
`;

export function LabOfflineConversionsPage(props: { configured: boolean }) {
  const t = Date.now().toString(36).toUpperCase();
  return (
    <section class="section prose" style="border-top:none">
      <div class="wrap">
        <p><code>LAB · noindexed test bench · demo data only</code></p>
        <h1>Offline conversion capture lab</h1>
        <p>
          This page captures Google Ads click IDs (<code>gclid</code>, <code>gbraid</code>, <code>wbraid</code>) from
          the landing URL and attaches them to a lead. The lead goes to a Google Sheet CRM, where it moves from
          Lead to Appointment to Sale. That sheet generates the files Google Ads imports, so the
          conversions that happen offline are credited back to the ad click.
        </p>
        <p>
          <strong>Please use test data only.</strong> Submissions go to a demo spreadsheet.
          {props.configured ? null : <> The demo backend isn't connected yet, so submissions will fail.</>}
        </p>

        <h2>1. Simulate an ad click</h2>
        <ul>
          <li><a href={`/lab/offline-conversions?gclid=TeSt-GCLID-${t}&utm_source=google&utm_medium=cpc&utm_campaign=lab_search`}>Search ad click (gclid)</a></li>
          <li><a href={`/lab/offline-conversions?gbraid=TeSt-GBRAID-${t}&utm_source=google&utm_medium=cpc&utm_campaign=lab_ios_app`}>iOS app-to-web click (gbraid only)</a></li>
          <li><a href={`/lab/offline-conversions?wbraid=TeSt-WBRAID-${t}&utm_source=google&utm_medium=cpc&utm_campaign=lab_ios_web`}>iOS web-to-web click (wbraid only)</a></li>
          <li><a href="/lab/offline-conversions">No ad click (direct visit)</a></li>
        </ul>
        <p>
          Accept or decline the cookie banner to see how consent changes what's kept. A click ID is <em>stored</em> for
          90 days only with consent. Without consent it lives in this page's memory and travels with a submit from this page.
        </p>

        <h2>2. What was captured</h2>
        <div class="data-table"><table><tbody id="capture-state"></tbody></table></div>

        <h2>3. Submit a test lead</h2>
        <form id="lab-form" class="form">
          <label>First name<input name="first_name" required maxlength={60} /></label>
          <label>Email<input name="email" type="email" required maxlength={200} /></label>
          <label>Phone (optional)<input name="phone" type="tel" maxlength={30} /></label>
          <label>Interested in
            <select name="interest">
              <option>Kitchen remodel</option><option>Bathroom remodel</option><option>Roof replacement</option>
            </select>
          </label>
          <label style="position:absolute;left:-9999px" aria-hidden="true">Website<input name="website" tabindex={-1} autocomplete="off" /></label>
          <button id="lab-submit" class="btn primary" type="submit">Submit test lead</button>
          <p id="lab-error" class="muted"></p>
        </form>
        <div id="lab-result" class="notice ok" hidden>
          Lead <strong id="lab-lead-id"></strong> recorded. In the CRM sheet it starts at <em>Lead</em>; moving it to
          Appointment or Sale queues an offline conversion for the next upload file.
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: LAB_JS }} />
    </section>
  );
}
