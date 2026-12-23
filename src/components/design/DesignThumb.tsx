"use client";

import React, { useEffect, useRef, useState } from "react";
import DesignSurface from "./DesignSurface";
import type { DesignDocument, PersonalizationContext } from "@/lib/types";

export default function DesignThumb({
  design,
  context,
  className,
  showRawVariables,
}: {
  design: DesignDocument;
  context?: Partial<PersonalizationContext>;
  className?: string;
  showRawVariables?: boolean;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.25);
  const { width, height } = design.canvas;

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      if (w > 0) setScale(w / width);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [width]);

  return (
    <div
      ref={wrapRef}
      className={className}
      style={{
        width: "100%",
        aspectRatio: `${width} / ${height}`,
        position: "relative",
        overflow: "hidden",
        background: "#F7F5FB",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width,
          height,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          pointerEvents: "none",
        }}
      >
        <DesignSurface design={design} context={context ?? {}} showRawVariables={showRawVariables} />
      </div>
    </div>
  );
}
