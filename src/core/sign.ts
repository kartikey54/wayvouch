// WebCrypto only, so the same code runs in Node, Workers and browsers.
const enc = new TextEncoder();
const VERSION = "v1";

function b64url(bytes: ArrayBuffer): string {
  let s = "";
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function hmac(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(await crypto.subtle.sign("HMAC", key, enc.encode(message)));
}

const ID_RE = /^[a-zA-Z0-9_-]{3,64}$/;

/** Token format: v1.<agent_id>.<signature>. Agent ids are url-safe and contain no dots. */
export async function signAgentId(agentId: string, secret: string): Promise<string> {
  if (!ID_RE.test(agentId)) throw new Error("agent id must be 3-64 chars of [a-zA-Z0-9_-]");
  const sig = (await hmac(secret, `${VERSION}.${agentId}`)).slice(0, 32);
  return `${VERSION}.${agentId}.${sig}`;
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/** Returns the agent id when the token is valid, otherwise null. */
export async function verifyAgentToken(token: string | null | undefined, secret: string): Promise<string | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== VERSION || !ID_RE.test(parts[1])) return null;
  const expected = (await hmac(secret, `${VERSION}.${parts[1]}`)).slice(0, 32);
  return safeEqual(expected, parts[2]) ? parts[1] : null;
}

/** HMAC for server-to-server conversion postbacks. */
export async function signPostback(
  fields: { click_id: string; event: string; amount_cents: number; currency: string },
  secret: string,
): Promise<string> {
  return hmac(secret, ["pb1", fields.click_id, fields.event, fields.amount_cents, fields.currency.toUpperCase()].join("|"));
}

export async function verifyPostback(
  fields: { click_id: string; event: string; amount_cents: number; currency: string },
  sig: string | null | undefined,
  secret: string,
): Promise<boolean> {
  if (!sig) return false;
  return safeEqual(await signPostback(fields, secret), sig);
}

/** Salted hash for visitor dedupe without storing an address. */
export async function visitorHash(ip: string, ua: string, day: string, salt: string): Promise<string> {
  return (await hmac(salt, `${day}|${ip}|${ua}`)).slice(0, 24);
}
