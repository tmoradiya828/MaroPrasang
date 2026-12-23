import type {
  DesignBackground,
  DesignDocument,
  DesignLayer,
  FontOption,
  ImageLayer,
  LayerBase,
  PersonalizationContext,
  ShapeKind,
  ShapeLayer,
  TextAlign,
  TextLayer,
  VariableKey,
} from "./types";

export const DESIGN_SCHEMA_VERSION = 1 as const;
export const MAX_LAYERS = 150;

export const FONTS: FontOption[] = [
  { label: "Inter", value: "Inter", css: "'Inter', sans-serif", weights: [400, 500, 600, 700], scripts: ["latin"] },
  { label: "Poppins", value: "Poppins", css: "'Poppins', sans-serif", weights: [400, 500, 600, 700], scripts: ["latin"] },
  { label: "Playfair Display", value: "Playfair Display", css: "'Playfair Display', serif", weights: [400, 500, 600, 700], scripts: ["latin"] },
  { label: "Cinzel", value: "Cinzel", css: "'Cinzel', serif", weights: [400, 600, 700], scripts: ["latin"] },
  { label: "Cormorant Garamond", value: "Cormorant Garamond", css: "'Cormorant Garamond', serif", weights: [400, 500, 600, 700], scripts: ["latin"] },
  { label: "Great Vibes", value: "Great Vibes", css: "'Great Vibes', cursive", weights: [400], scripts: ["latin"] },
  { label: "Noto Sans Gujarati", value: "Noto Sans Gujarati", css: "'Noto Sans Gujarati', sans-serif", weights: [400, 600, 700], scripts: ["gujarati", "latin"] },
  { label: "Noto Serif Devanagari", value: "Noto Serif Devanagari", css: "'Noto Serif Devanagari', serif", weights: [400, 600, 700], scripts: ["devanagari", "latin"] },
];

export const VARIABLES: Array<{ key: VariableKey; label: string; sample: string; hint: string }> = [
  { key: "guest_name", label: "Guest name", sample: "Aarav & Priya", hint: "Personalised for every guest" },
  { key: "guest_count", label: "Guest count", sample: "2", hint: "Allowed attendees" },
  { key: "event_name", label: "Event name", sample: "Aarav weds Priya", hint: "From event details" },
  { key: "event_date", label: "Event date", sample: "Sunday, 14 February 2027", hint: "Formatted in event language" },
  { key: "event_time", label: "Event time", sample: "10:00 AM", hint: "Event start time" },
  { key: "venue_name", label: "Venue name", sample: "The Grand Bhagwati", hint: "From event details" },
  { key: "venue_address", label: "Venue address", sample: "S.G. Highway, Ahmedabad", hint: "From event details" },
  { key: "host_name", label: "Host name", sample: "The Mehta Family", hint: "Host or organisation" },
  { key: "rsvp_url", label: "RSVP link", sample: "maroprasang.in/rsvp/…", hint: "Unique public response link" },
];

export const ALLOWED_VARIABLES = new Set<string>(VARIABLES.map((v) => v.key));

export const SAMPLE_CONTEXT: PersonalizationContext = {
  guest_name: "Aarav & Priya",
  guest_count: "2",
  event_name: "Aarav weds Priya",
  event_date: "Sunday, 14 February 2027",
  event_time: "10:00 AM",
  venue_name: "The Grand Bhagwati",
  venue_address: "S.G. Highway, Ahmedabad",
  host_name: "The Mehta Family",
  rsvp_url: "maroprasang.in/rsvp/sample",
};

export function uid(prefix = "layer"): string {
  const random = typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${random}`;
}

export function cloneDesign(design: DesignDocument): DesignDocument {
  return JSON.parse(JSON.stringify(design)) as DesignDocument;
}

export function extractVariableKeysFromText(text: string): string[] {
  const keys: string[] = [];
  const re = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text))) {
    if (!keys.includes(match[1])) keys.push(match[1]);
  }
  return keys;
}

export function extractVariableKeys(design: DesignDocument): string[] {
  const keys: string[] = [];
  for (const layer of design.layers) {
    if (layer.type !== "text") continue;
    for (const key of extractVariableKeysFromText(layer.text)) {
      if (!keys.includes(key)) keys.push(key);
    }
  }
  return keys;
}

export function validateVariableKeys(design: DesignDocument): { used: string[]; unknown: string[] } {
  const used = extractVariableKeys(design);
  return { used, unknown: used.filter((key) => !ALLOWED_VARIABLES.has(key)) };
}

export function resolveVariables(text: string, context: Partial<PersonalizationContext>): string {
  const merged: Record<string, unknown> = { ...SAMPLE_CONTEXT, ...(context.custom ?? {}) };
  for (const [key, value] of Object.entries(context)) {
    if (key !== "custom" && value != null) merged[key] = String(value);
  }
  return text.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (whole, key: string) => {
    return key in merged && merged[key] != null ? String(merged[key]) : whole;
  });
}

export function computeFittedFontSize(layer: TextLayer, resolvedText: string): number {
  const base = clampNumber(layer.fontSize, 6, 400, 48);
  if (!layer.autoFit) return base;
  const min = clampNumber(layer.minFontSize ?? Math.max(16, base * 0.48), 6, base, base * 0.5);
  const text = resolvedText || " ";
  const width = Math.max(20, layer.width);
  const height = Math.max(20, layer.height);
  const narrowFont = layer.fontFamily.includes("Great Vibes") || layer.fontFamily.includes("Cormorant") ? 0.46 : 0.56;
  const widestWord = Math.max(...text.split(/\s+/).map((word) => word.length));
  const maxCharsByWidth = Math.max(1, Math.floor(width / (base * narrowFont)));
  const effectiveChars = Math.max(maxCharsByWidth, Math.min(text.length, widestWord));
  const charsPerLine = Math.max(1, Math.floor(width / (base * narrowFont)));
  const lines = Math.max(Math.ceil(effectiveChars / charsPerLine), text.split("\n").length);
  const needed = lines * base * layer.lineHeight;
  if (needed <= height) return base;
  const scaled = base * Math.sqrt(height / needed) * 0.98;
  return Math.max(min, Math.round(scaled * 10) / 10);
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  return Math.round(clampNumber(value, min, max, fallback));
}

function str(value: unknown, fallback: string, max = 5000): string {
  return typeof value === "string" ? value.slice(0, max) : fallback;
}

function color(value: unknown, fallback = "#000000"): string {
  const candidate = typeof value === "string" ? value.trim() : "";
  if (
    /^#[0-9a-fA-F]{3,8}$/.test(candidate) ||
    /^rgba?\([\d\s.,%]+\)$/.test(candidate) ||
    /^hsla?\([\d\s.,%deg]+\)$/.test(candidate) ||
    candidate === "transparent" ||
    candidate === "none"
  ) {
    return candidate;
  }
  return fallback;
}

function safeImageSrc(value: unknown): string {
  const src = typeof value === "string" ? value.trim() : "";
  if (/^\/api\/(assets|files)\/[A-Za-z0-9_-]+$/.test(src)) return src;
  return "";
}

function baseFrom(input: Record<string, unknown>, index: number): LayerBase {
  return {
    id: str(input.id, `layer-${index + 1}`, 80).replace(/[^a-zA-Z0-9_-]/g, "-") || `layer-${index + 1}`,
    name: str(input.name, `Layer ${index + 1}`, 100),
    x: clampNumber(input.x, -4000, 6000, 0),
    y: clampNumber(input.y, -4000, 6000, 0),
    width: clampNumber(input.width, 1, 6000, 200),
    height: clampNumber(input.height, 1, 6000, 100),
    rotation: clampNumber(input.rotation, -360, 360, 0),
    opacity: clampNumber(input.opacity, 0, 1, 1),
    locked: Boolean(input.locked),
    hidden: Boolean(input.hidden),
  };
}

export function normalizeDesign(input: unknown): DesignDocument {
  if (!input || typeof input !== "object") throw new Error("Design must be a JSON object.");
  const raw = input as Record<string, unknown>;
  const rawCanvas = (raw.canvas ?? {}) as Record<string, unknown>;
  const width = clampInt(rawCanvas.width, 200, 4000, 1200);
  const height = clampInt(rawCanvas.height, 200, 4000, 1800);

  const rawBg = (raw.background ?? {}) as Record<string, unknown>;
  let background: DesignBackground;
  if (rawBg.type === "linear-gradient") {
    background = {
      type: "linear-gradient",
      value: color(rawBg.value, "#6D3CC8"),
      secondary: color(rawBg.secondary, "#452080"),
      angle: clampNumber(rawBg.angle, 0, 360, 160),
    };
  } else {
    background = { type: "color", value: color(rawBg.value, "#FFFFFF") };
  }

  const rawLayers = Array.isArray(raw.layers) ? raw.layers.slice(0, MAX_LAYERS) : [];
  const layers: DesignLayer[] = [];
  rawLayers.forEach((entry, index) => {
    if (!entry || typeof entry !== "object") return;
    const layer = entry as Record<string, unknown>;
    const base = baseFrom(layer, index);
    if (layer.type === "text") {
      const textLayer: TextLayer = {
        ...base,
        type: "text",
        text: str(layer.text, "Your text here", 2000),
        fontFamily: str(layer.fontFamily, "Poppins", 60),
        fontSize: clampNumber(layer.fontSize, 6, 400, 48),
        fontWeight: clampInt(layer.fontWeight, 100, 900, 400),
        color: color(layer.color, "#24212B"),
        align: (["left", "center", "right"].includes(String(layer.align)) ? layer.align : "center") as TextAlign,
        lineHeight: clampNumber(layer.lineHeight, 0.8, 2.5, 1.2),
        letterSpacing: clampNumber(layer.letterSpacing, -5, 40, 0),
        italic: Boolean(layer.italic),
        autoFit: layer.autoFit === undefined ? true : Boolean(layer.autoFit),
        minFontSize: clampNumber(layer.minFontSize, 6, 400, 20),
        isVariable: Boolean(layer.isVariable),
        variableKey: layer.variableKey ? str(layer.variableKey, "", 40) : undefined,
        textTransform: (["none", "uppercase", "lowercase"].includes(String(layer.textTransform))
          ? layer.textTransform
          : "none") as TextLayer["textTransform"],
        textShadow: Boolean(layer.textShadow),
      };
      layers.push(textLayer);
    } else if (layer.type === "shape") {
      const shapeKinds: ShapeKind[] = ["rect", "ellipse", "line", "diamond", "arch", "pill"];
      const shapeLayer: ShapeLayer = {
        ...base,
        type: "shape",
        shape: (shapeKinds.includes(layer.shape as ShapeKind) ? layer.shape : "rect") as ShapeKind,
        fill: color(layer.fill, "transparent"),
        stroke: color(layer.stroke, "transparent"),
        strokeWidth: clampNumber(layer.strokeWidth, 0, 80, 0),
        radius: clampNumber(layer.radius, 0, 2000, 0),
      };
      layers.push(shapeLayer);
    } else if (layer.type === "image") {
      const src = safeImageSrc(layer.src);
      if (!src) return;
      const imageLayer: ImageLayer = {
        ...base,
        type: "image",
        src,
        fit: layer.fit === "contain" ? "contain" : "cover",
        radius: clampNumber(layer.radius, 0, 2000, 0),
        alt: str(layer.alt, "Uploaded image", 200),
      };
      layers.push(imageLayer);
    }
  });

  return {
    schemaVersion: DESIGN_SCHEMA_VERSION,
    canvas: { width, height, unit: "px" },
    background,
    layers,
  };
}

export function parseDesign(json: string | null | undefined): DesignDocument {
  if (!json) return blankDesign();
  try {
    return normalizeDesign(JSON.parse(json));
  } catch {
    return blankDesign();
  }
}

export function blankDesign(width = 1200, height = 1800): DesignDocument {
  return {
    schemaVersion: 1,
    canvas: { width, height, unit: "px" },
    background: { type: "color", value: "#FFF9EF" },
    layers: [
      {
        id: uid("text"),
        name: "Guest name",
        type: "text",
        x: 100,
        y: 640,
        width: 1000,
        height: 140,
        rotation: 0,
        opacity: 1,
        text: "{{guest_name}}",
        fontFamily: "Great Vibes",
        fontSize: 96,
        fontWeight: 400,
        color: "#6D3CC8",
        align: "center",
        lineHeight: 1.1,
        letterSpacing: 0,
        autoFit: true,
        minFontSize: 42,
        isVariable: true,
        variableKey: "guest_name",
      },
      {
        id: uid("text"),
        name: "Heading",
        type: "text",
        x: 100,
        y: 820,
        width: 1000,
        height: 150,
        rotation: 0,
        opacity: 1,
        text: "You are cordially invited",
        fontFamily: "Playfair Display",
        fontSize: 58,
        fontWeight: 600,
        color: "#24212B",
        align: "center",
        lineHeight: 1.2,
        letterSpacing: 0,
        autoFit: true,
      },
      {
        id: uid("text"),
        name: "Event details",
        type: "text",
        x: 150,
        y: 1040,
        width: 900,
        height: 260,
        rotation: 0,
        opacity: 1,
        text: "{{event_name}}\n{{event_date}} · {{event_time}}\n{{venue_name}}",
        fontFamily: "Poppins",
        fontSize: 34,
        fontWeight: 400,
        color: "#493A5E",
        align: "center",
        lineHeight: 1.7,
        letterSpacing: 0.5,
        autoFit: true,
      },
    ],
  };
}

export function designFont(layer: TextLayer, fontWeight = layer.fontWeight): string {
  const found = FONTS.find((f) => f.value === layer.fontFamily);
  return found ? found.css : `'${layer.fontFamily}', sans-serif`;
}

export function newTextLayer(partial: Partial<TextLayer> = {}): TextLayer {
  return {
    id: uid("text"),
    name: "Text layer",
    type: "text",
    x: 200,
    y: 300,
    width: 800,
    height: 120,
    rotation: 0,
    opacity: 1,
    text: "Double-click to edit",
    fontFamily: "Playfair Display",
    fontSize: 64,
    fontWeight: 600,
    color: "#24212B",
    align: "center",
    lineHeight: 1.2,
    letterSpacing: 0,
    autoFit: true,
    ...partial,
  };
}

export function newShapeLayer(partial: Partial<ShapeLayer> = {}): ShapeLayer {
  return {
    id: uid("shape"),
    name: "Shape",
    type: "shape",
    shape: "rect",
    x: 200,
    y: 300,
    width: 300,
    height: 300,
    rotation: 0,
    opacity: 1,
    fill: "#E9DFFA",
    stroke: "transparent",
    strokeWidth: 0,
    radius: 24,
    ...partial,
  };
}

export function newImageLayer(src: string, partial: Partial<ImageLayer> = {}): ImageLayer {
  return {
    id: uid("image"),
    name: "Image",
    type: "image",
    src,
    x: 300,
    y: 400,
    width: 600,
    height: 600,
    rotation: 0,
    opacity: 1,
    fit: "cover",
    radius: 24,
    ...partial,
  };
}

const LOCALE_MAP: Record<string, string> = { en: "en-IN", gu: "gu-IN", hi: "hi-IN" };

export function localeFor(language: string): string {
  return LOCALE_MAP[language] ?? "en-IN";
}

function wallClockDate(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(value);
  if (!m) return null;
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4] ?? "0"), Number(m[5] ?? "0")));
}

export function formatEventDate(value: string, language = "en"): string {
  const d = wallClockDate(value);
  if (!d) return value;
  try {
    return new Intl.DateTimeFormat(localeFor(language), {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(d);
  } catch {
    return value.slice(0, 10);
  }
}

export function formatEventTime(value: string, language = "en"): string {
  const d = wallClockDate(value);
  if (!d) return "";
  try {
    return new Intl.DateTimeFormat(localeFor(language), {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: "UTC",
    }).format(d);
  } catch {
    return value.slice(11, 16);
  }
}

export function formatEventDateTime(value: string, language = "en"): string {
  return `${formatEventDate(value, language)} · ${formatEventTime(value, language)}`;
}

export function buildSampleContext(event?: {
  title?: string | null;
  event_date?: string | null;
  venue_name?: string | null;
  venue_address?: string | null;
  host_name?: string | null;
  preferred_language?: string | null;
}): PersonalizationContext {
  if (!event) return { ...SAMPLE_CONTEXT };
  return {
    guest_name: "Aarav & Priya",
    guest_count: "2",
    event_name: event.title || SAMPLE_CONTEXT.event_name,
    event_date: event.event_date ? formatEventDate(event.event_date, event.preferred_language ?? "en") : SAMPLE_CONTEXT.event_date,
    event_time: event.event_date ? formatEventTime(event.event_date, event.preferred_language ?? "en") : SAMPLE_CONTEXT.event_time,
    venue_name: event.venue_name || "Venue to be announced",
    venue_address: event.venue_address || "",
    host_name: event.host_name || "Hosted with love",
    rsvp_url: "maroprasang.in/rsvp/sample",
  };
}

export const CANVAS_PRESETS = [
  { label: "Portrait invitation", width: 1200, height: 1800 },
  { label: "Square social card", width: 1080, height: 1080 },
  { label: "Landscape invitation", width: 1600, height: 1000 },
  { label: "A4 print (150 dpi)", width: 1240, height: 1754 },
];
