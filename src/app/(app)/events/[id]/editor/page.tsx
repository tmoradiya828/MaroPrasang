"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import DesignSurface from "@/components/design/DesignSurface";
import { toast } from "@/components/ui/Toaster";
import { api, errorText } from "@/lib/client";
import {
  CANVAS_PRESETS,
  FONTS,
  VARIABLES,
  buildSampleContext,
  cloneDesign,
  newImageLayer,
  newShapeLayer,
  newTextLayer,
} from "@/lib/design";
import { exportSurfaceNode } from "@/lib/export-client";
import type { DesignDocument, DesignLayer, ImageLayer, ShapeKind, ShapeLayer, TextLayer } from "@/lib/types";
import { clamp } from "@/lib/utils";

type EventInfo = {
  id: number;
  title: string;
  event_date: string;
  venue_name: string | null;
  venue_address: string | null;
  host_name: string | null;
  preferred_language: string;
};

type DesignMeta = { id: number; name: string; version: number; status: "draft" | "approved" };

type DesignRecord = { id: number; name: string; version: number; status: "draft" | "approved"; design: DesignDocument };

type WordingResponse = { suggestions: string[]; provider: string; model: string; simulated: boolean; note: string };

type DesignConcept = { design: DesignDocument; palette: { key: string; label: string; accent: string }; notes: string[] };

type DesignAiResponse = { concept: DesignConcept; provider: string; model: string; simulated: boolean; note: string };

type ToolTab = "layers" | "add" | "ai";
type ExportFormat = "png" | "jpg" | "pdf";

const WEIGHTS = [400, 500, 600, 700];
const SHAPES: Array<[ShapeKind, string]> = [
  ["rect", "Rectangle"],
  ["ellipse", "Circle / Ellipse"],
  ["diamond", "Diamond"],
  ["arch", "Arch"],
  ["pill", "Pill"],
  ["line", "Divider line"],
];
const VARIABLE_LABELS: Record<string, string> = Object.fromEntries(VARIABLES.map((v) => [v.key, v.label]));

function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function hexValue(value: string, fallback = "#000000"): string {
  if (/^#[0-9a-fA-F]{6}$/.test(value)) return value;
  if (/^#[0-9a-fA-F]{3}$/.test(value)) return `#${value[1]}${value[1]}${value[2]}${value[2]}${value[3]}${value[3]}`;
  return fallback;
}

function layerIcon(layer: DesignLayer): string {
  if (layer.type === "text") return layer.isVariable || /\{\{/.test(layer.text) ? "✦" : "T";
  if (layer.type === "image") return "▣";
  if (layer.shape === "line") return "─";
  if (layer.shape === "ellipse") return "●";
  if (layer.shape === "diamond") return "◆";
  return "▭";
}

function layerDisplayName(layer: DesignLayer): string {
  if (layer.type === "text") {
    const plain = layer.text.replace(/\s+/g, " ").trim();
    return plain || layer.name;
  }
  return layer.name;
}

export default function EditorPage() {
  const params = useParams<{ id: string }>();
  const eventId = Number(params?.id);

  const [event, setEvent] = useState<EventInfo | null>(null);
  const [design, setDesignState] = useState<DesignDocument | null>(null);
  const [meta, setMeta] = useState<DesignMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingLayerId, setEditingLayerId] = useState<string | null>(null);
  const [toolTab, setToolTab] = useState<ToolTab>("layers");
  const [zoom, setZoom] = useState(0.4);
  const [autoFitZoom, setAutoFitZoom] = useState(true);
  const [past, setPast] = useState<DesignDocument[]>([]);
  const [future, setFuture] = useState<DesignDocument[]>([]);
  const [dirty, setDirty] = useState(false);
  const [saveState, setSaveState] = useState<"saved" | "unsaved" | "saving" | "error">("saved");
  const [exporting, setExporting] = useState<ExportFormat | null>(null);
  const [uploadingAsset, setUploadingAsset] = useState(false);
  const [welcome, setWelcome] = useState(false);

  // AI wording state
  const [wordingKind, setWordingKind] = useState("invitation");
  const [wordingTone, setWordingTone] = useState("warm");
  const [wordingLanguage, setWordingLanguage] = useState("en");
  const [wordingBusy, setWordingBusy] = useState(false);
  const [wording, setWording] = useState<WordingResponse | null>(null);

  // AI design state
  const [brief, setBrief] = useState("");
  const [designBusy, setDesignBusy] = useState(false);
  const [concept, setConcept] = useState<DesignAiResponse | null>(null);

  const designRef = useRef<DesignDocument | null>(null);
  const selectedRef = useRef<string | null>(null);
  const editingRef = useRef<string | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const stageWrapRef = useRef<HTMLDivElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);
  const pointerSnapshot = useRef<DesignDocument | null>(null);
  const inlineSnapshot = useRef<DesignDocument | null>(null);
  const zoomRef = useRef(zoom);

  selectedRef.current = selectedId;
  editingRef.current = editingLayerId;
  zoomRef.current = zoom;

  const context = useMemo(() => (event ? buildSampleContext(event) : buildSampleContext()), [event]);
  const selectedLayer = useMemo(() => design?.layers.find((layer) => layer.id === selectedId) ?? null, [design, selectedId]);

  // ---------------------------------------------------------------- loading
  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!Number.isFinite(eventId)) return;
      setLoading(true);
      setLoadError(null);
      try {
        const ev = await api<{ event: EventInfo; designId: number | null }>(`/api/events/${eventId}`);
        if (cancelled) return;
        setEvent(ev.event);
        setWordingLanguage(ev.event.preferred_language || "en");
        let designId = ev.designId;
        if (!designId) {
          // Event has no design yet: create one from the first published template.
          const templates = await api<{ templates: Array<{ slug: string }> }>("/api/templates").catch(() => ({ templates: [] }));
          const slug = templates.templates[0]?.slug;
          if (slug) {
            const created = await api<{ designId: number }>(`/api/events/${eventId}/designs`, { body: { template_slug: slug } }).catch(() => null);
            designId = created?.designId ?? null;
          }
        }
        if (!designId) throw new Error("This event has no design yet. Create one from the Templates page first.");
        const record = await api<{ design: DesignRecord }>(`/api/events/${eventId}/designs/${designId}`);
        if (cancelled) return;
        setDesignState(record.design.design);
        designRef.current = record.design.design;
        setMeta({ id: record.design.id, name: record.design.name, version: record.design.version, status: record.design.status });
        setPast([]);
        setFuture([]);
        setDirty(false);
        setSaveState("saved");
      } catch (err) {
        if (!cancelled) setLoadError(errorText(err, "Could not load the design."));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [eventId]);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("welcome") === "1") setWelcome(true);
  }, []);

  // ------------------------------------------------------------- core edits
  const setDesignNow = useCallback((next: DesignDocument, markDirty = true) => {
    designRef.current = next;
    setDesignState(next);
    if (markDirty) {
      setDirty(true);
      setSaveState("unsaved");
    }
  }, []);

  const pushPast = useCallback((snapshot: DesignDocument) => {
    setPast((p) => [...p.slice(-49), cloneDesign(snapshot)]);
    setFuture([]);
  }, []);

  /** Applies an edit as one undoable step. */
  const commit = useCallback(
    (updater: (draft: DesignDocument) => void) => {
      const current = designRef.current;
      if (!current) return;
      const next = cloneDesign(current);
      updater(next);
      if (JSON.stringify(next) === JSON.stringify(current)) return;
      pushPast(current);
      setDesignNow(next);
    },
    [pushPast, setDesignNow],
  );

  const undo = useCallback(() => {
    setPast((p) => {
      if (!p.length) return p;
      const previous = p[p.length - 1];
      const current = designRef.current;
      if (current) setFuture((f) => [cloneDesign(current), ...f].slice(0, 50));
      setDesignNow(previous);
      setEditingLayerId(null);
      return p.slice(0, -1);
    });
  }, [setDesignNow]);

  const redo = useCallback(() => {
    setFuture((f) => {
      if (!f.length) return f;
      const next = f[0];
      const current = designRef.current;
      if (current) setPast((p) => [...p.slice(-49), cloneDesign(current)]);
      setDesignNow(next);
      setEditingLayerId(null);
      return f.slice(1);
    });
  }, [setDesignNow]);

  const patchLayer = useCallback(
    (id: string, patch: Record<string, unknown>) => {
      commit((draft) => {
        const layer = draft.layers.find((l) => l.id === id);
        if (!layer) return;
        Object.assign(layer, patch);
      });
    },
    [commit],
  );

  const deleteLayer = useCallback(
    (id: string) => {
      commit((draft) => {
        draft.layers = draft.layers.filter((l) => l.id !== id);
      });
      setSelectedId(null);
      setEditingLayerId(null);
    },
    [commit],
  );

  const duplicateLayer = useCallback(
    (id: string) => {
      const current = designRef.current;
      const source = current?.layers.find((l) => l.id === id);
      if (!source || !current) return;
      const copy = { ...cloneDesign({ ...current, layers: [source] }).layers[0] } as DesignLayer;
      const prefix = copy.type === "text" ? "text" : copy.type === "shape" ? "shape" : "image";
      copy.id = `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
      copy.name = `${source.name} copy`;
      copy.x = source.x + 30;
      copy.y = source.y + 30;
      commit((draft) => {
        const index = draft.layers.findIndex((l) => l.id === id);
        draft.layers.splice(index + 1, 0, copy);
      });
      setSelectedId(copy.id);
    },
    [commit],
  );

  const reorderLayer = useCallback(
    (id: string, direction: "up" | "down" | "top" | "bottom") => {
      commit((draft) => {
        const index = draft.layers.findIndex((l) => l.id === id);
        if (index < 0) return;
        const [layer] = draft.layers.splice(index, 1);
        if (direction === "up") draft.layers.splice(Math.min(draft.layers.length, index + 1), 0, layer);
        else if (direction === "down") draft.layers.splice(Math.max(0, index - 1), 0, layer);
        else if (direction === "top") draft.layers.push(layer);
        else draft.layers.unshift(layer);
      });
    },
    [commit],
  );

  const addLayer = useCallback(
    (layer: DesignLayer) => {
      commit((draft) => {
        draft.layers.push(layer);
      });
      setSelectedId(layer.id);
      setToolTab("layers");
    },
    [commit],
  );

  // -------------------------------------------------------------- autosave
  const saveDesign = useCallback(async () => {
    const current = designRef.current;
    if (!current || !meta) return;
    const sentJson = JSON.stringify(current);
    setSaveState("saving");
    try {
      const data = await api<{ version: number; changed: boolean; status: "draft" | "approved" }>(
        `/api/events/${eventId}/designs/${meta.id}`,
        { method: "PUT", body: { design: current } },
      );
      setMeta((m) => (m ? { ...m, version: data.version, status: data.status } : m));
      if (JSON.stringify(designRef.current) === sentJson) {
        setDirty(false);
        setSaveState("saved");
      } else {
        setSaveState("unsaved");
      }
    } catch (err) {
      setSaveState("error");
      toast(errorText(err, "Autosave failed. Your changes are still on screen."), "error");
    }
  }, [eventId, meta]);

  useEffect(() => {
    if (!dirty || !design || !meta) return;
    const timer = window.setTimeout(() => {
      void saveDesign();
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [dirty, design, meta, saveDesign]);

  // Warn before closing the tab with unsaved changes.
  useEffect(() => {
    function onBeforeUnload(e: BeforeUnloadEvent) {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  // ------------------------------------------------------------ zoom / fit
  const fitZoom = useCallback(() => {
    const wrap = stageWrapRef.current;
    const current = designRef.current;
    if (!wrap || !current) return;
    const availableW = wrap.clientWidth - 48;
    const availableH = Math.max(360, window.innerHeight - 190);
    const next = clamp(Math.min(availableW / current.canvas.width, availableH / current.canvas.height), 0.08, 1.5);
    setZoom(Math.round(next * 100) / 100);
  }, []);

  useEffect(() => {
    if (!autoFitZoom || !design) return;
    fitZoom();
    const wrap = stageWrapRef.current;
    if (!wrap || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => fitZoom());
    observer.observe(wrap);
    return () => observer.disconnect();
  }, [autoFitZoom, design, fitZoom]);

  function changeZoom(next: number) {
    setAutoFitZoom(false);
    setZoom(Math.round(clamp(next, 0.08, 2) * 100) / 100);
  }

  // ------------------------------------------------------ canvas pointers
  function pointFromClient(clientX: number, clientY: number): { x: number; y: number } {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    const z = zoomRef.current || 1;
    return { x: (clientX - rect.left) / z, y: (clientY - rect.top) / z };
  }

  function beginPointerSession() {
    pointerSnapshot.current = designRef.current ? cloneDesign(designRef.current) : null;
  }

  function endPointerSession() {
    const snapshot = pointerSnapshot.current;
    pointerSnapshot.current = null;
    const current = designRef.current;
    if (snapshot && current && JSON.stringify(snapshot) !== JSON.stringify(current)) {
      pushPast(snapshot);
    }
  }

  function handleLayerPointerDown(pointerEvent: ReactPointerEvent, layer: DesignLayer) {
    if (editingRef.current) return;
    if (pointerEvent.button !== undefined && pointerEvent.button !== 0) return;
    const start = pointFromClient(pointerEvent.clientX, pointerEvent.clientY);
    const origin = { x: layer.x, y: layer.y };
    beginPointerSession();
    const onMove = (ev: PointerEvent) => {
      const p = pointFromClient(ev.clientX, ev.clientY);
      const current = designRef.current;
      if (!current) return;
      const next = cloneDesign(current);
      const target = next.layers.find((l) => l.id === layer.id);
      if (!target) return;
      target.x = Math.round(clamp(origin.x + (p.x - start.x), -(target.width - 40), next.canvas.width - 40));
      target.y = Math.round(clamp(origin.y + (p.y - start.y), -(target.height - 40), next.canvas.height - 40));
      setDesignNow(next);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      document.body.style.userSelect = "";
      endPointerSession();
    };
    document.body.style.userSelect = "none";
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  }

  function handleResizePointerDown(pointerEvent: ReactPointerEvent, layer: DesignLayer) {
    pointerEvent.stopPropagation();
    const start = pointFromClient(pointerEvent.clientX, pointerEvent.clientY);
    const origin = { width: layer.width, height: layer.height };
    const theta = (layer.rotation * Math.PI) / 180;
    const cos = Math.cos(theta);
    const sin = Math.sin(theta);
    beginPointerSession();
    const onMove = (ev: PointerEvent) => {
      const p = pointFromClient(ev.clientX, ev.clientY);
      const dx = p.x - start.x;
      const dy = p.y - start.y;
      const localDx = dx * cos + dy * sin;
      const localDy = -dx * sin + dy * cos;
      const current = designRef.current;
      if (!current) return;
      const next = cloneDesign(current);
      const target = next.layers.find((l) => l.id === layer.id);
      if (!target) return;
      target.width = Math.round(clamp(origin.width + localDx, 24, 4000));
      target.height = Math.round(clamp(origin.height + localDy, 24, 4000));
      setDesignNow(next);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      endPointerSession();
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  }

  function handleRotatePointerDown(pointerEvent: ReactPointerEvent, layer: DesignLayer) {
    pointerEvent.stopPropagation();
    const center = { x: layer.x + layer.width / 2, y: layer.y + layer.height / 2 };
    const startPoint = pointFromClient(pointerEvent.clientX, pointerEvent.clientY);
    const startAngle = Math.atan2(startPoint.y - center.y, startPoint.x - center.x);
    beginPointerSession();
    const onMove = (ev: PointerEvent) => {
      const p = pointFromClient(ev.clientX, ev.clientY);
      const angle = Math.atan2(p.y - center.y, p.x - center.x);
      let degrees = layer.rotation + ((angle - startAngle) * 180) / Math.PI;
      if (ev.shiftKey) degrees = Math.round(degrees / 15) * 15;
      degrees = ((((degrees + 180) % 360) + 360) % 360) - 180;
      const current = designRef.current;
      if (!current) return;
      const next = cloneDesign(current);
      const target = next.layers.find((l) => l.id === layer.id);
      if (!target) return;
      target.rotation = Math.round(degrees * 10) / 10;
      setDesignNow(next);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      endPointerSession();
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  }

  // -------------------------------------------------------- inline editing
  function startInlineEdit(layer: DesignLayer) {
    if (layer.type !== "text" || layer.locked) return;
    inlineSnapshot.current = designRef.current ? cloneDesign(designRef.current) : null;
    setSelectedId(layer.id);
    setEditingLayerId(layer.id);
  }

  const onInlineTextChange = useCallback(
    (id: string, text: string) => {
      const current = designRef.current;
      if (!current) return;
      const next = cloneDesign(current);
      const target = next.layers.find((l) => l.id === id);
      if (!target || target.type !== "text") return;
      target.text = text;
      setDesignNow(next);
    },
    [setDesignNow],
  );

  const endInlineEdit = useCallback(() => {
    const snapshot = inlineSnapshot.current;
    inlineSnapshot.current = null;
    const current = designRef.current;
    setEditingLayerId(null);
    if (snapshot && current && JSON.stringify(snapshot) !== JSON.stringify(current)) pushPast(snapshot);
  }, [pushPast]);

  // ------------------------------------------------------------- keyboard
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const typing = Boolean(
        target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable),
      );
      const mod = event.ctrlKey || event.metaKey;
      const key = event.key.toLowerCase();
      if (mod && key === "z") {
        if (typing || editingRef.current) return;
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && key === "y") {
        if (typing || editingRef.current) return;
        event.preventDefault();
        redo();
        return;
      }
      if (typing || editingRef.current) return;
      const id = selectedRef.current;
      if (!id) return;
      if (mod && key === "d") {
        event.preventDefault();
        duplicateLayer(id);
        return;
      }
      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        deleteLayer(id);
        return;
      }
      if (event.key === "Escape") {
        setSelectedId(null);
        return;
      }
      if (event.key.startsWith("Arrow")) {
        event.preventDefault();
        const step = event.shiftKey ? 10 : 1;
        const dx = event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0;
        const dy = event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0;
        commit((draft) => {
          const layer = draft.layers.find((l) => l.id === id);
          if (!layer || layer.locked) return;
          layer.x += dx;
          layer.y += dy;
        });
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo, duplicateLayer, deleteLayer, commit]);

  // --------------------------------------------------------------- export
  async function handleExport(format: ExportFormat) {
    const current = designRef.current;
    if (!current || !exportRef.current) return;
    setExporting(format);
    try {
      // Make sure any pending edits are saved alongside the exported file name.
      await exportSurfaceNode(exportRef.current, current, format, meta?.name || event?.title || "invitation-design");
      toast(`Exported as ${format.toUpperCase()}.`, "success");
    } catch (err) {
      toast(errorText(err, "Export failed. Try again, or use a smaller canvas."), "error");
    } finally {
      setExporting(null);
    }
  }

  // ---------------------------------------------------------------- assets
  async function handleAssetUpload(file: File | undefined) {
    if (!file || !designRef.current) return;
    setUploadingAsset(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const data = await api<{ asset: { src: string; width: number; height: number; name: string } }>(`/api/events/${eventId}/assets`, { formData: fd });
      const canvas = designRef.current.canvas;
      const width = Math.round(canvas.width * 0.45);
      const height = Math.max(40, Math.round((width * data.asset.height) / Math.max(1, data.asset.width)));
      addLayer(
        newImageLayer(data.asset.src, {
          name: data.asset.name.slice(0, 60),
          alt: data.asset.name,
          x: Math.round((canvas.width - width) / 2),
          y: Math.round((canvas.height - height) / 2),
          width,
          height,
        }),
      );
      toast("Image added to the canvas.", "success");
    } catch (err) {
      toast(errorText(err), "error");
    } finally {
      setUploadingAsset(false);
    }
  }

  // ------------------------------------------------------------------- AI
  async function generateWording() {
    setWordingBusy(true);
    try {
      const data = await api<WordingResponse>(`/api/events/${eventId}/ai/wording`, {
        body: { kind: wordingKind, tone: wordingTone, language: wordingLanguage },
      });
      setWording(data);
    } catch (err) {
      toast(errorText(err), "error");
    } finally {
      setWordingBusy(false);
    }
  }

  function insertWording(text: string, replaceSelected: boolean) {
    const current = designRef.current;
    if (!current) return;
    const selected = selectedRef.current ? current.layers.find((l) => l.id === selectedRef.current) : null;
    if (replaceSelected && selected && selected.type === "text") {
      patchLayer(selected.id, { text });
      setToolTab("layers");
      toast("Replaced the selected text layer.", "success");
      return;
    }
    const width = Math.min(960, Math.round(current.canvas.width * 0.82));
    const height = 300;
    const layer = newTextLayer({
      name: "AI wording",
      text,
      x: Math.round((current.canvas.width - width) / 2),
      y: Math.round(current.canvas.height * 0.66),
      width,
      height,
      fontFamily: "Poppins",
      fontSize: 32,
      fontWeight: 400,
      lineHeight: 1.65,
      color: "#3A3348",
      align: "center",
      autoFit: true,
      minFontSize: 16,
    });
    addLayer(layer);
    toast("Added as a new text layer.", "success");
  }

  async function generateConcept() {
    const current = designRef.current;
    if (!current) return;
    if (brief.trim().length < 3) {
      toast("Describe the mood you want, e.g. “royal maroon and gold”.", "error");
      return;
    }
    setDesignBusy(true);
    try {
      const data = await api<DesignAiResponse>(`/api/events/${eventId}/ai/design`, { body: { brief: brief.trim(), base_design: current } });
      setConcept(data);
    } catch (err) {
      toast(errorText(err), "error");
    } finally {
      setDesignBusy(false);
    }
  }

  function applyConcept() {
    if (!concept) return;
    commit((draft) => {
      draft.background = concept.concept.design.background;
      draft.layers = concept.concept.design.layers;
    });
    setConcept(null);
    toast("Concept applied. Undo is available if you change your mind.", "success");
  }

  // ------------------------------------------------------------------ UI
  if (loading) {
    return (
      <div className="loading-block" style={{ minHeight: "60vh" }}>
        <span className="spinner spinner-lg" /> Opening the design editor…
      </div>
    );
  }
  if (loadError || !design || !meta || !event) {
    return (
      <div className="page">
        <div className="card">
          <div className="empty">
            <div className="empty-icon">✎</div>
            <h3>We couldn’t open the design editor</h3>
            <p>{loadError ?? "The design could not be loaded."}</p>
            <Link href={`/events/${eventId}`} className="btn btn-primary">
              Back to the event
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const canvasW = design.canvas.width;
  const canvasH = design.canvas.height;
  const layersTopFirst = [...design.layers].reverse();
  const saveLabel = saveState === "saving" ? "Saving…" : saveState === "unsaved" ? "Unsaved changes" : saveState === "error" ? "Save failed — retry" : `Saved · v${meta.version}`;

  return (
    <>
      {welcome ? (
        <div className="alert alert-gold no-print" style={{ margin: "0.7rem 1rem 0", alignItems: "center" }}>
          <span aria-hidden="true">✦</span>
          <div className="grow">
            <strong>Your event is ready.</strong> Drag layers on the canvas, double-click text to edit it, and add a photo from the
            “Add” tab. Everything saves automatically.
          </div>
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => setWelcome(false)}>
            Got it
          </button>
        </div>
      ) : null}
      <div className="editor-root">
        {/* ------------------------------------------------ left panel */}
        <aside className="editor-left" aria-label="Design tools">
          <div className="editor-tabs" role="tablist">
            {(["layers", "add", "ai"] as const).map((tab) => (
              <button key={tab} type="button" role="tab" aria-selected={toolTab === tab} className={`tab ${toolTab === tab ? "active" : ""}`} onClick={() => setToolTab(tab)}>
                {tab === "layers" ? `Layers (${design.layers.length})` : tab === "add" ? "Add" : "AI ✦"}
              </button>
            ))}
          </div>

          {toolTab === "layers" ? (
            <div className="editor-section" style={{ borderBottom: "none" }}>
              <h4>Layers — top to bottom</h4>
              {design.layers.length === 0 ? (
                <p className="editor-hint">No layers yet. Use the “Add” tab to add text, shapes or an image.</p>
              ) : (
                <div className="stack-sm" style={{ gap: "0.15rem" }}>
                  {layersTopFirst.map((layer) => (
                    <div
                      key={layer.id}
                      className={`layer-row ${selectedId === layer.id ? "selected" : ""}`}
                      onClick={() => {
                        setSelectedId(layer.id);
                        if (editingLayerId && editingLayerId !== layer.id) setEditingLayerId(null);
                      }}
                      style={{ opacity: layer.hidden ? 0.5 : 1 }}
                    >
                      <span className="l-ico" aria-hidden="true">
                        {layerIcon(layer)}
                      </span>
                      <span className="l-name" title={layerDisplayName(layer)}>
                        {layerDisplayName(layer)}
                      </span>
                      <button
                        type="button"
                        className="l-btn"
                        title={layer.locked ? "Unlock layer" : "Lock layer"}
                        aria-label={layer.locked ? "Unlock layer" : "Lock layer"}
                        onClick={(e) => {
                          e.stopPropagation();
                          patchLayer(layer.id, { locked: !layer.locked });
                        }}
                      >
                        {layer.locked ? "🔒" : "🔓"}
                      </button>
                      <button
                        type="button"
                        className="l-btn"
                        title={layer.hidden ? "Show layer" : "Hide layer"}
                        aria-label={layer.hidden ? "Show layer" : "Hide layer"}
                        onClick={(e) => {
                          e.stopPropagation();
                          patchLayer(layer.id, { hidden: !layer.hidden });
                        }}
                      >
                        {layer.hidden ? "◌" : "👁"}
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <p className="editor-hint">
                Double-click text on the canvas to edit it. Arrow keys nudge by 1px (Shift = 10px). Ctrl+Z undo, Ctrl+D duplicate,
                Delete removes.
              </p>
            </div>
          ) : null}

          {toolTab === "add" ? (
            <>
              <div className="editor-section">
                <h4>Text</h4>
                <div className="stack-sm">
                  <button
                    type="button"
                    className="btn btn-outline btn-sm btn-block"
                    onClick={() =>
                      addLayer(
                        newTextLayer({
                          name: "Heading",
                          text: "Add your heading",
                          x: Math.round(canvasW * 0.1),
                          y: Math.round(canvasH * 0.16),
                          width: Math.round(canvasW * 0.8),
                          height: Math.round(canvasH * 0.09),
                          fontSize: Math.round(canvasW * 0.06),
                          fontFamily: "Playfair Display",
                          fontWeight: 600,
                        }),
                      )
                    }
                  >
                    + Heading
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm btn-block"
                    onClick={() =>
                      addLayer(
                        newTextLayer({
                          name: "Body text",
                          text: "Add a short message or detail",
                          x: Math.round(canvasW * 0.12),
                          y: Math.round(canvasH * 0.5),
                          width: Math.round(canvasW * 0.76),
                          height: Math.round(canvasH * 0.07),
                          fontSize: Math.round(canvasW * 0.03),
                          fontFamily: "Poppins",
                          fontWeight: 400,
                          lineHeight: 1.5,
                          color: "#3A3348",
                        }),
                      )
                    }
                  >
                    + Body text
                  </button>
                </div>
              </div>
              <div className="editor-section">
                <h4>Guest variables</h4>
                <div className="row tight">
                  {VARIABLES.filter((v) => v.key !== "rsvp_url").map((variable) => (
                    <button
                      key={variable.key}
                      type="button"
                      className="chip"
                      title={`Adds {{${variable.key}}} as a personalised text layer`}
                      onClick={() => {
                        const width = Math.round(canvasW * 0.84);
                        addLayer(
                          newTextLayer({
                            name: variable.label,
                            text: `{{${variable.key}}}`,
                            x: Math.round((canvasW - width) / 2),
                            y: Math.round(canvasH * (variable.key === "guest_name" ? 0.3 : 0.62)),
                            width,
                            height: Math.round(canvasH * (variable.key === "guest_name" ? 0.1 : 0.06)),
                            fontSize: Math.round(canvasW * (variable.key === "guest_name" ? 0.075 : 0.034)),
                            fontFamily: variable.key === "guest_name" ? "Great Vibes" : "Poppins",
                            fontWeight: 400,
                            lineHeight: 1.3,
                            isVariable: true,
                            variableKey: variable.key,
                          }),
                        );
                      }}
                    >
                      {variable.label}
                    </button>
                  ))}
                </div>
                <p className="editor-hint">Each variable is replaced with that guest’s details when cards are generated.</p>
              </div>
              <div className="editor-section">
                <h4>Shapes</h4>
                <div className="row tight">
                  {SHAPES.map(([kind, label]) => (
                    <button
                      key={kind}
                      type="button"
                      className="chip"
                      onClick={() => {
                        const size = Math.round(Math.min(canvasW, canvasH) * 0.22);
                        addLayer(
                          newShapeLayer({
                            name: label,
                            shape: kind,
                            x: Math.round((canvasW - size) / 2),
                            y: Math.round((canvasH - size) / 2),
                            width: kind === "line" ? Math.round(canvasW * 0.4) : size,
                            height: kind === "line" ? 4 : size,
                            fill: kind === "line" ? "#C9A227" : "transparent",
                            stroke: "#C9A227",
                            strokeWidth: 4,
                            radius: 24,
                          }),
                        );
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="editor-section">
                <h4>Image</h4>
                <label className="btn btn-primary btn-sm btn-block" style={{ cursor: "pointer" }}>
                  {uploadingAsset ? <span className="spinner light" /> : null}
                  {uploadingAsset ? "Uploading…" : "Upload image (PNG, JPG, WebP)"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    disabled={uploadingAsset}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      void handleAssetUpload(file);
                      e.target.value = "";
                    }}
                  />
                </label>
                <p className="editor-hint">Up to 6 MB. Great for a couple photo, deity image, venue logo or pattern.</p>
              </div>
            </>
          ) : null}

          {toolTab === "ai" ? (
            <>
              <div className="editor-section">
                <h4>✦ AI wording helper</h4>
                <p className="editor-hint" style={{ paddingTop: 0 }}>
                  Simulated: a local rules-based generator builds suggestions from curated phrase banks. No external AI provider is
                  called and no credits are used.
                </p>
                <div className="prop-row">
                  <label className="prop-field">
                    <span>Purpose</span>
                    <select value={wordingKind} onChange={(e) => setWordingKind(e.target.value)}>
                      <option value="invitation">Invitation</option>
                      <option value="reminder">Reminder</option>
                      <option value="save_the_date">Save the date</option>
                      <option value="thank_you">Thank you</option>
                    </select>
                  </label>
                  <label className="prop-field">
                    <span>Tone</span>
                    <select value={wordingTone} onChange={(e) => setWordingTone(e.target.value)}>
                      <option value="warm">Warm</option>
                      <option value="formal">Formal</option>
                      <option value="playful">Playful</option>
                    </select>
                  </label>
                </div>
                <div className="prop-row one">
                  <label className="prop-field">
                    <span>Language</span>
                    <select value={wordingLanguage} onChange={(e) => setWordingLanguage(e.target.value)}>
                      <option value="en">English</option>
                      <option value="gu">ગુજરાતી (Gujarati)</option>
                      <option value="hi">हिंदी (Hindi)</option>
                    </select>
                  </label>
                </div>
                <button type="button" className="btn btn-primary btn-sm btn-block" onClick={() => void generateWording()} disabled={wordingBusy}>
                  {wordingBusy ? <span className="spinner light" /> : null}
                  {wordingBusy ? "Writing…" : "Suggest wording"}
                </button>
                {wording ? (
                  <div className="stack-sm mt-2">
                    {wording.suggestions.map((suggestion, index) => (
                      <div key={index} className="card card-pad-sm" style={{ borderRadius: 12 }}>
                        <p className="small" style={{ marginBottom: "0.5rem" }}>
                          {suggestion}
                        </p>
                        <div className="row tight">
                          <button
                            type="button"
                            className="btn btn-soft btn-sm"
                            onClick={() => insertWording(suggestion, false)}
                          >
                            Add as text
                          </button>
                          {selectedLayer?.type === "text" ? (
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => insertWording(suggestion, true)}>
                              Replace selected
                            </button>
                          ) : null}
                        </div>
                      </div>
                    ))}
                    <p className="tiny muted mb-0">
                      {wording.note} ({wording.provider} · {wording.model})
                    </p>
                  </div>
                ) : null}
              </div>

              <div className="editor-section" style={{ borderBottom: "none" }}>
                <h4>✦ AI design concept</h4>
                <p className="editor-hint" style={{ paddingTop: 0 }}>
                  Simulated: restyles <em>your current design</em> with a curated palette and font pairing chosen from your brief. Layout
                  and text stay the same; no external AI provider is called.
                </p>
                <textarea
                  className="textarea"
                  style={{ minHeight: 70, fontSize: "0.84rem" }}
                  value={brief}
                  onChange={(e) => setBrief(e.target.value)}
                  placeholder="Describe the mood — e.g. “royal maroon and gold for a Gujarati wedding”"
                  maxLength={600}
                />
                <button type="button" className="btn btn-primary btn-sm btn-block mt-1" onClick={() => void generateConcept()} disabled={designBusy}>
                  {designBusy ? <span className="spinner light" /> : null}
                  {designBusy ? "Styling…" : "Suggest a concept"}
                </button>
                {concept ? (
                  <div className="card card-pad-sm mt-2" style={{ borderRadius: 12 }}>
                    <div className="row tight mb-1">
                      <span style={{ width: 22, height: 22, borderRadius: 6, background: concept.concept.palette.accent, display: "inline-block", border: "1px solid var(--line)" }} />
                      <strong className="small">{concept.concept.palette.label}</strong>
                    </div>
                    <ul className="tiny muted" style={{ paddingLeft: "1.1rem", margin: "0 0 0.6rem" }}>
                      {concept.concept.notes.map((note, index) => (
                        <li key={index}>{note}</li>
                      ))}
                    </ul>
                    <div className="row tight">
                      <button type="button" className="btn btn-primary btn-sm" onClick={applyConcept}>
                        Apply to my design
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConcept(null)}>
                        Discard
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </>
          ) : null}
        </aside>

        {/* ------------------------------------------------ center stage */}
        <section className="editor-stage-wrap" aria-label="Canvas">
          <div className="editor-toolbar no-print">
            <Link href={`/events/${eventId}`} className="btn btn-ghost btn-sm" title="Back to event overview">
              ← Event
            </Link>
            <span className="badge badge-purple" title="Event name">
              {event.title}
            </span>
            <span style={{ width: 1, height: 22, background: "var(--line)" }} />
            <button type="button" className="btn btn-outline btn-sm" onClick={undo} disabled={!past.length} title="Undo (Ctrl+Z)">
              ↶ Undo
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={redo} disabled={!future.length} title="Redo (Ctrl+Shift+Z)">
              ↷ Redo
            </button>
            <span style={{ width: 1, height: 22, background: "var(--line)" }} />
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => changeZoom(zoom - 0.1)} aria-label="Zoom out">
              −
            </button>
            <span className="small strong" style={{ minWidth: 44, textAlign: "center" }}>
              {Math.round(zoom * 100)}%
            </span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => changeZoom(zoom + 0.1)} aria-label="Zoom in">
              +
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setAutoFitZoom(true);
                window.setTimeout(() => fitZoom(), 0);
              }}
            >
              Fit
            </button>
            <div className="grow" />
            <span className={`editor-saving ${saveState === "error" ? "strong" : ""}`} style={saveState === "error" ? { color: "var(--red-600)" } : undefined} aria-live="polite">
              {saveLabel}
            </span>
            <button type="button" className="btn btn-soft btn-sm" onClick={() => void saveDesign()} disabled={saveState === "saving" || !dirty} title="Save now (autosave also runs)">
              Save
            </button>
            <span style={{ width: 1, height: 22, background: "var(--line)" }} />
            {(["png", "jpg", "pdf"] as const).map((format) => (
              <button key={format} type="button" className="btn btn-outline btn-sm" onClick={() => void handleExport(format)} disabled={exporting !== null}>
                {exporting === format ? <span className="spinner" /> : null}
                {exporting === format ? "Exporting…" : `Export ${format.toUpperCase()}`}
              </button>
            ))}
          </div>

          <div className="editor-stage" ref={stageWrapRef} style={{ display: "block" }}>
            <div className="stage-fit" style={{ width: canvasW * zoom, height: canvasH * zoom, margin: "0 auto" }}>
              <div
                ref={stageRef}
                style={{ width: canvasW, height: canvasH, transform: `scale(${zoom})`, transformOrigin: "top left" }}
              >
                <div className="stage-inner">
                  <DesignSurface
                    design={design}
                    context={context}
                    interactive
                    selectedId={selectedId}
                    editingLayerId={editingLayerId}
                    onSelectLayer={(id) => {
                      if (!id) {
                        setSelectedId(null);
                        setEditingLayerId(null);
                      } else {
                        setSelectedId(id);
                      }
                    }}
                    onLayerPointerDown={handleLayerPointerDown}
                    onResizePointerDown={handleResizePointerDown}
                    onRotatePointerDown={handleRotatePointerDown}
                    onLayerDoubleClick={startInlineEdit}
                    onInlineTextChange={onInlineTextChange}
                    onInlineTextEnd={endInlineEdit}
                  />
                </div>
              </div>
            </div>
            <p className="center tiny muted mt-2" style={{ maxWidth: 520, margin: "0.8rem auto 0" }}>
              The canvas previews a sample guest ({context.guest_name}). Variables like {"{{guest_name}}"} are replaced per guest when
              you generate cards.
            </p>
          </div>
        </section>

        {/* ------------------------------------------------ right panel */}
        <aside className="editor-right" aria-label="Properties">
          {selectedLayer ? (
            <LayerProperties
              layer={selectedLayer}
              canvasWidth={canvasW}
              canvasHeight={canvasH}
              onPatch={(patch) => patchLayer(selectedLayer.id, patch)}
              onRename={(name) => patchLayer(selectedLayer.id, { name })}
              onDuplicate={() => duplicateLayer(selectedLayer.id)}
              onDelete={() => deleteLayer(selectedLayer.id)}
              onReorder={(direction) => reorderLayer(selectedLayer.id, direction)}
              onEditText={() => startInlineEdit(selectedLayer)}
              isEditing={editingLayerId === selectedLayer.id}
            />
          ) : (
            <CanvasProperties
              design={design}
              meta={meta}
              layerCount={design.layers.length}
              onBackground={(updater) => commit(updater)}
              onCanvasChange={(width, height) =>
                commit((draft) => {
                  draft.canvas.width = width;
                  draft.canvas.height = height;
                })
              }
              onRename={(name) => setMeta((m) => (m ? { ...m, name } : m))}
              metaName={meta.name}
              onMetaName={(name) => {
                setMeta((m) => (m ? { ...m, name } : m));
                setDirty(true);
                setSaveState("unsaved");
              }}
              onStatus={(status) => {
                setMeta((m) => (m ? { ...m, status } : m));
                void api(`/api/events/${eventId}/designs/${meta.id}`, { method: "PUT", body: { design: designRef.current, status } })
                  .then(() => toast(status === "approved" ? "Design approved. Generate cards when ready." : "Design moved back to draft.", "success"))
                  .catch((err) => toast(errorText(err), "error"));
              }}
            />
          )}
        </aside>
      </div>

      {/* Off-screen, unscaled, non-interactive surface used for crisp client-side export */}
      <div aria-hidden="true" style={{ position: "fixed", left: -30000, top: 0, pointerEvents: "none", zIndex: -1 }}>
        <DesignSurface design={design} context={context} surfaceRef={exportRef} />
      </div>
    </>
  );
}

/* ==========================================================================
   Right panel — selected layer properties
   ========================================================================== */

function LayerProperties({
  layer,
  canvasWidth,
  canvasHeight,
  onPatch,
  onRename,
  onDuplicate,
  onDelete,
  onReorder,
  onEditText,
  isEditing,
}: {
  layer: DesignLayer;
  canvasWidth: number;
  canvasHeight: number;
  onPatch: (patch: Record<string, unknown>) => void;
  onRename: (name: string) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onReorder: (direction: "up" | "down" | "top" | "bottom") => void;
  onEditText: () => void;
  isEditing: boolean;
}) {
  const numberField = (label: string, key: "x" | "y" | "width" | "height" | "rotation", min: number, max: number, step = 1) => (
    <label className="prop-field">
      <span>{label}</span>
      <input
        type="number"
        value={Math.round(Number(layer[key]) * 10) / 10}
        min={min}
        max={max}
        step={step}
        onChange={(e) => {
          const raw = Number(e.target.value);
          if (!Number.isFinite(raw)) return;
          onPatch({ [key]: clampNumber(raw, min, max) });
        }}
      />
    </label>
  );

  return (
    <>
      <div className="editor-section">
        <div className="row between">
          <h4 style={{ margin: 0 }}>{layer.type === "text" ? "Text layer" : layer.type === "shape" ? "Shape layer" : "Image layer"}</h4>
          <div className="row tight">
            <button type="button" className="btn btn-ghost btn-sm" title="Duplicate (Ctrl+D)" onClick={onDuplicate}>
              ⧉
            </button>
            <button type="button" className="btn btn-danger btn-sm" title="Delete (Delete)" onClick={onDelete}>
              ✕
            </button>
          </div>
        </div>
        <div className="prop-row one mt-2">
          <label className="prop-field">
            <span>Layer name</span>
            <input type="text" value={layer.name} maxLength={60} onChange={(e) => onRename(e.target.value)} />
          </label>
        </div>
        <div className="prop-row">
          {numberField("X", "x", -canvasWidth, canvasWidth * 2)}
          {numberField("Y", "y", -canvasHeight, canvasHeight * 2)}
        </div>
        <div className="prop-row three">
          {numberField("Width", "width", 24, 4000)}
          {numberField("Height", "height", 24, 4000)}
          {numberField("Rotate°", "rotation", -360, 360)}
        </div>
        <div className="prop-row one">
          <label className="prop-field">
            <span>Opacity — {Math.round(layer.opacity * 100)}%</span>
            <input type="range" min={0} max={1} step={0.05} value={layer.opacity} onChange={(e) => onPatch({ opacity: clampNumber(Number(e.target.value), 0, 1) })} style={{ width: "100%", accentColor: "var(--purple-600)" }} />
          </label>
        </div>
        <div className="row tight">
          <button type="button" className="btn btn-soft btn-sm" onClick={() => onReorder("top")} title="Bring to front">
            ⤒ Front
          </button>
          <button type="button" className="btn btn-soft btn-sm" onClick={() => onReorder("up")} title="Bring forward">
            ↑ Forward
          </button>
          <button type="button" className="btn btn-soft btn-sm" onClick={() => onReorder("down")} title="Send backward">
            ↓ Back
          </button>
          <button type="button" className="btn btn-soft btn-sm" onClick={() => onReorder("bottom")} title="Send to back">
            ⤓ Back
          </button>
        </div>
        <div className="row tight mt-1">
          <label className="checkbox small">
            <input type="checkbox" checked={Boolean(layer.locked)} onChange={(e) => onPatch({ locked: e.target.checked })} /> Locked
          </label>
          <label className="checkbox small">
            <input type="checkbox" checked={Boolean(layer.hidden)} onChange={(e) => onPatch({ hidden: e.target.checked })} /> Hidden
          </label>
        </div>
      </div>

      {layer.type === "text" ? <TextProperties layer={layer} onPatch={onPatch} onEditText={onEditText} isEditing={isEditing} /> : null}
      {layer.type === "shape" ? <ShapeProperties layer={layer} onPatch={onPatch} /> : null}
      {layer.type === "image" ? <ImageProperties layer={layer} onPatch={onPatch} /> : null}
    </>
  );
}

function TextProperties({ layer, onPatch, onEditText, isEditing }: { layer: TextLayer; onPatch: (patch: Record<string, unknown>) => void; onEditText: () => void; isEditing: boolean }) {
  return (
    <>
      <div className="editor-section">
        <h4>Text</h4>
        <div className="prop-row one">
          <label className="prop-field">
            <span>Content {isEditing ? "· editing on canvas" : "· double-click on canvas for quick edit"}</span>
            <textarea value={layer.text} onChange={(e) => onPatch({ text: e.target.value })} maxLength={2000} />
          </label>
        </div>
        <div className="row tight">
          <select
            className="select input-sm"
            aria-label="Insert variable"
            value=""
            style={{ flex: 1, minWidth: 0 }}
            onChange={(e) => {
              if (!e.target.value) return;
              onPatch({ text: `${layer.text}${layer.text.endsWith(" ") || layer.text === "" ? "" : " "}{{${e.target.value}}}`.slice(0, 2000), isVariable: true });
              e.target.value = "";
            }}
          >
            <option value="">Insert variable…</option>
            {VARIABLES.map((variable) => (
              <option key={variable.key} value={variable.key}>
                {`{{${variable.key}}}`} — {variable.label}
              </option>
            ))}
          </select>
          <button type="button" className="btn btn-outline btn-sm" onClick={onEditText} title="Edit text directly on the canvas">
            ✎ On canvas
          </button>
        </div>
        <p className="editor-hint">Variables: {Object.keys(VARIABLE_LABELS).map((k) => `{{${k}}}`).join(", ")}</p>
      </div>

      <div className="editor-section">
        <h4>Typography</h4>
        <div className="prop-row one">
          <label className="prop-field">
            <span>Font family</span>
            <select value={layer.fontFamily} onChange={(e) => onPatch({ fontFamily: e.target.value })}>
              {FONTS.map((font) => (
                <option key={font.value} value={font.value}>
                  {font.label}
                </option>
              ))}
              {!FONTS.some((f) => f.value === layer.fontFamily) ? <option value={layer.fontFamily}>{layer.fontFamily}</option> : null}
            </select>
          </label>
        </div>
        <div className="prop-row three">
          <label className="prop-field">
            <span>Size</span>
            <input type="number" min={6} max={400} value={layer.fontSize} onChange={(e) => onPatch({ fontSize: clampNumber(Number(e.target.value), 6, 400) })} />
          </label>
          <label className="prop-field">
            <span>Weight</span>
            <select value={layer.fontWeight} onChange={(e) => onPatch({ fontWeight: Number(e.target.value) })}>
              {WEIGHTS.map((weight) => (
                <option key={weight} value={weight}>
                  {weight}
                </option>
              ))}
              {!WEIGHTS.includes(layer.fontWeight) ? <option value={layer.fontWeight}>{layer.fontWeight}</option> : null}
            </select>
          </label>
          <label className="prop-field">
            <span>Colour</span>
            <input type="color" value={hexValue(layer.color)} onChange={(e) => onPatch({ color: e.target.value })} />
          </label>
        </div>
        <div className="prop-row">
          <div className="prop-field">
            <span>Align</span>
            <div className="seg" role="group" aria-label="Text alignment">
              {(["left", "center", "right"] as const).map((align) => (
                <button key={align} type="button" className={layer.align === align ? "on" : ""} onClick={() => onPatch({ align })}>
                  {align === "left" ? "Left" : align === "center" ? "Center" : "Right"}
                </button>
              ))}
            </div>
          </div>
          <label className="prop-field">
            <span>Line height</span>
            <input type="number" min={0.8} max={2.5} step={0.05} value={layer.lineHeight} onChange={(e) => onPatch({ lineHeight: clampNumber(Number(e.target.value), 0.8, 2.5) })} />
          </label>
        </div>
        <div className="prop-row">
          <label className="prop-field">
            <span>Letter spacing</span>
            <input type="number" min={-5} max={40} step={0.5} value={layer.letterSpacing} onChange={(e) => onPatch({ letterSpacing: clampNumber(Number(e.target.value), -5, 40) })} />
          </label>
          <label className="prop-field">
            <span>Capitalisation</span>
            <select value={layer.textTransform ?? "none"} onChange={(e) => onPatch({ textTransform: e.target.value })}>
              <option value="none">As typed</option>
              <option value="uppercase">UPPERCASE</option>
              <option value="lowercase">lowercase</option>
            </select>
          </label>
        </div>
        <div className="row tight">
          <label className="checkbox small">
            <input type="checkbox" checked={Boolean(layer.italic)} onChange={(e) => onPatch({ italic: e.target.checked })} /> Italic
          </label>
          <label className="checkbox small">
            <input type="checkbox" checked={Boolean(layer.textShadow)} onChange={(e) => onPatch({ textShadow: e.target.checked })} /> Shadow
          </label>
          <label className="checkbox small" title="Shrinks the font so long guest names always fit inside the layer box">
            <input type="checkbox" checked={layer.autoFit !== false} onChange={(e) => onPatch({ autoFit: e.target.checked })} /> Auto-fit
          </label>
        </div>
        {layer.autoFit !== false ? (
          <div className="prop-row one mt-1">
            <label className="prop-field">
              <span>Minimum font size</span>
              <input type="number" min={6} max={400} value={layer.minFontSize ?? Math.round(layer.fontSize * 0.48)} onChange={(e) => onPatch({ minFontSize: clampNumber(Number(e.target.value), 6, 400) })} />
            </label>
          </div>
        ) : null}
      </div>
    </>
  );
}

function ShapeProperties({ layer, onPatch }: { layer: ShapeLayer; onPatch: (patch: Record<string, unknown>) => void }) {
  const fillNone = layer.fill === "transparent";
  const strokeNone = layer.stroke === "transparent" || layer.strokeWidth === 0;
  return (
    <div className="editor-section" style={{ borderBottom: "none" }}>
      <h4>Shape style</h4>
      <div className="prop-row one">
        <label className="prop-field">
          <span>Shape</span>
          <select value={layer.shape} onChange={(e) => onPatch({ shape: e.target.value })}>
            {SHAPES.map(([kind, label]) => (
              <option key={kind} value={kind}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="prop-row">
        <label className="prop-field">
          <span>Fill colour</span>
          <input type="color" value={hexValue(layer.fill, "#e9dffa")} disabled={fillNone} onChange={(e) => onPatch({ fill: e.target.value })} />
        </label>
        <label className="prop-field">
          <span>Stroke colour</span>
          <input type="color" value={hexValue(layer.stroke, "#c9a227")} disabled={strokeNone} onChange={(e) => onPatch({ stroke: e.target.value, strokeWidth: Math.max(1, layer.strokeWidth || 3) })} />
        </label>
      </div>
      <div className="prop-row">
        <label className="prop-field">
          <span>Stroke width</span>
          <input type="number" min={0} max={80} value={layer.strokeWidth} onChange={(e) => onPatch({ strokeWidth: clampNumber(Number(e.target.value), 0, 80) })} />
        </label>
        <label className="prop-field">
          <span>Corner radius</span>
          <input type="number" min={0} max={2000} value={layer.radius} onChange={(e) => onPatch({ radius: clampNumber(Number(e.target.value), 0, 2000) })} />
        </label>
      </div>
      <div className="row tight">
        <label className="checkbox small">
          <input type="checkbox" checked={fillNone} onChange={(e) => onPatch({ fill: e.target.checked ? "transparent" : "#e9dffa" })} /> No fill
        </label>
        <label className="checkbox small">
          <input type="checkbox" checked={strokeNone} onChange={(e) => onPatch({ stroke: e.target.checked ? "transparent" : "#C9A227", strokeWidth: e.target.checked ? 0 : Math.max(1, layer.strokeWidth || 3) })} /> No outline
        </label>
      </div>
      {layer.shape === "line" ? <p className="editor-hint">For a divider, adjust Width (length) and Height (thickness). Use the Fill colour for the line.</p> : null}
    </div>
  );
}

function ImageProperties({ layer, onPatch }: { layer: ImageLayer; onPatch: (patch: Record<string, unknown>) => void }) {
  return (
    <div className="editor-section" style={{ borderBottom: "none" }}>
      <h4>Image style</h4>
      <div className="prop-row">
        <label className="prop-field">
          <span>Fit</span>
          <select value={layer.fit} onChange={(e) => onPatch({ fit: e.target.value })}>
            <option value="cover">Cover (fill &amp; crop)</option>
            <option value="contain">Contain (fit inside)</option>
          </select>
        </label>
        <label className="prop-field">
          <span>Corner radius</span>
          <input type="number" min={0} max={2000} value={layer.radius} onChange={(e) => onPatch({ radius: clampNumber(Number(e.target.value), 0, 2000) })} />
        </label>
      </div>
      <div className="prop-row one">
        <label className="prop-field">
          <span>Alt text</span>
          <input type="text" value={layer.alt ?? ""} maxLength={200} onChange={(e) => onPatch({ alt: e.target.value })} />
        </label>
      </div>
      <p className="editor-hint">Uploaded images are stored privately with this event and are only served to you while signed in.</p>
    </div>
  );
}

/* ==========================================================================
   Right panel — canvas / background properties (nothing selected)
   ========================================================================== */

function CanvasProperties({
  design,
  meta,
  layerCount,
  onBackground,
  onCanvasChange,
  onMetaName,
  onStatus,
}: {
  design: DesignDocument;
  meta: DesignMeta;
  layerCount: number;
  onBackground: (updater: (draft: DesignDocument) => void) => void;
  onCanvasChange: (width: number, height: number) => void;
  onRename?: (name: string) => void;
  metaName: string;
  onMetaName: (name: string) => void;
  onStatus: (status: "draft" | "approved") => void;
}) {
  const bg = design.background;
  const isGradient = bg.type === "linear-gradient";
  return (
    <>
      <div className="editor-section">
        <h4>Design</h4>
        <div className="prop-row one">
          <label className="prop-field">
            <span>Design name</span>
            <input type="text" value={meta.name} maxLength={120} onChange={(e) => onMetaName(e.target.value)} />
          </label>
        </div>
        <div className="row between">
          <span className="small muted">
            Version {meta.version} · {layerCount} layer{layerCount === 1 ? "" : "s"}
          </span>
          <span className={`badge ${meta.status === "approved" ? "badge-green" : "badge-grey"}`}>{meta.status === "approved" ? "Approved" : "Draft"}</span>
        </div>
        <button type="button" className={`btn btn-sm btn-block mt-2 ${meta.status === "approved" ? "btn-outline" : "btn-primary"}`} onClick={() => onStatus(meta.status === "approved" ? "draft" : "approved")}>
          {meta.status === "approved" ? "Move back to draft" : "✓ Approve design"}
        </button>
        <p className="editor-hint">Editing the design creates a new design version. Generate invitations again to pick up changes.</p>
      </div>

      <div className="editor-section">
        <h4>Background</h4>
        <div className="seg mb-2" role="group" aria-label="Background type">
          <button
            type="button"
            className={!isGradient ? "on" : ""}
            onClick={() =>
              onBackground((draft) => {
                if (draft.background.type === "linear-gradient") draft.background = { type: "color", value: draft.background.value };
              })
            }
          >
            Solid colour
          </button>
          <button
            type="button"
            className={isGradient ? "on" : ""}
            onClick={() =>
              onBackground((draft) => {
                if (draft.background.type === "color") draft.background = { type: "linear-gradient", value: draft.background.value, secondary: "#f3e2b3", angle: 160 };
              })
            }
          >
            Gradient
          </button>
        </div>
        <div className="prop-row">
          <label className="prop-field">
            <span>{isGradient ? "Start colour" : "Colour"}</span>
            <input
              type="color"
              value={hexValue(bg.value, "#ffffff")}
              onChange={(e) =>
                onBackground((draft) => {
                  draft.background.value = e.target.value;
                })
              }
            />
          </label>
          {bg.type === "linear-gradient" ? (
            <label className="prop-field">
              <span>End colour</span>
              <input
                type="color"
                value={hexValue(bg.secondary, "#f3e2b3")}
                onChange={(e) =>
                  onBackground((draft) => {
                    if (draft.background.type === "linear-gradient") draft.background.secondary = e.target.value;
                  })
                }
              />
            </label>
          ) : null}
        </div>
        {bg.type === "linear-gradient" ? (
          <div className="prop-row one">
            <label className="prop-field">
              <span>Gradient angle — {Math.round(bg.angle)}°</span>
              <input
                type="range"
                min={0}
                max={360}
                step={5}
                value={bg.angle}
                style={{ width: "100%", accentColor: "var(--purple-600)" }}
                onChange={(e) =>
                  onBackground((draft) => {
                    if (draft.background.type === "linear-gradient") draft.background.angle = Number(e.target.value);
                  })
                }
              />
            </label>
          </div>
        ) : null}
      </div>

      <div className="editor-section">
        <h4>Canvas size</h4>
        <div className="prop-row one">
          <label className="prop-field">
            <span>Preset</span>
            <select
              value={`${design.canvas.width}x${design.canvas.height}`}
              onChange={(e) => {
                const [w, h] = e.target.value.split("x").map(Number);
                if (!w || !h) return;
                if (window.confirm("Change the canvas size? Layer positions are kept, so you may need to rearrange them.")) onCanvasChange(w, h);
              }}
            >
              {CANVAS_PRESETS.map((preset) => (
                <option key={preset.label} value={`${preset.width}x${preset.height}`}>
                  {preset.label} — {preset.width}×{preset.height}
                </option>
              ))}
              {!CANVAS_PRESETS.some((p) => p.width === design.canvas.width && p.height === design.canvas.height) ? (
                <option value={`${design.canvas.width}x${design.canvas.height}`}>Custom — {design.canvas.width}×{design.canvas.height}</option>
              ) : null}
            </select>
          </label>
        </div>
        <div className="prop-row">
          <label className="prop-field">
            <span>Width (px)</span>
            <input type="number" min={200} max={4000} value={design.canvas.width} onChange={(e) => onCanvasChange(clampNumber(Number(e.target.value), 200, 4000), design.canvas.height)} />
          </label>
          <label className="prop-field">
            <span>Height (px)</span>
            <input type="number" min={200} max={4000} value={design.canvas.height} onChange={(e) => onCanvasChange(design.canvas.width, clampNumber(Number(e.target.value), 200, 4000))} />
          </label>
        </div>
        <p className="editor-hint">Nothing selected. Click a layer on the canvas or in the Layers list to edit its properties.</p>
      </div>
    </>
  );
}
