import dns from "node:dns/promises";
import net from "node:net";

const TOKEN = /^[a-zA-Z0-9_-]{1,80}$/;
const WORKDAY_HOST = /^[a-z0-9-]+(?:\.wd\d+)?\.myworkdayjobs\.com$/i;
const SUCCESSFACTORS_HOST = /^[a-z0-9.-]+\.successfactors\.(?:com|eu)$/i;

export function safeToken(token: string): boolean {
  return TOKEN.test(token);
}

export function safeWorkdayHost(host: string): boolean {
  return WORKDAY_HOST.test(host.trim());
}

export function safeSuccessFactorsHost(host: string): boolean {
  return SUCCESSFACTORS_HOST.test(host.trim()) && !host.includes("..");
}

export function safeJobs2WebBase(baseUrl: string): boolean {
  try {
    const url = new URL(baseUrl);
    return url.protocol === "https:" && !url.username && !url.password && isPublicHostname(url.hostname);
  } catch {
    return false;
  }
}

export function safeHttpUrl(value: string): string {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return "";
    if (url.username || url.password) return "";
    return url.toString();
  } catch {
    return "";
  }
}

function isPublicHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) {
    return false;
  }
  if (net.isIP(host)) return isPublicIp(host);
  return /^[a-z0-9.-]+$/.test(host) && host.includes(".");
}

function isPublicIp(ip: string): boolean {
  if (net.isIP(ip) === 4) {
    const parts = ip.split(".").map(Number);
    const [a, b] = parts;
    if (a === 10 || a === 127 || a === 0 || a >= 224) return false;
    if (a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && b === 168) return false;
    if (a === 100 && b >= 64 && b <= 127) return false;
    return true;
  }
  const normalized = ip.toLowerCase();
  if (normalized === "::1" || normalized === "::") return false;
  if (normalized.startsWith("fc") || normalized.startsWith("fd") || normalized.startsWith("fe80")) return false;
  if (normalized.startsWith("::ffff:")) return isPublicIp(normalized.slice(7));
  return true;
}

export async function assertPublicHttpsUrl(raw: string): Promise<URL> {
  const url = new URL(raw);
  if (url.protocol !== "https:") throw new Error("Only https feeds are fetched");
  if (url.username || url.password) throw new Error("Feed URL must not include credentials");
  if (!isPublicHostname(url.hostname)) throw new Error("Feed host is not a public hostname");
  if (!net.isIP(url.hostname)) {
    const records = await dns.lookup(url.hostname, { all: true });
    if (!records.length || records.some((record) => !isPublicIp(record.address))) {
      throw new Error("Feed host resolves to a private address");
    }
  }
  return url;
}
