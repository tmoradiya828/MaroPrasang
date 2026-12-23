import { normalizeEmail, normalizeLanguage, normalizePhone } from "./phone";

export type ImportField =
  | "name"
  | "phone"
  | "email"
  | "guest_count"
  | "group"
  | "language"
  | `custom:${string}`;

export type ImportMapping = Partial<Record<string, string | null>>;

export type NormalizedImportRow = {
  name: string;
  phone_e164: string | null;
  phone_raw: string | null;
  email: string | null;
  guest_count: number;
  group: string | null;
  language: string;
  custom_fields: Record<string, string>;
  dedupe_key: string;
};

export type RowValidation = {
  normalized: NormalizedImportRow | null;
  errors: Record<string, string>;
  rowNumber: number;
};

export const GUEST_IMPORT_FIELDS: Array<{ field: ImportField; label: string; required: boolean; description: string }> = [
  { field: "name", label: "Guest name", required: true, description: "Full name as it should appear on the invitation" },
  { field: "phone", label: "WhatsApp / mobile number", required: false, description: "Used for manual WhatsApp sharing and lookups" },
  { field: "email", label: "Email", required: false, description: "Optional contact email" },
  { field: "guest_count", label: "Allowed guests (head count)", required: false, description: "Defaults to 1; maximum 20" },
  { field: "group", label: "Group / side", required: false, description: "e.g. Bride side, Office, Family" },
  { field: "language", label: "Language", required: false, description: "en, gu or hi" },
];

const HEADER_HINTS: Record<string, string[]> = {
  name: ["name", "guest", "guest name", "full name", "fullname", "invitee", "guest_name", "naam"],
  phone: ["phone", "mobile", "whatsapp", "number", "phone number", "mobile number", "whatsapp number", "contact", "phone_e164", "cell"],
  email: ["email", "e-mail", "mail", "email address"],
  guest_count: ["guest count", "guests", "count", "head count", "heads", "pax", "allowed guests", "guest_count", "size"],
  group: ["group", "side", "family", "category", "relation", "group name"],
  language: ["language", "lang", "locale"],
};

export function guessMapping(headers: string[]): Record<string, string | null> {
  const result: Record<string, string | null> = {};
  const used = new Set<string>();
  for (const [field, hints] of Object.entries(HEADER_HINTS)) {
    const found = headers.find((header) => {
      if (used.has(header)) return false;
      const lower = header.trim().toLowerCase();
      return hints.includes(lower);
    });
    result[field] = found ?? null;
    if (found) used.add(found);
  }
  return result;
}

export function validateImportRow(
  values: Record<string, string>,
  mapping: ImportMapping,
  options: { rowNumber: number; defaultLanguage?: string; defaultCountry?: string },
): RowValidation {
  const errors: Record<string, string> = {};
  const read = (field: string): string => {
    const column = mapping[field];
    if (!column) return "";
    return String(values[column] ?? "").trim();
  };

  const rawName = read("name").replace(/\s+/g, " ");
  if (!rawName) errors.name = "Guest name is required.";
  else if (rawName.length > 190) errors.name = "Guest name must be 190 characters or fewer.";

  const rawPhone = read("phone");
  let phoneE164: string | null = null;
  if (rawPhone) {
    const normalized = normalizePhone(rawPhone, options.defaultCountry || "IN");
    if (normalized.valid && normalized.e164) phoneE164 = normalized.e164;
    else errors.phone = normalized.reason ?? "Enter a valid phone number.";
  }

  const rawEmail = read("email");
  let email: string | null = null;
  if (rawEmail) {
    email = normalizeEmail(rawEmail);
    if (!email) errors.email = "Enter a valid email address.";
  }

  const rawCount = read("guest_count");
  let guestCount = 1;
  if (rawCount) {
    const parsed = Number(rawCount.replace(/[^\d.]/g, ""));
    if (!Number.isFinite(parsed) || parsed < 1) errors.guest_count = "Allowed guests must be a number of 1 or more.";
    else if (parsed > 20) errors.guest_count = "Allowed guests cannot exceed 20.";
    else guestCount = Math.round(parsed);
  }

  const rawLanguage = read("language");
  const fallbackLanguage = normalizeLanguage(options.defaultLanguage, "en");
  const language = rawLanguage ? normalizeLanguage(rawLanguage, fallbackLanguage) : fallbackLanguage;

  const group = read("group").slice(0, 80) || null;
  const customFields: Record<string, string> = {};
  for (const [field, column] of Object.entries(mapping)) {
    if (!field.startsWith("custom:") || !column) continue;
    const key = field.slice("custom:".length).trim().slice(0, 60);
    if (!key) continue;
    const value = String(values[column] ?? "").trim().slice(0, 300);
    if (value) customFields[key] = value;
  }

  const normalized: NormalizedImportRow | null = Object.keys(errors).length
    ? null
    : {
        name: rawName.slice(0, 190),
        phone_e164: phoneE164,
        phone_raw: rawPhone || null,
        email,
        guest_count: guestCount,
        group,
        language,
        custom_fields: customFields,
        dedupe_key: phoneE164 ? `phone:${phoneE164}` : `name:${rawName.toLowerCase()}|${(email ?? "").toLowerCase()}|${(group ?? "").toLowerCase()}`,
      };

  return { normalized, errors, rowNumber: options.rowNumber };
}

export function normalizeKeyPart(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}
