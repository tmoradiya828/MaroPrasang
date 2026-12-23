import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DESIGN_SCHEMA_VERSION,
  MAX_LAYERS,
  blankDesign,
  cloneDesign,
  computeFittedFontSize,
  extractVariableKeys,
  formatEventDate,
  formatEventTime,
  newTextLayer,
  normalizeDesign,
  parseDesign,
  resolveVariables,
  validateVariableKeys,
} from "../src/lib/design";

const context = {
  guest_name: "Ramesh Patel",
  guest_count: "4",
  event_name: "Priya & Arjun Wedding",
  event_date: "Friday, 5 February 2027",
  event_time: "7:30 pm",
  venue_name: "Grand Hyatt",
  venue_address: "SG Highway, Ahmedabad",
  host_name: "The Patel Family",
  rsvp_url: "https://example.test/rsvp/abc",
};

test("resolveVariables replaces known placeholders and leaves unknown ones untouched", () => {
  const text = "Dear {{guest_name}}, join us at {{ venue_name }}. Code: {{unknown_key}}";
  assert.equal(resolveVariables(text, context), "Dear Ramesh Patel, join us at Grand Hyatt. Code: {{unknown_key}}");
});

test("extractVariableKeys / validateVariableKeys report used and unknown keys", () => {
  const design = normalizeDesign({
    layers: [
      { type: "text", text: "Dear {{guest_name}}, you are invited", isVariable: true, variableKey: "guest_name" },
      { type: "text", text: "Code: {{mystery}}" },
    ],
  });
  assert.deepEqual(extractVariableKeys(design).sort(), ["guest_name", "mystery"]);
  const check = validateVariableKeys(design);
  assert.deepEqual(check.used.sort(), ["guest_name", "mystery"]);
  assert.deepEqual(check.unknown, ["mystery"]);
});

test("normalizeDesign clamps canvas, drops unknown layer types and unsafe image sources", () => {
  const normalized = normalizeDesign({
    canvas: { width: 99999, height: 10 },
    background: { type: "linear-gradient", value: "#6D3CC8", secondary: "#452080", angle: 999 },
    layers: [
      { type: "text", text: "Hello", x: "abc", fontSize: 9999, align: "justify", color: "red; background:url(x)" },
      { type: "shape", shape: "hexagon", fill: "#ffffff" },
      { type: "image", src: "javascript:alert(1)" },
      { type: "image", src: "https://cdn.example.com/photo.jpg" },
      { type: "image", src: "/api/assets/42" },
      { type: "video", src: "https://cdn.example.com/x.mp4" },
      null,
    ],
  });
  assert.equal(normalized.schemaVersion, DESIGN_SCHEMA_VERSION);
  assert.equal(normalized.canvas.width, 4000);
  assert.equal(normalized.canvas.height, 200);
  assert.equal(normalized.background.type, "linear-gradient");
  if (normalized.background.type === "linear-gradient") assert.equal(normalized.background.angle, 360);
  assert.equal(normalized.layers.length, 3);
  const [text, shape, image] = normalized.layers;
  assert.equal(text.type, "text");
  if (text.type === "text") {
    assert.equal(text.fontSize, 400);
    assert.equal(text.align, "center");
    assert.match(text.color, /^#[0-9A-Fa-f]{6}$|^#[0-9A-Fa-f]{8}$/);
  }
  assert.equal(shape.type, "shape");
  if (shape.type === "shape") assert.equal(shape.shape, "rect");
  // Only same-origin uploaded files (/api/assets/:id, /api/files/:id) survive — remote and
  // javascript: URLs are stripped so the renderer can never be pointed at arbitrary hosts.
  assert.equal(image.type, "image");
  if (image.type === "image") assert.equal(image.src, "/api/assets/42");
});

test("normalizeDesign caps the number of layers and rejects non-objects", () => {
  const layers = Array.from({ length: MAX_LAYERS + 25 }, (_, i) => ({ type: "text", text: `Layer ${i}` }));
  assert.equal(normalizeDesign({ layers }).layers.length, MAX_LAYERS);
  assert.throws(() => normalizeDesign(null), /must be a JSON object/);
  assert.throws(() => normalizeDesign("nope"), /must be a JSON object/);
});

test("parseDesign falls back to a blank design on bad JSON", () => {
  const fallback = parseDesign("{not json");
  assert.equal(fallback.schemaVersion, DESIGN_SCHEMA_VERSION);
  assert.ok(Array.isArray(fallback.layers));
  const blank = blankDesign();
  assert.ok(cloneDesign(blank) !== blank);
  assert.deepEqual(cloneDesign(blank), blank);
});

test("computeFittedFontSize shrinks long text but never below minFontSize", () => {
  const layer = newTextLayer({ text: "{{guest_name}}", fontSize: 80, minFontSize: 18, width: 300, height: 120, autoFit: true });
  assert.equal(computeFittedFontSize(layer, "Short"), 80);
  const shrunk = computeFittedFontSize(layer, "A very long guest name that definitely does not fit inside the box at eighty pixels");
  assert.ok(shrunk < 80);
  assert.ok(shrunk >= 18);

  const fixed = { ...layer, autoFit: false };
  assert.equal(computeFittedFontSize(fixed, "A very long guest name that definitely does not fit inside the box at eighty pixels"), 80);
});

test("formatEventDate / formatEventTime format in the guest's language without timezone drift", () => {
  const value = "2027-02-05T19:30:00";
  const en = formatEventDate(value, "en");
  assert.match(en, /Friday/);
  assert.match(en, /2027/);
  assert.match(formatEventTime(value, "en"), /7:30/);
  const gu = formatEventDate(value, "gu");
  const hi = formatEventDate(value, "hi");
  assert.notEqual(gu, en);
  assert.notEqual(hi, en);
  assert.equal(formatEventTime("not-a-date"), "");
  assert.equal(formatEventDate("not-a-date"), "not-a-date");
});
