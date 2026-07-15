// Instrument Panel design system — dark-first control room.
// One electric accent, monospace data, clean sans body, glow on live metrics.
// Served at /styles.css from index.tsx (no external requests — self-contained).

export const STYLES = /* css */ `
:root {
  --bg: #0b0f14;
  --bg-raised: #11161d;
  --bg-inset: #0d1219;
  --line: #1f2937;
  --text: #e6edf3;
  --text-dim: #8b98a5;
  --accent: #00e5a0;
  --accent-dim: rgba(0, 229, 160, 0.12);
  --warn: #f5a623;
  --violet: #8b5cf6;
  --cyan: #22d3ee;
  --mono: ui-monospace, "Cascadia Code", "SF Mono", Menlo, Consolas, monospace;
  --sans: -apple-system, "Segoe UI", Inter, Roboto, "Helvetica Neue", sans-serif;
  --radius: 6px;
  --maxw: 72rem;
}

[data-theme="light"] {
  --bg: #f7f9fa;
  --bg-raised: #ffffff;
  --bg-inset: #eef1f4;
  --line: #d7dee5;
  --text: #101820;
  --text-dim: #5b6773;
  --accent: #00915f;
  --accent-dim: rgba(0, 145, 95, 0.10);
}

* { box-sizing: border-box; margin: 0; padding: 0; }

/* Background lives on html, body is transparent — otherwise the fixed
   negative-z page-bg layer would be hidden behind body's own background. */
html { scroll-behavior: smooth; background: var(--bg); }
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  *, *::before, *::after { animation: none !important; transition: none !important; }
}

body {
  background: transparent;
  color: var(--text);
  font-family: var(--sans);
  font-size: 1.0625rem;
  line-height: 1.65;
  -webkit-font-smoothing: antialiased;
}

.wrap { max-width: var(--maxw); margin: 0 auto; padding: 0 1.25rem; }

a { color: var(--accent); text-decoration: none; }
a:hover { text-decoration: underline; }

/* ---------- ambient page backgrounds (per-page generative art) ---------- */
/* Fixed, behind everything: two blurred color orbs + a slow conic sweep,
   with a per-page hue pairing. Theme-aware: softer in light mode. */
.page-bg { position: fixed; inset: 0; z-index: -1; overflow: hidden; pointer-events: none; }
.page-bg .orb {
  position: absolute; border-radius: 50%;
  filter: blur(110px); opacity: 0.32;
  width: 44vw; height: 44vw; min-width: 420px; min-height: 420px;
}
.page-bg .orb.a { top: -18%; right: -8%; }
.page-bg .orb.b { bottom: -22%; left: -10%; }
.page-bg .ring {
  position: absolute; top: 50%; left: 50%;
  width: 130vmax; height: 130vmax; transform: translate(-50%, -50%);
  background: conic-gradient(from 0deg,
    transparent 0deg, color-mix(in srgb, var(--accent) 6%, transparent) 40deg,
    transparent 90deg, transparent 200deg,
    color-mix(in srgb, var(--cyan) 5%, transparent) 250deg, transparent 300deg);
  animation: bg-spin 80s linear infinite;
  opacity: 0.6;
}
@keyframes bg-spin { to { transform: translate(-50%, -50%) rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .page-bg .ring { animation: none; } }
[data-theme="light"] .page-bg .orb { opacity: 0.16; }
[data-theme="light"] .page-bg .ring { opacity: 0.3; }

/* figurative motif layer — per-page inline SVG scene, no network requests */
.page-bg .motif {
  position: absolute; inset: 0;
  background-repeat: no-repeat;
  opacity: 0.9;
}
[data-theme="light"] .page-bg .motif { opacity: 0.5; }

/* home: hex-core network (edge nodes) — echoes the brand thumbnails */
.bg-home .motif {
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 800'%3E%3Cg stroke='rgba(0,229,160,0.10)' fill='none' stroke-width='2'%3E%3Cpolygon points='950,120 1010,155 1010,225 950,260 890,225 890,155'/%3E%3Cline x1='950' y1='190' x2='1150' y2='90'/%3E%3Cline x1='950' y1='190' x2='1120' y2='320'/%3E%3Cline x1='950' y1='190' x2='760' y2='110'/%3E%3Ccircle cx='1150' cy='90' r='10'/%3E%3Ccircle cx='1120' cy='320' r='10'/%3E%3Ccircle cx='760' cy='110' r='10'/%3E%3C/g%3E%3Cg stroke='rgba(34,211,238,0.08)' fill='none' stroke-width='2'%3E%3Cpolygon points='170,600 215,626 215,678 170,704 125,678 125,626'/%3E%3Cline x1='170' y1='652' x2='40' y2='560'/%3E%3Cline x1='170' y1='652' x2='320' y2='730'/%3E%3Ccircle cx='40' cy='560' r='8'/%3E%3Ccircle cx='320' cy='730' r='8'/%3E%3C/g%3E%3C/svg%3E");
  background-size: cover;
}

/* services: circuit-board traces */
.bg-services .motif {
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 800'%3E%3Cg stroke='rgba(34,211,238,0.09)' fill='none' stroke-width='2'%3E%3Cpath d='M60,700 L60,520 L220,520 L220,380 L400,380'/%3E%3Cpath d='M120,760 L120,600 L300,600 L300,470'/%3E%3Cpath d='M1140,80 L1140,240 L980,240 L980,380 L840,380'/%3E%3Cpath d='M1080,40 L1080,180 L920,180'/%3E%3Ccircle cx='400' cy='380' r='7'/%3E%3Ccircle cx='300' cy='470' r='7'/%3E%3Ccircle cx='840' cy='380' r='7'/%3E%3Ccircle cx='920' cy='180' r='7'/%3E%3C/g%3E%3Cg fill='rgba(139,92,246,0.10)'%3E%3Crect x='52' y='692' width='16' height='16'/%3E%3Crect x='112' y='752' width='16' height='16'/%3E%3Crect x='1132' y='72' width='16' height='16'/%3E%3Crect x='1072' y='32' width='16' height='16'/%3E%3C/g%3E%3C/svg%3E");
  background-size: cover;
}

/* work: radar / target rings with crosshair */
.bg-work .motif {
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 800'%3E%3Cg stroke='rgba(245,166,35,0.09)' fill='none' stroke-width='2'%3E%3Ccircle cx='1000' cy='190' r='60'/%3E%3Ccircle cx='1000' cy='190' r='110'/%3E%3Ccircle cx='1000' cy='190' r='165'/%3E%3Cline x1='1000' y1='0' x2='1000' y2='380'/%3E%3Cline x1='810' y1='190' x2='1190' y2='190'/%3E%3C/g%3E%3Cg stroke='rgba(0,229,160,0.10)' fill='none' stroke-width='2'%3E%3Ccircle cx='180' cy='640' r='40'/%3E%3Ccircle cx='180' cy='640' r='80'/%3E%3Cline x1='180' y1='545' x2='180' y2='735'/%3E%3Cline x1='85' y1='640' x2='275' y2='640'/%3E%3C/g%3E%3Ccircle cx='1000' cy='190' r='9' fill='rgba(245,166,35,0.22)'/%3E%3Ccircle cx='180' cy='640' r='7' fill='rgba(0,229,160,0.22)'/%3E%3C/svg%3E");
  background-size: cover;
}

/* about: signal waveform + contour path */
.bg-about .motif {
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 800'%3E%3Cg stroke='rgba(139,92,246,0.10)' fill='none' stroke-width='2'%3E%3Cpath d='M0,180 L180,180 L210,120 L250,240 L290,80 L330,280 L370,180 L560,180'/%3E%3Ccircle cx='560' cy='180' r='7'/%3E%3C/g%3E%3Cg stroke='rgba(34,211,238,0.08)' fill='none' stroke-width='2'%3E%3Cpath d='M640,700 L820,700 L850,650 L890,745 L930,620 L970,760 L1010,700 L1200,700'/%3E%3C/g%3E%3C/svg%3E");
  background-size: cover;
}

/* contact: coordinate crosshairs + connecting dashed path */
.bg-contact .motif {
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 800'%3E%3Cg stroke='rgba(0,229,160,0.10)' stroke-width='2'%3E%3Cline x1='150' y1='120' x2='150' y2='180'/%3E%3Cline x1='120' y1='150' x2='180' y2='150'/%3E%3Cline x1='1050' y1='620' x2='1050' y2='680'/%3E%3Cline x1='1020' y1='650' x2='1080' y2='650'/%3E%3C/g%3E%3Cpath d='M150,150 C400,300 800,500 1050,650' stroke='rgba(245,166,35,0.09)' fill='none' stroke-width='2' stroke-dasharray='6 10'/%3E%3Ccircle cx='150' cy='150' r='26' stroke='rgba(0,229,160,0.10)' fill='none' stroke-width='2'/%3E%3Ccircle cx='1050' cy='650' r='26' stroke='rgba(0,229,160,0.10)' fill='none' stroke-width='2'/%3E%3C/svg%3E");
  background-size: cover;
}

/* colophon: schematic — gear ticks + dashed bus lines */
.bg-colophon .motif {
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 800'%3E%3Cg stroke='rgba(34,211,238,0.09)' fill='none' stroke-width='2'%3E%3Ccircle cx='1030' cy='170' r='70'/%3E%3Ccircle cx='1030' cy='170' r='26'/%3E%3Cg%3E%3Cline x1='1030' y1='84' x2='1030' y2='104'/%3E%3Cline x1='1030' y1='236' x2='1030' y2='256'/%3E%3Cline x1='944' y1='170' x2='964' y2='170'/%3E%3Cline x1='1096' y1='170' x2='1116' y2='170'/%3E%3Cline x1='969' y1='109' x2='983' y2='123'/%3E%3Cline x1='1077' y1='217' x2='1091' y2='231'/%3E%3Cline x1='1091' y1='109' x2='1077' y2='123'/%3E%3Cline x1='983' y1='217' x2='969' y2='231'/%3E%3C/g%3E%3C/g%3E%3Cg stroke='rgba(0,229,160,0.08)' stroke-width='2' stroke-dasharray='10 8'%3E%3Cline x1='0' y1='660' x2='420' y2='660'/%3E%3Cline x1='0' y1='700' x2='340' y2='700'/%3E%3C/g%3E%3C/svg%3E");
  background-size: cover;
}

/* per-page hue pairings */
.bg-home .orb.a     { background: var(--accent); }
.bg-home .orb.b     { background: var(--cyan); }
.bg-services .orb.a { background: var(--cyan); }
.bg-services .orb.b { background: var(--violet); }
.bg-work .orb.a     { background: var(--warn); }
.bg-work .orb.b     { background: var(--accent); }
.bg-about .orb.a    { background: var(--violet); }
.bg-about .orb.b    { background: var(--cyan); }
.bg-contact .orb.a  { background: var(--accent); }
.bg-contact .orb.b  { background: var(--warn); }
.bg-colophon .orb.a { background: var(--cyan); }
.bg-colophon .orb.b { background: var(--accent); }
.bg-confirm .orb.a  { background: var(--accent); }
.bg-confirm .orb.b  { background: var(--cyan); }

/* translucent surfaces so the ambient art shows through */
.card, .metric, .callout, .notice {
  background: color-mix(in srgb, var(--bg-raised) 82%, transparent);
  backdrop-filter: blur(2px);
}

/* ---------- theme toggle ---------- */
.theme-toggle {
  background: none; border: 1px solid var(--line); border-radius: 999px;
  color: var(--text-dim); cursor: pointer;
  width: 2rem; height: 2rem; font-size: 1rem; line-height: 1;
}
.theme-toggle:hover { color: var(--accent); border-color: var(--accent); }

/* ---------- header ---------- */
.site-header {
  border-bottom: 1px solid var(--line);
  background: color-mix(in srgb, var(--bg) 85%, transparent);
  backdrop-filter: blur(8px);
  position: sticky; top: 0; z-index: 10;
}
.site-header .wrap {
  display: flex; align-items: center; justify-content: space-between;
  height: 3.5rem;
}
.brand { font-family: var(--mono); font-weight: 700; color: var(--text); letter-spacing: 0.02em; }
.brand:hover { text-decoration: none; color: var(--accent); }
.nav { display: flex; gap: 1.5rem; align-items: center; }
.nav a { color: var(--text-dim); font-size: 0.9375rem; }
.nav a:hover { color: var(--text); text-decoration: none; }
.nav a.active { color: var(--accent); }
.header-right { display: flex; align-items: center; gap: 0.9rem; }

/* hamburger (two bars → X). Hidden on desktop. */
.nav-toggle {
  display: none; position: relative;
  width: 2.25rem; height: 2.25rem;
  background: none; border: 1px solid var(--line); border-radius: 8px;
  cursor: pointer;
}
.nav-toggle span {
  position: absolute; left: 0.5rem; right: 0.5rem; height: 2px;
  background: var(--text); border-radius: 2px;
  transition: transform 0.25s ease, top 0.25s ease;
}
.nav-toggle span:nth-child(1) { top: 0.8rem; }
.nav-toggle span:nth-child(2) { top: 1.3rem; }
.nav-toggle.open span:nth-child(1) { top: 1.05rem; transform: rotate(45deg); }
.nav-toggle.open span:nth-child(2) { top: 1.05rem; transform: rotate(-45deg); }
.nav-toggle:hover { border-color: var(--accent); }
.nav-toggle:hover span { background: var(--accent); }

/* live badge in header */
.live-badge {
  font-family: var(--mono); font-size: 0.8125rem; color: var(--accent);
  display: inline-flex; align-items: center; gap: 0.4rem;
}
.live-dot {
  width: 7px; height: 7px; border-radius: 50%;
  background: var(--accent);
  box-shadow: 0 0 8px var(--accent);
  animation: pulse 2.4s ease-in-out infinite;
}
@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }

/* ---------- hero ---------- */
.hero { padding: 5.5rem 0 3.5rem; text-align: center; position: relative; }
.hero h1 {
  font-size: clamp(2.25rem, 5.5vw, 3.75rem);
  line-height: 1.08;
  letter-spacing: -0.02em;
  max-width: 46rem;
  margin: 0 auto;
}
.hero h1 .cursor {
  display: inline-block; width: 0.55em; height: 1em;
  background: var(--accent); vertical-align: -0.1em; margin-left: 0.08em;
  animation: blink 1.1s steps(1) infinite;
}
@keyframes blink { 50% { opacity: 0; } }
.hero .sub {
  margin: 1.25rem auto 0; color: var(--text-dim);
  font-size: 1.1875rem; max-width: 40rem;
}
.hero .cta-row { margin-top: 2rem; display: flex; gap: 0.875rem; flex-wrap: wrap; justify-content: center; }

.btn {
  display: inline-block; padding: 0.7rem 1.4rem;
  border-radius: var(--radius);
  font-weight: 600; font-size: 0.9375rem;
  border: 1px solid var(--line);
  color: var(--text);
  /* <button> elements keep the UA's light background unless reset — without
     this, "Decline" renders near-invisible in dark mode */
  background: transparent;
  font-family: var(--sans);
  cursor: pointer;
}
.btn:hover { text-decoration: none; border-color: var(--text-dim); }
.btn.primary {
  background: var(--accent); color: #04110c; border-color: var(--accent);
}
.btn.primary:hover { filter: brightness(1.1); }

/* ---------- metrics strip ---------- */
.metrics-strip {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
  gap: 1px; background: var(--line);
  border: 1px solid var(--line); border-radius: var(--radius);
  overflow: hidden; margin: 3rem 0;
}
.metric {
  background: var(--bg-raised); padding: 1.1rem 1.25rem;
}
.metric .value {
  font-family: var(--mono); font-size: 1.75rem; font-weight: 700;
  color: var(--accent);
  text-shadow: 0 0 18px var(--accent-dim);
}
.metric .label {
  color: var(--text-dim); font-size: 0.8125rem;
  text-transform: uppercase; letter-spacing: 0.08em; margin-top: 0.2rem;
}
.metrics-note {
  font-family: var(--mono); font-size: 0.8125rem; color: var(--text-dim);
  margin-top: -2rem; margin-bottom: 3rem;
}

/* ---------- sections / cards ---------- */
.section { padding: 3rem 0; border-top: 1px solid var(--line); }
.section > .wrap > h2, h2.section-title {
  font-family: var(--mono); font-size: 0.9375rem; color: var(--accent);
  text-transform: uppercase; letter-spacing: 0.14em; margin-bottom: 1.75rem;
  text-align: center;
}
.section > .wrap > p { margin-left: auto; margin-right: auto; text-align: center; }
.section h3 { font-size: 1.375rem; letter-spacing: -0.01em; }

.grid { display: grid; gap: 1.25rem; }
.grid.cols-2 { grid-template-columns: repeat(auto-fit, minmax(19rem, 1fr)); }
.grid.cols-3 { grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr)); }

.card {
  background: var(--bg-raised);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 1.5rem;
  display: flex; flex-direction: column; gap: 0.75rem;
}
.card:hover { border-color: color-mix(in srgb, var(--accent) 45%, var(--line)); }
.card-thumb {
  margin: -1.5rem -1.5rem 0; /* bleed to card edges above the padding */
  display: block; overflow: hidden;
  border-bottom: 1px solid var(--line);
  border-radius: var(--radius) var(--radius) 0 0;
  aspect-ratio: 2 / 1; background: var(--bg-inset);
}
.card-thumb img {
  width: 100%; height: 100%; object-fit: cover; display: block;
  transition: transform 0.3s ease;
}
.card:hover .card-thumb img { transform: scale(1.03); }
.card h3 a { color: var(--text); }
.card h3 a:hover { color: var(--accent); text-decoration: none; }
.card p { color: var(--text-dim); font-size: 0.9688rem; }
.card .links { margin-top: auto; display: flex; gap: 1rem; font-size: 0.9063rem; }

.svc-icon {
  width: 3.5rem; height: 3.25rem;
  filter: drop-shadow(0 0 10px color-mix(in srgb, currentColor 35%, transparent));
}
.card:hover .svc-icon { filter: drop-shadow(0 0 16px color-mix(in srgb, currentColor 55%, transparent)); }

.chips { display: flex; flex-wrap: wrap; gap: 0.4rem; }
.chip {
  font-family: var(--mono); font-size: 0.75rem;
  background: var(--bg-inset); color: var(--text-dim);
  border: 1px solid var(--line); border-radius: 999px;
  padding: 0.15rem 0.6rem;
}
.chip.building { color: var(--warn); border-color: color-mix(in srgb, var(--warn) 40%, var(--line)); }

.badge-featured {
  font-family: var(--mono); font-size: 0.6875rem; color: var(--accent);
  border: 1px solid var(--accent); border-radius: 999px;
  padding: 0.1rem 0.55rem; text-transform: uppercase; letter-spacing: 0.1em;
}

/* ---------- prose (case studies, about) ---------- */
/* Narrow, centered reading column; text stays left-aligned for readability,
   headings centered. */
.prose .wrap { max-width: 46rem; }
.prose h1 { font-size: 2.25rem; line-height: 1.15; letter-spacing: -0.02em; margin-bottom: 1rem; text-align: center; }
.prose h2 { font-size: 1.5rem; margin: 2.25rem 0 0.75rem; text-align: center; }
.prose h3 { font-size: 1.1875rem; margin: 1.75rem 0 0.5rem; }
.prose p, .prose li { color: var(--text-dim); margin-bottom: 0.875rem; }
.prose ul, .prose ol { padding-left: 1.4rem; }
.prose strong { color: var(--text); }
.prose code {
  font-family: var(--mono); font-size: 0.875em;
  background: var(--bg-inset); border: 1px solid var(--line);
  border-radius: 4px; padding: 0.08em 0.35em;
}
.callout {
  border: 1px solid var(--line); border-left: 3px solid var(--accent);
  background: var(--bg-raised); border-radius: var(--radius);
  padding: 1rem 1.25rem; margin: 1.5rem 0;
}
.callout.gaps { border-left-color: var(--warn); }
.callout .callout-title {
  font-family: var(--mono); font-size: 0.8125rem;
  text-transform: uppercase; letter-spacing: 0.1em;
  color: var(--accent); margin-bottom: 0.5rem;
}
.callout.gaps .callout-title { color: var(--warn); }

/* ---------- case-study figures ---------- */
.cs-figure { margin: 1.75rem 0; }
.cs-figure img, .cs-figure video {
  width: 100%; display: block;
  border: 1px solid var(--line); border-radius: var(--radius);
  background: var(--bg-inset);
}
.cs-figure .yt-wrap {
  position: relative; aspect-ratio: 16 / 9;
  border: 1px solid var(--line); border-radius: var(--radius); overflow: hidden;
}
.cs-figure .yt-wrap iframe {
  position: absolute; inset: 0; width: 100%; height: 100%; border: 0;
}
.cs-figure figcaption {
  font-family: var(--mono); font-size: 0.8125rem; color: var(--text-dim);
  margin-top: 0.5rem; padding-left: 0.75rem;
  border-left: 2px solid var(--accent);
}

/* ---------- forms ---------- */
.form { display: grid; gap: 1rem; max-width: 34rem; margin: 0 auto; text-align: left; }
.form label { font-size: 0.875rem; color: var(--text-dim); display: grid; gap: 0.35rem; }
.form input, .form select, .form textarea {
  background: var(--bg-inset); color: var(--text);
  border: 1px solid var(--line); border-radius: var(--radius);
  padding: 0.65rem 0.8rem; font-size: 1rem; font-family: var(--sans);
}
.form input:focus, .form select:focus, .form textarea:focus {
  outline: none; border-color: var(--accent);
}

.notice {
  border: 1px solid var(--line); border-radius: var(--radius);
  background: var(--bg-raised); padding: 1rem 1.25rem; max-width: 34rem;
}
.notice.ok { border-color: color-mix(in srgb, var(--accent) 50%, var(--line)); }

/* ---------- process steps / FAQ / CTA banner ---------- */
.step-num {
  font-family: var(--mono); font-size: 0.875rem; font-weight: 700;
  color: var(--accent); letter-spacing: 0.12em;
}
.faq-item {
  border: 1px solid var(--line); border-radius: var(--radius);
  background: color-mix(in srgb, var(--bg-raised) 82%, transparent);
  margin-bottom: 0.75rem; padding: 0.9rem 1.1rem;
}
.faq-item summary {
  cursor: pointer; font-weight: 600; list-style: none;
  display: flex; justify-content: space-between; align-items: center; gap: 1rem;
}
.faq-item summary::after { content: "+"; font-family: var(--mono); color: var(--accent); font-size: 1.2rem; }
.faq-item[open] summary::after { content: "–"; }
.faq-item p { color: var(--text-dim); margin-top: 0.7rem; font-size: 0.9688rem; text-align: left; }
.cta-banner {
  border-top: 1px solid var(--line);
  padding: 4rem 0; text-align: center; margin-top: 4rem;
  background:
    radial-gradient(ellipse 60% 100% at 50% 100%, var(--accent-dim), transparent);
}
.cta-banner h2 { font-size: 1.75rem; letter-spacing: -0.01em; }
.cta-banner p { color: var(--text-dim); max-width: 36rem; margin: 0.75rem auto 1.5rem; }

/* ---------- analytics dashboard ---------- */
.chart-card {
  background: color-mix(in srgb, var(--bg-raised) 82%, transparent);
  border: 1px solid var(--line); border-radius: var(--radius);
  padding: 1.5rem; margin-top: 1.5rem;
}
.chart-card h3 { font-size: 1.0625rem; margin-bottom: 1rem; }
.chart-line-host { position: relative; }
.chart-line-host svg { width: 100%; height: auto; display: block; }
.chart-line-host .ax, .ax { font-family: var(--mono); font-size: 10px; fill: var(--text-dim); }
.chart-tip {
  position: absolute; top: 0; transform: translateX(-50%);
  font-family: var(--mono); font-size: 0.75rem;
  background: var(--bg-inset); border: 1px solid var(--line);
  border-radius: 4px; padding: 0.2rem 0.5rem; color: var(--text);
  pointer-events: none; white-space: nowrap;
}
.hbar-row {
  display: grid; grid-template-columns: 11rem 1fr 3rem;
  gap: 0.75rem; align-items: center; margin-bottom: 0.5rem;
}
.hbar-label {
  font-family: var(--mono); font-size: 0.8125rem; color: var(--text-dim);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: right;
}
.hbar-track { background: var(--bg-inset); border-radius: 4px; height: 14px; }
.hbar { background: var(--accent); height: 100%; border-radius: 2px 4px 4px 2px; min-width: 2px; }
.hbar-row:hover .hbar { filter: brightness(1.2); }
.hbar-val { font-family: var(--mono); font-size: 0.8125rem; color: var(--text); }
.data-table table { width: 100%; border-collapse: collapse; margin-top: 0.75rem; }
.data-table th, .data-table td {
  font-family: var(--mono); font-size: 0.8125rem; text-align: left;
  padding: 0.35rem 0.6rem; border-bottom: 1px solid var(--line); color: var(--text-dim);
}
.data-table th { color: var(--text); }
.ax-note { color: var(--text-dim); font-family: var(--mono); font-size: 0.875rem; }
@media (max-width: 40rem) {
  .hbar-row { grid-template-columns: 6.5rem 1fr 2.5rem; }
}
.bg-analytics .orb.a { background: var(--accent); }
.bg-analytics .orb.b { background: var(--violet); }

/* ---------- consent banner ---------- */
.consent-banner {
  position: fixed; bottom: 0; left: 0; right: 0; z-index: 50;
  background: color-mix(in srgb, var(--bg-raised) 94%, transparent);
  backdrop-filter: blur(10px);
  border-top: 1px solid var(--accent);
  padding: 1rem 0;
}
.consent-banner[hidden] { display: none; }
.consent-banner .wrap {
  display: flex; align-items: center; justify-content: space-between;
  gap: 1.5rem; flex-wrap: wrap;
}
.consent-banner p { color: var(--text-dim); font-size: 0.9375rem; max-width: 42rem; margin: 0; text-align: left; }
.consent-actions { display: flex; gap: 0.6rem; }

/* ---------- footer ---------- */
.site-footer {
  border-top: 1px solid var(--line);
  margin-top: 4rem; padding: 2.5rem 0;
  color: var(--text-dim); font-size: 0.9063rem;
}
.site-footer .wrap { display: flex; justify-content: space-between; gap: 2rem; flex-wrap: wrap; }
.site-footer .mono { font-family: var(--mono); font-size: 0.8125rem; }

/* ---------- reveal on scroll (enhance-only) ---------- */
.reveal { opacity: 0; transform: translateY(12px); transition: opacity 0.5s ease, transform 0.5s ease; }
.reveal.in { opacity: 1; transform: none; }
@media (prefers-reduced-motion: reduce) { .reveal { opacity: 1; transform: none; } }

/* ---------- mobile ---------- */
@media (max-width: 48rem) {
  .nav-toggle { display: block; }
  /* collapsible dropdown panel under the sticky header */
  .nav {
    display: none;
    position: absolute; top: 100%; left: 0; right: 0;
    flex-direction: column; align-items: stretch; gap: 0;
    background: color-mix(in srgb, var(--bg-raised) 96%, transparent);
    backdrop-filter: blur(10px);
    border-bottom: 1px solid var(--line);
  }
  .nav.open { display: flex; }
  .nav a {
    padding: 0.9rem 1.25rem; font-size: 1rem;
    border-top: 1px solid var(--line);
  }
  .nav a.active { border-left: 3px solid var(--accent); }
}
@media (max-width: 40rem) {
  body { font-size: 1rem; }
  .live-badge { font-size: 0.75rem; }
  .hero { padding: 3rem 0 2rem; }
  .hero .sub { font-size: 1.0625rem; }
  .metrics-strip { grid-template-columns: repeat(2, 1fr); margin: 2rem 0; }
  .metric { padding: 0.85rem 1rem; }
  .metric .value { font-size: 1.4rem; }
  .metrics-note { margin-top: -1.25rem; margin-bottom: 2rem; }
  .section { padding: 2.25rem 0; }
  .grid.cols-2, .grid.cols-3 { grid-template-columns: 1fr; }
  .card { padding: 1.2rem; }
  .card-thumb { margin: -1.2rem -1.2rem 0; }
  .prose h1 { font-size: 1.75rem; }
  .prose h2 { font-size: 1.3rem; }
  .cs-figure { margin: 1.25rem 0; }
  .consent-banner .wrap { flex-direction: column; align-items: stretch; }
  .consent-actions { justify-content: stretch; }
  .consent-actions .btn { flex: 1; text-align: center; }
  .site-footer .wrap { flex-direction: column; gap: 1rem; }
  .page-bg .orb { filter: blur(70px); }
  .btn { padding: 0.65rem 1.1rem; }
}
/* wide content never scrolls the page horizontally */
.prose pre, .cs-figure { max-width: 100%; }
img, video, iframe { max-width: 100%; }
`;
