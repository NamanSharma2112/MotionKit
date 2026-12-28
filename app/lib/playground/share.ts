/* Share links. State travels in the URL hash, which browsers never send to the
   server, as `#s=<codec><base64url>`:
     j…  plain JSON            z…  deflate-raw JSON
   Whichever is shorter wins, so small states stay readable by old browsers. */

const PARAM = "s";
/** Refuse to inflate anything bigger than this (guards against zip bombs). */
const MAX_DECODED_BYTES = 2_000_000;
/** Longest link we offer to copy. Chat apps and proxies truncate beyond this. */
export const MAX_SHARE_URL = 16_000;

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(s: string): Uint8Array<ArrayBuffer> {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function pump(bytes: Uint8Array<ArrayBuffer>, stream: GenericTransformStream, limit = Infinity): Promise<Uint8Array> {
  const reader = new Blob([bytes]).stream().pipeThrough(stream as ReadableWritablePair<Uint8Array, Uint8Array<ArrayBuffer>>).getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) {
      await reader.cancel();
      throw new Error("Shared data is too large");
    }
    chunks.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.length;
  }
  return out;
}

export async function encodeShare(state: unknown): Promise<string> {
  const raw = new TextEncoder().encode(JSON.stringify(state));
  const plain = `j${toBase64Url(raw)}`;
  if (typeof CompressionStream === "undefined") return plain;
  const packed = `z${toBase64Url(await pump(raw, new CompressionStream("deflate-raw")))}`;
  return packed.length < plain.length ? packed : plain;
}

/** Returns the decoded JSON, or null when the token is malformed. */
export async function decodeShare(token: string): Promise<unknown | null> {
  try {
    const bytes = fromBase64Url(token.slice(1));
    if (token[0] === "j") {
      if (bytes.length > MAX_DECODED_BYTES) return null;
      return JSON.parse(new TextDecoder().decode(bytes));
    }
    if (token[0] === "z") {
      const raw = await pump(bytes, new DecompressionStream("deflate-raw"), MAX_DECODED_BYTES);
      return JSON.parse(new TextDecoder().decode(raw));
    }
  } catch {
    /* malformed link: treated as "nothing shared" */
  }
  return null;
}

export function readShareToken(hash: string): string | null {
  return new URLSearchParams(hash.replace(/^#/, "")).get(PARAM);
}

export async function buildShareUrl(base: string, state: unknown): Promise<string> {
  return `${base.split("#")[0]}#${PARAM}=${await encodeShare(state)}`;
}
