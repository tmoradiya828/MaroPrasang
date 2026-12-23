"use client";

import React, { type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { computeFittedFontSize, designFont, resolveVariables } from "@/lib/design";
import type { DesignDocument, DesignLayer, ImageLayer, PersonalizationContext, ShapeLayer, TextLayer } from "@/lib/types";

type DesignSurfaceProps = {
  design: DesignDocument;
  context: Partial<PersonalizationContext>;
  showRawVariables?: boolean;
  interactive?: boolean;
  selectedId?: string | null;
  editingLayerId?: string | null;
  surfaceRef?: React.Ref<HTMLDivElement>;
  onSelectLayer?: (id: string) => void;
  onLayerPointerDown?: (event: ReactPointerEvent, layer: DesignLayer) => void;
  onResizePointerDown?: (event: ReactPointerEvent, layer: DesignLayer) => void;
  onRotatePointerDown?: (event: ReactPointerEvent, layer: DesignLayer) => void;
  onLayerDoubleClick?: (layer: DesignLayer) => void;
  onInlineTextChange?: (id: string, text: string) => void;
  onInlineTextEnd?: () => void;
  className?: string;
};

export function layerShapeStyle(layer: ShapeLayer, applyRotation = true): CSSProperties {
  const style: CSSProperties = {
    position: "absolute",
    left: layer.x,
    top: layer.y,
    width: layer.width,
    height: layer.height,
    opacity: layer.opacity,
    boxSizing: "border-box",
  };
  const border = layer.strokeWidth > 0 && layer.stroke !== "transparent" ? `${layer.strokeWidth}px solid ${layer.stroke}` : undefined;
  if (layer.shape === "line") {
    return {
      ...style,
      height: Math.max(1, layer.height),
      background: layer.fill === "transparent" ? layer.stroke : layer.fill,
      borderRadius: 999,
      transform: applyRotation ? `rotate(${layer.rotation}deg)` : undefined,
    };
  }
  if (layer.shape === "ellipse") return { ...style, background: layer.fill, border, borderRadius: "50%", transform: `rotate(${layer.rotation}deg)` };
  if (layer.shape === "diamond") {
    return {
      ...style,
      background: layer.fill,
      border,
      borderRadius: layer.radius || 4,
      transform: `rotate(${applyRotation ? layer.rotation + 45 : 45}deg)`,
    };
  }
  if (layer.shape === "pill") return { ...style, background: layer.fill, border, borderRadius: layer.height / 2, transform: `rotate(${layer.rotation}deg)` };
  if (layer.shape === "arch") {
    const r = Math.min(layer.radius || layer.width / 2, layer.width / 2, layer.height);
    return { ...style, background: layer.fill, border, borderRadius: `${r}px ${r}px 0 0`, transform: `rotate(${layer.rotation}deg)` };
  }
  return { ...style, background: layer.fill, border, borderRadius: layer.radius, transform: `rotate(${layer.rotation}deg)` };
}

export function textLayerStyle(layer: TextLayer, resolved: string, applyRotation = true, interactive = false): CSSProperties {
  const fontSize = computeFittedFontSize(layer, resolved);
  const justify = layer.align === "left" ? "flex-start" : layer.align === "right" ? "flex-end" : "center";
  return {
    position: "absolute",
    left: layer.x,
    top: layer.y,
    width: layer.width,
    height: layer.height,
    display: "flex",
    alignItems: "center",
    justifyContent: justify,
    overflow: "hidden",
    opacity: layer.opacity,
    transform: applyRotation ? `rotate(${layer.rotation}deg)` : undefined,
    fontFamily: designFont(layer),
    fontSize,
    fontWeight: layer.fontWeight,
    fontStyle: layer.italic ? "italic" : "normal",
    color: layer.color,
    textAlign: layer.align,
    lineHeight: layer.lineHeight,
    letterSpacing: layer.letterSpacing,
    textTransform: layer.textTransform === "none" ? undefined : layer.textTransform,
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
    textShadow: layer.textShadow ? "0 4px 18px rgba(0,0,0,0.28)" : undefined,
    userSelect: interactive ? "none" : undefined,
  };
}

export function imageLayerStyle(layer: ImageLayer, applyRotation = true): CSSProperties {
  return {
    position: "absolute",
    left: layer.x,
    top: layer.y,
    width: layer.width,
    height: layer.height,
    objectFit: layer.fit,
    borderRadius: layer.radius,
    opacity: layer.opacity,
    transform: applyRotation ? `rotate(${layer.rotation}deg)` : undefined,
    pointerEvents: "none",
    userSelect: "none",
  };
}

function LayerBody({
  layer,
  context,
  showRawVariables,
  editingLayerId,
  onInlineTextChange,
  onInlineTextEnd,
}: {
  layer: DesignLayer;
  context: Partial<PersonalizationContext>;
  showRawVariables?: boolean;
  editingLayerId?: string | null;
  onInlineTextChange?: (id: string, text: string) => void;
  onInlineTextEnd?: () => void;
}) {
  if (layer.type === "shape") return <div style={layerShapeStyle(layer, false)} />;
  if (layer.type === "image") {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={layer.src} alt={layer.alt ?? ""} draggable={false} style={imageLayerStyle(layer, false)} />;
  }
  const resolved = showRawVariables ? layer.text : resolveVariables(layer.text, context);
  if (editingLayerId === layer.id) {
    const style = textLayerStyle(layer, resolved, false);
    return (
      <textarea
        autoFocus
        value={layer.text}
        onChange={(event) => onInlineTextChange?.(layer.id, event.target.value)}
        onBlur={onInlineTextEnd}
        onKeyDown={(event) => {
          if (event.key === "Escape") onInlineTextEnd?.();
          event.stopPropagation();
        }}
        onPointerDown={(event) => event.stopPropagation()}
        aria-label="Edit text on canvas"
        style={{
          ...style,
          display: "block",
          resize: "none",
          border: "2px dashed #6D3CC8",
          background: "rgba(255,255,255,0.88)",
          color: layer.color,
          padding: 4,
          outline: "none",
          overflow: "auto",
          zIndex: 5,
        }}
      />
    );
  }
  return <div style={textLayerStyle(layer, resolved, false)}>{resolved}</div>;
}

export default function DesignSurface({
  design,
  context,
  showRawVariables = false,
  interactive = false,
  selectedId,
  editingLayerId,
  surfaceRef,
  onSelectLayer,
  onLayerPointerDown,
  onResizePointerDown,
  onRotatePointerDown,
  onLayerDoubleClick,
  onInlineTextChange,
  onInlineTextEnd,
  className,
}: DesignSurfaceProps) {
  const { width, height } = design.canvas;
  const backgroundStyle: CSSProperties =
    design.background.type === "linear-gradient"
      ? { backgroundImage: `linear-gradient(${design.background.angle}deg, ${design.background.value}, ${design.background.secondary})` }
      : { backgroundColor: design.background.value };

  return (
    <div
      ref={surfaceRef}
      className={className}
      data-design-surface="true"
      style={{
        width,
        height,
        position: "relative",
        overflow: "hidden",
        flexShrink: 0,
        ...backgroundStyle,
      }}
      onPointerDown={(event) => {
        if (interactive && event.target === event.currentTarget) onSelectLayer?.("");
      }}
    >
      {design.layers.map((layer) => {
        if (layer.hidden) return null;
        const isSelected = interactive && selectedId === layer.id;
        const isEditing = editingLayerId === layer.id;
        return (
          <div
            key={layer.id}
            data-layer-id={layer.id}
            style={{
              position: "absolute",
              inset: 0,
              pointerEvents: "none",
            }}
          >
            <div
              style={{
                position: "absolute",
                left: layer.x,
                top: layer.y,
                width: layer.width,
                height: layer.height,
                transform: `rotate(${layer.rotation}deg)`,
                opacity: layer.opacity,
                pointerEvents: interactive && !layer.locked && !isEditing ? "auto" : "none",
                cursor: interactive ? (layer.locked ? "not-allowed" : "move") : undefined,
                touchAction: "none",
                zIndex: isSelected ? 2 : 1,
              }}
              onPointerDown={(event) => {
                if (!interactive) return;
                event.stopPropagation();
                onSelectLayer?.(layer.id);
                if (!layer.locked && !isEditing) onLayerPointerDown?.(event, layer);
              }}
              onDoubleClick={(event) => {
                if (!interactive) return;
                event.stopPropagation();
                onLayerDoubleClick?.(layer);
              }}
            >
              <LayerBody
                layer={layer}
                context={context}
                showRawVariables={showRawVariables}
                editingLayerId={editingLayerId}
                onInlineTextChange={onInlineTextChange}
                onInlineTextEnd={onInlineTextEnd}
              />
            </div>

            {isSelected && (
              <div
                style={{
                  position: "absolute",
                  left: layer.x,
                  top: layer.y,
                  width: layer.width,
                  height: layer.height,
                  transform: `rotate(${layer.rotation}deg)`,
                  border: "3px solid #6D3CC8",
                  boxShadow: "0 0 0 2px rgba(255,255,255,0.75) inset",
                  pointerEvents: "none",
                  zIndex: 4,
                }}
              >
                {!layer.locked && (
                  <>
                    <button
                      type="button"
                      aria-label="Rotate layer"
                      title="Drag to rotate"
                      onPointerDown={(event) => {
                        event.stopPropagation();
                        onRotatePointerDown?.(event, layer);
                      }}
                      style={{
                        position: "absolute",
                        left: "50%",
                        top: -54,
                        width: 38,
                        height: 38,
                        marginLeft: -19,
                        borderRadius: "50%",
                        background: "#6D3CC8",
                        border: "3px solid #fff",
                        cursor: "grab",
                        pointerEvents: "auto",
                        touchAction: "none",
                        color: "#fff",
                        fontSize: 20,
                        lineHeight: "30px",
                        padding: 0,
                      }}
                    >
                      ↻
                    </button>
                    <button
                      type="button"
                      aria-label="Resize layer"
                      title="Drag to resize"
                      onPointerDown={(event) => {
                        event.stopPropagation();
                        onResizePointerDown?.(event, layer);
                      }}
                      style={{
                        position: "absolute",
                        right: -18,
                        bottom: -18,
                        width: 42,
                        height: 42,
                        borderRadius: 10,
                        background: "#6D3CC8",
                        border: "3px solid #fff",
                        cursor: "nwse-resize",
                        pointerEvents: "auto",
                        touchAction: "none",
                        color: "#fff",
                        fontSize: 20,
                        padding: 0,
                      }}
                    >
                      ⤡
                    </button>
                    {layer.locked && null}
                  </>
                )}
                {layer.locked && (
                  <span
                    style={{
                      position: "absolute",
                      right: -8,
                      top: -40,
                      background: "#24212B",
                      color: "#fff",
                      fontSize: 24,
                      padding: "4px 12px",
                      borderRadius: 10,
                    }}
                  >
                    Locked
                  </span>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
