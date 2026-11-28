// Best-effort rate limit (per server instance) that protects the paid AI calls from runaway use.
const PER_IP_PER_MIN = 8;
const GLOBAL_PER_HOUR = 300;
const ipHits = new Map<string, number[]>();
let globalHits: number[] = [];

export function rateLimited(req: Request): boolean {
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  const now = Date.now();
  globalHits = globalHits.filter((t) => now - t < 3_600_000);
  const mine = (ipHits.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (mine.length >= PER_IP_PER_MIN || globalHits.length >= GLOBAL_PER_HOUR) return true;
  mine.push(now);
  globalHits.push(now);
  ipHits.set(ip, mine);
  if (ipHits.size > 5_000) ipHits.clear();
  return false;
}

/** Read a small JSON body, refusing anything over maxBytes. Returns undefined when invalid or too large. */
export async function readSmallJson(req: Request, maxBytes: number): Promise<unknown> {
  if (Number(req.headers.get("content-length") ?? "0") > maxBytes) return undefined;
  try {
    const buf = await req.arrayBuffer();
    if (buf.byteLength > maxBytes) return undefined;
    return JSON.parse(new TextDecoder().decode(buf));
  } catch {
    return undefined;
  }
}
