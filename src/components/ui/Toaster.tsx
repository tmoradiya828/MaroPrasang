"use client";

import { useEffect, useState } from "react";

type ToastKind = "info" | "success" | "error";
type ToastItem = { id: number; message: string; kind: ToastKind };

const EVENT = "mp:toast";
let counter = 0;

export function toast(message: string, kind: ToastKind = "info"): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { id: ++counter, message, kind } }));
}

export default function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    function onToast(event: Event) {
      const detail = (event as CustomEvent<ToastItem>).detail;
      if (!detail) return;
      setItems((current) => [...current.slice(-3), detail]);
      window.setTimeout(() => {
        setItems((current) => current.filter((t) => t.id !== detail.id));
      }, detail.kind === "error" ? 6000 : 3800);
    }
    window.addEventListener(EVENT, onToast);
    return () => window.removeEventListener(EVENT, onToast);
  }, []);

  if (!items.length) return null;
  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {items.map((item) => (
        <div key={item.id} className={`toast ${item.kind === "info" ? "" : item.kind}`}>
          <span>{item.kind === "success" ? "✓" : item.kind === "error" ? "!" : "•"}</span>
          <span>{item.message}</span>
        </div>
      ))}
    </div>
  );
}
