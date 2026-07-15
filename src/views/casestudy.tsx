import type { CaseStudy } from "../case-studies";
import { CASE_STUDIES } from "../case-studies";
import { ServiceIcon } from "./pages";

// Documentation-style case-study page: breadcrumb → title → role/stack →
// TOC → problem → what was built (+ flow diagram) → decisions → result →
// honest gaps → footnote → related studies. Structure modeled on
// documentation-portfolio pages; rendered in the Instrument Panel system.

export function CaseStudyPage({ cs }: { cs: CaseStudy }) {
  const toc = [
    ["problem", "The problem"],
    ["built", "What was built"],
    ...(cs.diagram ? [["architecture", "Architecture"]] : []),
    ...(cs.figures?.length ? [["evidence", "Screenshots & evidence"]] : []),
    ["decisions", "Implementation decisions"],
    ["result", "Result"],
    ["gaps", "Honest gaps"],
  ];
  const related = CASE_STUDIES.filter((c) => c.slug !== cs.slug).slice(0, 3);
  return (
    <section class="section prose" style="border-top:none">
      <div class="wrap">
        <p class="mono" style="font-family:var(--mono);font-size:0.8125rem;color:var(--text-dim)">
          <a href="/work">work</a> / case study
        </p>
        <div style="display:flex;justify-content:center"><ServiceIcon slug={cs.icon ?? cs.service} /></div>
        <h1>{cs.title}</h1>
        <p style="font-size:0.9375rem"><strong>Role:</strong> {cs.role}</p>
        <div class="chips" style="margin:0.75rem 0 1.5rem">
          {cs.stack.map((s) => <span class="chip">{s}</span>)}
        </div>

        <div class="callout">
          <div class="callout-title">Contents</div>
          <ul style="margin:0;list-style:none;padding:0">
            {toc.map(([id, label]) => (
              <li style="margin-bottom:0.25rem"><a href={`#${id}`}>{label}</a></li>
            ))}
          </ul>
        </div>

        <h2 id="problem">The problem</h2>
        {cs.problem.map((p) => <p>{p}</p>)}

        <h2 id="built">What was built</h2>
        <ul>
          {cs.built.map((b) => <li>{b}</li>)}
        </ul>

        {cs.diagram ? (
          <>
            <h2 id="architecture">Architecture</h2>
            <pre style="font-family:var(--mono);font-size:0.8125rem;line-height:1.5;background:var(--bg-inset);border:1px solid var(--line);border-radius:var(--radius);padding:1.25rem;overflow-x:auto;color:var(--text)">{cs.diagram}</pre>
          </>
        ) : null}

        {cs.figures?.length ? (
          <>
            <h2 id="evidence">Screenshots &amp; evidence</h2>
            {cs.figures.map((f) => (
              <figure class="cs-figure">
                {f.kind === "image" ? (
                  <img src={f.src} alt={f.caption} loading="lazy" />
                ) : f.kind === "video" ? (
                  <video controls preload="metadata" poster={f.poster}>
                    <source src={f.src} type="video/mp4" />
                  </video>
                ) : (
                  <div class="yt-wrap">
                    <iframe
                      src={`https://www.youtube-nocookie.com/embed/${f.src}`}
                      title={f.caption}
                      allowfullscreen
                      loading="lazy"
                    ></iframe>
                  </div>
                )}
                <figcaption>{f.caption}</figcaption>
              </figure>
            ))}
          </>
        ) : null}

        <h2 id="decisions">Implementation decisions worth noting</h2>
        {cs.decisions.map((d) => (
          <>
            <h3>{d.heading}</h3>
            <p>{d.body}</p>
          </>
        ))}

        <h2 id="result">Result</h2>
        <p>{cs.result}</p>

        <h2 id="gaps">Honest gaps</h2>
        <div class="callout gaps">
          <div class="callout-title">Disclosed up front</div>
          <ul style="margin:0">
            {cs.gaps.map((g) => <li>{g}</li>)}
          </ul>
        </div>

        <p style="font-size:0.875rem;font-style:italic;margin-top:2rem">{cs.footnote}</p>

        <div class="links" style="display:flex;gap:1.25rem;margin-top:1rem">
          {cs.links.map((l) => <a href={l.url}>{l.label} →</a>)}
        </div>

        <h2 style="margin-top:3rem">More case studies</h2>
        <div class="grid cols-3" style="margin-top:1rem">
          {related.map((r) => (
            <article class="card">
              <ServiceIcon slug={r.icon ?? r.service} />
              <h3 style="font-size:1.0625rem"><a href={`/work/${r.slug}`}>{r.title}</a></h3>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
