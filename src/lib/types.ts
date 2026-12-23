export type TextAlign = "left" | "center" | "right";

export type LayerBase = {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  locked?: boolean;
  hidden?: boolean;
};

export type TextLayer = LayerBase & {
  type: "text";
  text: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  color: string;
  align: TextAlign;
  lineHeight: number;
  letterSpacing: number;
  italic?: boolean;
  autoFit?: boolean;
  minFontSize?: number;
  isVariable?: boolean;
  variableKey?: string;
  textTransform?: "none" | "uppercase" | "lowercase";
  textShadow?: boolean;
};

export type ShapeKind = "rect" | "ellipse" | "line" | "diamond" | "arch" | "pill";

export type ShapeLayer = LayerBase & {
  type: "shape";
  shape: ShapeKind;
  fill: string;
  stroke: string;
  strokeWidth: number;
  radius: number;
};

export type ImageLayer = LayerBase & {
  type: "image";
  src: string;
  fit: "cover" | "contain";
  radius: number;
  alt?: string;
};

export type DesignLayer = TextLayer | ShapeLayer | ImageLayer;

export type DesignBackground =
  | { type: "color"; value: string }
  | { type: "linear-gradient"; value: string; secondary: string; angle: number };

export type DesignDocument = {
  schemaVersion: 1;
  canvas: { width: number; height: number; unit: "px" };
  background: DesignBackground;
  layers: DesignLayer[];
};

export type VariableKey =
  | "guest_name"
  | "guest_count"
  | "event_name"
  | "event_date"
  | "event_time"
  | "venue_name"
  | "venue_address"
  | "host_name"
  | "rsvp_url";

export type PersonalizationContext = Record<VariableKey, string> & {
  custom?: Record<string, string>;
};

export type FontOption = {
  label: string;
  value: string;
  css: string;
  weights: number[];
  scripts: Array<"latin" | "gujarati" | "devanagari">;
};

export type TemplateView = {
  id: number;
  slug: string;
  category_id: number;
  category_name: string;
  category_slug: string;
  name: string;
  description: string;
  design_json: DesignDocument;
  version: number;
  status: "draft" | "published" | "archived";
  is_premium: boolean;
  aspect: string;
  tags: string[];
};

export type UserView = {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  role: string;
  status: string;
  credits: number;
  locale: string;
  timezone: string;
  country_code: string;
  currency: string;
  organization: string | null;
};
