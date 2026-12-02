import { NextRequest, NextResponse } from "next/server";

/** Generate a sleek SVG laptop/tech thumbnail for seeded catalog items. */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const sku = (searchParams.get("sku") || "LPT-001").slice(0, 14);
  const label = (searchParams.get("label") || "Laptop").slice(0, 20);
  const rawBg = searchParams.get("bg") || "0f172a";
  const bg = /^[0-9a-fA-F]{3,6}$/.test(rawBg) ? `#${rawBg}` : "#0f172a";
  const isAccessory = sku.startsWith("ACC");

  const iconSvg = isAccessory
    ? `<rect x="78" y="64" width="84" height="62" rx="10" fill="#ffffff" fill-opacity="0.14" stroke="#38bdf8" stroke-opacity="0.7" stroke-width="2.5" />
       <line x1="94" y1="84" x2="146" y2="84" stroke="#ffffff" stroke-opacity="0.6" stroke-width="2.5" stroke-linecap="round" />
       <line x1="94" y1="98" x2="132" y2="98" stroke="#ffffff" stroke-opacity="0.45" stroke-width="2.5" stroke-linecap="round" />
       <circle cx="144" cy="108" r="6" fill="#38bdf8" />`
    : `<rect x="64" y="60" width="112" height="72" rx="8" fill="#020617" fill-opacity="0.65" stroke="#38bdf8" stroke-opacity="0.7" stroke-width="2.5" />
       <rect x="72" y="68" width="96" height="56" rx="4" fill="#38bdf8" fill-opacity="0.16" />
       <path d="M84 114 L108 86 L128 102 L154 78" fill="none" stroke="#7dd3fc" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
       <path d="M48 138 L192 138 L182 148 L58 148 Z" fill="#e2e8f0" fill-opacity="0.85" />`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="280" height="220" viewBox="0 0 240 220">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${bg}" />
      <stop offset="100%" stop-color="#020617" />
    </linearGradient>
  </defs>
  <rect width="240" height="220" rx="20" fill="url(#g)" />
  <circle cx="195" cy="36" r="44" fill="#ffffff" fill-opacity="0.05" />
  <circle cx="42" cy="186" r="52" fill="#38bdf8" fill-opacity="0.08" />
  ${iconSvg}
  <text x="120" y="178" text-anchor="middle" fill="#f8fafc" font-family="system-ui, -apple-system, sans-serif" font-size="13.5" font-weight="700">${label}</text>
  <text x="120" y="198" text-anchor="middle" fill="#94a3b8" font-family="monospace" font-size="10.5">${sku}</text>
</svg>`;

  return new NextResponse(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
