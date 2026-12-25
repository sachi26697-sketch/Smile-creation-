#!/bin/sh
# Runs on Vercel. Downloads the bundle made by bundle.sh from Supabase storage, checks it, unpacks it.
# New version: run bundle.sh, upload as smile-vN.tar.gz, update SUM and the URL here, redeploy.
set -e
SUM=x
curl -fsSL -o site.tar.gz https://jyadicppfrxmilozpsoo.supabase.co/storage/v1/object/public/site/smile-v1.tar.gz
echo "$SUM  site.tar.gz" | sha256sum -c -
mkdir -p .vercel/output/static public
tar -xzf site.tar.gz -C .vercel/output/static
cat > .vercel/output/config.json <<'EOF'
{
 "version": 3,
 "routes": [
  {
   "src": "/(.*)",
   "continue": true,
   "headers": {
    "Content-Security-Policy": "default-src 'none'; script-src 'self'; worker-src 'self'; connect-src https://jyadicppfrxmilozpsoo.supabase.co; img-src 'self' data: blob: https://jyadicppfrxmilozpsoo.supabase.co; media-src 'self' blob: https://jyadicppfrxmilozpsoo.supabase.co; font-src 'self'; style-src 'self' 'unsafe-inline'; frame-src 'self'; frame-ancestors 'self'; base-uri 'none'; form-action 'self'; upgrade-insecure-requests",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "SAMEORIGIN",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Cross-Origin-Opener-Policy": "same-origin",
    "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), display-capture=()"
   }
  },
  {
   "src": "/(admin|app|page)(\\.html)?",
   "continue": true,
   "headers": { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer" }
  },
  {
   "src": "/(fonts|img)/(.*)",
   "continue": true,
   "headers": { "Cache-Control": "public, max-age=604800" }
  },
  { "handle": "filesystem" },
  { "src": "/demo/[a-z]+/?", "dest": "/page" },
  { "src": "/[a-z0-9-]{3,40}/?", "dest": "/page", "headers": { "X-Robots-Tag": "noindex, nofollow" } }
 ],
 "overrides": {
  "admin.html": { "path": "admin" },
  "app.html": { "path": "app" },
  "terms.html": { "path": "terms" },
  "page.html": { "path": "page" }
 }
}
EOF
