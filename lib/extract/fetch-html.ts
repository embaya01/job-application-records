const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

const MAX_BYTES = 600_000;
const TIMEOUT_MS = 10_000;

export type FetchHtmlResult =
  | { ok: true; html: string; finalUrl: string; status: number }
  | { ok: false; status: number | null; error: string };

export async function fetchHtml(url: string): Promise<FetchHtmlResult> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: ctrl.signal,
      headers: {
        "User-Agent": UA,
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "en-US,en;q=0.9",
      },
    });

    if (!res.ok) {
      return { ok: false, status: res.status, error: `HTTP ${res.status}` };
    }

    // Bound the body so a runaway page can't blow memory.
    const reader = res.body?.getReader();
    if (!reader) {
      const text = await res.text();
      return { ok: true, html: text.slice(0, MAX_BYTES), finalUrl: res.url, status: res.status };
    }

    const chunks: Uint8Array[] = [];
    let received = 0;
    while (received < MAX_BYTES) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.byteLength;
    }
    try {
      await reader.cancel();
    } catch {
      /* ignore */
    }

    const buf = new Uint8Array(received);
    let offset = 0;
    for (const c of chunks) {
      buf.set(c.subarray(0, Math.min(c.byteLength, MAX_BYTES - offset)), offset);
      offset += c.byteLength;
      if (offset >= MAX_BYTES) break;
    }
    const html = new TextDecoder("utf-8").decode(buf.subarray(0, Math.min(offset, MAX_BYTES)));

    return { ok: true, html, finalUrl: res.url, status: res.status };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "unknown fetch error";
    return { ok: false, status: null, error: msg };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Strip scripts/styles and collapse whitespace so the LLM gets cheap, useful input.
 */
export function cleanHtmlForLlm(html: string, maxChars = 50_000): string {
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\s+/g, " ")
    .slice(0, maxChars);
}
