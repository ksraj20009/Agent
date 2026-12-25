# Brand Positioning, 2026 Market Opening & Naming Advisory

> **Bottom line:** Keep `AgentWall` retired permanently (its `.vercel.app` host redirects to a competing firewall, `agentwall.space`). Decide whether to stay disambiguated as **AgentGate Cloud / AgentGate Proxy** or rename to a collision-free brand **before** flipping the repo public — because `killlatch.vercel.app` currently has **0 indexed pages** and `0` public agents, renaming right now costs **$0 in lost SEO**.

---

## 1. The Historic 2026 Category Opening

Three major developer LLM gateways underwent M&A or transition in 2026, creating a real gap for an **independent, zero-lock-in, BYOK pass-through firewall**:

| Product | 2026 Status (Verified Dec 2026) | Free Tier / Pricing | Strategic Gap |
| :--- | :--- | :--- | :--- |
| **Helicone** | Acquired by Mintlify (Mar 3, 2026); maintenance mode; site displays *"part of Experiential Labs"* (Dec 2026). New cloud signups reported closed. | Legacy Hobby: 10k req/mo, 7-day retention; Pro $79/mo, Team $799/mo | Developers actively searching `"helicone alternatives 2026"` |
| **Portkey** | Pending acquisition by Palo Alto Networks (announced Apr 30, 2026); branded **Prisma AIRS AI Gateway** | Dev: 10k req/logs/mo; Production: $49/mo (100k logs) | Moving toward enterprise security contracts |
| **OpenRouter** | Stripe agreed to acquire (Aug 19, 2026); reported closed Nov 10, 2026 | Free models capped at 50 req/day without credits (1,000/day w/ >=10 credits); 5.5% credit purchase fee noted | Routing marketplace, not a BYOK runtime kill-switch/PII firewall |
| **LiteLLM** | MIT open-source self-hosted proxy (140+ providers) | Free software, requires self-hosted infra/DevOps | Great if you run Docker/K8s; heavier than 1-line Vercel/HTTP proxy |
| **Langfuse** | MIT core observability/evals (gateway in public beta) | Cloud Hobby: 50k units/mo, 2 users, 30-day retention; Core $29/mo | Built for tracing & evals rather than inline kill-switch/secret blocking |
| **Braintrust** | Closed source | $10 credits / 1 GB, 10k scores, 14-day retention; Pro $249/mo | Eval-focused SaaS |
| **LangSmith** | Closed source | 5k base traces/mo, 1 seat; Plus $39/seat/mo | Ecosystem observability |
| **Rivets Software `AgentGate`** | Commercial desktop binary (Mac/Windows local coding-agent hooks) | $79 solo · $499/yr team (5 seats) · $1,499/yr company/MDM | Desktop hook app, NOT a cloud/self-hostable HTTP proxy + MCP server |

*Sources verified in `explorer_survey_3`:* [Stripe newsroom](https://stripe.com/newsroom/news/stripe-agrees-to-acquire-openrouter), [OpenRouter FAQ](https://openrouter.ai/docs/faq), [Portkey](https://portkey.ai/), [Langfuse Pricing](https://langfuse.com/pricing), [OpenObserve Helicone migration](https://openobserve.ai/blog/migrate-from-helicone-to-openobserve/), [Agnost Helicone alternatives](https://agnost.ai/blog/helicone-alternatives/), [Rivets Software AgentGate](https://rivetssoftware.com/agentgate/).

---

## 2. Sharpest $0 Positioning

- **Category:** Independent, Open-Stack Runtime AI Firewall & Spend Kill-Switch (BYOK Pass-Through)
- **Canonical URL:** `https://killlatch.vercel.app` *(consider claiming a cleaner free `https://<brand>.vercel.app` subdomain on Vercel Hobby before major outreach!)*
- **Recommended Tagline:** *"Stop runaway AI bills, leaked secrets, and prompt injections in one line. Independent, BYOK pass-through, $0 software cost."*
- **Core Differentiator:** *"No acquisition lock-in. No enterprise contracts. No Docker cluster required. One-line HTTP proxy + Streamable HTTP MCP server + 9 browser-local tools — upstream API keys never stored."*

### Priority Target Audiences (Ranked by $0 Conversion Likelihood)
1. **MCP & AI Coding-Agent Builders** (Claude Code, Cursor, Antigravity, OpenCode) — need `agentgate_check_action`, `agentgate_scan_secret`, and `agentgate_verify_prompt`.
2. **Solo Founders, Indie Hackers & Hackathon Teams** (OpenAI, Groq, OpenRouter 50 req/day cap, DeepSeek, Vercel AI SDK) — scared of 2 AM infinite loops and leaked `sk-` keys.
3. **Helicone Refugees** — engineers searching `"helicone alternative 2026"` needing a lightweight pass-through proxy.
4. **Multi-Agent Framework Builders** (LangChain, CrewAI, AutoGen) — prone to agent-to-agent chatter storms.
5. **DevSecOps & Small Agencies** — want opt-in `/trust/[agent_id]` verification links and dynamic SVG README badges.

---

## 3. Name Collision Advisory (Read Before Making Public!)

### Retired Legacy Name: `AgentWall` (Do NOT Use)
- `https://agentwall.vercel.app` issues an **HTTP 308 redirect to `https://www.agentwall.space/`** (a competing AI firewall product).
- Other active collisions: `useagentwall.com`, arXiv `2605.16265v1` (`github.com/agentwall/Agentwall`), `Arsh624/agentwall`, `obviyus/agentwall`.
- **Action:** All user-facing references, manifest strings, fallback URLs, and docs should never reference `AgentWall` or `agentwall.vercel.app` (except brief deprecation notes where needed).

### Current Working Name: `AgentGate` — Active Collisions Found
- **Commercial collision:** **Rivets Software LLC** sells **"AgentGate — AI Agent Firewall for Mac / Windows"** (`https://rivetssoftware.com/agentgate/`), priced $79–$1,499/yr with "Panic Freeze" kill switch and audit logs.
- **Other projects/repos sharing `agentgate`:** `agentgate.org`, `AgentStaqAI/agentgate`, `randysalars/agentgate-cli`, `FelixMa01/agentgate`, PyPI `agentgate-firewall`, `arhaamatiq/agentgate`, `agentkitai/agentgate`, plus a UMass Boston Applied AI Institute reference.
- *Caveat:* Web search confirmed active product/repo collisions; **formal USPTO/EUIPO/WIPO trademark clearance has NOT been performed**.

### Your Two Clean Options Before Public Launch

| Option | Approach | Tradeoffs |
| :--- | :--- | :--- |
| **Option A (Fastest — Minimal Churn)** | Consistently qualify as **"AgentGate Cloud"** or **"AgentGate Proxy"** (e.g., repo `ksraj20009/agentgate-proxy`) and add a clear disclaimer: *"Not affiliated with Rivets Software's desktop AgentGate."* | Fast to ship, zero code churn; still shares core search keywords with Rivets Software and 5+ GitHub repos. |
| **Option B (Cleanest Long-Term Brand — Recommended)** | Pick a distinctive, coined, collision-free name (check Google, GitHub, npm, PyPI, `*.vercel.app` availability, and USPTO TESS first — e.g., distinctive `*Fuse`, `*Breaker`, `*Stop`, `*Gate` compound). | Costs **$0** in lost SEO today (0 indexed pages!), completely eliminates confusion and trademark friction before HN/MCP/Dev.to launch. |

### 1-File Rename Guide (Post-M2 Architecture)
Once Milestone M2 lands `src/lib/site.ts` as the single source of truth:
1. Update `SITE_NAME`, `SITE_TAGLINE`, `SITE_URL`, and `GITHUB_REPO_URL` in **`src/lib/site.ts`**.
2. Set `NEXT_PUBLIC_SITE_URL` in Vercel Production Environment Variables (e.g., your new free `https://<brand>.vercel.app`).
3. Update `server.json` (`name`, `title`, `websiteUrl`, `remotes[0].url`), `package.json` (`name`, `homepage`, `repository`), `public/llms.txt`, `public/llms-full.txt`, and `README.md`.
4. Run a repo-wide search for the old name (`git grep -i agentgate`) to catch any remaining error-code display strings or CLI help text, while keeping `X-AgentGate-*` HTTP header aliases temporarily if existing clients depend on them.

---

## 4. Brand Voice & Anti-Hype Rules

| Say This (Credible & Verified) | Avoid Saying (Hype / Inaccurate) |
| :--- | :--- |
| "14 built-in prompt injection regex rules + Base64 decoding" | "18+ AI-powered threat detectors" |
| "Sub-millisecond deterministic regex checks" | "Zero latency" (unbenchmarked) |
| "SHA-256 exact response cache" | "Semantic cache" |
| "Free BYOK stack bounded by your Vercel/Supabase Hobby quotas" | "Unlimited free enterprise SLA" |
| "`node cli/agentgate.mjs` (zero dependencies)" | "`npx agentgate`" (not published to npm yet!) |
| "Unpacked MV3 Chrome extension (Load Unpacked sideload)" | "Install from the Chrome Web Store" (not submitted yet!) |
| "Homepage `loop` preset is simulated for instant preview" | "Real-time live attack telemetry" (when global stats are 0) |
| "Independent, $0 software cost" | Fabricated user counts, stars, or "10,000 live agents" |
| Sentence-case, calm developer copy (Obsidian `#09090b`, Porcelain `#fafafa`, Signal Orange `#ff5a1f`) | "Orange-and-obsidian firewall" or all-caps exclamation hype |

### Visual Identity Reference (Post-Redesign)
- **Dark theme (default):** Canvas `#09090b`, Surface `#111114`, Elevated `#17171b`, Border `#232329`, Ink `#fafafa`, Muted `#a1a1aa`.
- **Light theme:** Canvas `#fafafa`, Surface `#ffffff`, Border `#e4e4e7`, Ink `#09090b`, Muted `#52525b`.
- **Accent:** Signal Orange `#ff5a1f` (hover `#ff6e3a`, deep `#d94612`); Mint `#10b981`, Crimson `#ef4444`, Amber `#f59e0b`.
- **Typography:** `Inter` (UI/body) + `JetBrains Mono` (code, badges, tabular metrics).
- **Logo mark:** Flat `#FF5A1F` rounded square (`rx="8"`) with crisp white shield outline + centered crosshair gate.
