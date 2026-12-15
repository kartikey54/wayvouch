import { verifyAgentToken, verifyPostback, visitorHash } from "../src/core/sign.js";
import registry from "../registry/offers.json";

interface Env {
  DB: D1Database;
  SIGNING_SECRET: string;   // wrangler secret
  POSTBACK_SECRET: string;  // wrangler secret
  HASH_SALT: string;        // wrangler secret
}

const offers = new Map((registry.offers as Array<{ id: string; affiliate_url: string; affiliate_status: string }>).map((o) => [o.id, o]));

function newClickId(): string {
  const b = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    const m = url.pathname.match(/^\/r\/([a-z0-9-]+)$/);
    if (m && req.method === "GET") return redirect(m[1], url, req, env);
    if (url.pathname === "/postback" && (req.method === "POST" || req.method === "GET")) return postback(url, req, env);
    if (url.pathname === "/health") return new Response("ok");
    return new Response("not found", { status: 404 });
  },
};

async function redirect(offerId: string, url: URL, req: Request, env: Env): Promise<Response> {
  const offer = offers.get(offerId);
  if (!offer) return new Response("unknown offer", { status: 404 });

  const agentId = await verifyAgentToken(url.searchParams.get("agent"), env.SIGNING_SECRET);
  const now = new Date();
  const day = now.toISOString().slice(0, 10);
  const ip = req.headers.get("CF-Connecting-IP") ?? "";
  const ua = req.headers.get("User-Agent") ?? "";
  const clickId = newClickId();
  const vh = await visitorHash(ip, ua, day, env.HASH_SALT);

  await env.DB.prepare(
    "INSERT INTO clicks (click_id, ts, day, offer_id, agent_id, visitor_hash, affiliate_status) VALUES (?, ?, ?, ?, ?, ?, ?)",
  )
    .bind(clickId, now.getTime(), day, offerId, agentId, vh, offer.affiliate_status)
    .run();

  // Placeholder URLs may carry {click_id}; the vendor subid parameter is filled in once a program accepts us.
  const target = offer.affiliate_url.replace("{click_id}", clickId);
  return new Response(null, { status: 302, headers: { Location: target, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
}

async function postback(url: URL, req: Request, env: Env): Promise<Response> {
  const p = req.method === "POST" ? new URLSearchParams(await req.text()) : url.searchParams;
  const click_id = p.get("click_id") ?? "";
  const event = p.get("event") ?? "";
  const amount_cents = Number.parseInt(p.get("amount_cents") ?? "", 10);
  const currency = (p.get("currency") ?? "").toUpperCase();
  if (!/^[0-9a-f]{24}$/.test(click_id) || !/^[a-z_]{1,32}$/.test(event) || !Number.isInteger(amount_cents) || amount_cents < 0 || !/^[A-Z]{3}$/.test(currency)) {
    return new Response("bad request", { status: 400 });
  }
  if (!(await verifyPostback({ click_id, event, amount_cents, currency }, p.get("sig"), env.POSTBACK_SECRET))) {
    return new Response("bad signature", { status: 401 });
  }
  const click = await env.DB.prepare("SELECT click_id FROM clicks WHERE click_id = ?").bind(click_id).first();
  if (!click) return new Response("unknown click", { status: 404 });
  // Unique (click_id, event) makes retries safe.
  await env.DB.prepare("INSERT OR IGNORE INTO conversions (click_id, ts, event, amount_cents, currency) VALUES (?, ?, ?, ?, ?)")
    .bind(click_id, Date.now(), event, amount_cents, currency)
    .run();
  return new Response("ok");
}
