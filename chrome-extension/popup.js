const DEFAULT_CTX = {
  role: "Builder / Solo Founder",
  techStack: "",
  constraints: "Mobile-first, zero fake data, concise steps, $0 free-tier architecture",
  visualStyle: "",
  piiScrub: true,
  memory: [],
};

const roleEl = document.getElementById("role");
const stackEl = document.getElementById("stack");
const constraintsEl = document.getElementById("constraints");
const styleEl = document.getElementById("style");
const piiEl = document.getElementById("pii");
const memCountEl = document.getElementById("memCount");
const msgEl = document.getElementById("msg");

let cachedMemory = [];

chrome.storage.local.get(["aw_ctx"], (res) => {
  const ctx = { ...DEFAULT_CTX, ...(res.aw_ctx || {}) };
  roleEl.value = ctx.role || "";
  stackEl.value = ctx.techStack || "";
  constraintsEl.value = ctx.constraints || "";
  styleEl.value = ctx.visualStyle || "";
  piiEl.checked = ctx.piiScrub !== false;
  cachedMemory = Array.isArray(ctx.memory) ? ctx.memory : [];
  memCountEl.textContent = String(cachedMemory.length);
});

document.getElementById("save").addEventListener("click", () => {
  const next = {
    role: roleEl.value.trim(),
    techStack: stackEl.value.trim(),
    constraints: constraintsEl.value.trim(),
    visualStyle: styleEl.value.trim(),
    piiScrub: piiEl.checked,
    memory: cachedMemory,
  };
  chrome.storage.local.set({ aw_ctx: next }, () => {
    msgEl.textContent = "Saved! Open ChatGPT, Claude, Gemini, or Perplexity.";
  });
});

document.getElementById("clearMem").addEventListener("click", () => {
  cachedMemory = [];
  chrome.storage.local.get(["aw_ctx"], (res) => {
    const next = { ...DEFAULT_CTX, ...(res.aw_ctx || {}), memory: [] };
    chrome.storage.local.set({ aw_ctx: next }, () => {
      memCountEl.textContent = "0";
      msgEl.textContent = "Memory cleared.";
    });
  });
});
