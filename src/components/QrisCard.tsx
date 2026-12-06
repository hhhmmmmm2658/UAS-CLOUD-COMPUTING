"use client";

import { QrCode } from "lucide-react";
import { formatIdr } from "@/lib/format";

interface QrisCardProps {
  channelLabel: string;
  amount: number;
}

function isFinderCell(r: number, c: number): boolean {
  const inBox = (top: number, left: number) => {
    if (r < top || r >= top + 7 || c < left || c >= left + 7) return false;
    const dr = r - top;
    const dc = c - left;
    if (dr === 0 || dr === 6 || dc === 0 || dc === 6) return true;
    if (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4) return true;
    return false;
  };
  return inBox(0, 0) || inBox(0, 14) || inBox(14, 0);
}

function isFinderZone(r: number, c: number): boolean {
  return (
    (r < 8 && c < 8) ||
    (r < 8 && c >= 13) ||
    (r >= 13 && c < 8)
  );
}

function hashBit(seed: string, r: number, c: number): boolean {
  let h = 2166136261 ^ (r * 31 + c * 17);
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (Math.abs(h) % 10) < 5;
}

export function QrisCard({ channelLabel, amount }: QrisCardProps) {
  const seed = `${channelLabel}:${amount}`;
  const cells: Array<{ r: number; c: number }> = [];

  for (let r = 0; r < 21; r++) {
    for (let c = 0; c < 21; c++) {
      const dark = isFinderZone(r, c)
        ? isFinderCell(r, c)
        : r === 6 || c === 6
          ? (r + c) % 2 === 0
          : hashBit(seed, r, c);
      if (dark) cells.push({ r, c });
    }
  }

  return (
    <div className="rounded-xl bg-white border border-slate-200 p-3.5 text-slate-900 space-y-2.5 shadow-xs">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
        <div className="flex items-center gap-1.5">
          <QrCode className="w-4 h-4 text-blue-600" />
          <span className="text-xs font-extrabold tracking-wide text-slate-900">
            QRIS
          </span>
        </div>
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
          {channelLabel}
        </span>
      </div>

      <div className="flex flex-col items-center gap-2 py-1">
        <div className="p-2 rounded-lg border border-slate-200 bg-white">
          <svg
            viewBox="0 0 21 21"
            className="w-32 h-32"
            shapeRendering="crispEdges"
            aria-label={`Kode QRIS ${channelLabel}`}
          >
            <rect width="21" height="21" fill="#ffffff" />
            {cells.map((cell) => (
              <rect
                key={`${cell.r}-${cell.c}`}
                x={cell.c}
                y={cell.r}
                width="1"
                height="1"
                fill="#0f172a"
              />
            ))}
          </svg>
        </div>
        <div className="text-center">
          <p className="text-[11px] font-bold text-slate-900">
            PT AuraTech Commerce Indonesia
          </p>
          <p className="text-[10px] font-mono text-slate-500">
            NMID: ID1020260088123
          </p>
          <p className="text-xs font-extrabold text-emerald-700 mt-1 tabular-nums">
            Tagihan: {formatIdr(amount)}
          </p>
        </div>
      </div>
    </div>
  );
}
