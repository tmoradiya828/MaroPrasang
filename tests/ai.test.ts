import assert from "node:assert/strict";
import { test } from "node:test";
import { AI_MODEL, AI_PROVIDER, PALETTES, fillPlaceholders, generateDesignConcept, generateWording, pickPalette } from "../src/lib/ai";
import { blankDesign, newTextLayer } from "../src/lib/design";

test("the built-in AI assistant is clearly identified as a local rules engine", () => {
  assert.equal(AI_PROVIDER, "local-rules");
  assert.equal(AI_MODEL, "maroprasang-local-v1");
});

test("fillPlaceholders replaces only supplied, non-empty values", () => {
  assert.equal(fillPlaceholders("Hi {{name}}, see {{venue}} {{x}}", { name: "Asha", venue: "", x: "now" }), "Hi Asha, see {{venue}} now");
});

test("generateWording returns 3 distinct, fully filled options in each language and kind", () => {
  const base = {
    eventName: "Meera & Dev Engagement",
    eventDate: "Saturday, 14 March 2027",
    eventTime: "6:00 pm",
    venueName: "Riverfront Banquet",
    hostName: "The Shah Family",
  };
  for (const language of ["en", "gu", "hi"] as const) {
    for (const kind of ["invitation", "reminder", "thank_you", "save_the_date"] as const) {
      for (const tone of ["formal", "warm", "playful"] as const) {
        const options = generateWording({ ...base, language, kind, tone });
        assert.equal(options.length, 3);
        assert.equal(new Set(options).size, 3, `${language}/${kind}/${tone} should give distinct options`);
        for (const option of options) {
          assert.ok(option.length > 20);
          assert.doesNotMatch(option, /\{\{/, "placeholders must be filled");
          assert.ok(option.includes(base.eventName));
          if (kind === "invitation") assert.ok(option.includes(base.venueName), `${language}/${tone} invitation should mention the venue`);
        }
      }
    }
  }
});

test("generateWording falls back to a generic venue word when no venue is given", () => {
  const [option] = generateWording({
    kind: "invitation",
    tone: "warm",
    language: "en",
    eventName: "Housewarming",
    eventDate: "Sunday, 1 November 2026",
    eventTime: "11:00 am",
    venueName: "",
    hostName: "The Desai Family",
  });
  assert.match(option, /the venue/);
});

test("generateDesignConcept restyles only colours and fonts, keeping structure and text", () => {
  const base = blankDesign();
  base.layers.push(newTextLayer({ text: "{{guest_name}}", isVariable: true, variableKey: "guest_name", fontFamily: "Playfair Display" }));
  const before = JSON.stringify(base);

  const result = generateDesignConcept({ brief: "royal gold wedding reception at night", base });

  // Input document was not mutated.
  assert.equal(JSON.stringify(base), before);
  assert.ok(result.palette.label.length > 0);
  assert.equal(result.design.layers.length, base.layers.length);
  assert.equal(result.design.canvas.width, base.canvas.width);
  assert.equal(result.design.layers[0].type, "text");
  if (result.design.layers[0].type === "text") {
    assert.equal(result.design.layers[0].text, "{{guest_name}}");
    assert.equal(result.design.layers[0].variableKey, "guest_name");
    assert.equal(result.design.layers[0].fontFamily, result.palette.scriptFont);
  }
  assert.equal(result.design.background.type, result.palette.background.type);
  assert.ok(result.notes.some((n) => /no external AI provider was called/i.test(n)));
});

test("pickPalette is deterministic for the same brief", () => {
  assert.equal(pickPalette("pastel floral baby shower").key, pickPalette("pastel floral baby shower").key);
  assert.equal(pickPalette("").key, pickPalette("").key);
  // The returned palette is one of the curated presets.
  assert.ok(PALETTES.some((p) => p.key === pickPalette("royal gold wedding").key));
});
