import { assertPublicHttpsUrl } from "./safe-url";

const UA = "ThermalJobsRadar/1.0 (personal job review; public feeds only)";

const hostReadyAt = new Map<string, number>();
const hostGapMs = new Map<string, number>();

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

function gapFor(host: string): number {
  if (hostGapMs.has(host)) return hostGapMs.get(host) || 250;
  if (host.includes("myworkdayjobs.com")) return 1600;
  if (host.includes("successfactors.") || host.includes("danfoss.com") || host.includes("vestas.com") || host.includes("volvo") || host.includes("rimac")) {
    return 700;
  }
  return 180;
}

async function pace(host: string): Promise<void> {
  const gap = gapFor(host);
  const now = Date.now();
  const ready = hostReadyAt.get(host) || 0;
  if (ready > now) await sleep(ready - now);
  hostReadyAt.set(host, Date.now() + gap);
}

function retryDelay(attempt: number, retryAfter: string | null): number {
  const parsed = retryAfter ? Number(retryAfter) : NaN;
  if (Number.isFinite(parsed) && parsed > 0) return Math.min(parsed * 1000, 20000);
  return Math.min(1500 * 2 ** attempt, 16000);
}

async function fetchOnce(url: string, init: RequestInit | undefined, timeoutMs: number): Promise<Response> {
  let current = url;
  for (let hop = 0; hop < 4; hop++) {
    await assertPublicHttpsUrl(current);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(current, {
        ...init,
        redirect: "manual",
        signal: ctrl.signal,
        headers: {
          "User-Agent": UA,
          Accept: "application/json, application/xml, text/xml, application/rss+xml, */*",
          ...(init?.headers || {}),
        },
        cache: "no-store",
      });
      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get("location");
        if (!location) throw new Error(`HTTP ${res.status}`);
        current = new URL(location, current).toString();
        continue;
      }
      return res;
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error("Too many redirects");
}

export async function fetchText(
  url: string,
  init?: RequestInit & { timeoutMs?: number; retries?: number },
): Promise<string> {
  const retries = init?.retries ?? 4;
  const timeoutMs = init?.timeoutMs ?? 45000;
  let lastError = "request failed";

  for (let attempt = 0; attempt <= retries; attempt++) {
    await pace(hostOf(url));
    try {
      const res = await fetchOnce(url, init, timeoutMs);
      const body = await res.text();
      if (res.status === 429 || res.status === 503 || res.status === 502) {
        lastError = `HTTP ${res.status}`;
        const host = hostOf(url);
        hostGapMs.set(host, Math.min(Math.round(gapFor(host) * 1.5), 6000));
        if (attempt === retries) break;
        await sleep(retryDelay(attempt, res.headers.get("retry-after")));
        continue;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return body;
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      const retryable = /HTTP 429|HTTP 503|HTTP 502|abort|network|fetch failed/i.test(lastError);
      if (!retryable || attempt === retries) break;
      await sleep(retryDelay(attempt, null));
    }
  }
  throw new Error(lastError);
}

export async function fetchJson<T>(url: string, init?: RequestInit & { timeoutMs?: number; retries?: number }): Promise<T> {
  const text = await fetchText(url, init);
  return JSON.parse(text) as T;
}
