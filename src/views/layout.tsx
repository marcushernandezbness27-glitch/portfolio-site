import type { Child } from "hono/jsx";
import { CONTACT_ENABLED } from "../content";
import { ChatWidget } from "./chat-widget";

export type LayoutProps = {
  title: string;
  description: string;
  path: string; // route path, used for canonical + active nav
  baseUrl: string;
  gtmId?: string;
  jsonLd?: object;
  dlEvent?: string; // server-decided dataLayer event pushed on this page view
  noindex?: boolean; // lab/test pages: keep out of search results
  chat?: boolean; // show the chat assistant widget (CHAT_ENABLED)
  children?: Child;
};

const NAV: readonly (readonly [string, string])[] = [
  ["/work", "Work"],
  ["/services", "Services"],
  ["/analytics", "Analytics"],
  ["/about", "About"],
  ["/colophon", "Colophon"],
  ...(CONTACT_ENABLED ? [["/contact", "Contact"] as const] : []),
];

// Runs before paint: applies the stored theme to avoid a flash of wrong theme.
const THEME_BOOT_JS = `
(function(){try{var t=localStorage.getItem("theme");if(t)document.documentElement.setAttribute("data-theme",t);}catch(e){}})();
`;

// Consent mode v2 — MUST run before the GTM snippet. Defaults everything to
// denied; a previously stored "accepted" choice is re-applied immediately so
// returning visitors don't need the banner again. Tags in GTM carry consent
// checks and only fire once granted.
const CONSENT_BOOT_JS = `
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag("consent","default",{ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied",analytics_storage:"denied",wait_for_update:500});
(function(){try{
  var c = localStorage.getItem("consent");
  if (c === "granted") gtag("consent","update",{ad_storage:"granted",ad_user_data:"granted",ad_personalization:"granted",analytics_storage:"granted"});
}catch(e){}})();
`;

// Banner handlers: choice stored, consent updated, banner dismissed. A
// "consent_choice" dataLayer event lets GTM react (e.g., fire queued tags).
const CONSENT_BANNER_JS = `
(function(){
  var banner = document.getElementById("consent-banner");
  if (!banner) return;
  var stored = null;
  try { stored = localStorage.getItem("consent"); } catch (e) {}
  if (stored === null) banner.removeAttribute("hidden");
  function choose(v){
    try { localStorage.setItem("consent", v); } catch (e) {}
    if (v === "granted") gtag("consent","update",{ad_storage:"granted",ad_user_data:"granted",ad_personalization:"granted",analytics_storage:"granted"});
    dataLayer.push({event:"consent_choice", consent_state:v});
    banner.setAttribute("hidden","");
  }
  document.getElementById("consent-accept").addEventListener("click", function(){ choose("granted"); });
  document.getElementById("consent-decline").addEventListener("click", function(){ choose("denied"); });
})();
`;

// Enhance-only client JS: live visitor poll + scroll reveal + theme toggle.
const CLIENT_JS = `
(function () {
  var nt = document.getElementById("nav-toggle");
  var nav = document.getElementById("site-nav");
  if (nt && nav) {
    nt.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      nt.classList.toggle("open", open);
      nt.setAttribute("aria-expanded", open ? "true" : "false");
      nt.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
  }
  var tt = document.getElementById("theme-toggle");
  if (tt) {
    tt.addEventListener("click", function () {
      var root = document.documentElement;
      var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("theme", next); } catch (e) {}
    });
  }
  var el = document.getElementById("live-count");
  if (el) {
    var tick = function () {
      fetch("/api/metrics/live").then(function (r) { return r.json(); }).then(function (d) {
        el.textContent = d.active;
      }).catch(function () {});
    };
    tick();
    setInterval(tick, 15000);
  }
  // External links open in a new tab (also keeps the page alive so GTM's
  // outbound-click tag always gets its beacon out).
  document.querySelectorAll('a[href^="http"]').forEach(function (a) {
    if (a.hostname !== location.hostname) {
      a.target = "_blank";
      a.rel = "noopener";
    }
  });
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.1 });
    document.querySelectorAll(".reveal").forEach(function (n) { io.observe(n); });
  }
})();
`;

export function Layout(props: LayoutProps) {
  const canonical = props.baseUrl + props.path;
  // GTM must be injected via dangerouslySetInnerHTML — Hono JSX HTML-escapes
  // string children, which breaks inline JS (known gotcha from prior builds).
  const gtm = props.gtmId
    ? `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${props.gtmId}');`
    : "";
  return (
    <html lang="en" data-theme="dark">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{props.title}</title>
        <meta name="description" content={props.description} />
        <link rel="canonical" href={canonical} />
        {props.noindex ? <meta name="robots" content="noindex, nofollow" /> : null}
        <meta property="og:title" content={props.title} />
        <meta property="og:description" content={props.description} />
        <meta property="og:url" content={canonical} />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="alternate icon" type="image/png" href="/favicon-32.png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <meta name="theme-color" content="#0b0f14" />
        <link rel="stylesheet" href="/styles.css" />
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_JS }} />
        <script dangerouslySetInnerHTML={{ __html: CONSENT_BOOT_JS }} />
        {gtm ? <script dangerouslySetInnerHTML={{ __html: gtm }} /> : null}
        {props.dlEvent ? (
          <script dangerouslySetInnerHTML={{ __html: `dataLayer.push(${JSON.stringify({ event: props.dlEvent })});` }} />
        ) : null}
        {props.jsonLd ? (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(props.jsonLd) }}
          />
        ) : null}
      </head>
      <body>
        {props.gtmId ? (
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${props.gtmId}`}
              height="0"
              width="0"
              style="display:none;visibility:hidden"
            ></iframe>
          </noscript>
        ) : null}
        <div class={`page-bg bg-${props.path === "/" ? "home" : (props.path.split("/")[1] ?? "home")}`} aria-hidden="true">
          <div class="ring"></div>
          <div class="orb a"></div>
          <div class="orb b"></div>
          <div class="motif"></div>
        </div>
        <header class="site-header">
          <div class="wrap">
            <a class="brand" href="/">MARCUS·HQ</a>
            <nav id="site-nav" class="nav">
              {NAV.map(([href, label]) => (
                <a href={href} class={props.path.startsWith(href) ? "active" : ""}>
                  {label}
                </a>
              ))}
            </nav>
            <div class="header-right">
              <span class="live-badge" title="Visitors on this site right now — counted by this site's own edge instrumentation">
                <span class="live-dot"></span>
                <span id="live-count">–</span> live
              </span>
              <button id="theme-toggle" class="theme-toggle" aria-label="Toggle dark/light theme" title="Toggle theme">◐</button>
              <button id="nav-toggle" class="nav-toggle" aria-label="Open menu" aria-expanded="false" aria-controls="site-nav">
                <span></span>
                <span></span>
              </button>
            </div>
          </div>
        </header>
        <main>{props.children}</main>
        {CONTACT_ENABLED && !props.path.startsWith("/contact") && !props.path.startsWith("/confirm") ? (
          <section class="cta-banner">
            <div class="wrap">
              <h2>Have a system that needs building?</h2>
              <p>Pipelines, dashboards, automation, or tracking — tell me what's broken or missing, and I'll tell you honestly whether I'm the right person to build it.</p>
              <a class="btn primary" href="/contact">Book an intro call</a>
            </div>
          </section>
        ) : null}
        <footer class="site-footer">
          <div class="wrap">
            <div>
              <div>Marcus Hernandez — data, automation &amp; tracking systems.</div>
              <div class="mono">
                <a href="https://github.com/marcushernandezbness27-glitch">GitHub</a>
                {CONTACT_ENABLED ? <>{" · "}<a href="/contact">Book an intro call</a></> : null}
              </div>
            </div>
            <div class="mono">
              This site tracks itself — with consent.{" "}
              <a href="/colophon">How it works →</a>
            </div>
          </div>
        </footer>
        <div id="consent-banner" class="consent-banner" hidden>
          <div class="wrap">
            <p>
              This site tracks itself — it's part of the portfolio. Analytics and
              ad-platform tags stay <strong>off</strong> until you allow them.{" "}
              <a href="/colophon">See exactly what fires →</a>
            </p>
            <div class="consent-actions">
              <button id="consent-accept" class="btn primary">Allow tracking</button>
              <button id="consent-decline" class="btn">Decline</button>
            </div>
          </div>
        </div>
        {props.chat ? <ChatWidget /> : null}
        <script dangerouslySetInnerHTML={{ __html: CLIENT_JS }} />
        <script dangerouslySetInnerHTML={{ __html: CONSENT_BANNER_JS }} />
      </body>
    </html>
  );
}
