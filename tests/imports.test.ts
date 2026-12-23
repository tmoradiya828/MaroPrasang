import assert from "node:assert/strict";
import { test } from "node:test";
import { guessMapping, normalizeKeyPart, validateImportRow } from "../src/lib/imports";

const mapping = {
  name: "Guest Name",
  phone: "WhatsApp Number",
  email: "Email",
  guest_count: "Heads",
  group: "Side",
  language: "Lang",
};

test("guessMapping matches common header names", () => {
  const guessed = guessMapping(["Guest Name", "WhatsApp Number", "Email", "Heads", "Side", "Lang", "Notes"]);
  assert.equal(guessed.name, "Guest Name");
  assert.equal(guessed.phone, "WhatsApp Number");
  assert.equal(guessed.email, "Email");
  assert.equal(guessed.guest_count, "Heads");
  assert.equal(guessed.group, "Side");
  assert.equal(guessed.language, "Lang");
});

test("guessMapping never maps one column to two fields", () => {
  // "Contact" is a phone hint and must not also be consumed elsewhere.
  const guessed = guessMapping(["Name", "Contact"]);
  assert.equal(guessed.name, "Name");
  assert.equal(guessed.phone, "Contact");
  assert.equal(guessed.email, null);
});

test("validateImportRow normalizes a valid row", () => {
  const result = validateImportRow(
    { "Guest Name": "  Ramesh   Patel ", "WhatsApp Number": "98765 43210", Email: "RAMESH@example.com", Heads: "4", Side: "Bride side", Lang: "Gujarati" },
    mapping,
    { rowNumber: 2 },
  );
  assert.deepEqual(result.errors, {});
  assert.ok(result.normalized);
  assert.equal(result.normalized.name, "Ramesh Patel");
  assert.equal(result.normalized.phone_e164, "+919876543210");
  assert.equal(result.normalized.email, "ramesh@example.com");
  assert.equal(result.normalized.guest_count, 4);
  assert.equal(result.normalized.group, "Bride side");
  assert.equal(result.normalized.language, "gu");
  assert.equal(result.normalized.dedupe_key, "phone:+919876543210");
});

test("validateImportRow collects field errors for a bad row", () => {
  const result = validateImportRow(
    { "Guest Name": "", "WhatsApp Number": "12", Email: "nope", Heads: "50", Side: "", Lang: "" },
    mapping,
    { rowNumber: 7 },
  );
  assert.equal(result.normalized, null);
  assert.equal(result.rowNumber, 7);
  assert.ok(result.errors.name);
  assert.ok(result.errors.phone);
  assert.ok(result.errors.email);
  assert.match(result.errors.guest_count, /cannot exceed 20/);
});

test("validateImportRow applies defaults when optional columns are empty or unmapped", () => {
  const result = validateImportRow(
    { "Guest Name": "Anita Desai", "WhatsApp Number": "", Email: "", Heads: "", Side: "", Lang: "" },
    mapping,
    { rowNumber: 3, defaultLanguage: "hi" },
  );
  assert.deepEqual(result.errors, {});
  assert.ok(result.normalized);
  assert.equal(result.normalized.phone_e164, null);
  assert.equal(result.normalized.guest_count, 1);
  assert.equal(result.normalized.language, "hi");
  assert.equal(result.normalized.dedupe_key, "name:anita desai||");
});

test("validateImportRow keeps custom fields mapped as custom:*", () => {
  const result = validateImportRow(
    { "Guest Name": "Kiran", "WhatsApp Number": "", Email: "", Heads: "", Side: "", Lang: "", "Roll No": "A-12" },
    { ...mapping, "custom:Roll No": "Roll No" },
    { rowNumber: 1 },
  );
  assert.ok(result.normalized);
  assert.deepEqual(result.normalized.custom_fields, { "Roll No": "A-12" });
});

test("normalizeKeyPart trims, lowercases and collapses whitespace", () => {
  assert.equal(normalizeKeyPart("  The   Sharma  Family "), "the sharma family");
});
