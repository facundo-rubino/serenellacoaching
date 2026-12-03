import type { ClientRow, ClientSummaryRow } from "./types";

// Emails de quienes aceptaron recibir novedades (y no se dieron de baja).
export function marketingEmails(
  clients: Pick<ClientRow, "email" | "marketing_consent_at" | "marketing_opt_out_at">[],
) {
  return [
    ...new Set(
      clients
        .filter((c) => c.email && c.marketing_consent_at && !c.marketing_opt_out_at)
        .map((c) => c.email!.toLowerCase()),
    ),
  ];
}

const regionNames = new Intl.DisplayNames(["es"], { type: "region" });

export function countryName(code: string | null) {
  if (!code) return "";
  try {
    return regionNames.of(code) ?? code;
  } catch {
    return code;
  }
}

// Días desde la última sesión o compra (lo más reciente).
export function daysSinceActivity(
  summary: Pick<ClientSummaryRow, "days_since_last" | "last_purchase"> | undefined,
  now = Date.now(),
) {
  if (!summary) return null;
  const purchaseDays = summary.last_purchase
    ? Math.floor((now - Date.parse(summary.last_purchase)) / 86400000)
    : null;
  const days = [summary.days_since_last, purchaseDays].filter((d): d is number => d !== null);
  return days.length ? Math.min(...days) : null;
}
