import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { ADMIN_ROLES, jsonError, requireApiAuth } from "@/lib/api-helpers";
import {
  getStorageBucketName,
  getSupabaseAdmin,
  isSupabaseConfigured,
} from "@/lib/supabase";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/svg+xml": ".svg",
};

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

/** Upload assets to Supabase Storage (when configured) or local public/uploads. */
export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(ADMIN_ROLES);
  if (auth instanceof NextResponse) return auth;

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const folderRaw = String(formData.get("folder") || "products");
    const folder = folderRaw === "receipts" ? "receipts" : "products";

    if (!(file instanceof File)) {
      return jsonError("File gambar wajib disertakan.", 400);
    }
    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      return jsonError(
        "Format file tidak didukung. Gunakan JPG, PNG, WebP, atau SVG.",
        400,
      );
    }
    if (file.size > MAX_BYTES) {
      return jsonError("Ukuran file maksimal 5 MB.", 400);
    }

    const fileName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}${ext}`;
    const objectKey = `${folder}/${fileName}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin()!;
      const bucket = getStorageBucketName();
      const { error } = await sb.storage
        .from(bucket)
        .upload(objectKey, buffer, { contentType: file.type, upsert: true });
      if (error) {
        return jsonError(`Supabase Storage error: ${error.message}`, 500);
      }
      const { data } = sb.storage.from(bucket).getPublicUrl(objectKey);
      return NextResponse.json({
        url: data.publicUrl,
        bucket,
        key: objectKey,
        size: file.size,
      });
    }

    const uploadDir = path.join(process.cwd(), "public", "uploads", folder);
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    fs.writeFileSync(path.join(uploadDir, fileName), buffer);

    return NextResponse.json({
      url: `/uploads/${objectKey}`,
      bucket: "auracloud-assets (local)",
      key: objectKey,
      size: file.size,
    });
  } catch {
    return jsonError("Gagal mengunggah file ke Cloud Storage.", 500);
  }
}
