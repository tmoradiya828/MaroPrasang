"use client";

import { toJpeg, toPng } from "html-to-image";
import { jsPDF } from "jspdf";
import type { DesignDocument } from "./types";
import { safeFileName } from "./utils";

function downloadDataUrl(dataUrl: string, filename: string): void {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export async function exportSurfaceNode(
  node: HTMLElement,
  design: DesignDocument,
  format: "png" | "jpg" | "pdf",
  baseName: string,
): Promise<void> {
  if (document.fonts?.ready) await document.fonts.ready;
  const { width, height } = design.canvas;
  const baseOptions = {
    width,
    height,
    canvasWidth: width,
    canvasHeight: height,
    pixelRatio: 1,
    cacheBust: true,
  };
  const name = safeFileName(baseName);

  if (format === "jpg") {
    const dataUrl = await toJpeg(node, { ...baseOptions, quality: 0.94, backgroundColor: "#ffffff" });
    downloadDataUrl(dataUrl, `${name}.jpg`);
    return;
  }
  const dataUrl = await toPng(node, baseOptions);
  if (format === "png") {
    downloadDataUrl(dataUrl, `${name}.png`);
    return;
  }
  const pdf = new jsPDF({
    orientation: width > height ? "landscape" : "portrait",
    unit: "pt",
    format: [width / 2, height / 2],
    compress: true,
  });
  pdf.addImage(dataUrl, "PNG", 0, 0, width / 2, height / 2);
  pdf.save(`${name}.pdf`);
}
