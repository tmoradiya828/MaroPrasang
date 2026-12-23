import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import React, { type CSSProperties, type ReactNode } from "react";
import satori, { type Font } from "satori";
import sharp from "sharp";
import { PDFDocument } from "pdf-lib";
import { getDb } from "./db";
import { computeFittedFontSize, normalizeDesign, resolveVariables } from "./design";
import type { DesignDocument, DesignLayer, ImageLayer, PersonalizationContext, ShapeLayer, TextLayer } from "./types";

const LATIN_PACKAGES = ["inter", "poppins", "playfair-display", "cormorant-garamond"] as const;
const SANS_WEIGHTS = [400, 500, 600, 700] as const;

type GlobalFontCache = typeof globalThis & { __mpSatoriFonts?: Font[] };
const globalFonts = globalThis as GlobalFontCache;

function fontsourceFile(pkg: string, weight: number, style: "normal" | "italic"): Buffer {
  const filename =
    pkg === "great-vibes"
      ? "great-vibes-latin-400-normal.woff"
      : `${pkg}-latin-${weight}-${style}.woff`;
  return readFileSync(path.join(process.cwd(), "node_modules", "@fontsource", pkg, "files", filename));
}

export function getRenderFonts(): Font[] {
  if (globalFonts.__mpSatoriFonts) return globalFonts.__mpSatoriFonts;
  const fonts: Font[] = [];

  for (const pkg of LATIN_PACKAGES) {
    const family =
      pkg === "inter" ? "Inter" : pkg === "poppins" ? "Poppins" : pkg === "playfair-display" ? "Playfair Display" : "Cormorant Garamond";
    for (const weight of SANS_WEIGHTS) {
      fonts.push({ name: family, data: fontsourceFile(pkg, weight, "normal"), weight, style: "normal" });
      fonts.push({ name: family, data: fontsourceFile(pkg, weight, "italic"), weight, style: "italic" });
    }
  }
  for (const weight of [400, 500, 600, 700] as const) {
    fonts.push({ name: "Cinzel", data: fontsourceFile("cinzel", weight, "normal"), weight, style: "normal" });
  }
  fonts.push({ name: "Great Vibes", data: fontsourceFile("great-vibes", 400, "normal"), weight: 400, style: "normal" });

  const gujarati = readFileSync(path.join(process.cwd(), "assets", "fonts", "NotoSansGujarati.ttf"));
  for (const weight of [400, 600, 700] as const) {
    fonts.push({ name: "Noto Sans Gujarati", data: gujarati, weight, style: "normal" });
  }
  const devanagari = readFileSync(path.join(process.cwd(), "assets", "fonts", "NotoSerifDevanagari.ttf"));
  for (const weight of [400, 600, 700] as const) {
    fonts.push({ name: "Noto Serif Devanagari", data: devanagari, weight, style: "normal" });
  }

  globalFonts.__mpSatoriFonts = fonts;
  return fonts;
}

const FONT_NAMES: Record<string, string> = {
  Inter: "Inter",
  Poppins: "Poppins",
  "Playfair Display": "Playfair Display",
  Cinzel: "Cinzel",
  "Cormorant Garamond": "Cormorant Garamond",
  "Great Vibes": "Great Vibes",
  "Noto Sans Gujarati": "Noto Sans Gujarati",
  "Noto Serif Devanagari": "Noto Serif Devanagari",
};

function fontName(family: string): string {
  return FONT_NAMES[family] ?? "Poppins";
}

function rotation(deg: number): string | undefined {
  return deg ? `rotate(${deg}deg)` : undefined;
}

function mimeForPath(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".webp") return "image/webp";
  if (ext === ".gif") return "image/gif";
  return "application/octet-stream";
}

export async function resolveLocalImage(src: string): Promise<string | null> {
  const match = /^\/api\/(assets|files)\/(\d+)$/.exec(src);
  if (!match) return null;
  const kind = match[1];
  const id = Number(match[2]);
  const db = getDb();
  let filePath: string | null = null;
  if (kind === "assets") {
    const row = db.prepare("SELECT file_path FROM design_assets WHERE id = ?").get(id) as { file_path: string } | undefined;
    filePath = row?.file_path ?? null;
  } else {
    const row = db.prepare("SELECT original_path FROM event_files WHERE id = ?").get(id) as { original_path: string } | undefined;
    filePath = row?.original_path ?? null;
  }
  if (!filePath) return null;
  const absolute = path.isAbsolute(filePath) ? filePath : path.join(/*turbopackIgnore: true*/ process.cwd(), filePath);
  if (!existsSync(absolute)) return null;
  const mime = mimeForPath(absolute);
  if (!mime.startsWith("image/")) return null;
  return `data:${mime};base64,${readFileSync(absolute).toString("base64")}`;
}

async function shapeNode(layer: ShapeLayer, key: string): Promise<ReactNode> {
  const base: CSSProperties = {
    position: "absolute",
    left: layer.x,
    top: layer.y,
    width: layer.width,
    height: layer.height,
    opacity: layer.opacity,
    boxSizing: "border-box",
  };
  const border = layer.strokeWidth > 0 && layer.stroke !== "transparent" ? `${layer.strokeWidth}px solid ${layer.stroke}` : undefined;
  const bg = layer.fill === "transparent" ? undefined : layer.fill;

  if (layer.shape === "line") {
    return (
      <div
        key={key}
        style={{
          ...base,
          height: Math.max(1, layer.height),
          background: layer.fill === "transparent" ? layer.stroke : layer.fill,
          borderRadius: 999,
          transform: rotation(layer.rotation),
        }}
      />
    );
  }
  if (layer.shape === "ellipse") {
    return <div key={key} style={{ ...base, background: bg, border, borderRadius: "50%", transform: rotation(layer.rotation) }} />;
  }
  if (layer.shape === "diamond") {
    return (
      <div
        key={key}
        style={{ ...base, background: bg, border, borderRadius: layer.radius || 4, transform: `rotate(${layer.rotation + 45}deg)` }}
      />
    );
  }
  if (layer.shape === "pill") {
    return <div key={key} style={{ ...base, background: bg, border, borderRadius: layer.height / 2, transform: rotation(layer.rotation) }} />;
  }
  if (layer.shape === "arch") {
    const r = Math.min(layer.radius || layer.width / 2, layer.width / 2);
    return (
      <div
        key={key}
        style={{ ...base, background: bg, border, borderRadius: `${r}px ${r}px 0 0`, transform: rotation(layer.rotation) }}
      />
    );
  }
  return <div key={key} style={{ ...base, background: bg, border, borderRadius: layer.radius, transform: rotation(layer.rotation) }} />;
}

function textNode(layer: TextLayer, context: Partial<PersonalizationContext>, key: string): ReactNode {
  const resolved = resolveVariables(layer.text, context);
  const fontSize = computeFittedFontSize(layer, resolved);
  const justify = layer.align === "left" ? "flex-start" : layer.align === "right" ? "flex-end" : "center";
  return (
    <div
      key={key}
      style={{
        position: "absolute",
        left: layer.x,
        top: layer.y,
        width: layer.width,
        height: layer.height,
        display: "flex",
        alignItems: "center",
        justifyContent: justify,
        opacity: layer.opacity,
        transform: rotation(layer.rotation),
        overflow: "hidden",
        fontFamily: fontName(layer.fontFamily),
        fontSize,
        fontWeight: layer.fontWeight,
        fontStyle: layer.italic ? "italic" : "normal",
        color: layer.color,
        textAlign: layer.align,
        lineHeight: layer.lineHeight,
        letterSpacing: layer.letterSpacing,
        textTransform: layer.textTransform && layer.textTransform !== "none" ? layer.textTransform : undefined,
        whiteSpace: "pre-wrap",
        wordBreak: "break-word",
      }}
    >
      {resolved}
    </div>
  );
}

async function imageNode(layer: ImageLayer, key: string, resolver: (src: string) => Promise<string | null>): Promise<ReactNode | null> {
  const dataUri = await resolver(layer.src);
  if (!dataUri) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={key}
      src={dataUri}
      alt={layer.alt ?? ""}
      width={layer.width}
      height={layer.height}
      style={{
        position: "absolute",
        left: layer.x,
        top: layer.y,
        width: layer.width,
        height: layer.height,
        objectFit: layer.fit,
        borderRadius: layer.radius,
        opacity: layer.opacity,
        transform: rotation(layer.rotation),
      }}
    />
  );
}

async function buildTree(
  design: DesignDocument,
  context: Partial<PersonalizationContext>,
  resolver: (src: string) => Promise<string | null>,
): Promise<ReactNode> {
  const { width, height } = design.canvas;
  const children: ReactNode[] = [];
  let index = 0;
  for (const layer of design.layers as DesignLayer[]) {
    const key = `${layer.id}-${index++}`;
    if (layer.hidden) continue;
    if (layer.type === "text") children.push(textNode(layer, context, key));
    else if (layer.type === "shape") children.push(await shapeNode(layer, key));
    else {
      const node = await imageNode(layer, key, resolver);
      if (node) children.push(node);
    }
  }
  const backgroundImage =
    design.background.type === "linear-gradient"
      ? `linear-gradient(${design.background.angle}deg, ${design.background.value}, ${design.background.secondary})`
      : undefined;
  const backgroundColor = design.background.type === "color" ? design.background.value : undefined;
  return (
    <div
      style={{
        width,
        height,
        position: "relative",
        display: "flex",
        overflow: "hidden",
        backgroundColor,
        backgroundImage,
      }}
    >
      {children}
    </div>
  );
}

export type RenderInput = {
  design: DesignDocument;
  context?: Partial<PersonalizationContext>;
  resolveImage?: (src: string) => Promise<string | null>;
};

export async function renderDesignSvg(input: RenderInput): Promise<string> {
  const design = normalizeDesign(input.design);
  const tree = await buildTree(design, input.context ?? {}, input.resolveImage ?? resolveLocalImage);
  return satori(tree, {
    width: design.canvas.width,
    height: design.canvas.height,
    fonts: getRenderFonts(),
    embedFont: true,
  });
}

export type RenderBuffers = {
  width: number;
  height: number;
  png?: Buffer;
  jpg?: Buffer;
  pdf?: Buffer;
  svg?: string;
};

export async function renderDesign(input: RenderInput & { formats?: Array<"png" | "jpg" | "pdf" | "svg"> }): Promise<RenderBuffers> {
  const formats = input.formats ?? ["png"];
  const design = normalizeDesign(input.design);
  const svg = await renderDesignSvg({ ...input, design });
  const out: RenderBuffers = { width: design.canvas.width, height: design.canvas.height };
  if (formats.includes("svg")) out.svg = svg;
  const needRaster = formats.some((f) => f !== "svg");
  if (!needRaster) return out;
  const png = await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
  if (formats.includes("png")) out.png = png;
  if (formats.includes("jpg")) out.jpg = await sharp(png).jpeg({ quality: 92, chromaSubsampling: "4:4:4" }).toBuffer();
  if (formats.includes("pdf")) {
    const pdf = await PDFDocument.create();
    pdf.setTitle("MaroPrasang invitation");
    pdf.setAuthor("MaroPrasang");
    pdf.setCreator("MaroPrasang personalization renderer");
    const pageWidth = design.canvas.width / 2;
    const pageHeight = design.canvas.height / 2;
    const page = pdf.addPage([pageWidth, pageHeight]);
    const embedded = await pdf.embedPng(png);
    page.drawImage(embedded, { x: 0, y: 0, width: pageWidth, height: pageHeight });
    out.pdf = Buffer.from(await pdf.save());
  }
  return out;
}
