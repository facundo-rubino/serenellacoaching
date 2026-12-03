import { fileURLToPath } from "node:url";

// .mjs (not .ts): Hostinger's old glibc forces Next's WASM SWC, which can't load a TS config.
/** @type {import("next").NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Lets every SCSS module write `@use "tokens" as *;` regardless of its folder depth.
  sassOptions: {
    loadPaths: [fileURLToPath(new URL("./src/styles", import.meta.url))],
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
    ],
  },
  async headers() {
    const shared = [
      { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "DENY" },
      {
        key: "Permissions-Policy",
        value:
          "camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), browsing-topics=()",
      },
      { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
    ];

    return [
      // Pages get their CSP (with a per-request nonce) from src/proxy.ts.
      { source: "/(.*)", headers: shared },
      // API routes only return JSON: nothing may run or be framed.
      {
        source: "/api/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: "default-src 'none'; frame-ancestors 'none'" },
        ],
      },
    ];
  },
};

export default nextConfig;
