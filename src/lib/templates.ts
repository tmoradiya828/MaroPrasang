import { newShapeLayer, newTextLayer } from "./design";
import type { DesignDocument, ShapeLayer, TextLayer } from "./types";

type SeedTemplate = {
  slug: string;
  category: string;
  name: string;
  description: string;
  isPremium: boolean;
  aspect: string;
  tags: string[];
  design: DesignDocument;
};

export const TEMPLATE_CATEGORIES = [
  { slug: "wedding", name: "Wedding", description: "Vibrant, royal and traditional wedding invitations." },
  { slug: "engagement", name: "Engagement", description: "Elegant invites for rings, roka and sagai." },
  { slug: "birthday", name: "Birthday", description: "Playful and modern birthday celebrations." },
  { slug: "anniversary", name: "Anniversary", description: "Milestone celebrations with a premium finish." },
  { slug: "housewarming", name: "Housewarming", description: "Griha Pravesh and vastu invites." },
  { slug: "baby-shower", name: "Baby Shower", description: "Soft, joyful welcomes for the little one." },
  { slug: "religious", name: "Religious", description: "Puja, katha, Ramayan and community functions." },
  { slug: "business", name: "Business", description: "Conferences, launches and corporate events." },
];

const txt = (name: string, text: string, x: number, y: number, width: number, height: number, extra: Partial<TextLayer> = {}): TextLayer =>
  newTextLayer({ name, text, x, y, width, height, ...extra });

const shp = (
  name: string,
  shape: ShapeLayer["shape"],
  x: number,
  y: number,
  width: number,
  height: number,
  extra: Partial<ShapeLayer> = {},
): ShapeLayer => newShapeLayer({ name, shape, x, y, width, height, ...extra });

const docs: Record<string, DesignDocument> = {
  "royal-violet": {
    schemaVersion: 1,
    canvas: { width: 1200, height: 1800, unit: "px" },
    background: { type: "linear-gradient", value: "#250F52", secondary: "#6D3CC8", angle: 165 },
    layers: [
      shp("Outer gold frame", "rect", 50, 50, 1100, 1700, { fill: "transparent", stroke: "#D8B36A", strokeWidth: 4, radius: 34 }),
      shp("Inner gold frame", "rect", 76, 76, 1048, 1648, { fill: "transparent", stroke: "rgba(216,179,106,0.55)", strokeWidth: 2, radius: 22 }),
      shp("Temple arch", "arch", 430, 148, 340, 250, { fill: "rgba(216,179,106,0.06)", stroke: "#D8B36A", strokeWidth: 3, radius: 170 }),
      shp("Arch glow", "ellipse", 520, 178, 160, 160, { fill: "rgba(216,179,106,0.16)", stroke: "#D8B36A", strokeWidth: 2 }),
      shp("Arch diamond", "diamond", 585, 243, 30, 30, { fill: "#E7C987", rotation: 0 }),
      shp("Arch dot left", "ellipse", 432, 222, 14, 14, { fill: "#D8B36A" }),
      shp("Arch dot right", "ellipse", 754, 222, 14, 14, { fill: "#D8B36A" }),
      txt("Ganesh invocation", "|| શ્રી ગણેશાય નમઃ ||", 100, 96, 1000, 46, {
        fontFamily: "Noto Sans Gujarati", fontSize: 27, fontWeight: 600, color: "#E9D3A4", letterSpacing: 1.5,
      }),
      txt("Invitation eyebrow", "TOGETHER WITH THEIR FAMILIES", 100, 430, 1000, 50, {
        fontFamily: "Cinzel", fontSize: 27, fontWeight: 600, color: "#E9D3A4", letterSpacing: 6,
      }),
      shp("Left flourish", "line", 160, 510, 270, 2, { fill: "#D8B36A", opacity: 0.8 }),
      shp("Right flourish", "line", 770, 510, 270, 2, { fill: "#D8B36A", opacity: 0.8 }),
      shp("Left flourish diamond", "diamond", 444, 502, 18, 18, { fill: "#D8B36A" }),
      shp("Right flourish diamond", "diamond", 738, 502, 18, 18, { fill: "#D8B36A" }),
      txt("Host name", "{{host_name}}", 100, 542, 1000, 110, {
        fontFamily: "Great Vibes", fontSize: 76, fontWeight: 400, color: "#FFFFFF", lineHeight: 1.1,
      }),
      txt("Event name", "{{event_name}}", 90, 668, 1020, 120, {
        fontFamily: "Cinzel", fontSize: 78, fontWeight: 700, color: "#FFFFFF", letterSpacing: 1.5, minFontSize: 44,
      }),
      txt("Invitation line", "joyfully invite you to celebrate their wedding", 140, 806, 920, 50, {
        fontFamily: "Poppins", fontSize: 27, fontWeight: 400, color: "#E9DFFA", letterSpacing: 0.6,
      }),
      txt("Guest name", "{{guest_name}}", 80, 900, 1040, 190, {
        fontFamily: "Great Vibes", fontSize: 126, fontWeight: 400, color: "#F5D88E", lineHeight: 1.05, isVariable: true,
        variableKey: "guest_name", minFontSize: 52,
      }),
      shp("Details divider left", "line", 330, 1142, 180, 2, { fill: "rgba(233,211,164,0.7)" }),
      shp("Details divider dot", "diamond", 591, 1134, 18, 18, { fill: "#E9D3A4" }),
      shp("Details divider right", "line", 690, 1142, 180, 2, { fill: "rgba(233,211,164,0.7)" }),
      txt("Date and time", "{{event_date}}  ·  {{event_time}}", 100, 1184, 1000, 54, {
        fontFamily: "Poppins", fontSize: 30, fontWeight: 500, color: "#FFFFFF", letterSpacing: 0.4,
      }),
      txt("Venue name", "{{venue_name}}", 120, 1260, 960, 76, {
        fontFamily: "Cinzel", fontSize: 42, fontWeight: 600, color: "#F5D88E",
      }),
      txt("Venue address", "{{venue_address}}", 170, 1342, 860, 96, {
        fontFamily: "Poppins", fontSize: 26, fontWeight: 400, color: "#E5D9F7", lineHeight: 1.5,
      }),
      shp("Bottom flourish left", "line", 150, 1566, 330, 2, { fill: "rgba(216,179,106,0.65)" }),
      shp("Bottom flourish right", "line", 720, 1566, 330, 2, { fill: "rgba(216,179,106,0.65)" }),
      txt("Closing line", "Your presence is our greatest blessing", 150, 1604, 900, 64, {
        fontFamily: "Cormorant Garamond", fontSize: 40, fontWeight: 500, italic: true, color: "#E9D3A4",
      }),
    ],
  },

  "ivory-royal": {
    schemaVersion: 1,
    canvas: { width: 1200, height: 1800, unit: "px" },
    background: { type: "color", value: "#FBF4E8" },
    layers: [
      shp("Maroon frame", "rect", 48, 48, 1104, 1704, { fill: "transparent", stroke: "#7B263A", strokeWidth: 5, radius: 10 }),
      shp("Gold inner frame", "rect", 72, 72, 1056, 1656, { fill: "transparent", stroke: "#C99A45", strokeWidth: 2, radius: 6 }),
      shp("Top mandala outer", "ellipse", 470, 118, 260, 260, { fill: "transparent", stroke: "#C99A45", strokeWidth: 3 }),
      shp("Top mandala middle", "ellipse", 510, 158, 180, 180, { fill: "rgba(201,154,69,0.12)", stroke: "#C99A45", strokeWidth: 2 }),
      shp("Top mandala centre", "ellipse", 556, 204, 88, 88, { fill: "#7B263A" }),
      shp("Corner motif TL", "diamond", 98, 98, 34, 34, { fill: "#C99A45" }),
      shp("Corner motif TR", "diamond", 1068, 98, 34, 34, { fill: "#C99A45" }),
      shp("Corner motif BL", "diamond", 98, 1668, 34, 34, { fill: "#C99A45" }),
      shp("Corner motif BR", "diamond", 1068, 1668, 34, 34, { fill: "#C99A45" }),
      txt("Ganesh invocation", "શ્રી ગણેશાય નમઃ", 100, 390, 1000, 44, {
        fontFamily: "Noto Sans Gujarati", fontSize: 26, fontWeight: 600, color: "#7B263A", letterSpacing: 1,
      }),
      txt("Eyebrow", "WITH THE BLESSINGS OF OUR ELDERS", 100, 462, 1000, 48, {
        fontFamily: "Cinzel", fontSize: 25, fontWeight: 600, color: "#9A6B2F", letterSpacing: 5,
      }),
      txt("Host name", "{{host_name}}", 100, 530, 1000, 96, {
        fontFamily: "Cormorant Garamond", fontSize: 64, fontWeight: 600, italic: true, color: "#49331F",
      }),
      txt("Invitation line", "request the pleasure of your company at the wedding of", 170, 644, 860, 50, {
        fontFamily: "Cormorant Garamond", fontSize: 34, fontWeight: 500, color: "#6C5544",
      }),
      txt("Event name", "{{event_name}}", 90, 716, 1020, 140, {
        fontFamily: "Playfair Display", fontSize: 82, fontWeight: 700, color: "#7B263A", minFontSize: 48,
      }),
      txt("Guest name", "{{guest_name}}", 90, 894, 1020, 160, {
        fontFamily: "Great Vibes", fontSize: 124, fontWeight: 400, color: "#7B263A", isVariable: true, variableKey: "guest_name", minFontSize: 52,
      }),
      shp("Divider", "line", 420, 1100, 360, 2, { fill: "#C99A45" }),
      shp("Divider diamond", "diamond", 588, 1088, 24, 24, { fill: "#C99A45" }),
      txt("Date and time", "{{event_date}}\n{{event_time}}", 180, 1150, 840, 130, {
        fontFamily: "Poppins", fontSize: 31, fontWeight: 500, color: "#49331F", lineHeight: 1.6,
      }),
      txt("Venue name", "{{venue_name}}", 140, 1312, 920, 72, {
        fontFamily: "Playfair Display", fontSize: 46, fontWeight: 600, color: "#7B263A",
      }),
      txt("Venue address", "{{venue_address}}", 180, 1392, 840, 90, {
        fontFamily: "Poppins", fontSize: 26, fontWeight: 400, color: "#6C5544", lineHeight: 1.5,
      }),
      txt("Footer", "A new beginning, blessed by your presence", 160, 1580, 880, 64, {
        fontFamily: "Cormorant Garamond", fontSize: 40, fontWeight: 500, italic: true, color: "#9A6B2F",
      }),
    ],
  },

  "haldi-bloom": {
    schemaVersion: 1,
    canvas: { width: 1200, height: 1800, unit: "px" },
    background: { type: "linear-gradient", value: "#FFF4C7", secondary: "#FFD27A", angle: 155 },
    layers: [
      shp("Top sun wash", "ellipse", 300, 90, 600, 600, { fill: "rgba(255,255,255,0.35)" }),
      shp("Petal 1", "ellipse", 520, 120, 80, 150, { fill: "rgba(244,140,37,0.28)" }),
      shp("Petal 2", "ellipse", 610, 120, 80, 150, { fill: "rgba(244,140,37,0.28)" }),
      shp("Petal 3", "ellipse", 468, 182, 150, 80, { fill: "rgba(244,140,37,0.24)" }),
      shp("Petal 4", "ellipse", 590, 182, 150, 80, { fill: "rgba(244,140,37,0.24)" }),
      shp("Marigold centre", "ellipse", 544, 174, 112, 112, { fill: "#F59E0B" }),
      shp("Leaf left", "ellipse", 190, 150, 150, 62, { fill: "rgba(47,93,80,0.7)", rotation: -32 }),
      shp("Leaf right", "ellipse", 860, 150, 150, 62, { fill: "rgba(47,93,80,0.7)", rotation: 32 }),
      shp("Leaf left low", "ellipse", 130, 1270, 170, 64, { fill: "rgba(47,93,80,0.55)", rotation: 28 }),
      shp("Leaf right low", "ellipse", 900, 1310, 170, 64, { fill: "rgba(47,93,80,0.55)", rotation: -28 }),
      shp("Dotted border top", "line", 340, 346, 520, 3, { fill: "rgba(107,46,22,0.5)" }),
      txt("Eyebrow", "HALDI CEREMONY", 100, 390, 1000, 56, {
        fontFamily: "Cinzel", fontSize: 34, fontWeight: 700, color: "#7A2E12", letterSpacing: 9,
      }),
      txt("Event name", "{{event_name}}", 90, 486, 1020, 130, {
        fontFamily: "Playfair Display", fontSize: 76, fontWeight: 700, color: "#5B2410", minFontSize: 46,
      }),
      txt("Invitation line", "Join us for a morning of sunshine, music and marigolds", 180, 636, 840, 92, {
        fontFamily: "Poppins", fontSize: 28, fontWeight: 400, color: "#8A4B24", lineHeight: 1.5,
      }),
      shp("Guest card", "rect", 110, 790, 980, 230, { fill: "rgba(255,255,255,0.72)", stroke: "#F59E0B", strokeWidth: 2, radius: 115 }),
      txt("Guest label", "DEAR", 200, 834, 800, 36, {
        fontFamily: "Poppins", fontSize: 22, fontWeight: 600, color: "#B45309", letterSpacing: 6,
      }),
      txt("Guest name", "{{guest_name}}", 160, 878, 880, 112, {
        fontFamily: "Great Vibes", fontSize: 98, fontWeight: 400, color: "#7A2E12", isVariable: true, variableKey: "guest_name", minFontSize: 44,
      }),
      txt("Date and time", "{{event_date}}  ·  {{event_time}}", 110, 1090, 980, 56, {
        fontFamily: "Poppins", fontSize: 31, fontWeight: 600, color: "#5B2410",
      }),
      txt("Venue name", "{{venue_name}}", 130, 1170, 940, 74, {
        fontFamily: "Playfair Display", fontSize: 46, fontWeight: 600, color: "#7A2E12",
      }),
      txt("Venue address", "{{venue_address}}", 180, 1250, 840, 92, {
        fontFamily: "Poppins", fontSize: 26, fontWeight: 400, color: "#8A4B24", lineHeight: 1.5,
      }),
      shp("Bottom divider", "line", 430, 1516, 340, 2, { fill: "rgba(122,46,18,0.45)" }),
      txt("Host line", "With warm regards, {{host_name}}", 140, 1552, 920, 64, {
        fontFamily: "Cormorant Garamond", fontSize: 40, fontWeight: 600, italic: true, color: "#5B2410",
      }),
    ],
  },

  "blush-engagement": {
    schemaVersion: 1,
    canvas: { width: 1200, height: 1800, unit: "px" },
    background: { type: "linear-gradient", value: "#FFF7F3", secondary: "#FBE3DA", angle: 150 },
    layers: [
      shp("Soft circle", "ellipse", 290, 130, 620, 620, { fill: "rgba(255,255,255,0.55)" }),
      shp("Ring left", "ellipse", 442, 202, 214, 214, { fill: "transparent", stroke: "#C99A45", strokeWidth: 14 }),
      shp("Ring right overlap", "ellipse", 544, 202, 214, 214, { fill: "transparent", stroke: "#B76E79", strokeWidth: 14 }),
      shp("Diamond gem", "diamond", 592, 148, 38, 38, { fill: "#E7C987" }),
      shp("Corner line TL", "line", 96, 330, 170, 2, { fill: "#B76E79", opacity: 0.5 }),
      shp("Corner line TR", "line", 934, 330, 170, 2, { fill: "#B76E79", opacity: 0.5 }),
      txt("Eyebrow", "TOGETHER WITH FAMILIES", 100, 462, 1000, 48, {
        fontFamily: "Cinzel", fontSize: 26, fontWeight: 600, color: "#A25B66", letterSpacing: 6,
      }),
      txt("Event name", "{{event_name}}", 90, 538, 1020, 132, {
        fontFamily: "Playfair Display", fontSize: 80, fontWeight: 700, color: "#6E2A3A", minFontSize: 48,
      }),
      txt("Invitation line", "invite you to celebrate their engagement", 150, 690, 900, 52, {
        fontFamily: "Cormorant Garamond", fontSize: 40, fontWeight: 500, italic: true, color: "#8D5A63",
      }),
      shp("Guest ribbon", "pill", 150, 812, 900, 196, { fill: "#FFFFFF", stroke: "#E4B7A0", strokeWidth: 2, radius: 100 }),
      txt("Guest label", "DEAREST", 200, 842, 800, 34, {
        fontFamily: "Poppins", fontSize: 21, fontWeight: 600, color: "#B76E79", letterSpacing: 5,
      }),
      txt("Guest name", "{{guest_name}}", 190, 878, 820, 104, {
        fontFamily: "Great Vibes", fontSize: 94, fontWeight: 400, color: "#7B263A", isVariable: true, variableKey: "guest_name", minFontSize: 42,
      }),
      txt("Date and time", "{{event_date}}\n{{event_time}}", 200, 1080, 800, 124, {
        fontFamily: "Poppins", fontSize: 30, fontWeight: 500, color: "#5D3B42", lineHeight: 1.6,
      }),
      shp("Divider", "line", 500, 1248, 200, 2, { fill: "#C99A45" }),
      txt("Venue name", "{{venue_name}}", 140, 1290, 920, 74, {
        fontFamily: "Playfair Display", fontSize: 46, fontWeight: 600, color: "#6E2A3A",
      }),
      txt("Venue address", "{{venue_address}}", 180, 1372, 840, 90, {
        fontFamily: "Poppins", fontSize: 26, fontWeight: 400, color: "#8D5A63", lineHeight: 1.5,
      }),
      txt("Host line", "With love, {{host_name}}", 140, 1572, 920, 64, {
        fontFamily: "Cormorant Garamond", fontSize: 42, fontWeight: 600, italic: true, color: "#A25B66",
      }),
    ],
  },

  "pastel-bloom": {
    schemaVersion: 1,
    canvas: { width: 1200, height: 1800, unit: "px" },
    background: { type: "linear-gradient", value: "#FFF0F6", secondary: "#E5F6FF", angle: 140 },
    layers: [
      shp("Balloon pink", "ellipse", 158, 150, 154, 196, { fill: "#FF8FB3" }),
      shp("Balloon pink knot", "diamond", 222, 338, 24, 24, { fill: "#FF6F9C" }),
      shp("Balloon teal", "ellipse", 884, 196, 160, 204, { fill: "#63D2D0" }),
      shp("Balloon teal knot", "diamond", 952, 392, 24, 24, { fill: "#2FB8B6" }),
      shp("Balloon lilac", "ellipse", 1002, 102, 112, 144, { fill: "#B9A2FF" }),
      shp("String 1", "line", 232, 362, 3, 250, { fill: "#FF8FB3", opacity: 0.65 }),
      shp("String 2", "line", 960, 414, 3, 198, { fill: "#63D2D0", opacity: 0.65 }),
      shp("Confetti 1", "diamond", 330, 250, 22, 22, { fill: "#FFC857" }),
      shp("Confetti 2", "diamond", 790, 180, 18, 18, { fill: "#FF8FB3" }),
      shp("Confetti 3", "diamond", 704, 306, 14, 14, { fill: "#63D2D0" }),
      shp("Confetti 4", "diamond", 432, 396, 18, 18, { fill: "#B9A2FF" }),
      shp("Cake circle", "ellipse", 492, 504, 216, 216, { fill: "#FFFFFF", stroke: "#FFB3C9", strokeWidth: 4 }),
      shp("Cake base", "rect", 548, 632, 104, 54, { fill: "#FFB3C9", radius: 14 }),
      shp("Cake icing", "rect", 536, 612, 128, 26, { fill: "#FF7FA8", radius: 13 }),
      shp("Candle", "line", 598, 574, 5, 40, { fill: "#63D2D0" }),
      shp("Candle flame", "ellipse", 591, 556, 18, 24, { fill: "#FFC857" }),
      txt("Eyebrow", "YOU'RE INVITED TO CELEBRATE", 100, 786, 1000, 48, {
        fontFamily: "Poppins", fontSize: 25, fontWeight: 600, color: "#C24575", letterSpacing: 5,
      }),
      txt("Event name", "{{event_name}}", 90, 852, 1020, 132, {
        fontFamily: "Playfair Display", fontSize: 82, fontWeight: 700, color: "#3C2A4D", minFontSize: 48,
      }),
      txt("Guest name", "{{guest_name}}", 90, 1000, 1020, 160, {
        fontFamily: "Great Vibes", fontSize: 124, fontWeight: 400, color: "#D6457A", isVariable: true, variableKey: "guest_name", minFontSize: 52,
      }),
      txt("Invitation line", "Come for cake, laughter and beautiful memories", 160, 1186, 880, 54, {
        fontFamily: "Poppins", fontSize: 28, fontWeight: 400, color: "#5E4B72",
      }),
      shp("Details card", "rect", 130, 1280, 940, 300, { fill: "rgba(255,255,255,0.8)", stroke: "#FFD0E0", strokeWidth: 3, radius: 42 }),
      txt("Details", "{{event_date}}  ·  {{event_time}}\n{{venue_name}}\n{{venue_address}}", 180, 1320, 840, 220, {
        fontFamily: "Poppins", fontSize: 28, fontWeight: 500, color: "#3C2A4D", lineHeight: 1.7,
      }),
      txt("Host line", "Hosted with love by {{host_name}}", 140, 1624, 920, 56, {
        fontFamily: "Poppins", fontSize: 27, fontWeight: 500, color: "#C24575",
      }),
    ],
  },

  "midnight-gala": {
    schemaVersion: 1,
    canvas: { width: 1200, height: 1800, unit: "px" },
    background: { type: "linear-gradient", value: "#080E26", secondary: "#1E2C5E", angle: 170 },
    layers: [
      shp("Outer frame", "rect", 54, 54, 1092, 1692, { fill: "transparent", stroke: "rgba(214,177,104,0.75)", strokeWidth: 2, radius: 8 }),
      shp("Moon glow", "ellipse", 420, 124, 360, 360, { fill: "rgba(214,177,104,0.08)" }),
      shp("Moon", "ellipse", 520, 190, 160, 160, { fill: "transparent", stroke: "#D6B168", strokeWidth: 4 }),
      shp("Star 1", "diamond", 250, 220, 22, 22, { fill: "#F5D88E" }),
      shp("Star 2", "diamond", 928, 200, 16, 16, { fill: "#F5D88E" }),
      shp("Star 3", "diamond", 342, 400, 14, 14, { fill: "#FFFFFF" }),
      shp("Star 4", "diamond", 836, 420, 22, 22, { fill: "#F5D88E" }),
      shp("Star 5", "ellipse", 176, 360, 10, 10, { fill: "#FFFFFF" }),
      shp("Star 6", "ellipse", 1004, 520, 12, 12, { fill: "#FFFFFF" }),
      shp("Star 7", "diamond", 208, 1210, 18, 18, { fill: "rgba(245,216,142,0.8)" }),
      shp("Star 8", "diamond", 966, 1340, 18, 18, { fill: "rgba(245,216,142,0.8)" }),
      shp("Top line", "line", 390, 474, 420, 2, { fill: "#D6B168" }),
      txt("Eyebrow", "TOGETHER THROUGH EVERY SEASON", 100, 510, 1000, 48, {
        fontFamily: "Cinzel", fontSize: 26, fontWeight: 600, color: "#D6B168", letterSpacing: 6,
      }),
      txt("Event name", "{{event_name}}", 90, 584, 1020, 140, {
        fontFamily: "Cinzel", fontSize: 76, fontWeight: 700, color: "#FFFFFF", minFontSize: 46,
      }),
      txt("Invitation line", "request the pleasure of your company at their anniversary celebration", 160, 742, 880, 92, {
        fontFamily: "Cormorant Garamond", fontSize: 36, fontWeight: 500, italic: true, color: "#C7D2F5", lineHeight: 1.45,
      }),
      txt("Guest name", "{{guest_name}}", 90, 880, 1020, 180, {
        fontFamily: "Great Vibes", fontSize: 126, fontWeight: 400, color: "#F5D88E", isVariable: true, variableKey: "guest_name", minFontSize: 52,
      }),
      shp("Divider left", "line", 280, 1112, 220, 2, { fill: "rgba(214,177,104,0.75)" }),
      shp("Divider diamond", "diamond", 588, 1098, 24, 24, { fill: "#D6B168" }),
      shp("Divider right", "line", 700, 1112, 220, 2, { fill: "rgba(214,177,104,0.75)" }),
      txt("Date and time", "{{event_date}}  ·  {{event_time}}", 100, 1164, 1000, 56, {
        fontFamily: "Poppins", fontSize: 30, fontWeight: 500, color: "#FFFFFF", letterSpacing: 0.6,
      }),
      txt("Venue name", "{{venue_name}}", 130, 1248, 940, 74, {
        fontFamily: "Cinzel", fontSize: 44, fontWeight: 600, color: "#F5D88E",
      }),
      txt("Venue address", "{{venue_address}}", 180, 1332, 840, 90, {
        fontFamily: "Poppins", fontSize: 26, fontWeight: 400, color: "#C7D2F5", lineHeight: 1.5,
      }),
      txt("Host line", "Celebrating with {{host_name}}", 140, 1588, 920, 64, {
        fontFamily: "Cormorant Garamond", fontSize: 42, fontWeight: 500, italic: true, color: "#D6B168",
      }),
    ],
  },

  "griha-arambh": {
    schemaVersion: 1,
    canvas: { width: 1200, height: 1800, unit: "px" },
    background: { type: "linear-gradient", value: "#F6F9F2", secondary: "#E3EFE1", angle: 160 },
    layers: [
      shp("Temple arch", "arch", 300, 106, 600, 510, { fill: "#2F5D50", radius: 300 }),
      shp("Inner arch", "arch", 330, 140, 540, 456, { fill: "#F6F9F2", stroke: "#D98C2B", strokeWidth: 3, radius: 270 }),
      shp("Diya glow", "ellipse", 500, 240, 200, 200, { fill: "rgba(217,140,43,0.22)" }),
      shp("Diya bowl", "ellipse", 544, 372, 112, 44, { fill: "#D98C2B" }),
      shp("Diya flame", "ellipse", 580, 316, 40, 64, { fill: "#F59E0B" }),
      txt("Ganesh invocation", "શ્રી ગણેશાય નમઃ", 100, 472, 1000, 54, {
        fontFamily: "Noto Sans Gujarati", fontSize: 32, fontWeight: 600, color: "#D98C2B",
      }),
      txt("Gujarati heading", "ગૃહ પ્રવેશ", 100, 650, 1000, 110, {
        fontFamily: "Noto Sans Gujarati", fontSize: 86, fontWeight: 700, color: "#234A3F",
      }),
      txt("Eyebrow", "HOUSEWARMING CEREMONY", 100, 772, 1000, 48, {
        fontFamily: "Cinzel", fontSize: 27, fontWeight: 600, color: "#B56A18", letterSpacing: 6,
      }),
      txt("Event name", "{{event_name}}", 90, 840, 1020, 116, {
        fontFamily: "Playfair Display", fontSize: 68, fontWeight: 700, color: "#234A3F", minFontSize: 44,
      }),
      txt("Guest label", "We joyfully welcome", 100, 984, 1000, 44, {
        fontFamily: "Cormorant Garamond", fontSize: 36, fontWeight: 500, italic: true, color: "#56766C",
      }),
      txt("Guest name", "{{guest_name}}", 90, 1032, 1020, 150, {
        fontFamily: "Great Vibes", fontSize: 112, fontWeight: 400, color: "#B56A18", isVariable: true, variableKey: "guest_name", minFontSize: 48,
      }),
      txt("Date and time", "{{event_date}}  ·  {{event_time}}", 100, 1220, 1000, 56, {
        fontFamily: "Poppins", fontSize: 30, fontWeight: 600, color: "#234A3F",
      }),
      txt("Venue name", "{{venue_name}}", 140, 1298, 920, 72, {
        fontFamily: "Playfair Display", fontSize: 44, fontWeight: 600, color: "#234A3F",
      }),
      txt("Venue address", "{{venue_address}}", 190, 1378, 820, 90, {
        fontFamily: "Poppins", fontSize: 26, fontWeight: 400, color: "#56766C", lineHeight: 1.5,
      }),
      shp("Bottom dot 1", "ellipse", 534, 1532, 18, 18, { fill: "#D98C2B" }),
      shp("Bottom dot 2", "ellipse", 588, 1524, 26, 26, { fill: "#2F5D50" }),
      shp("Bottom dot 3", "ellipse", 648, 1532, 18, 18, { fill: "#D98C2B" }),
      txt("Host line", "With warm regards, {{host_name}}", 140, 1584, 920, 64, {
        fontFamily: "Cormorant Garamond", fontSize: 40, fontWeight: 600, italic: true, color: "#234A3F",
      }),
    ],
  },

  "little-star": {
    schemaVersion: 1,
    canvas: { width: 1200, height: 1800, unit: "px" },
    background: { type: "linear-gradient", value: "#E9F6FF", secondary: "#FFF0F6", angle: 155 },
    layers: [
      shp("Cloud 1", "ellipse", 150, 180, 230, 110, { fill: "rgba(255,255,255,0.9)" }),
      shp("Cloud 2", "ellipse", 840, 130, 260, 120, { fill: "rgba(255,255,255,0.9)" }),
      shp("Moon", "ellipse", 560, 122, 150, 150, { fill: "#FFD98A" }),
      shp("Moon cut", "ellipse", 610, 104, 130, 130, { fill: "#E9F6FF" }),
      shp("Star big", "diamond", 342, 280, 36, 36, { fill: "#FFC857" }),
      shp("Star small 1", "diamond", 820, 300, 24, 24, { fill: "#FFB3C9" }),
      shp("Star small 2", "diamond", 250, 420, 18, 18, { fill: "#8FD8F5" }),
      shp("Star small 3", "diamond", 940, 460, 28, 28, { fill: "#FFC857" }),
      shp("Star small 4", "diamond", 706, 220, 16, 16, { fill: "#B9A2FF" }),
      shp("Cloud bottom L", "ellipse", 120, 1380, 300, 120, { fill: "rgba(255,255,255,0.72)" }),
      shp("Cloud bottom R", "ellipse", 820, 1420, 300, 120, { fill: "rgba(255,255,255,0.72)" }),
      txt("Eyebrow", "A LITTLE STAR IS ON THE WAY", 100, 548, 1000, 50, {
        fontFamily: "Poppins", fontSize: 27, fontWeight: 600, color: "#3F7EA6", letterSpacing: 5,
      }),
      txt("Event name", "{{event_name}}", 90, 620, 1020, 132, {
        fontFamily: "Playfair Display", fontSize: 80, fontWeight: 700, color: "#2E4B63", minFontSize: 48,
      }),
      txt("Invitation line", "Please join us for a baby shower brunch", 170, 770, 860, 52, {
        fontFamily: "Cormorant Garamond", fontSize: 40, fontWeight: 500, italic: true, color: "#5D7A90",
      }),
      shp("Guest cloud card", "pill", 150, 872, 900, 210, { fill: "rgba(255,255,255,0.88)", stroke: "#BFE3F7", strokeWidth: 3, radius: 105 }),
      txt("Guest label", "SWEET WISHES FOR", 200, 902, 800, 36, {
        fontFamily: "Poppins", fontSize: 21, fontWeight: 600, color: "#5BA7CF", letterSpacing: 5,
      }),
      txt("Guest name", "{{guest_name}}", 190, 944, 820, 108, {
        fontFamily: "Great Vibes", fontSize: 96, fontWeight: 400, color: "#3F7EA6", isVariable: true, variableKey: "guest_name", minFontSize: 42,
      }),
      txt("Date and time", "{{event_date}}  ·  {{event_time}}", 100, 1142, 1000, 56, {
        fontFamily: "Poppins", fontSize: 30, fontWeight: 600, color: "#2E4B63",
      }),
      txt("Venue name", "{{venue_name}}", 140, 1224, 920, 72, {
        fontFamily: "Playfair Display", fontSize: 46, fontWeight: 600, color: "#2E4B63",
      }),
      txt("Venue address", "{{venue_address}}", 190, 1304, 820, 90, {
        fontFamily: "Poppins", fontSize: 26, fontWeight: 400, color: "#5D7A90", lineHeight: 1.5,
      }),
      txt("Host line", "With love, {{host_name}}", 140, 1582, 920, 64, {
        fontFamily: "Cormorant Garamond", fontSize: 42, fontWeight: 600, italic: true, color: "#3F7EA6",
      }),
    ],
  },

  "sneh-sammelan": {
    schemaVersion: 1,
    canvas: { width: 1200, height: 1800, unit: "px" },
    background: { type: "linear-gradient", value: "#FFF8E8", secondary: "#FFE1B5", angle: 160 },
    layers: [
      shp("Top band", "rect", 0, 0, 1200, 64, { fill: "#B33A2B", radius: 0 }),
      shp("Bottom band", "rect", 0, 1736, 1200, 64, { fill: "#B33A2B", radius: 0 }),
      shp("Temple outer", "arch", 360, 128, 480, 380, { fill: "#FFF8E8", stroke: "#B33A2B", strokeWidth: 6, radius: 240 }),
      shp("Temple inner", "arch", 410, 190, 380, 290, { fill: "rgba(214,93,44,0.12)", stroke: "#D98C2B", strokeWidth: 3, radius: 190 }),
      shp("Kalash", "ellipse", 566, 316, 68, 64, { fill: "#D98C2B" }),
      shp("Flag left", "diamond", 430, 160, 26, 26, { fill: "#D98C2B" }),
      shp("Flag right", "diamond", 744, 160, 26, 26, { fill: "#D98C2B" }),
      txt("Ganesh invocation", "|| શ્રી ગણેશાય નમઃ ||", 100, 532, 1000, 50, {
        fontFamily: "Noto Sans Gujarati", fontSize: 30, fontWeight: 600, color: "#B33A2B",
      }),
      txt("Eyebrow", "A COMMUNITY CELEBRATION", 100, 612, 1000, 48, {
        fontFamily: "Cinzel", fontSize: 27, fontWeight: 600, color: "#9A5B1A", letterSpacing: 6,
      }),
      txt("Event name", "{{event_name}}", 90, 680, 1020, 136, {
        fontFamily: "Playfair Display", fontSize: 76, fontWeight: 700, color: "#8A2117", minFontSize: 46,
      }),
      txt("Invitation line", "We warmly invite you and your family to join us for", 160, 834, 880, 52, {
        fontFamily: "Cormorant Garamond", fontSize: 36, fontWeight: 500, italic: true, color: "#8D5A3B",
      }),
      txt("Guest name", "{{guest_name}}", 90, 924, 1020, 172, {
        fontFamily: "Great Vibes", fontSize: 122, fontWeight: 400, color: "#B33A2B", isVariable: true, variableKey: "guest_name", minFontSize: 50,
      }),
      shp("Divider left", "line", 250, 1150, 240, 2, { fill: "#D98C2B" }),
      shp("Divider diamond", "diamond", 588, 1138, 22, 22, { fill: "#D98C2B" }),
      shp("Divider right", "line", 710, 1150, 240, 2, { fill: "#D98C2B" }),
      txt("Date and time", "{{event_date}}  ·  {{event_time}}", 100, 1200, 1000, 56, {
        fontFamily: "Poppins", fontSize: 30, fontWeight: 600, color: "#8A2117",
      }),
      txt("Venue name", "{{venue_name}}", 130, 1280, 940, 74, {
        fontFamily: "Playfair Display", fontSize: 46, fontWeight: 600, color: "#8A2117",
      }),
      txt("Venue address", "{{venue_address}}", 180, 1364, 840, 92, {
        fontFamily: "Poppins", fontSize: 26, fontWeight: 400, color: "#8D5A3B", lineHeight: 1.5,
      }),
      txt("Host line", "With warm regards, {{host_name}}", 140, 1588, 920, 64, {
        fontFamily: "Cormorant Garamond", fontSize: 42, fontWeight: 600, italic: true, color: "#8A2117",
      }),
    ],
  },

  "executive-summit": {
    schemaVersion: 1,
    canvas: { width: 1200, height: 1200, unit: "px" },
    background: { type: "linear-gradient", value: "#0B1324", secondary: "#16304A", angle: 135 },
    layers: [
      shp("Accent block", "rect", 72, 72, 14, 300, { fill: "#2DD4BF", radius: 7 }),
      shp("Top right square", "rect", 890, 72, 238, 238, { fill: "transparent", stroke: "rgba(45,212,191,0.45)", strokeWidth: 2, radius: 28 }),
      shp("Top right diamond", "diamond", 964, 146, 90, 90, { fill: "rgba(45,212,191,0.2)", stroke: "#2DD4BF", strokeWidth: 2 }),
      shp("Bottom line", "line", 96, 1008, 1008, 2, { fill: "rgba(148,163,184,0.45)" }),
      shp("Bottom dot 1", "ellipse", 96, 1044, 14, 14, { fill: "#2DD4BF" }),
      txt("Eyebrow", "YOU ARE INVITED", 112, 80, 700, 44, {
        fontFamily: "Poppins", fontSize: 24, fontWeight: 600, color: "#5EEAD4", letterSpacing: 6,
      }),
      txt("Event name", "{{event_name}}", 108, 262, 760, 180, {
        fontFamily: "Playfair Display", fontSize: 86, fontWeight: 700, color: "#FFFFFF", align: "left", lineHeight: 1.08, minFontSize: 48,
      }),
      txt("Host", "Presented by {{host_name}}", 112, 470, 760, 56, {
        fontFamily: "Poppins", fontSize: 30, fontWeight: 500, color: "#94A3B8", align: "left",
      }),
      shp("Guest panel", "rect", 96, 594, 1008, 164, { fill: "rgba(45,212,191,0.1)", stroke: "rgba(45,212,191,0.55)", strokeWidth: 2, radius: 28 }),
      txt("Guest label", "PREPARED FOR", 140, 622, 300, 34, {
        fontFamily: "Poppins", fontSize: 20, fontWeight: 600, color: "#5EEAD4", letterSpacing: 4, align: "left",
      }),
      txt("Guest name", "{{guest_name}}", 140, 668, 900, 68, {
        fontFamily: "Playfair Display", fontSize: 52, fontWeight: 600, color: "#FFFFFF", align: "left", isVariable: true, variableKey: "guest_name", minFontSize: 30,
      }),
      txt("Date and time", "{{event_date}}\n{{event_time}}", 112, 810, 420, 132, {
        fontFamily: "Poppins", fontSize: 27, fontWeight: 500, color: "#E2E8F0", align: "left", lineHeight: 1.55,
      }),
      txt("Venue", "{{venue_name}}\n{{venue_address}}", 590, 810, 500, 132, {
        fontFamily: "Poppins", fontSize: 27, fontWeight: 500, color: "#E2E8F0", align: "left", lineHeight: 1.55,
      }),
      txt("Footer note", "RSVP: {{rsvp_url}}", 140, 1040, 900, 40, {
        fontFamily: "Poppins", fontSize: 22, fontWeight: 400, color: "#94A3B8", align: "left",
      }),
    ],
  },
};

const meta: Array<Omit<SeedTemplate, "design"> & { designKey: string }> = [
  {
    slug: "royal-violet", designKey: "royal-violet", category: "wedding", name: "Royal Violet", isPremium: true, aspect: "portrait",
    description: "A regal purple and gold invitation with a temple arch and Gujarati invocation.",
    tags: ["wedding", "purple", "gold", "traditional"],
  },
  {
    slug: "ivory-royal", designKey: "ivory-royal", category: "wedding", name: "Ivory & Maroon", isPremium: false, aspect: "portrait",
    description: "Classic ivory paper feel with maroon typography and a gold mandala.",
    tags: ["wedding", "ivory", "maroon", "classic"],
  },
  {
    slug: "haldi-bloom", designKey: "haldi-bloom", category: "wedding", name: "Haldi Bloom", isPremium: false, aspect: "portrait",
    description: "Sunny marigold blooms for haldi, mehndi and daytime wedding functions.",
    tags: ["haldi", "mehndi", "marigold", "day"],
  },
  {
    slug: "blush-engagement", designKey: "blush-engagement", category: "engagement", name: "Blush Rings", isPremium: false, aspect: "portrait",
    description: "Soft blush tones, intertwined rings and elegant serif type for engagements.",
    tags: ["engagement", "rings", "blush", "minimal"],
  },
  {
    slug: "pastel-bloom", designKey: "pastel-bloom", category: "birthday", name: "Pastel Balloons", isPremium: false, aspect: "portrait",
    description: "Playful balloons, confetti and a cheerful pastel palette for birthdays.",
    tags: ["birthday", "balloons", "pastel", "kids"],
  },
  {
    slug: "midnight-gala", designKey: "midnight-gala", category: "anniversary", name: "Midnight Gala", isPremium: true, aspect: "portrait",
    description: "A midnight-blue gala invitation with gold celestial accents.",
    tags: ["anniversary", "gala", "gold", "premium"],
  },
  {
    slug: "griha-arambh", designKey: "griha-arambh", category: "housewarming", name: "Griha Aarambh", isPremium: false, aspect: "portrait",
    description: "A serene green and saffron Griha Pravesh invite with Gujarati heading.",
    tags: ["housewarming", "griha pravesh", "gujarati", "green"],
  },
  {
    slug: "little-star", designKey: "little-star", category: "baby-shower", name: "Little Star", isPremium: false, aspect: "portrait",
    description: "Clouds, a crescent moon and soft pastels for a baby shower.",
    tags: ["baby shower", "clouds", "moon", "pastel"],
  },
  {
    slug: "sneh-sammelan", designKey: "sneh-sammelan", category: "religious", name: "Sneh Sammelan", isPremium: false, aspect: "portrait",
    description: "A warm saffron and maroon invite for puja, katha and community events.",
    tags: ["religious", "puja", "community", "gujarati"],
  },
  {
    slug: "executive-summit", designKey: "executive-summit", category: "business", name: "Executive Summit", isPremium: true, aspect: "square",
    description: "A sharp, modern square invite for conferences, launches and corporate events.",
    tags: ["business", "corporate", "square", "modern"],
  },
];

export const SEED_TEMPLATES: SeedTemplate[] = meta.map(({ designKey, ...rest }) => ({
  ...rest,
  design: docs[designKey],
}));

export function getSeedTemplate(slug: string): SeedTemplate | undefined {
  return SEED_TEMPLATES.find((t) => t.slug === slug);
}
