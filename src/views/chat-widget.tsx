// Floating chat assistant (Build 33). Server side: src/chat.ts. Vanilla JS, no dependencies.
// Messages are rendered with DOM text nodes (never innerHTML), so model output can't inject markup.

export const CHAT_CSS = `
#chat-root { position: fixed; right: 16px; bottom: 16px; z-index: 60; font-family: var(--sans); }
.chat-fab { display: flex; align-items: center; gap: .5rem; padding: .7rem 1rem; border-radius: 999px; border: 1px solid var(--accent);
  background: var(--bg-raised); color: var(--text); font: 600 .9375rem var(--sans); cursor: pointer; box-shadow: 0 6px 24px rgba(0,0,0,.35); }
.chat-fab:hover { border-color: var(--text); }
.chat-fab .dot { width: .55rem; height: .55rem; border-radius: 50%; background: var(--accent); }
.chat-panel { position: absolute; right: 0; bottom: calc(100% + 10px); width: min(390px, calc(100vw - 32px)); height: min(580px, calc(100vh - 120px));
  display: flex; flex-direction: column; background: var(--bg-raised); border: 1px solid var(--line); border-radius: 12px; overflow: hidden;
  box-shadow: 0 12px 40px rgba(0,0,0,.45); }
.chat-panel[hidden] { display: none; }
.chat-head { display: flex; align-items: center; justify-content: space-between; gap: .5rem; padding: .7rem .9rem; border-bottom: 1px solid var(--line); }
.chat-head strong { font-size: .9375rem; }
.chat-head .actions { display: flex; gap: .25rem; }
.chat-head button { background: none; border: 1px solid transparent; color: var(--text-dim); font: 500 .8125rem var(--sans); padding: .25rem .5rem; border-radius: 6px; cursor: pointer; }
.chat-head button:hover { border-color: var(--line); color: var(--text); }
.chat-note { margin: 0; padding: .5rem .9rem; font-size: .75rem; line-height: 1.45; color: var(--text-dim); background: var(--bg-inset); border-bottom: 1px solid var(--line); }
.chat-log { flex: 1; overflow-y: auto; padding: .9rem; display: flex; flex-direction: column; gap: .7rem; }
.chat-msg { max-width: 88%; padding: .55rem .75rem; border-radius: 10px; font-size: .9rem; line-height: 1.5; overflow-wrap: anywhere; }
.chat-msg p { margin: 0 0 .45rem; } .chat-msg p:last-child { margin-bottom: 0; }
.chat-msg ul { margin: .2rem 0 .45rem; padding-left: 1.1rem; }
.chat-msg.user { align-self: flex-end; background: var(--accent-dim); border: 1px solid var(--accent); }
.chat-msg.model { align-self: flex-start; background: var(--bg-inset); border: 1px solid var(--line); }
.chat-msg.error { align-self: stretch; max-width: none; color: var(--warn); border: 1px dashed var(--warn); background: none; }
.chat-msg.typing::after { content: "▍"; animation: chat-blink 1s steps(2) infinite; color: var(--accent); }
@keyframes chat-blink { 50% { opacity: 0; } }
.chat-sources { align-self: flex-start; font-size: .75rem; color: var(--text-dim); margin-top: -.35rem; }
.chat-sources a { display: block; }
.chat-suggest { display: flex; flex-wrap: wrap; gap: .4rem; }
.chat-suggest button { font: 500 .8125rem var(--sans); padding: .35rem .6rem; border-radius: 999px; border: 1px solid var(--line); background: none; color: var(--text); cursor: pointer; text-align: left; }
.chat-suggest button:hover { border-color: var(--accent); }
.chat-form { display: flex; gap: .5rem; padding: .7rem; border-top: 1px solid var(--line); }
.chat-form textarea { flex: 1; resize: none; height: 2.6rem; max-height: 7rem; padding: .55rem .65rem; border-radius: 8px; border: 1px solid var(--line);
  background: var(--bg-inset); color: var(--text); font: .9rem/1.4 var(--sans); }
.chat-form textarea:focus { outline: 2px solid var(--accent); outline-offset: -1px; }
.chat-form button { padding: 0 1rem; border-radius: 8px; border: 1px solid var(--accent); background: var(--accent); color: #04130d; font: 600 .875rem var(--sans); cursor: pointer; }
.chat-form button:disabled { opacity: .5; cursor: default; }
@media (max-width: 520px) {
  #chat-root { right: 12px; left: auto; }
  .chat-panel { position: fixed; left: 8px; right: 8px; width: auto; bottom: 76px; height: calc(100vh - 100px); }
}
@media (prefers-reduced-motion: reduce) { .chat-msg.typing::after { animation: none; } }
`;

const CHAT_JS = `
(function () {
  var root = document.getElementById("chat-root");
  if (!root || !window.fetch || !window.TextDecoder) return;
  var fab = root.querySelector(".chat-fab"), panel = root.querySelector(".chat-panel"), log = root.querySelector(".chat-log");
  var form = root.querySelector(".chat-form"), input = form.querySelector("textarea"), sendBtn = form.querySelector("button");
  var KEY = "chat_v1", busy = false, opened = false, state = null;
  try { state = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) {}
  if (!state || !state.session_id) state = fresh();
  function fresh() { return { session_id: (crypto.randomUUID ? crypto.randomUUID() : "00000000-0000-4000-8000-" + Date.now().toString(16).padStart(12, "0").slice(-12)), messages: [] }; }
  function save() { try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function track(ev) { try { (window.dataLayer = window.dataLayer || []).push({ event: ev }); } catch (e) {} }

  // Keep the button above the consent banner while the banner is showing.
  function place() { var b = document.getElementById("consent-banner"); root.style.bottom = (16 + (b && !b.hidden ? b.offsetHeight : 0)) + "px"; }
  place(); window.addEventListener("resize", place);
  document.addEventListener("click", function (e) { if (e.target && e.target.closest && e.target.closest(".consent-actions")) setTimeout(place, 0); });

  // Plain text → paragraphs and "- " lists; site paths and URLs become links. Text nodes only.
  var LINK = /(https?:\\/\\/[^\\s)]+[^\\s).,]|\\/(?:work|services|about|colophon|analytics)(?:\\/[a-z0-9-]+)?)/g;
  function inline(parent, text) {
    var last = 0, m; LINK.lastIndex = 0;
    while ((m = LINK.exec(text))) {
      if (m.index > last) parent.appendChild(document.createTextNode(text.slice(last, m.index)));
      var a = document.createElement("a"); a.textContent = m[0]; a.href = m[0];
      if (m[0].charAt(0) !== "/") { a.target = "_blank"; a.rel = "noopener"; }
      parent.appendChild(a); last = m.index + m[0].length;
    }
    if (last < text.length) parent.appendChild(document.createTextNode(text.slice(last)));
  }
  function renderText(el, text) {
    el.textContent = ""; var ul = null;
    text.split(/\\n/).forEach(function (line) {
      var li = /^\\s*[-*•]\\s+(.*)/.exec(line);
      if (li) { if (!ul) { ul = document.createElement("ul"); el.appendChild(ul); } var item = document.createElement("li"); inline(item, li[1].replace(/\\*\\*/g, "")); ul.appendChild(item); return; }
      ul = null; if (!line.trim()) return;
      var p = document.createElement("p"); inline(p, line.replace(/\\*\\*/g, "")); el.appendChild(p);
    });
  }
  function bubble(role, text) {
    var d = document.createElement("div"); d.className = "chat-msg " + role; renderText(d, text || "");
    log.appendChild(d); log.scrollTop = log.scrollHeight; return d;
  }
  function sources(list) {
    if (!list || !list.length) return;
    var d = document.createElement("div"); d.className = "chat-sources"; d.appendChild(document.createTextNode("Sources:"));
    list.forEach(function (s) { var a = document.createElement("a"); a.href = s.url; a.textContent = "→ " + s.title; if (s.url.charAt(0) !== "/") { a.target = "_blank"; a.rel = "noopener"; } d.appendChild(a); });
    log.appendChild(d); log.scrollTop = log.scrollHeight;
  }
  function intro() {
    log.textContent = "";
    bubble("model", "Hi! I answer questions about Marcus's work: his case studies, the tools he uses and how this site is built. What would you like to know?");
    var s = document.createElement("div"); s.className = "chat-suggest";
    ["What has Marcus built with n8n?", "Can he fix my GA4 / GTM tracking?", "How does this chat assistant work?"].forEach(function (q) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = q;
      b.addEventListener("click", function () { input.value = q; send(); }); s.appendChild(b);
    });
    log.appendChild(s);
    state.messages.forEach(function (m) { bubble(m.role, m.text); });
  }
  intro();

  function toggle(open) {
    panel.hidden = !open; fab.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) { input.focus(); log.scrollTop = log.scrollHeight; if (!opened) { opened = true; track("chat_open"); } }
  }
  fab.addEventListener("click", function () { toggle(panel.hidden); });
  root.querySelector("[data-chat-close]").addEventListener("click", function () { toggle(false); fab.focus(); });
  root.querySelector("[data-chat-new]").addEventListener("click", function () { if (busy) return; state = fresh(); save(); intro(); input.focus(); });
  panel.addEventListener("keydown", function (e) { if (e.key === "Escape") { toggle(false); fab.focus(); } });
  input.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } });
  form.addEventListener("submit", function (e) { e.preventDefault(); send(); });

  function send() {
    var text = input.value.trim();
    if (!text || busy) return;
    busy = true; sendBtn.disabled = true; input.value = "";
    state.messages.push({ role: "user", text: text.slice(0, 800) }); save();
    bubble("user", text);
    var out = bubble("model typing", ""), answer = "", src = null, failed = null;
    track("chat_message");
    fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ session_id: state.session_id, page: location.pathname, messages: state.messages.slice(-12) }) })
      .then(function (res) {
        if (!res.ok || !res.body) return res.json().catch(function () { return {}; }).then(function (j) { failed = j.error || "The assistant is unavailable right now."; });
        var reader = res.body.getReader(), dec = new TextDecoder(), buf = "";
        function pump() {
          return reader.read().then(function (r) {
            if (r.value) buf += dec.decode(r.value, { stream: true });
            var events = buf.split("\\n\\n"); buf = r.done ? "" : events.pop();
            events.forEach(function (ev) {
              var name = (/^event: (.*)$/m.exec(ev) || [])[1], data = (/^data: (.*)$/m.exec(ev) || [])[1];
              var j = {}; try { j = JSON.parse(data || "{}"); } catch (e) {}
              if (name === "delta") { answer += j.t || ""; renderText(out, answer); log.scrollTop = log.scrollHeight; }
              else if (name === "sources") src = j;
              else if (name === "error") failed = j.message;
              else if (name === "lead" && j.ok) track("chat_lead");
            });
            if (!r.done) return pump();
          });
        }
        return pump();
      })
      .catch(function () { failed = "Connection lost. Please try again."; })
      .then(function () {
        out.classList.remove("typing");
        if (answer) { state.messages.push({ role: "model", text: answer }); sources(src); }
        else { out.remove(); state.messages.pop(); }
        if (failed) bubble("error", failed);
        save(); busy = false; sendBtn.disabled = false; input.focus();
      });
  }
})();
`;

export function ChatWidget() {
  return (
    <div id="chat-root">
      <div class="chat-panel" role="dialog" aria-label="Chat with Marcus's assistant" hidden>
        <div class="chat-head">
          <strong>Ask about Marcus's work</strong>
          <div class="actions">
            <button type="button" data-chat-new title="Start a new chat">New</button>
            <button type="button" data-chat-close aria-label="Close chat">✕</button>
          </div>
        </div>
        <p class="chat-note">
          Answers come from this site's content via Google Gemini (free tier: Google may use messages to improve its
          products). Please don't share sensitive information. Chats are kept 30 days. <a href="/colophon">More</a>
        </p>
        <div class="chat-log" aria-live="polite"></div>
        <form class="chat-form">
          <textarea aria-label="Your message" placeholder="Ask a question…" maxlength={800}></textarea>
          <button type="submit">Send</button>
        </form>
      </div>
      <button type="button" class="chat-fab" aria-expanded="false" aria-label="Open chat assistant">
        <span class="dot" aria-hidden="true"></span>Ask about my work
      </button>
      <script dangerouslySetInnerHTML={{ __html: CHAT_JS }} />
    </div>
  );
}
