import { cloneDesign, normalizeDesign } from "./design";
import type { DesignDocument, DesignLayer, TextLayer } from "./types";

/**
 * Local, rules-based invitation assistant. It does not call any external AI provider:
 * wording is composed from curated phrases and designs are restyled from curated palettes.
 * Every response is labelled provider "local-rules" so the UI can state that clearly.
 */

export const AI_PROVIDER = "local-rules";
export const AI_MODEL = "maroprasang-local-v1";

export type WordingTone = "formal" | "warm" | "playful";
export type WordingKind = "invitation" | "reminder" | "thank_you" | "save_the_date";
export type WordingLanguage = "en" | "gu" | "hi";

const OPENINGS: Record<WordingLanguage, Record<WordingTone, string[]>> = {
  en: {
    formal: ["With the blessings of our elders,", "It is our privilege to invite you,", "With great pleasure and gratitude,"],
    warm: ["With hearts full of joy,", "Some moments are sweeter when shared with you,", "With love and the warmest of smiles,"],
    playful: ["Get ready to celebrate!", "Clear your calendar and bring your best dance moves,", "Good times are officially loading,"],
  },
  gu: {
    formal: ["વડીલોના આશીર્વાદ સહ,", "અમને આપને આમંત્રિત કરતાં અત્યંત આનંદ થાય છે,", "કૃપા કરીને આપ સહપરિવાર પધારશો,"],
    warm: ["હૃદયની ઊંડી લાગણીથી,", "આનંદના અવસરે આપની ઉપસ્થિતિ અમારા માટે અમૂલ્ય છે,", "પ્રેમ અને સ્નેહ સાથે,"],
    playful: ["તૈયાર થઈ જાઓ આનંદના ઉત્સવ માટે!", "તારીખ નોંધી લો અને ઢોલ નગારાં સાથે આવી જજો,", "મસ્તી અને મહેમાનગતિની ઉજવણી શરૂ થવાની છે,"],
  },
  hi: {
    formal: ["बड़ों के आशीर्वाद सहित,", "हमें आपको आमंत्रित करते हुए अत्यंत हर्ष हो रहा है,", "कृपया आप सपरिवार पधारें,"],
    warm: ["हृदय की गहरी भावनाओं के साथ,", "खुशियों के इस अवसर पर आपकी उपस्थिति अनमोल है,", "प्यार और अपनापन के साथ,"],
    playful: ["जश्न के लिए तैयार हो जाइए!", "तारीख नोट कर लीजिए और ढोल-नगाड़ों के साथ आइए,", "मस्ती और मेहमाननवाज़ी का उत्सव शुरू होने वाला है,"],
  },
};

const CORES: Record<WordingLanguage, Record<WordingKind, string>> = {
  en: {
    invitation: "we joyfully invite you to {{event_name}} on {{event_date}} at {{event_time}}. The celebration will be held at {{venue_name}}.",
    reminder: "this is a gentle reminder that {{event_name}} is coming up on {{event_date}} at {{event_time}} at {{venue_name}}.",
    thank_you: "thank you for being part of {{event_name}}. Your presence made {{event_date}} truly unforgettable.",
    save_the_date: "please save the date for {{event_name}} on {{event_date}} at {{event_time}}. A formal invitation will follow soon.",
  },
  gu: {
    invitation: "અમે આપને {{event_name}} માં હાર્દિક આમંત્રણ આપીએ છીએ. તારીખ: {{event_date}}, સમય: {{event_time}}, સ્થળ: {{venue_name}}.",
    reminder: "યાદ અપાવીએ છીએ કે {{event_name}} {{event_date}} ના રોજ {{event_time}} વાગ્યે {{venue_name}} ખાતે યોજાનાર છે.",
    thank_you: "{{event_name}} માં જોડાવા બદલ આપનો હૃદયપૂર્વક આભાર. આપની ઉપસ્થિતિએ {{event_date}} ને યાદગાર બનાવી દીધી.",
    save_the_date: "કૃપા કરીને {{event_name}} માટે {{event_date}}, {{event_time}} ની તારીખ અને સમય યાદ રાખશો. વિગતવાર આમંત્રણ ટૂંક સમયમાં મોકલવામાં આવશે.",
  },
  hi: {
    invitation: "हम आपको {{event_name}} में सादर आमंत्रित करते हैं। दिनांक: {{event_date}}, समय: {{event_time}}, स्थान: {{venue_name}}।",
    reminder: "यह एक विनम्र याद दिलाना है कि {{event_name}} {{event_date}} को {{event_time}} बजे {{venue_name}} में होगा।",
    thank_you: "{{event_name}} का हिस्सा बनने के लिए आपका हार्दिक धन्यवाद। आपकी उपस्थिति ने {{event_date}} को यादगार बना दिया।",
    save_the_date: "कृपया {{event_name}} के लिए {{event_date}}, {{event_time}} की तारीख याद रखें। विस्तृत निमंत्रण शीघ्र ही भेजा जाएगा।",
  },
};

const CLOSINGS: Record<WordingLanguage, Record<WordingTone, string[]>> = {
  en: {
    formal: ["Your gracious presence is earnestly solicited.", "We look forward to welcoming you with folded hands.", "Kindly grace the occasion with your presence."],
    warm: ["We can't wait to celebrate this beautiful chapter with you.", "Come share our laughter, blessings and sweets.", "Your presence would make our happiness complete."],
    playful: ["Bring your appetite and your best moves!", "Dress up, show up and let's make memories!", "Come for the celebration, stay for the food and music!"],
  },
  gu: {
    formal: ["આપની ઉપસ્થિતિ અમારા માટે આશીર્વાદ સમાન રહેશે.", "નમ્ર નિમંત્રણ છે કે આપ સમયસર પધારીને અમને અનુગ્રહિત કરશો.", "કૃપા કરીને આ અવસરને આપની ઉપસ્થિતિથી ધન્ય બનાવશો."],
    warm: ["આપની સાથે આ આનંદની પળો વહેંચવા અમે ઉત્સુક છીએ.", "આવો, આપણે સાથે હસીએ, આશીર્વાદ લઈએ અને મીઠાઈનો આનંદ લઈએ.", "આપની ઉપસ્થિતિથી અમારો આનંદ દ્વિગુણિત થશે."],
    playful: ["ભરપેટ ભોજન અને ઢોલના તાલે નાચવાની તૈયારી સાથે આવજો!", "સરસ લેતા આવજો, ફોટા પાડીએ અને યાદો બનાવીએ!", "મહેમાનગતિ, મસ્તી અને મસાલા — બધું જ છે!"],
  },
  hi: {
    formal: ["आपकी गरिमामय उपस्थिति हमारे लिए आशीर्वाद स्वरूप होगी।", "सादर निवेदन है कि आप समय पर पधारकर इस अवसर को धन्य करें।", "कृपया अपनी उपस्थिति से इस उत्सव की शोभा बढ़ाएं।"],
    warm: ["आपके साथ ये खुशी के पल बांटने को हम उत्सुक हैं।", "आइए, साथ में हंसें, आशीर्वाद लें और मिठाइयों का आनंद लें।", "आपकी उपस्थिति से हमारी खुशी पूर्ण हो जाएगी।"],
    playful: ["भरपेट खाना और ढोल की थाप पर नाचने की तैयारी से आइए!", "सज-धज कर आइए और यादगार पल बनाइए!", "स्वादिष्ट भोजन, ढेर सारी मस्ती और संगीत — सब कुछ है!"],
  },
};

export function fillPlaceholders(text: string, values: Record<string, string>): string {
  return text.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (whole, key: string) => (key in values && values[key] ? values[key] : whole));
}

export function generateWording(input: {
  kind: WordingKind;
  tone: WordingTone;
  language: WordingLanguage;
  eventName: string;
  eventDate: string;
  eventTime: string;
  venueName: string;
  hostName: string;
}): string[] {
  const openings = OPENINGS[input.language][input.tone];
  const closings = CLOSINGS[input.language][input.tone];
  const core = CORES[input.language][input.kind];
  const values: Record<string, string> = {
    event_name: input.eventName,
    event_date: input.eventDate,
    event_time: input.eventTime,
    venue_name: input.venueName || (input.language === "en" ? "the venue" : input.language === "gu" ? "સ્થળ" : "स्थान"),
    host_name: input.hostName,
  };
  return [0, 1, 2].map((i) => {
    const opening = fillPlaceholders(openings[i], values);
    const closing = fillPlaceholders(closings[i], values);
    return `${opening} ${fillPlaceholders(core, values)} ${closing}`.replace(/\s+/g, " ").trim();
  });
}

// ---------------------------------------------------------------------------
// Design concepts
// ---------------------------------------------------------------------------

export type Palette = {
  key: string;
  label: string;
  background: { type: "linear-gradient"; value: string; secondary: string; angle: number };
  darkText: string;
  lightText: string;
  accent: string;
  headingFont: string;
  bodyFont: string;
  scriptFont: string;
};

export const PALETTES: Palette[] = [
  { key: "royal", label: "Royal Violet", background: { type: "linear-gradient", value: "#3B1A73", secondary: "#1F0E42", angle: 160 }, darkText: "#FFF6E5", lightText: "#FFE9B8", accent: "#E8C36A", headingFont: "Cinzel", bodyFont: "Poppins", scriptFont: "Great Vibes" },
  { key: "ivory", label: "Ivory Gold", background: { type: "linear-gradient", value: "#FFF8EC", secondary: "#F5E6C8", angle: 160 }, darkText: "#4A2C6B", lightText: "#7A4A1E", accent: "#B8860B", headingFont: "Playfair Display", bodyFont: "Poppins", scriptFont: "Great Vibes" },
  { key: "pastel", label: "Pastel Bloom", background: { type: "linear-gradient", value: "#FFE4EF", secondary: "#FFF4E0", angle: 150 }, darkText: "#6B2A52", lightText: "#B04A80", accent: "#D9578F", headingFont: "Playfair Display", bodyFont: "Poppins", scriptFont: "Great Vibes" },
  { key: "haldi", label: "Haldi Sunshine", background: { type: "linear-gradient", value: "#FFD34E", secondary: "#FF9F1C", angle: 160 }, darkText: "#5C2A00", lightText: "#FFF8DC", accent: "#B3261E", headingFont: "Playfair Display", bodyFont: "Poppins", scriptFont: "Great Vibes" },
  { key: "mehndi", label: "Mehndi Emerald", background: { type: "linear-gradient", value: "#1F5F3A", secondary: "#0C2F1C", angle: 160 }, darkText: "#F7F0D8", lightText: "#EAD9A8", accent: "#E0B354", headingFont: "Cormorant Garamond", bodyFont: "Poppins", scriptFont: "Great Vibes" },
  { key: "midnight", label: "Midnight Gala", background: { type: "linear-gradient", value: "#111C3D", secondary: "#070B1A", angle: 170 }, darkText: "#F8FAFC", lightText: "#E2C275", accent: "#D4AF37", headingFont: "Cinzel", bodyFont: "Inter", scriptFont: "Great Vibes" },
  { key: "sky", label: "Baby Blue", background: { type: "linear-gradient", value: "#CDEBFF", secondary: "#EEF8FF", angle: 150 }, darkText: "#173B5E", lightText: "#2E6E9E", accent: "#2E86AB", headingFont: "Poppins", bodyFont: "Poppins", scriptFont: "Great Vibes" },
  { key: "corporate", label: "Executive Navy", background: { type: "linear-gradient", value: "#0B2447", secondary: "#19376D", angle: 165 }, darkText: "#F1F5F9", lightText: "#E2C275", accent: "#E2B659", headingFont: "Cinzel", bodyFont: "Inter", scriptFont: "Playfair Display" },
];

const PALETTE_HINTS: Array<[RegExp, string]> = [
  [/royal|purple|violet|majestic|regal|shaadi|wedding/i, "royal"],
  [/ivory|cream|minimal|elegant|subtle|white/i, "ivory"],
  [/pastel|floral|blush|pink|birthday|girl|baby shower/i, "pastel"],
  [/haldi|turmeric|yellow|mango|marigold|sunshine/i, "haldi"],
  [/mehndi|green|emerald|garden|nature|botanical/i, "mehndi"],
  [/midnight|night|starry|dark|gala|new year/i, "midnight"],
  [/sky|blue|boy|cloud|christening/i, "sky"],
  [/corporate|business|summit|conference|navy|executive|award/i, "corporate"],
];

export function pickPalette(brief: string): Palette {
  for (const [pattern, key] of PALETTE_HINTS) {
    if (pattern.test(brief)) return PALETTES.find((p) => p.key === key)!;
  }
  return PALETTES[0];
}

function luminance(hex: string): number | null {
  const m = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

export function restyleDesign(base: DesignDocument, palette: Palette): DesignDocument {
  const design = cloneDesign(base);
  design.background = { ...palette.background };
  const fontFor = (family: string): { font: string; weight?: number } => {
    if (/Great Vibes/i.test(family)) return { font: palette.scriptFont, weight: 400 };
    if (/Playfair|Cinzel|Cormorant|Serif/i.test(family)) return { font: palette.headingFont };
    return { font: palette.bodyFont };
  };
  design.layers = design.layers.map((layer): DesignLayer => {
    if (layer.type !== "text") return layer;
    const text = layer as TextLayer;
    const lum = luminance(text.color);
    let color = text.color;
    if (lum !== null) {
      if (lum < 0.55) color = palette.darkText;
      else if (text.color.toLowerCase() !== "#ffffff" || lum > 0.9) color = palette.lightText;
    } else if (/white|#fff/i.test(text.color)) {
      color = palette.lightText;
    }
    const { font, weight } = fontFor(text.fontFamily);
    const next: TextLayer = { ...text, color, fontFamily: font };
    if (weight && font === palette.scriptFont) next.fontWeight = 400;
    return next;
  });
  return normalizeDesign(design);
}

export function generateDesignConcept(input: { brief: string; base: DesignDocument }): { design: DesignDocument; palette: Palette; notes: string[] } {
  const palette = pickPalette(input.brief);
  const design = restyleDesign(input.base, palette);
  return {
    design,
    palette,
    notes: [
      `Palette: ${palette.label} (${palette.background.value} → ${palette.background.secondary}).`,
      `Typography: ${palette.headingFont} for headings, ${palette.bodyFont} for details, ${palette.scriptFont} for the guest name.`,
      "Layout, text and ornaments are unchanged — only colours and fonts were restyled.",
      "Generated locally from curated rules; no external AI provider was called.",
    ],
  };
}
