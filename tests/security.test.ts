import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import { hashPassword, randomToken, sha256, verifyPassword } from "../src/lib/crypto";

test("password hashing: scrypt format, verifies correct password, rejects wrong one", () => {
  const stored = hashPassword("correct horse battery staple");
  assert.match(stored, /^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
  assert.equal(verifyPassword("correct horse battery staple", stored), true);
  assert.equal(verifyPassword("wrong password", stored), false);
  // Two hashes of the same password differ because of the random salt.
  assert.notEqual(hashPassword("same"), hashPassword("same"));
});

test("verifyPassword rejects malformed or non-scrypt stored values", () => {
  assert.equal(verifyPassword("x", ""), false);
  assert.equal(verifyPassword("x", "plaintext"), false);
  assert.equal(verifyPassword("x", "bcrypt$aa$bb"), false);
  assert.equal(verifyPassword("x", "scrypt$zz$zz"), false);
});

test("randomToken and sha256 produce url-safe / hex output", () => {
  const a = randomToken(24);
  const b = randomToken(24);
  assert.notEqual(a, b);
  assert.match(a, /^[A-Za-z0-9_-]+$/);
  assert.match(sha256("hello"), /^[0-9a-f]{64}$/);
  assert.equal(sha256("hello"), sha256("hello"));
});

// Same algorithm the Razorpay webhook verifier uses, checked independently here.
test("Razorpay-style HMAC signature check accepts only the matching body", () => {
  const secret = "test_webhook_secret";
  const body = JSON.stringify({ event: "payment.captured", payload: { payment: { entity: { id: "pay_123", order_id: "order_123" } } } });
  const good = createHmac("sha256", secret).update(body).digest("hex");
  const bad = createHmac("sha256", "other_secret").update(body).digest("hex");
  const compute = (raw: string, key: string) => createHmac("sha256", key).update(raw).digest("hex");
  assert.equal(compute(body, secret) === good, true);
  assert.equal(compute(body + " ", secret) === good, false);
  assert.equal(compute(body, secret) === bad, false);
});
