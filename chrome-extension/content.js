/**
 * KillLatch Safe Content Script (Manifest V3)
 *
 * 100% ToS-SAFE DESIGN:
 *   - Runs ONLY when the user explicitly clicks a button in the KillLatch pill.
 *   - NEVER presses Enter, NEVER clicks Send, NEVER scrapes chats, NEVER reads cookies/auth tokens.
 *   - NEVER transmits prompts to any external server (100% local chrome.storage.local).
 */
(() => {
  if (document.getElementById("killlatch-pill-root")) return;

  const DEFAULT_CTX = {
    role: "Builder / Solo Founder",
    techStack: "",
    constraints: "Mobile-first, zero fake data, concise steps, $0 free-tier architecture",
    visualStyle: "",
    piiScrub: true,
    memory: [],
  };

  function scrubSensitive(text) {
    return text
      .replace(/\b(?:sk-(?:proj-|ant-|or-v1-)?[A-Za-z0-9_-]{14,}|AIza[0-9A-Za-z_-]{20,}|ghp_[A-Za-z0-9]{20,})\b/g, "[REDACTED_KEY]")
      .replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, "[REDACTED_EMAIL]")
      .replace(/\b\d{3}-\d{2}-\d{4}\b/g, "[REDACTED_SSN]")
      .replace(/(?:\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/g, "[REDACTED_PHONE]");
  }

  function findPromptBox() {
    return (
      document.querySelector('textarea#prompt-textarea') ||
      document.querySelector('div#prompt-textarea[contenteditable="true"]') ||
      document.querySelector('div.ProseMirror[contenteditable="true"]') ||
      document.querySelector('rich-textarea [contenteditable="true"]') ||
      document.querySelector('textarea[placeholder]') ||
      document.querySelector('[contenteditable="true"][role="textbox"]')
    );
  }

  function readPromptText(el) {
    if (!el) return "";
    if (el.tagName === "TEXTAREA" || el.tagName === "INPUT") return el.value || "";
    return el.innerText || el.textContent || "";
  }

  function writePromptText(el, text) {
    if (!el) return false;
    el.focus();
    if (el.tagName === "TEXTAREA" || el.tagName === "INPUT") {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")?.set;
      if (setter) setter.call(el, text);
      else el.value = text;
      el.dispatchEvent(new Event("input", { bubbles: true }));
      return true;
    }
    el.innerText = text;
    el.dispatchEvent(new InputEvent("input", { bubbles: true, data: text }));
    return true;
  }

  function detectIntent(raw) {
    if (/\b(video|reel|short|runway|sora|veo|camera)\b/i.test(raw)) return "VIDEO";
    if (/\b(image|logo|poster|photo|midjourney|flux|mockup)\b/i.test(raw)) return "IMAGE";
    if (/\b(bug|error|fix|crash|debug|500|403|429)\b/i.test(raw)) return "DEBUG";
    if (/\b(build|code|app|api|react|python|sql|extension)\b/i.test(raw)) return "CODE";
    if (/\b(research|compare|cite|source|benchmark)\b/i.test(raw)) return "RESEARCH";
    return "PLANNING";
  }

  function detectPlatform() {
    const h = location.hostname;
    if (h.includes("claude.ai")) return "claude";
    if (h.includes("gemini.google.com")) return "gemini";
    if (h.includes("perplexity.ai")) return "perplexity";
    return "chatgpt";
  }

  function buildEnhanced(raw, ctx) {
    const clean = ctx.piiScrub ? scrubSensitive(raw.trim()) : raw.trim();
    const intent = detectIntent(clean);
    const platform = detectPlatform();
    const mem = Array.isArray(ctx.memory) ? ctx.memory.slice(0, 5) : [];

    const contextLines = [];
    if (ctx.role) contextLines.push(`- Role: ${ctx.role}`);
    if (ctx.techStack) contextLines.push(`- Stack: ${ctx.techStack}`);
    if (ctx.visualStyle && (intent === "IMAGE" || intent === "VIDEO")) contextLines.push(`- Visual Style: ${ctx.visualStyle}`);
    if (ctx.constraints) contextLines.push(`- Constraints: ${ctx.constraints}`);

    if (platform === "claude") {
      return [
        `<task_intent>${intent}</task_intent>`,
        contextLines.length ? `<user_context>\n${contextLines.join("\n")}\n</user_context>` : "",
        mem.length ? `<remembered_decisions>\n${mem.map((m) => `- ${m}`).join("\n")}\n</remembered_decisions>` : "",
        `<request>\n${clean}\n</request>`,
        `<requirements>\n- Complete, real, verified output (no placeholders).\n- Highlight risks, edge cases, and concrete next steps.\n</requirements>`,
      ].filter(Boolean).join("\n\n");
    }

    return [
      `### Task Intent: ${intent}${platform === "perplexity" ? " (Include cited URLs & comparison table)" : ""}`,
      contextLines.length ? `### KillLatch Context Vault\n${contextLines.join("\n")}` : "",
      mem.length ? `### Remembered Context\n${mem.map((m) => `- ${m}`).join("\n")}` : "",
      `### Request\n${clean}`,
      `### Verification Checklist\n- [ ] Real working output with zero placeholders\n- [ ] Safe, mobile-first, and $0 budget aware\n- [ ] List exact next step & any risks clearly`,
    ].filter(Boolean).join("\n\n");
  }

  async function getCtx() {
    return new Promise((resolve) => {
      chrome.storage.local.get(["aw_ctx"], (res) => {
        resolve({ ...DEFAULT_CTX, ...(res.aw_ctx || {}) });
      });
    });
  }

  async function saveCtx(next) {
    return new Promise((resolve) => {
      chrome.storage.local.set({ aw_ctx: next }, () => resolve());
    });
  }

  const root = document.createElement("div");
  root.id = "killlatch-pill-root";

  const panel = document.createElement("div");
  panel.className = "aw-panel";
  panel.innerHTML = `
    <div class="aw-panel-title">
      <span>KILLLATCH PILOT</span>
      <span style="color:#9aa6cc;font-weight:500;">${detectPlatform().toUpperCase()}</span>
    </div>
    <button type="button" class="aw-btn aw-btn-mint" id="aw-enhance-btn">Enhance Draft &amp; Scrub PII</button>
    <button type="button" class="aw-btn" id="aw-save-btn">Save Highlighted Reply to Memory</button>
    <button type="button" class="aw-btn" id="aw-followup-btn">Draft Follow-Up From Selection</button>
    <div class="aw-status" id="aw-status">Ready. Click Enhance before you manually press Send.</div>
    <div class="aw-safe-note">100% local &amp; ToS-safe · Never auto-submits</div>
  `;

  const fab = document.createElement("button");
  fab.type = "button";
  fab.className = "aw-fab";
  fab.innerHTML = `<span class="aw-dot"></span><span>KillLatch</span>`;
  fab.addEventListener("click", () => panel.classList.toggle("open"));

  root.appendChild(panel);
  root.appendChild(fab);
  document.body.appendChild(root);

  const statusEl = panel.querySelector("#aw-status");
  function setStatus(msg) {
    statusEl.textContent = msg;
  }

  panel.querySelector("#aw-enhance-btn").addEventListener("click", async () => {
    const ctx = await getCtx();
    const box = findPromptBox();
    const raw = readPromptText(box);
    if (!raw.trim()) {
      setStatus("Type a rough prompt in the chat box first, then click Enhance.");
      return;
    }
    const enhanced = buildEnhanced(raw, ctx);
    const wrote = writePromptText(box, enhanced);
    await navigator.clipboard.writeText(enhanced).catch(() => {});
    setStatus(wrote ? "Enhanced & scrubbed! Review it, then press Send." : "Copied enhanced prompt to clipboard — paste & Send.");
  });

  panel.querySelector("#aw-save-btn").addEventListener("click", async () => {
    const sel = String(window.getSelection() || "").trim();
    if (sel.length < 8) {
      setStatus("Highlight text inside an AI reply first, then click Save.");
      return;
    }
    const ctx = await getCtx();
    const snippet = (ctx.piiScrub ? scrubSensitive(sel) : sel).replace(/\s+/g, " ").slice(0, 180);
    const nextMem = [snippet, ...(ctx.memory || [])].slice(0, 20);
    await saveCtx({ ...ctx, memory: nextMem });
    setStatus(`Saved to local Memory (${nextMem.length} items). It will enrich future prompts.`);
  });

  panel.querySelector("#aw-followup-btn").addEventListener("click", async () => {
    const sel = String(window.getSelection() || "").trim() || (await navigator.clipboard.readText().catch(() => ""));
    if (!sel.trim()) {
      setStatus("Highlight or copy the AI's reply first, then click Draft Follow-Up.");
      return;
    }
    const ctx = await getCtx();
    const safe = (ctx.piiScrub ? scrubSensitive(sel) : sel).slice(0, 900);
    const followUp = `Continuing from your previous reply:\n"${safe.slice(0, 240)}..."\n\nNow review for security gaps, missing edge cases, or incomplete items, and deliver the next concrete step completely with zero placeholders.\nConstraints: ${ctx.constraints}`;
    const box = findPromptBox();
    const wrote = writePromptText(box, followUp);
    await navigator.clipboard.writeText(followUp).catch(() => {});
    setStatus(wrote ? "Follow-up drafted in input box. Review & press Send!" : "Copied follow-up prompt to clipboard.");
  });
})();
