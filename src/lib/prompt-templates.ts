import type { TargetPlatform } from "./context-engine";

export interface PromptTemplate {
  id: string;
  category: "Code" | "Security" | "Growth" | "Visuals" | "Research";
  title: string;
  platform: TargetPlatform;
  rawPrompt: string;
}

export const PROMPT_TEMPLATES: PromptTemplate[] = [
  {
    id: "saas-prd",
    category: "Code",
    title: "1-Page SaaS PRD",
    platform: "claude",
    rawPrompt: "Write a sharp 1-page PRD for my SaaS feature including user stories, edge cases, free-tier DB schema, and acceptance tests.",
  },
  {
    id: "debug-race",
    category: "Code",
    title: "Root-Cause Bug Hunt",
    platform: "antigravity",
    rawPrompt: "Find the root cause of this race condition, explain why it happens in 3 bullets, propose the smallest safe patch, and add a regression test.",
  },
  {
    id: "rls-audit",
    category: "Security",
    title: "Supabase RLS Audit",
    platform: "claude",
    rawPrompt: "Audit my Supabase SQL tables and policies for tenant leakage, missing RLS, anon privilege risks, and unsafe SECURITY DEFINER functions.",
  },
  {
    id: "pr-review",
    category: "Security",
    title: "CodeRabbit PR Audit",
    platform: "chatgpt",
    rawPrompt: "Review this pull request diff for hardcoded secrets, SQL injection, XSS, missing error handling, and mobile layout bugs. Rank findings Critical to Low.",
  },
  {
    id: "mobile-redesign",
    category: "Code",
    title: "Mobile-First UI Fix",
    platform: "antigravity",
    rawPrompt: "Redesign this component for 390px phone screens with 44px touch targets, zero horizontal overflow, clear hierarchy, and accessible contrast.",
  },
  {
    id: "api-cost-cut",
    category: "Security",
    title: "Cut LLM Spend 60%",
    platform: "chatgpt",
    rawPrompt: "Analyze my LLM workflow and suggest concrete ways to cut token costs by 60% using routing, max_tokens clamping, caching, and loop caps.",
  },
  {
    id: "pricing-research",
    category: "Research",
    title: "₹0 Stack Comparison",
    platform: "perplexity",
    rawPrompt: "Compare free-tier limits, cold starts, bandwidth, and India latency for Vercel Hobby, Railway, Cloudflare Pages, and Supabase Free with primary pricing links.",
  },
  {
    id: "competitor-matrix",
    category: "Research",
    title: "Competitor Gap Study",
    platform: "perplexity",
    rawPrompt: "Compare the top 5 AI firewall / prompt shield startups in 2026: pricing, free tier, MCP support, weaknesses, and white-space positioning for solo founders.",
  },
  {
    id: "hero-shot",
    category: "Visuals",
    title: "White & Orange Product Hero",
    platform: "gemini",
    rawPrompt: "Ultra-clean studio hero visual of a blazing orange glass firewall shield protecting a minimalist white smartphone displaying crisp analytics cards, soft daylight shadows, 16:9.",
  },
  {
    id: "reel-script",
    category: "Growth",
    title: "30s Viral Reel Script",
    platform: "gemini",
    rawPrompt: "Write a high-retention 30-second vertical Instagram Reel script comparing AI agents WITHOUT a firewall vs WITH AgentWall (hook, shock moment, save, CTA).",
  },
  {
    id: "launch-post",
    category: "Growth",
    title: "X / LinkedIn Launch Thread",
    platform: "chatgpt",
    rawPrompt: "Draft a punchy 6-post launch thread introducing AgentWall for founders afraid of runaway AI API bills and prompt leaks. Zero hype fluff, real numbers.",
  },
  {
    id: "cold-dm",
    category: "Growth",
    title: "Founder Cold DM",
    platform: "claude",
    rawPrompt: "Write a friendly 45-word cold DM offering a free AgentWall security check to indie AI founders building with Cursor, Antigravity, or Claude Code.",
  },
];
