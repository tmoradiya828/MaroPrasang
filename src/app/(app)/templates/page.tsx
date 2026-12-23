"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badges";
import Modal from "@/components/ui/Modal";
import { api, errorText } from "@/lib/client";
import { TEMPLATE_CATEGORIES } from "@/lib/templates";
import type { TemplateView } from "@/lib/types";

const PREMIUM_COST = 5;

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<TemplateView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [preview, setPreview] = useState<TemplateView | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ templates: TemplateView[] }>("/api/templates");
      setTemplates(data.templates);
      setError(null);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return templates.filter((t) => {
      if (category !== "all" && t.category_slug !== category) return false;
      if (!q) return true;
      return [t.name, t.description, t.category_name, ...t.tags].some((v) => v.toLowerCase().includes(q));
    });
  }, [templates, category, search]);

  const countByCategory = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const t of templates) counts[t.category_slug] = (counts[t.category_slug] ?? 0) + 1;
    return counts;
  }, [templates]);

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Template gallery</h1>
          <p className="sub">
            Start from a designer-made invitation, then personalise colours, text and photos in the editor for every guest. Free templates cost nothing; premium templates cost {PREMIUM_COST} credits
            once, when you create an event with them.
          </p>
        </div>
        <Link href="/events/new?blank=1" className="btn btn-outline">
          Start from a blank canvas
        </Link>
      </div>

      <div className="card card-pad-sm mb-3">
        <div className="row filter-row" style={{ gap: "0.6rem" }}>
          <div className="tabs tabs-scroll grow" role="tablist" aria-label="Template categories">
            <button type="button" className={`tab ${category === "all" ? "active" : ""}`} onClick={() => setCategory("all")}>
              All ({templates.length})
            </button>
            {TEMPLATE_CATEGORIES.map((c) => (
              <button key={c.slug} type="button" className={`tab ${category === c.slug ? "active" : ""}`} onClick={() => setCategory(c.slug)}>
                {c.name} ({countByCategory[c.slug] ?? 0})
              </button>
            ))}
          </div>
          <input
            className="input input-sm gallery-search"
            type="search"
            placeholder="Search templates…"
            aria-label="Search templates"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <div className="loading-block">
          <span className="spinner" /> Loading templates…
        </div>
      ) : error ? (
        <div className="alert alert-error">
          <span>{error}</span>
          <button type="button" className="btn-link" onClick={() => void load()}>
            Retry
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card">
          <div className="empty">
            <div className="empty-icon">🔍</div>
            <h3>No templates match</h3>
            <p>Try another category or clear your search. You can always start from a blank canvas and build your own design.</p>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                setCategory("all");
                setSearch("");
              }}
            >
              Clear filters
            </button>
          </div>
        </div>
      ) : (
        <>
          <p className="muted small mb-2">
            {filtered.length} template{filtered.length === 1 ? "" : "s"}
            {category !== "all" ? ` in ${TEMPLATE_CATEGORIES.find((c) => c.slug === category)?.name ?? category}` : ""}
            {search.trim() ? ` matching “${search.trim()}”` : ""}
          </p>
          <div className="gallery-grid">
            {filtered.map((template) => (
              <article key={template.id} className="gallery-card">
                <div
                  className="gallery-preview"
                  role="button"
                  tabIndex={0}
                  aria-label={`Preview ${template.name}`}
                  onClick={() => setPreview(template)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setPreview(template);
                    }
                  }}
                >
                  <img src={`/templates/${template.slug}.png`} alt={`${template.name} invitation template`} loading="lazy" />
                  {template.is_premium ? <Badge tone="gold">Premium · {PREMIUM_COST} credits</Badge> : <Badge tone="green">Free</Badge>}
                </div>
                <div className="gallery-body">
                  <div className="row between tight">
                    <h3>{template.name}</h3>
                  </div>
                  <div className="tiny muted">
                    {template.category_name} · {template.aspect === "portrait" ? "Portrait" : template.aspect}
                  </div>
                  <p>{template.description}</p>
                  <div className="row tight">
                    <Link href={`/events/new?template=${template.slug}`} className="btn btn-primary btn-sm grow" style={{ justifyContent: "center" }}>
                      Use template
                    </Link>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setPreview(template)}>
                      Preview
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      <div className="alert alert-info mt-3">
        <span>ℹ️</span>
        <div>
          <strong>How credits work here:</strong> choosing a template is free. When you create an event from a premium template, {PREMIUM_COST} credits are deducted once. Generating each
          personalised guest card costs 1 credit and failed cards are refunded. AI wording and design suggestions are included at no credit cost.
        </div>
      </div>

      {preview && (
        <Modal
          title={preview.name}
          onClose={() => setPreview(null)}
          size="lg"
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setPreview(null)}>
                Close
              </button>
              <Link href={`/events/new?template=${preview.slug}`} className="btn btn-primary">
                Use this template →
              </Link>
            </>
          }
        >
          <div className="grid-2" style={{ alignItems: "start" }}>
            <div className="share-preview">
              <img src={`/templates/${preview.slug}.png`} alt={`${preview.name} full preview`} />
            </div>
            <div className="stack-sm">
              <div className="row tight">
                {preview.is_premium ? <Badge tone="gold">Premium · {PREMIUM_COST} credits</Badge> : <Badge tone="green">Free</Badge>}
                <Badge tone="purple">{preview.category_name}</Badge>
              </div>
              <p className="mb-0">{preview.description}</p>
              {preview.tags.length > 0 && (
                <div className="row tight">
                  {preview.tags.map((tag) => (
                    <span key={tag} className="chip" style={{ cursor: "default" }}>
                      {tag}
                    </span>
                  ))}
                </div>
              )}
              <div className="alert alert-gold" style={{ fontSize: "0.82rem" }}>
                <span>🎨</span>
                <div>
                  After creating the event you land in the design editor, where every text, colour, photo and shape can be changed, and the wording assistant can rewrite text for you. Fonts include
                  Gujarati and Hindi script support for regional invitations.
                </div>
              </div>
              <p className="tiny muted mb-0">Template version {preview.version}. Your copy is saved with the event, so later template changes do not alter your design.</p>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
