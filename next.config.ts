import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

/* Every page is prerendered, so there is no per-request nonce: inline scripts
   (the theme script and Next's own payload) have to stay allowed. Everything
   else is limited to this origin. blob: and data: cover the playgrounds'
   previews, recordings and exports. */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  // The stacked cards demo loads its photos from Unsplash.
  "img-src 'self' blob: data: https://images.unsplash.com",
  "media-src 'self' blob: data:",
  "font-src 'self' data:",
  `connect-src 'self' blob: data:${isDev ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "Strict-Transport-Security", value: "max-age=63072000" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // The ASCII animator can use the camera; nothing else needs a device.
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), browsing-topics=()" },
        ],
      },
      {
        // The component registry is public data, readable from any tool.
        source: "/r/:name*",
        headers: [{ key: "Access-Control-Allow-Origin", value: "*" }],
      },
    ];
  },
};

export default nextConfig;
