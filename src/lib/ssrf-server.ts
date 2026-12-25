import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import {
  allowLocalUpstream,
  isAllowedLocalHost,
  isPrivateOrReservedIp,
  normalizeHostname,
  validateUpstreamBaseUrl,
} from "./providers";

/**
 * Server-only SSRF guard that validates URL syntax/hostname rules and resolves
 * every A/AAAA record via DNS to block private, loopback, link-local, metadata,
 * IPv4-mapped IPv6, and DNS-to-internal hostnames before outbound `fetch()`.
 *
 * Note: Callers should always pass `redirect: "manual"` to `fetch()` and treat
 * 3xx responses as blocked. Full socket-level IP pinning against TOCTOU DNS
 * rebinding requires a custom `undici` dispatcher (documented caveat).
 */
export async function assertSafeResolvedUrl(
  rawUrl: string,
  options?: { allowLocal?: boolean }
): Promise<{ ok: true; normalized: string; addresses: string[] } | { ok: false; error: string }> {
  const validated = validateUpstreamBaseUrl(rawUrl, options);
  if (!validated.ok) return validated;

  let parsed: URL;
  try {
    parsed = new URL(validated.normalized);
  } catch {
    return { ok: false, error: "Enter a valid URL." };
  }

  const host = normalizeHostname(parsed.hostname);
  const canUseLocal = options?.allowLocal ?? allowLocalUpstream();
  if (isAllowedLocalHost(host) && canUseLocal) {
    return { ok: true, normalized: validated.normalized, addresses: [host] };
  }

  if (isIP(host) !== 0) {
    if (isPrivateOrReservedIp(host)) {
      return {
        ok: false,
        error: "Private, loopback, and cloud-metadata addresses are blocked for security.",
      };
    }
    return { ok: true, normalized: validated.normalized, addresses: [host] };
  }

  try {
    const records = await lookup(host, { all: true, verbatim: true });
    if (!Array.isArray(records) || records.length === 0) {
      return { ok: false, error: "Upstream hostname did not resolve to any IP address." };
    }
    const addresses: string[] = [];
    for (const rec of records) {
      if (isPrivateOrReservedIp(rec.address)) {
        return {
          ok: false,
          error: "Upstream hostname resolves to a blocked private, loopback, or metadata IP address.",
        };
      }
      addresses.push(rec.address);
    }
    return { ok: true, normalized: validated.normalized, addresses };
  } catch {
    return { ok: false, error: "Unable to resolve upstream hostname safely." };
  }
}
