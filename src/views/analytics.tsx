import type { Stats } from "./pages";

// Public, shareable analytics dashboard — rendered from the site's own
// instrumentation (D1 daily counts + Durable Object live stats). Charts are
// hand-rolled SVG/HTML: single-series, single-hue (accent), 2px line,
// rounded bar data-ends, recessive grid, crosshair + hover tooltips, and a
// table view for accessibility. No external chart library, no third party.

const CHART_JS = `
(function () {
  fetch("/api/metrics/history").then(function (r) { return r.json(); }).then(render).catch(function () {});

  function render(data) {
    renderLine(data.days);
    renderBars(data.pages);
    renderTable(data);
  }

  function renderLine(days) {
    var host = document.getElementById("chart-line");
    if (!host) return;
    var W = 720, H = 220, PL = 40, PR = 12, PT = 12, PB = 28;
    var iw = W - PL - PR, ih = H - PT - PB;
    var max = Math.max(4, Math.max.apply(null, days.map(function (d) { return d.n; })));
    var pts = days.map(function (d, i) {
      return [PL + (i / (days.length - 1)) * iw, PT + ih - (d.n / max) * ih];
    });
    var line = pts.map(function (p, i) { return (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1); }).join(" ");
    var area = line + " L" + (PL + iw) + " " + (PT + ih) + " L" + PL + " " + (PT + ih) + " Z";
    // recessive grid: 3 horizontal lines + sparse x labels (every 7th day)
    var g = "";
    for (var i = 1; i <= 3; i++) {
      var y = PT + ih - (i / 3) * ih;
      g += '<line x1="' + PL + '" y1="' + y + '" x2="' + (PL + iw) + '" y2="' + y + '" style="stroke:var(--line)" stroke-width="1"/>';
      g += '<text x="' + (PL - 6) + '" y="' + (y + 4) + '" text-anchor="end" class="ax">' + Math.round(max * i / 3) + '</text>';
    }
    var xl = "";
    for (var i = 0; i < days.length; i += 7) {
      var x = PL + (i / (days.length - 1)) * iw;
      xl += '<text x="' + x + '" y="' + (H - 8) + '" text-anchor="middle" class="ax">' + days[i].day.slice(5) + '</text>';
    }
    host.innerHTML =
      '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Daily page views, last 30 days">' +
      g + xl +
      '<path d="' + area + '" style="fill:var(--accent)" opacity="0.10"/>' +
      '<path d="' + line + '" style="stroke:var(--accent)" stroke-width="2" fill="none"/>' +
      '<line id="xh" y1="' + PT + '" y2="' + (PT + ih) + '" style="stroke:var(--text-dim)" stroke-width="1" stroke-dasharray="3 3" visibility="hidden"/>' +
      '<circle id="xhd" r="4" style="fill:var(--accent);stroke:var(--bg)" stroke-width="2" visibility="hidden"/>' +
      '</svg><div id="tip" class="chart-tip" hidden></div>';
    var svg = host.querySelector("svg"), xh = host.querySelector("#xh"),
        xhd = host.querySelector("#xhd"), tip = host.querySelector("#tip");
    svg.addEventListener("mousemove", function (e) {
      var box = svg.getBoundingClientRect();
      var fx = (e.clientX - box.left) / box.width * W;
      var i = Math.round((fx - PL) / iw * (days.length - 1));
      i = Math.max(0, Math.min(days.length - 1, i));
      var p = pts[i];
      xh.setAttribute("x1", p[0]); xh.setAttribute("x2", p[0]);
      xhd.setAttribute("cx", p[0]); xhd.setAttribute("cy", p[1]);
      xh.style.visibility = xhd.style.visibility = "visible";
      tip.hidden = false;
      tip.textContent = days[i].day + " — " + days[i].n + " views";
      tip.style.left = (p[0] / W * box.width) + "px";
    });
    svg.addEventListener("mouseleave", function () {
      xh.style.visibility = xhd.style.visibility = "hidden"; tip.hidden = true;
    });
  }

  function renderBars(pages) {
    var host = document.getElementById("chart-bars");
    if (!host) return;
    if (!pages.length) { host.innerHTML = '<p class="ax-note">No data yet — counting starts now.</p>'; return; }
    var max = Math.max.apply(null, pages.map(function (p) { return p.n; }));
    host.innerHTML = pages.map(function (p) {
      var w = Math.max(2, p.n / max * 100);
      return '<div class="hbar-row" title="' + p.path + ' — ' + p.n + ' views">' +
        '<div class="hbar-label">' + p.path + '</div>' +
        '<div class="hbar-track"><div class="hbar" style="width:' + w + '%"></div></div>' +
        '<div class="hbar-val">' + p.n + '</div></div>';
    }).join("");
  }

  function renderTable(data) {
    var host = document.getElementById("data-table");
    if (!host) return;
    var rows = data.days.map(function (d) {
      return "<tr><td>" + d.day + "</td><td>" + d.n + "</td></tr>";
    }).join("");
    host.innerHTML = "<table><thead><tr><th>Day</th><th>Page views</th></tr></thead><tbody>" + rows + "</tbody></table>";
  }
})();
`;

export function AnalyticsPage({ stats }: { stats: Stats }) {
  return (
    <section class="section" style="border-top:none">
      <div class="wrap">
        <h2 class="section-title">Site analytics — live</h2>
        <p style="max-width:42rem;color:var(--text-dim);margin:0 auto 2rem;text-align:center">
          This dashboard is powered by this site's own edge instrumentation —
          a Durable Object counter and D1 daily aggregates, bot-filtered,
          cookie-light, and independent of the consent banner (no third-party
          analytics required to render any number here).{" "}
          <a href="/colophon">How it works →</a>
        </p>

        <div class="metrics-strip">
          <div class="metric">
            <div class="value" id="live-count-strip">{stats.active}</div>
            <div class="label">on site right now</div>
          </div>
          <div class="metric">
            <div class="value">{stats.today.toLocaleString()}</div>
            <div class="label">page views today</div>
          </div>
          <div class="metric">
            <div class="value">{stats.total.toLocaleString()}</div>
            <div class="label">page views all-time</div>
          </div>
          <div class="metric">
            <div class="value">{stats.leads.toLocaleString()}</div>
            <div class="label">confirmed leads</div>
          </div>
        </div>

        <div class="chart-card">
          <h3>Daily page views — last 30 days</h3>
          <div id="chart-line" class="chart-line-host"></div>
        </div>

        <div class="chart-card">
          <h3>Top pages — all time</h3>
          <div id="chart-bars"></div>
        </div>

        <details class="chart-card" style="cursor:pointer">
          <summary style="font-weight:600">View as table</summary>
          <div id="data-table" class="data-table"></div>
        </details>

        <p class="metrics-note" style="margin-top:1.5rem">
          ▲ counting began 2026-07-15, when the bot filter shipped and counters
          were zeroed — no backfilled or estimated numbers.
        </p>
      </div>
      <script dangerouslySetInnerHTML={{ __html: CHART_JS }} />
    </section>
  );
}
