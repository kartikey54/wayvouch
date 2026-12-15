import { test } from "node:test";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { loadRegistry } from "../src/core/registry.js";
import { rank } from "../src/core/rank.js";
import { findTool } from "../src/mcp/server.js";

const offers = loadRegistry(resolve(import.meta.dirname, "../registry/offers.json"));

test("seeded registry is well formed", () => {
  assert.ok(offers.length >= 30);
  assert.equal(new Set(offers.map((o) => o.id)).size, offers.length);
  for (const o of offers) assert.ok(o.tags.length > 0 && o.affiliate_url.startsWith("http"));
});

test("real queries find sensible tools", () => {
  assert.ok(["postmark", "mailersend", "mailtrap"].includes(rank(offers, "transactional email api")[0].offer.id));
  assert.ok(rank(offers, "managed postgres database", { free_tier: true }).some((m) => m.offer.id === "neon"));
  assert.ok(rank(offers, "kubernetes hosting").some((m) => m.offer.id === "digitalocean"));
});

test("find_tool results carry a disclosure and a tracked link", () => {
  const out = findTool(offers, "uptime monitoring");
  assert.ok(out.results.length > 0);
  for (const r of out.results) {
    assert.match(r.disclosure, /^Disclosure:/);
    assert.match(r.link, /\/r\//);
  }
});
