// Content-Security-Policy for HTML pages, built per request with a fresh nonce (src/proxy.ts).
//
// Scripts: only Next's own scripts and the ones we render carry the nonce; 'strict-dynamic'
// lets those load what they need (Google Analytics, EmbedSocial) without allowing inline
// or injected scripts. Styles keep 'unsafe-inline': React `style` attributes can't carry
// a nonce, and a nonce in style-src would disable 'unsafe-inline'.

const sources = {
  img: [
    "https://*.supabase.co",
    "https://www.google-analytics.com",
    "https://embedsocial.com",
    "https://*.embedsocial.com",
  ],
  connect: [
    "https://*.supabase.co",
    "https://www.google-analytics.com",
    "https://*.google-analytics.com",
    "https://embedsocial.com",
    "https://*.embedsocial.com",
  ],
  frame: [
    "https://maps.google.com",
    "https://www.google.com",
    "https://embedsocial.com",
    "https://*.embedsocial.com",
  ],
};

export function buildCsp(nonce: string, { dev = false } = {}) {
  return [
    "default-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    // React needs eval in development only, for its error overlays.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${sources.img.join(" ")}`,
    "font-src 'self' data:",
    `frame-src ${sources.frame.join(" ")}`,
    `connect-src 'self' ${sources.connect.join(" ")}${dev ? " ws:" : ""}`,
    ...(dev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

/** 128 random bits, base64. */
export function createNonce() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes));
}
