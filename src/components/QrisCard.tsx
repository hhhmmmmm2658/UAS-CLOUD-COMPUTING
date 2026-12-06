"use client";

import { useMemo } from "react";
import QRCode from "qrcode";
import { QrCode, ScanLine } from "lucide-react";
import { formatIdr } from "@/lib/format";

interface QrisCardProps {
  channelLabel: string;
  amount: number;
  onSimulateScan?: () => void;
}

export function QrisCard({
  channelLabel,
  amount,
  onSimulateScan,
}: QrisCardProps) {
  const { size, rects } = useMemo(() => {
    const payload = [
      "AURATECH OFFICIAL STORE",
      "Merchant: PT AuraTech Commerce Indonesia",
      `Kanal: ${channelLabel}`,
      `Tagihan: ${formatIdr(amount)}`,
      "NMID: ID1020260088123",
    ].join("\n");

    const qr = QRCode.create(payload, { errorCorrectionLevel: "M" });
    const count = qr.modules.size;
    const list: Array<{ r: number; c: number }> = [];
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.modules.get(r, c)) {
          list.push({ r, c });
        }
      }
    }
    return { size: count, rects: list };
  }, [channelLabel, amount]);

  return (
    <div className="rounded-xl bg-white border border-slate-200 p-3.5 text-slate-900 space-y-2.5 shadow-xs">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2 gap-2">
        <div className="flex items-center gap-1.5">
          <QrCode className="w-4 h-4 text-blue-600" />
          <span className="text-xs font-extrabold tracking-wide text-slate-900">
            QRIS
          </span>
        </div>
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 truncate">
          {channelLabel}
        </span>
      </div>

      <div className="flex flex-col items-center gap-2 py-1">
        <div className="p-2.5 rounded-lg border border-slate-200 bg-white">
          <svg
            viewBox={`-2 -2 ${size + 4} ${size + 4}`}
            className="w-40 h-40"
            shapeRendering="crispEdges"
            aria-label={`Kode QR ${channelLabel}`}
          >
            <rect
              x={-2}
              y={-2}
              width={size + 4}
              height={size + 4}
              fill="#ffffff"
            />
            {rects.map((cell) => (
              <rect
                key={`${cell.r}-${cell.c}`}
                x={cell.c}
                y={cell.r}
                width="1"
                height="1"
                fill="#000000"
              />
            ))}
          </svg>
        </div>

        <div className="text-center space-y-0.5">
          <p className="text-[11px] font-bold text-slate-900">
            PT AuraTech Commerce Indonesia
          </p>
          <p className="text-[10px] font-mono text-slate-500">
            NMID: ID1020260088123
          </p>
          <p className="text-xs font-extrabold text-emerald-700 pt-0.5 tabular-nums">
            Tagihan: {formatIdr(amount)}
          </p>
        </div>

        {onSimulateScan && (
          <button
            type="button"
            onClick={onSimulateScan}
            className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
          >
            <ScanLine className="w-3.5 h-3.5" />
            <span>Simulasi Scan QRIS (Isi Nominal Otomatis)</span>
          </button>
        )}

        <p className="text-[10px] text-slate-500 text-center leading-snug pt-0.5">
          QR Code standar (dapat dipindai kamera HP / QR Scanner untuk melihat
          detail tagihan).
        </p>
      </div>
    </div>
  );
}
