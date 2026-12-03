/** "¿Cómo me conociste?" options, shared by the admin and the public intake form. */
export const referralSources = [
  { value: "recomendacion", label: "Recomendación" },
  { value: "instagram", label: "Instagram" },
  { value: "facebook", label: "Facebook" },
  { value: "google", label: "Google" },
  { value: "sitio_web", label: "Sitio web" },
  { value: "hotmart", label: "Hotmart" },
  { value: "anuncio", label: "Anuncio" },
  { value: "otro", label: "Otro" },
] as const;

export type ReferralSource = (typeof referralSources)[number]["value"];
