import { test } from "node:test";
import assert from "node:assert/strict";
import { signAgentId, verifyAgentToken, signPostback, verifyPostback, visitorHash } from "../src/core/sign.js";

const secret = "test-secret-not-real";

test("round trip verifies", async () => {
  const t = await signAgentId("agent_42", secret);
  assert.equal(await verifyAgentToken(t, secret), "agent_42");
});

test("wrong secret, tampered id or tampered signature fail", async () => {
  const t = await signAgentId("agent_42", secret);
  assert.equal(await verifyAgentToken(t, "other"), null);
  assert.equal(await verifyAgentToken(t.replace("agent_42", "agent_43"), secret), null);
  assert.equal(await verifyAgentToken(t.slice(0, -1) + (t.endsWith("a") ? "b" : "a"), secret), null);
});

test("malformed tokens are rejected", async () => {
  for (const bad of [null, undefined, "", "v1", "v2.abc.def", "v1.a.b.c", "v1..sig", "agent_42"]) {
    assert.equal(await verifyAgentToken(bad as string, secret), null);
  }
  await assert.rejects(signAgentId("bad id!", secret));
});

test("postback signature binds every field", async () => {
  const f = { click_id: "a".repeat(24), event: "paid", amount_cents: 2500, currency: "usd" };
  const sig = await signPostback(f, secret);
  assert.ok(await verifyPostback(f, sig, secret));
  assert.equal(await verifyPostback({ ...f, amount_cents: 9999 }, sig, secret), false);
  assert.equal(await verifyPostback({ ...f, event: "signup" }, sig, secret), false);
  assert.equal(await verifyPostback(f, null, secret), false);
});

test("visitor hash is stable per day and changes across days", async () => {
  const a = await visitorHash("1.2.3.4", "ua", "2026-12-14", "salt");
  assert.equal(a, await visitorHash("1.2.3.4", "ua", "2026-12-14", "salt"));
  assert.notEqual(a, await visitorHash("1.2.3.4", "ua", "2026-12-15", "salt"));
  assert.ok(!a.includes("1.2.3.4"));
});
