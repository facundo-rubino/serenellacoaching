import type { ReferralSource } from "@/shared/lib/referral-sources";

// Países más frecuentes primero; el resto se puede escribir con el código de 2 letras al importar.
export const countryOptions = [
  "UY",
  "AR",
  "MX",
  "ES",
  "US",
  "CO",
  "CL",
  "PE",
  "EC",
  "BR",
  "PY",
  "BO",
  "VE",
  "CR",
  "DO",
  "PR",
  "PA",
  "GT",
  "CA",
  "IT",
  "DE",
  "FR",
  "GB",
  "CH",
  "BE",
  "PT",
  "SE",
  "FI",
  "SI",
  "LU",
  "AU",
] as const;

export type ClientRow = {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  city: string | null;
  area: string | null;
  country: string | null;
  birth_date: string | null;
  referral_source: ReferralSource | null;
  referred_by: string | null;
  first_visit_date: string | null;
  consent_at: string | null;
  notes: string | null;
  archived_at: string | null;
  intake_token: string;
  intake_completed_at: string | null;
  whatsapp_opt_out: boolean;
  phone_wa: string | null;
  region: string | null;
  acquisition_campaign: string | null;
  marketing_consent_at: string | null;
  marketing_opt_out_at: string | null;
  tags: string[];
  created_at: string;
  updated_at: string;
};

export type ClientSessionRow = {
  id: string;
  client_id: string;
  therapy_id: string | null;
  therapy_label: string | null;
  session_date: string;
  modality: "presencial" | "online";
  amount: number | null;
  paid: boolean;
  notes: string | null;
  survey_token: string;
  survey_score: number | null;
  survey_comment: string | null;
  survey_answered_at: string | null;
};

export type WhatsappMessageRow = {
  id: string;
  direction: "in" | "out";
  template: string | null;
  body: string | null;
  status: "received" | "sent" | "delivered" | "read" | "failed";
  error: string | null;
  created_at: string;
};

export type ClientSummaryRow = {
  client_id: string;
  first_visit: string | null;
  last_visit: string | null;
  sessions_count: number;
  days_since_last: number | null;
  purchases_count: number;
  total_usd: number;
  last_purchase: string | null;
  pending_sessions: number;
};

export type ClientPurchaseRow = {
  id: string;
  client_id: string;
  source: "hotmart" | "directo";
  external_id: string | null;
  product_label: string;
  purchased_at: string;
  amount_usd: number | null;
  paid_currency: string | null;
  paid_amount: number | null;
  payment_method: string | null;
  installments: number | null;
  coupon: string | null;
  campaign: string | null;
  session_id: string | null;
  created_at: string;
};

export type ClientFilters = {
  q?: string;
  city?: string;
  country?: string;
  source?: string;
  tag?: string;
  archived?: boolean;
};
