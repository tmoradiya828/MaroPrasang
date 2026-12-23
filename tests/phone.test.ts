import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeEmail, normalizeLanguage, normalizePhone, phoneForDisplay } from "../src/lib/phone";

test("normalizePhone: Indian 10-digit numbers get +91", () => {
  const result = normalizePhone("98765 43210");
  assert.equal(result.valid, true);
  assert.equal(result.e164, "+919876543210");
  assert.equal(phoneForDisplay(result.e164), "+91 98765 43210");
});

test("normalizePhone: strips punctuation and handles 0 / 91 prefixes", () => {
  assert.equal(normalizePhone("098765-43210").e164, "+919876543210");
  assert.equal(normalizePhone("91 98765 43210").e164, "+919876543210");
  assert.equal(normalizePhone("+91 (98765) 43210").e164, "+919876543210");
  assert.equal(normalizePhone("0091 98765 43210").e164, "+919876543210");
});

test("normalizePhone: keeps explicit international numbers", () => {
  assert.equal(normalizePhone("+1 415 555 2671").e164, "+14155552671");
  assert.equal(normalizePhone("+971 50 123 4567").e164, "+971501234567");
});

test("normalizePhone: rejects empty, too short, too long and leading-zero numbers", () => {
  assert.equal(normalizePhone("").valid, false);
  assert.equal(normalizePhone("12345").valid, false);
  assert.equal(normalizePhone("+1234567890123456").valid, false);
  const leadingZero = normalizePhone("+0123456789");
  assert.equal(leadingZero.valid, false);
  assert.match(leadingZero.reason ?? "", /leading zero/);
});

test("normalizePhone: non-IN default country only prefixes when a dial code is supplied", () => {
  assert.equal(normalizePhone("4155552671", "US:1").e164, "+14155552671");
  // Without a ":dialCode" suffix no prefix is added, so the number is kept as-is.
  assert.equal(normalizePhone("4155552671", "US").e164, "+4155552671");
});

test("normalizeLanguage and normalizeEmail", () => {
  assert.equal(normalizeLanguage("Gujarati"), "gu");
  assert.equal(normalizeLanguage("gu-IN"), "gu");
  assert.equal(normalizeLanguage("Hindi"), "hi");
  assert.equal(normalizeLanguage("English"), "en");
  assert.equal(normalizeLanguage("klingon"), "en");
  assert.equal(normalizeLanguage("", "gu"), "gu");
  assert.equal(normalizeEmail("  Guest@Example.COM "), "guest@example.com");
  assert.equal(normalizeEmail("not-an-email"), null);
  assert.equal(normalizeEmail(""), null);
});
