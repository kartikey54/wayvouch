import { test } from "node:test";
import assert from "node:assert/strict";
import { rank } from "../src/core/rank.js";
import { disclosureLine } from "../src/core/disclosure.js";
import type { Offer } from "../src/core/types.js";

const mk = (id: string, name: string, tags: string[], extra: Partial<Offer> = {}): Offer => ({
  id, name, summary: `${name} for developers`, tags, traits: {}, affiliate_url: `https://x.test/${id}`,
  affiliate_status: "pending", ...extra,
});

const offers: Offer[] = [
  mk("do", "DigitalOcean", ["cloud hosting", "vps", "kubernetes", "managed database"], { traits: { free_tier: false } }),
  mk("sentry", "Sentry", ["error tracking", "monitoring", "performance"], { traits: { free_tier: true, open_source: true, self_hostable: true } }),
  mk("grafana", "Grafana", ["monitoring", "dashboards", "observability"], { traits: { free_tier: true, open_source: true, self_hostable: true } }),
  mk("vercel", "Vercel", ["frontend hosting", "deploy", "nextjs"], { traits: { free_tier: true } }),
];

test("ranks the best fit first", () => {
  assert.equal(rank(offers, "I need error tracking for my app")[0].offer.id, "sentry");
  assert.equal(rank(offers, "managed kubernetes hosting")[0].offer.id, "do");
});

test("hard constraints filter results", () => {
  const r = rank(offers, "monitoring", { self_hostable: true });
  assert.ok(r.length > 0 && r.every((m) => m.offer.traits.self_hostable));
  assert.equal(rank(offers, "cloud hosting vps", { free_tier: true }).some((m) => m.offer.id === "do"), false);
});

test("no match returns an empty list", () => {
  assert.deepEqual(rank(offers, "quantum knitting"), []);
});

test("limit is respected", () => {
  assert.equal(rank(offers, "monitoring hosting deploy", { limit: 2 }).length, 2);
});

test("commission and affiliate status never change the order", () => {
  const base = rank(offers, "monitoring dashboards").map((m) => m.offer.id);
  const boosted = offers.map((o) => ({ ...o, affiliate_status: "active" as const, commission_note: o.id === "grafana" ? "100% forever" : "1%" }));
  assert.deepEqual(rank(boosted, "monitoring dashboards").map((m) => m.offer.id), base);
  const reversed = [...boosted].reverse();
  assert.deepEqual(rank(reversed, "monitoring dashboards").map((m) => m.offer.id), base);
});

test("disclosure is truthful about status", () => {
  assert.match(disclosureLine(offers[0]), /does not earn a commission/);
  assert.match(disclosureLine({ ...offers[0], affiliate_status: "active" }), /may earn a commission/);
});
