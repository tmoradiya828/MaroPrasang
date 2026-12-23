"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import EventTabs from "@/components/app/EventTabs";
import { Badge } from "@/components/ui/Badges";
import { toast } from "@/components/ui/Toaster";
import { api, ApiError, errorText } from "@/lib/client";
import { GUEST_IMPORT_FIELDS, guessMapping } from "@/lib/imports";
import { formatDateTimeShort } from "@/lib/utils";

type SheetSummary = { name: string; headers: string[]; totalRows: number };

type ImportRecord = {
  id: number;
  filename: string;
  sheet_name: string | null;
  status: string;
  total_rows: number;
  valid_rows: number | null;
  invalid_rows: number | null;
  duplicate_rows: number | null;
  duplicate_policy: string | null;
  created_at: string;
  completed_at: string | null;
};

type ValidatedRow = {
  id: number;
  rowNumber: number;
  data: Record<string, string>;
  normalized: {
    name: string;
    phone_e164: string | null;
    email: string | null;
    guest_count: number;
    group: string | null;
    language: string;
    custom_fields: Record<string, string>;
  } | null;
  errors: Record<string, string>;
  status: "valid" | "invalid" | "duplicate";
  duplicateOf: number | null;
};

type ValidationResult = {
  counts: { total: number; valid: number; invalid: number; duplicate: number };
  rows: ValidatedRow[];
  duplicatePolicy: string;
};

type ConfirmResult = { imported: number; updated: number; skipped: number; policy: string };

type DuplicatePolicy = "skip" | "update" | "import";

const BASE_FIELDS = GUEST_IMPORT_FIELDS.map((f) => f.field as string);
const COUNTRIES: Array<[string, string]> = [
  ["IN", "India (+91)"],
  ["AE", "UAE (+971)"],
  ["GB", "United Kingdom (+44)"],
  ["US", "United States (+1)"],
  ["SG", "Singapore (+65)"],
  ["AU", "Australia (+61)"],
];
const LANGUAGES: Array<[string, string]> = [
  ["en", "English"],
  ["gu", "ગુજરાતી (Gujarati)"],
  ["hi", "हिन्दी (Hindi)"],
];
const POLICY_LABELS: Record<DuplicatePolicy, string> = {
  skip: "Skip duplicates",
  update: "Update existing guest",
  import: "Import as new guest",
};

function rowsToCsv(rows: string[][]): string {
  return rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\r\n");
}

function triggerDownload(filename: string, content: string, mime: string) {
  const blob = new Blob(["\uFEFF" + content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export default function ImportPage() {
  const params = useParams<{ id: string }>();
  const eventId = Number(params?.id);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [history, setHistory] = useState<ImportRecord[]>([]);
  const [importId, setImportId] = useState<number | null>(null);
  const [filename, setFilename] = useState("");
  const [sheets, setSheets] = useState<SheetSummary[]>([]);
  const [sheetName, setSheetName] = useState("");
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [customs, setCustoms] = useState<Array<{ key: string; column: string }>>([]);
  const [duplicatePolicy, setDuplicatePolicy] = useState<DuplicatePolicy>("skip");
  const [defaultLanguage, setDefaultLanguage] = useState("en");
  const [defaultCountry, setDefaultCountry] = useState("IN");
  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [result, setResult] = useState<ConfirmResult | null>(null);

  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [mappingError, setMappingError] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    if (!Number.isFinite(eventId)) return;
    try {
      const data = await api<{ imports: ImportRecord[] }>(`/api/events/${eventId}/imports`);
      setHistory(data.imports);
    } catch {
      // History is secondary; the wizard still works if it fails to load.
    }
  }, [eventId]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const currentSheet = useMemo(() => sheets.find((s) => s.name === sheetName) ?? sheets[0] ?? null, [sheets, sheetName]);
  const headers = currentSheet?.headers ?? [];

  function applySheet(name: string) {
    const sheet = sheets.find((s) => s.name === name);
    if (!sheet) return;
    setSheetName(sheet.name);
    const guessed = guessMapping(sheet.headers);
    const next: Record<string, string> = {};
    for (const field of BASE_FIELDS) next[field] = guessed[field] ?? "";
    setMapping(next);
    setCustoms([]);
    setMappingError(null);
  }

  async function handleFile(file: File | undefined | null) {
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (!lower.endsWith(".xlsx") && !lower.endsWith(".csv")) {
      toast("Choose an .xlsx or .csv file.", "error");
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const data = await api<{ importId: number; filename: string; sheets: SheetSummary[]; guessedMapping: Record<string, string | null> }>(
        `/api/events/${eventId}/imports`,
        { formData: fd },
      );
      setImportId(data.importId);
      setFilename(data.filename);
      setSheets(data.sheets);
      setValidation(null);
      setResult(null);
      setFilename(data.filename);
      const primary = data.sheets[0];
      setSheetName(primary?.name ?? "");
      const next: Record<string, string> = {};
      for (const field of BASE_FIELDS) next[field] = data.guessedMapping[field] ?? "";
      setMapping(next);
      setCustoms([]);
      setMappingError(null);
      setDuplicatePolicy("skip");
      setStep(2);
      toast(`${data.filename} uploaded — ${data.sheets.length === 1 ? "1 sheet" : `${data.sheets.length} sheets`}, ${data.sheets.reduce((sum, s) => sum + s.totalRows, 0)} rows found.`, "success");
      void loadHistory();
    } catch (err) {
      toast(errorText(err), "error");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function onFileInput(event: ChangeEvent<HTMLInputElement>) {
    void handleFile(event.target.files?.[0]);
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (uploading) return;
    void handleFile(event.dataTransfer.files?.[0]);
  }

  function buildMappingPayload(): Record<string, string | null> {
    const payload: Record<string, string | null> = {};
    for (const field of BASE_FIELDS) payload[field] = mapping[field] || null;
    for (const custom of customs) {
      const key = custom.key.trim();
      if (!key || !custom.column) continue;
      payload[`custom:${key.slice(0, 60)}`] = custom.column;
    }
    return payload;
  }

  async function validate() {
    if (!importId || !currentSheet) return;
    if (!mapping.name) {
      setMappingError("Map the guest name column before validating.");
      toast("Map the guest name column before validating.", "error");
      return;
    }
    const seenKeys = new Set<string>();
    for (const custom of customs) {
      if (!custom.column) continue;
      const key = custom.key.trim().toLowerCase();
      if (!key) {
        toast("Give each custom field a name, or remove it.", "error");
        return;
      }
      if (seenKeys.has(key)) {
        toast(`Custom field “${custom.key.trim()}” is listed twice.`, "error");
        return;
      }
      seenKeys.add(key);
    }
    setBusy(true);
    setMappingError(null);
    try {
      const data = await api<ValidationResult>(`/api/imports/${importId}/validate`, {
        body: {
          sheet_name: currentSheet.name,
          mapping: buildMappingPayload(),
          duplicate_policy: duplicatePolicy,
          default_language: defaultLanguage,
          default_country: defaultCountry,
        },
      });
      setValidation(data);
      setResult(null);
      setStep(3);
      void loadHistory();
    } catch (err) {
      const message = err instanceof ApiError ? (err.fieldError("mapping") ?? err.message) : errorText(err);
      setMappingError(message);
      toast(message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function confirmImport() {
    if (!importId || !validation) return;
    setBusy(true);
    try {
      const data = await api<ConfirmResult>(`/api/imports/${importId}/confirm`, { body: { duplicate_policy: duplicatePolicy } });
      setResult(data);
      toast(`Import complete: ${data.imported} added, ${data.updated} updated, ${data.skipped} skipped.`, "success");
      void loadHistory();
    } catch (err) {
      toast(errorText(err), "error");
    } finally {
      setBusy(false);
    }
  }

  async function removeImport(record: ImportRecord) {
    if (!window.confirm(`Discard the uploaded file “${record.filename}”? Guests already imported from it are not affected.`)) return;
    try {
      await api(`/api/imports/${record.id}`, { method: "DELETE" });
      toast("Upload discarded.", "success");
      if (record.id === importId) resetWizard();
      void loadHistory();
    } catch (err) {
      toast(errorText(err), "error");
    }
  }

  function resetWizard() {
    setStep(1);
    setImportId(null);
    setFilename("");
    setSheets([]);
    setSheetName("");
    setMapping({});
    setCustoms([]);
    setValidation(null);
    setResult(null);
    setMappingError(null);
  }

  function downloadSample() {
    const csv = rowsToCsv([
      ["Guest Name", "WhatsApp Number", "Email", "Allowed Guests", "Group", "Language"],
      ["Rohan & Meera Shah", "9876543210", "rohan@example.com", "2", "Bride side", "en"],
      ["Kavitaben Patel", "+91 98250 11223", "", "1", "Family", "gu"],
      ["Dev Malhotra", "", "dev@example.com", "4", "Office", "hi"],
    ]);
    triggerDownload("maroprasang-guest-import-sample.csv", csv, "text/csv;charset=utf-8");
  }

  const selectedColumnCount = BASE_FIELDS.filter((f) => mapping[f]).length + customs.filter((c) => c.key.trim() && c.column).length;
  const usedColumns = new Set<string>([...BASE_FIELDS.map((f) => mapping[f]).filter(Boolean), ...customs.map((c) => c.column).filter(Boolean)]);

  return (
    <div className="page">
      <div className="crumbs">
        <Link href="/events">Events</Link>
        <span className="breadcrumb-sep">/</span>
        <Link href={`/events/${eventId}`}>Event</Link>
        <span className="breadcrumb-sep">/</span>
        <span>Import</span>
      </div>
      <div className="page-head">
        <div>
          <h1>Import guests from Excel or CSV</h1>
          <p className="sub">Upload a guest list, map your columns to guest fields, check every row, then import. Phone numbers are validated and formatted automatically.</p>
        </div>
        <div className="row">
          <button type="button" className="btn btn-outline" onClick={downloadSample}>
            ⤓ Sample CSV
          </button>
          <Link href={`/events/${eventId}/guests`} className="btn btn-outline">
            View guest list
          </Link>
        </div>
      </div>

      <EventTabs eventId={eventId} active="import" />

      {/* Wizard steps */}
      <div className="row" style={{ gap: "0.4rem", marginBottom: "1.3rem", flexWrap: "wrap" }}>
        {[
          [1, "Upload file"],
          [2, "Map columns"],
          [3, "Review & import"],
        ].map(([num, label], index) => {
          const active = step === num;
          const done = step > (num as number);
          return (
            <div key={num} className="row" style={{ gap: "0.4rem" }}>
              {index > 0 && <span className="muted" style={{ margin: "0 0.35rem" }}>→</span>}
              <div className="row tight">
                <span
                  className="step-num"
                  style={{
                    marginBottom: 0,
                    width: 28,
                    height: 28,
                    fontSize: "0.8rem",
                    background: active || done ? undefined : "var(--purple-100)",
                    color: active || done ? undefined : "var(--purple-800)",
                  }}
                >
                  {done ? "✓" : num}
                </span>
                <span className={`small ${active ? "strong" : "muted"}`} style={active ? { color: "var(--purple-800)" } : undefined}>
                  {label}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="stack-lg">
        {/* ------------------------------ Step 1 ------------------------------ */}
        {step === 1 && (
          <>
            <div className="card card-pad">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                style={{
                  border: `2px dashed ${dragging ? "var(--purple-600)" : "var(--line-strong)"}`,
                  borderRadius: "var(--radius-lg)",
                  background: dragging ? "var(--purple-50)" : "var(--bg)",
                  padding: "2.6rem 1.25rem",
                  textAlign: "center",
                  transition: "border-color 0.15s ease, background 0.15s ease",
                }}
              >
                <div style={{ fontSize: "2.2rem", marginBottom: "0.4rem" }}>⇪</div>
                <h2 style={{ marginBottom: "0.3rem" }}>{uploading ? "Reading your file…" : "Drop your guest list here"}</h2>
                <p className="muted" style={{ maxWidth: 480, margin: "0 auto 1.1rem" }}>
                  Upload an Excel workbook (<strong>.xlsx</strong>) or a <strong>.csv</strong> file — up to 10 MB and 5,000 rows. The first sheet with a header row is used, and you can pick another
                  sheet in the next step.
                </p>
                <input ref={fileInputRef} id="import-file" type="file" accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" className="hidden" onChange={onFileInput} />
                <button type="button" className="btn btn-primary btn-lg" disabled={uploading} onClick={() => fileInputRef.current?.click()}>
                  {uploading ? <span className="spinner light" /> : "Choose file"}
                </button>
              </div>

              <div className="grid-3 mt-3" style={{ gap: "0.9rem" }}>
                <div>
                  <div className="strong small mb-1">1 · Header row</div>
                  <p className="tiny muted mb-0">Put column names in the first row, like “Guest Name”, “Mobile Number”, “Guest Count”. We guess the mapping for you.</p>
                </div>
                <div>
                  <div className="strong small mb-1">2 · Phone numbers</div>
                  <p className="tiny muted mb-0">Numbers are validated and saved in international format (+91 by default). Invalid numbers are flagged per row, never silently dropped.</p>
                </div>
                <div>
                  <div className="strong small mb-1">3 · Consent is separate</div>
                  <p className="tiny muted mb-0">Importing a phone number never records WhatsApp opt-in. Imported guests start as “Not recorded” until you record their consent.</p>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-head">
                <h3>Recent uploads for this event</h3>
                <span className="muted small">{history.length} total</span>
              </div>
              {history.length === 0 ? (
                <div className="table-empty">No guest lists uploaded yet.</div>
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>File</th>
                        <th>Status</th>
                        <th>Rows</th>
                        <th>Valid / Duplicate / Invalid</th>
                        <th>Uploaded</th>
                        <th className="right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {history.map((record) => (
                        <tr key={record.id}>
                          <td>
                            <div className="strong">{record.filename}</div>
                            <div className="tiny muted">{record.sheet_name || "—"}</div>
                          </td>
                          <td>
                            {record.status === "imported" ? (
                              <Badge tone="green">Imported</Badge>
                            ) : record.status === "validated" ? (
                              <Badge tone="blue">Validated</Badge>
                            ) : (
                              <Badge tone="grey">Uploaded</Badge>
                            )}
                          </td>
                          <td>{record.total_rows}</td>
                          <td className="nowrap">
                            {record.valid_rows ?? "—"} / {record.duplicate_rows ?? "—"} / {record.invalid_rows ?? "—"}
                          </td>
                          <td className="nowrap small muted">{formatDateTimeShort(record.created_at)}</td>
                          <td className="actions">
                            {record.status === "uploaded" || record.status === "validated" ? (
                              <button type="button" className="btn btn-sm btn-ghost" style={{ color: "var(--red-600)" }} onClick={() => void removeImport(record)}>
                                Discard
                              </button>
                            ) : (
                              <span className="tiny muted">Kept for audit</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {/* ------------------------------ Step 2 ------------------------------ */}
        {step === 2 && currentSheet && (
          <>
            <div className="card">
              <div className="card-head">
                <div>
                  <h3>Map your columns</h3>
                  <div className="tiny muted">
                    {filename} · {currentSheet.totalRows} rows in “{currentSheet.name}”
                  </div>
                </div>
                {sheets.length > 1 && (
                  <div className="row tight">
                    <label htmlFor="import-sheet" className="small muted">
                      Sheet
                    </label>
                    <select id="import-sheet" className="select input-sm" style={{ maxWidth: 220 }} value={sheetName} onChange={(e) => applySheet(e.target.value)}>
                      {sheets.map((sheet) => (
                        <option key={sheet.name} value={sheet.name}>
                          {sheet.name} ({sheet.totalRows} rows)
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              <div className="card-body">
                <p className="muted small">
                  Tell us which column in your file holds each guest detail. Columns you leave as “Not mapped” are ignored. You can map up to 10 extra columns as custom fields (for example
                  “Table No.” or “Invited by”).
                </p>

                {mappingError && (
                  <div className="alert alert-error mb-2" role="alert">
                    <span>{mappingError}</span>
                  </div>
                )}

                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th style={{ width: "32%" }}>Guest field</th>
                        <th style={{ width: "34%" }}>Column in your file</th>
                        <th>Sample values from your file</th>
                      </tr>
                    </thead>
                    <tbody>
                      {GUEST_IMPORT_FIELDS.map((field) => {
                        const value = mapping[field.field] ?? "";
                        const samples = value ? (currentSheet as SheetSummary & { sampleRows?: Array<Record<string, string>> }).sampleRows?.map((r) => r[value]).filter((v) => v !== undefined && v !== "").slice(0, 3) ?? [] : [];
                        return (
                          <tr key={field.field}>
                            <td>
                              <div className="strong">
                                {field.label} {field.required && <span style={{ color: "var(--red-600)" }}>*</span>}
                              </div>
                              <div className="tiny muted">{field.description}</div>
                            </td>
                            <td>
                              <select
                                className="select input-sm"
                                aria-label={`Column for ${field.label}`}
                                value={value}
                                onChange={(e) => {
                                  setMapping((current) => ({ ...current, [field.field]: e.target.value }));
                                  setMappingError(null);
                                }}
                              >
                                <option value="">— Not mapped —</option>
                                {headers.map((header) => (
                                  <option key={header} value={header}>
                                    {header}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="small muted">{samples.length ? samples.join(" · ") : "—"}</td>
                          </tr>
                        );
                      })}
                      {customs.map((custom, index) => (
                        <tr key={index}>
                          <td>
                            <input
                              className="input input-sm"
                              placeholder="Custom field name (e.g. Table No.)"
                              aria-label={`Custom field ${index + 1} name`}
                              value={custom.key}
                              maxLength={60}
                              onChange={(e) =>
                                setCustoms((current) => current.map((c, i) => (i === index ? { ...c, key: e.target.value } : c)))
                              }
                            />
                            <div className="tiny muted">Saved with the guest and available as an extra column for your records.</div>
                          </td>
                          <td>
                            <select
                              className="select input-sm"
                              aria-label={`Column for custom field ${index + 1}`}
                              value={custom.column}
                              onChange={(e) =>
                                setCustoms((current) => current.map((c, i) => (i === index ? { ...c, column: e.target.value } : c)))
                              }
                            >
                              <option value="">— Not mapped —</option>
                              {headers.map((header) => (
                                <option key={header} value={header}>
                                  {header}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-sm btn-ghost"
                              style={{ color: "var(--red-600)" }}
                              onClick={() => setCustoms((current) => current.filter((_, i) => i !== index))}
                            >
                              Remove
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="row mt-2">
                  <button
                    type="button"
                    className="btn btn-sm btn-soft"
                    disabled={customs.length >= 10}
                    onClick={() => setCustoms((current) => [...current, { key: "", column: "" }])}
                  >
                    + Add custom field
                  </button>
                  <span className="tiny muted">
                    {selectedColumnCount} field{selectedColumnCount === 1 ? "" : "s"} mapped · {headers.length} columns in this sheet
                    {usedColumns.size < selectedColumnCount ? " · some columns are mapped twice" : ""}
                  </span>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-head">
                <h3>Import settings</h3>
              </div>
              <div className="card-body">
                <div className="grid-3" style={{ gap: "1rem" }}>
                  <div className="field mb-0">
                    <span className="field-label">If a row already exists</span>
                    <div className="stack-sm">
                      {(Object.keys(POLICY_LABELS) as DuplicatePolicy[]).map((policy) => (
                        <label key={policy} className="checkbox">
                          <input type="radio" name="duplicate-policy" checked={duplicatePolicy === policy} onChange={() => setDuplicatePolicy(policy)} />
                          {POLICY_LABELS[policy]}
                        </label>
                      ))}
                    </div>
                    <p className="hint">
                      Duplicates are matched by phone number, or by name + email + group when there is no phone. “Update” overwrites the existing guest’s details but keeps their RSVP and
                      consent status.
                    </p>
                  </div>
                  <div className="field mb-0">
                    <label htmlFor="import-language">Default language (when the column is blank)</label>
                    <select id="import-language" className="select" value={defaultLanguage} onChange={(e) => setDefaultLanguage(e.target.value)}>
                      {LANGUAGES.map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                    <p className="hint">Used for guests whose row has no language, and for formatting dates on their card.</p>
                  </div>
                  <div className="field mb-0">
                    <label htmlFor="import-country">Default country for phone numbers</label>
                    <select id="import-country" className="select" value={defaultCountry} onChange={(e) => setDefaultCountry(e.target.value)}>
                      {COUNTRIES.map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                    <p className="hint">Numbers without a country code are read as local numbers for this country. Numbers starting with + keep their own code.</p>
                  </div>
                </div>
              </div>
              <div className="modal-foot" style={{ borderTop: "1px solid var(--line)" }}>
                <button type="button" className="btn btn-ghost" disabled={busy} onClick={resetWizard}>
                  ← Upload a different file
                </button>
                <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void validate()}>
                  {busy ? <span className="spinner light" /> : null}
                  Validate &amp; preview rows
                </button>
              </div>
            </div>
          </>
        )}

        {/* ------------------------------ Step 3 ------------------------------ */}
        {step === 3 && validation && importId && (
          <>
            {result ? (
              <div className="card card-pad">
                <div className="row between top">
                  <div>
                    <span className="eyebrow">Import complete</span>
                    <h2>Guests are in your list</h2>
                    <p className="muted mb-0">
                      {result.imported} guest{result.imported === 1 ? "" : "s"} added, {result.updated} updated, {result.skipped} skipped as duplicates. Policy applied:{" "}
                      {POLICY_LABELS[(result.policy as DuplicatePolicy) ?? "skip"] ?? result.policy}.
                    </p>
                  </div>
                  <span style={{ fontSize: "2.2rem" }}>🎉</span>
                </div>
                <div className="stat-grid mt-3">
                  <div className="stat">
                    <div className="stat-label">Added</div>
                    <div className="stat-value">{result.imported}</div>
                  </div>
                  <div className="stat">
                    <div className="stat-label">Updated</div>
                    <div className="stat-value">{result.updated}</div>
                  </div>
                  <div className="stat">
                    <div className="stat-label">Skipped duplicates</div>
                    <div className="stat-value">{result.skipped}</div>
                  </div>
                  <div className="stat">
                    <div className="stat-label">Invalid rows</div>
                    <div className="stat-value">{validation.counts.invalid}</div>
                  </div>
                </div>
                <div className="alert alert-warn mt-3">
                  <span>⚠️</span>
                  <div>
                    <strong>WhatsApp opt-in was not changed.</strong> Imported and updated guests have no recorded opt-in. Open the guest list, select the guests who agreed to receive WhatsApp
                    messages, and use “Record opt-in”.
                  </div>
                </div>
                <div className="row mt-3">
                  <Link href={`/events/${eventId}/guests`} className="btn btn-primary">
                    View guest list
                  </Link>
                  <Link href={`/events/${eventId}/invitations`} className="btn btn-outline">
                    Generate invitations
                  </Link>
                  <button type="button" className="btn btn-ghost" onClick={resetWizard}>
                    Import another list
                  </button>
                </div>
              </div>
            ) : (
              <div className="card">
                <div className="card-head">
                  <div>
                    <h3>Review before importing</h3>
                    <div className="tiny muted">
                      {filename} · sheet “{currentSheet?.name}”
                    </div>
                  </div>
                  <div className="row tight">
                    <button type="button" className="btn btn-sm btn-ghost" disabled={busy} onClick={() => setStep(2)}>
                      ← Edit mapping
                    </button>
                  </div>
                </div>
                <div className="card-body">
                  <div className="stat-grid">
                    <div className="stat">
                      <div className="stat-label">Rows checked</div>
                      <div className="stat-value">{validation.counts.total}</div>
                    </div>
                    <div className="stat">
                      <div className="stat-label">Ready to import</div>
                      <div className="stat-value" style={{ color: "var(--green-600)" }}>
                        {validation.counts.valid}
                      </div>
                    </div>
                    <div className="stat">
                      <div className="stat-label">Possible duplicates</div>
                      <div className="stat-value" style={{ color: "var(--amber-700)" }}>
                        {validation.counts.duplicate}
                      </div>
                    </div>
                    <div className="stat">
                      <div className="stat-label">Need fixing</div>
                      <div className="stat-value" style={{ color: "var(--red-600)" }}>
                        {validation.counts.invalid}
                      </div>
                    </div>
                  </div>

                  <div className="alert alert-info mt-3">
                    <span>ℹ️</span>
                    <div>
                      Rows that “need fixing” are not imported — fix them in your file and upload again, or import the valid rows now and add the rest by hand. Duplicate rows follow the
                      policy you choose below. WhatsApp opt-in is never inferred from an imported phone number.
                    </div>
                  </div>

                  {validation.counts.duplicate > 0 && (
                    <div className="field mt-3" style={{ maxWidth: 520 }}>
                      <label htmlFor="policy-review">For the {validation.counts.duplicate} duplicate row{validation.counts.duplicate === 1 ? "" : "s"}</label>
                      <select id="policy-review" className="select" value={duplicatePolicy} onChange={(e) => setDuplicatePolicy(e.target.value as DuplicatePolicy)}>
                        {(Object.keys(POLICY_LABELS) as DuplicatePolicy[]).map((policy) => (
                          <option key={policy} value={policy}>
                            {POLICY_LABELS[policy]}
                          </option>
                        ))}
                      </select>
                      <p className="hint">Changing this updates how duplicate rows are handled when you import. Re-validate if you want the row statuses to match.</p>
                    </div>
                  )}

                  <div className="row mt-3">
                    {(validation.counts.invalid > 0 || validation.counts.duplicate > 0) && (
                      <a className="btn btn-outline btn-sm" href={`/api/imports/${importId}/errors`} download>
                        ⤓ Download issues CSV
                      </a>
                    )}
                    {validation.counts.total > validation.rows.length && (
                      <span className="tiny muted">
                        Showing the first {validation.rows.length} of {validation.counts.total} rows in this preview.
                      </span>
                    )}
                  </div>
                </div>

                <div className="table-wrap" style={{ borderTop: "1px solid var(--line)" }}>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Row</th>
                        <th>Status</th>
                        <th>Guest</th>
                        <th>Phone</th>
                        <th>Details</th>
                        <th>Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {validation.rows.map((row) => {
                        const n = row.normalized;
                        const errorTexts = Object.values(row.errors);
                        return (
                          <tr key={row.id} style={row.status === "invalid" ? { background: "#fff7f7" } : undefined}>
                            <td className="nowrap">{row.rowNumber}</td>
                            <td>
                              {row.status === "valid" ? (
                                <Badge tone="green">Ready</Badge>
                              ) : row.status === "duplicate" ? (
                                <Badge tone="amber">Duplicate</Badge>
                              ) : (
                                <Badge tone="red">Needs fixing</Badge>
                              )}
                            </td>
                            <td>
                              <div className="strong">{n?.name ?? row.data[mapping.name] ?? <span className="muted">—</span>}</div>
                              {n?.group && <div className="tiny muted">Group: {n.group}</div>}
                            </td>
                            <td className="nowrap">
                              {n ? (n.phone_e164 ?? <span className="muted">—</span>) : row.errors.phone ? <span style={{ color: "var(--red-600)" }}>{row.data[mapping.phone] || "—"}</span> : "—"}
                            </td>
                            <td className="small">
                              {n ? (
                                <>
                                  <div>
                                    {n.guest_count} head{n.guest_count === 1 ? "" : "s"} · {n.language.toUpperCase()}
                                  </div>
                                  <div className="tiny muted">{[n.email, ...Object.entries(n.custom_fields).map(([k, v]) => `${k}: ${v}`)].filter(Boolean).join(" · ") || "No email or custom fields"}</div>
                                </>
                              ) : (
                                <span className="muted">Not imported</span>
                              )}
                            </td>
                            <td className="small" style={{ maxWidth: 300 }}>
                              {row.status === "duplicate" && (
                                <div style={{ color: "var(--amber-700)" }}>
                                  {row.duplicateOf != null ? `Matches existing guest #${row.duplicateOf} or an earlier row` : "Duplicate of an earlier row"} — {POLICY_LABELS[duplicatePolicy].toLowerCase()}
                                </div>
                              )}
                              {errorTexts.length > 0 && (
                                <ul style={{ margin: 0, paddingLeft: "1.1rem", color: "var(--red-600)" }}>
                                  {errorTexts.map((message, i) => (
                                    <li key={i}>{message}</li>
                                  ))}
                                </ul>
                              )}
                              {row.status === "valid" && <span className="muted">Will be added to the guest list</span>}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="modal-foot" style={{ borderTop: "1px solid var(--line)" }}>
                  <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => setStep(2)}>
                    ← Back to mapping
                  </button>
                  <button type="button" className="btn btn-primary" disabled={busy || validation.counts.valid + validation.counts.duplicate === 0} onClick={() => void confirmImport()}>
                    {busy ? <span className="spinner light" /> : null}
                    Import {validation.counts.valid + validation.counts.duplicate} guest{validation.counts.valid + validation.counts.duplicate === 1 ? "" : "s"}
                    {validation.counts.duplicate > 0 && duplicatePolicy === "skip" ? ` (${validation.counts.valid} new, duplicates skipped)` : ""}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
