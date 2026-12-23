export type PhoneResult = { e164: string | null; valid: boolean; reason?: string };

export function normalizePhone(input: unknown, defaultCountry = "IN"): PhoneResult {
  const raw = String(input ?? "").trim();
  if (!raw) return { e164: null, valid: false, reason: "Phone number is empty." };
  let digits = raw.replace(/[^\d+]/g, "");
  const hadPlus = digits.startsWith("+");
  digits = digits.replace(/\+/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);

  if (!hadPlus && defaultCountry === "IN") {
    if (digits.length === 10) digits = `91${digits}`;
    else if (digits.length === 11 && digits.startsWith("0")) digits = `91${digits.slice(1)}`;
    else if (digits.length === 12 && digits.startsWith("91")) digits = digits;
    else if (digits.length === 11 && digits.startsWith("091")) digits = digits.slice(1);
  } else if (!hadPlus && defaultCountry !== "IN" && digits.length === 10) {
    // Callers can supply a country dialling code via defaultCountry such as "US:1".
    const [iso, code] = defaultCountry.split(":");
    if (iso && code) digits = `${code}${digits}`;
  }

  if (digits.length < 8 || digits.length > 15) {
    return { e164: null, valid: false, reason: "Phone number must contain 8 to 15 digits including country code." };
  }
  if (digits.startsWith("0")) {
    return { e164: null, valid: false, reason: "Phone number has an invalid leading zero. Include the country code." };
  }
  return { e164: `+${digits}`, valid: true };
}

export function normalizeEmail(input: unknown): string | null {
  const email = String(input ?? "").trim().toLowerCase();
  if (!email) return null;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? email : null;
}

export function normalizeLanguage(input: unknown, fallback = "en"): string {
  const value = String(input ?? "").trim().toLowerCase();
  if (value.startsWith("gu") || value === "gujarati") return "gu";
  if (value.startsWith("hi") || value === "hindi") return "hi";
  if (value.startsWith("en") || value === "english") return "en";
  return fallback;
}

export function phoneForDisplay(e164: string | null | undefined): string {
  if (!e164) return "—";
  if (e164.startsWith("+91") && e164.length === 13) return `+91 ${e164.slice(3, 8)} ${e164.slice(8)}`;
  return e164;
}
