import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

/* ─── Photos ─────────────────────────────────────────────────────────────── */
/* Up to 3 photos per transaction, for signed-in users only (a browser's local storage is too small).
   Files live in a PRIVATE Supabase Storage bucket, in a folder per user:
     transaction-photos/<user id>/<transaction id>/<random>.jpg
   The transactions.image_urls column stores those paths. Links are made only to show a photo
   (signed, 1 hour). Full https:// links (e.g. from the mobile app) are shown as they are.
   Bucket and access rules: see README → "Photos (Supabase Storage)". */
export const PHOTO_BUCKET = "transaction-photos";
export const MAX_PHOTOS = 3;
const MAX_SIDE = 1600;          /* px, longest side after shrinking */
const JPEG_QUALITY = 0.82;
export const MAX_INPUT_MB = 25; /* larger files are refused before shrinking */

/* A photo picked in Add or Edit, shrunk and waiting to be uploaded on Save */
export type PendingPhoto = { id: string; blob: Blob; preview: string };
export type PhotoError = "photoUnreadable" | "photoTooLarge";

export const isLink = (p: string) => /^https?:\/\//i.test(p);
/* Only paths in our bucket can be signed or deleted; links are left alone */
export const storedPaths = (list: readonly string[] | null | undefined) => (list ?? []).filter((p) => p && !isLink(p));

/* Shrinks a picked photo to a JPEG of at most MAX_SIDE px. Browsers apply the photo's
   rotation (EXIF) when drawing it, so portrait phone photos stay upright. */
export async function preparePhoto(file: File): Promise<PendingPhoto> {
  if (file.size > MAX_INPUT_MB * 1024 * 1024) throw "photoTooLarge" satisfies PhotoError;
  const src = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("decode"));
      el.src = src;
    });
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas");
    ctx.fillStyle = "#fff"; /* transparent PNGs get a white background instead of black */
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY));
    if (!blob) throw new Error("encode");
    return { id: crypto.randomUUID(), blob, preview: URL.createObjectURL(blob) };
  } catch (e) {
    if (e === "photoTooLarge") throw e;
    throw "photoUnreadable" satisfies PhotoError;
  } finally {
    URL.revokeObjectURL(src);
  }
}

export const discardPending = (list: readonly PendingPhoto[]) => list.forEach((p) => URL.revokeObjectURL(p.preview));

/* Uploads one by one; returns the paths that worked and how many failed */
export async function uploadPhotos(userId: string, txId: string, blobs: readonly Blob[]): Promise<{ paths: string[]; failed: number }> {
  const paths: string[] = [];
  let failed = 0;
  for (const blob of blobs) {
    const path = `${userId}/${txId}/${crypto.randomUUID()}.jpg`;
    const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, blob, { contentType: "image/jpeg", upsert: false });
    if (error) { console.error("[Photo upload error]", error); failed++; }
    else paths.push(path);
  }
  return { paths, failed };
}

/* Best effort: a file left behind is harmless, so this never blocks the user */
export async function removePhotos(list: readonly string[] | null | undefined): Promise<void> {
  const paths = storedPaths(list);
  for (let i = 0; i < paths.length; i += 100) {
    const { error } = await supabase.storage.from(PHOTO_BUCKET).remove(paths.slice(i, i + 100));
    if (error) console.error("[Photo delete error]", error);
  }
}

/* ─── Showing photos ─────────────────────────────────────────────────────── */
const SIGN_SECONDS = 3600;
const signed = new Map<string, { url: string; until: number }>();

async function signPaths(paths: string[]): Promise<void> {
  const now = Date.now();
  const missing = paths.filter((p) => (signed.get(p)?.until ?? 0) < now);
  if (!missing.length) return;
  const { data, error } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrls(missing, SIGN_SECONDS);
  if (error || !data) { console.error("[Photo link error]", error); return; }
  /* Re-sign 5 minutes before the link expires */
  for (const d of data) if (d.signedUrl && d.path) signed.set(d.path, { url: d.signedUrl, until: now + (SIGN_SECONDS - 300) * 1000 });
}

/* A viewable URL for each entry: null while loading or if it failed */
export function usePhotoUrls(list: readonly string[] | null | undefined): (string | null)[] {
  const key = (list ?? []).join("\n");
  const [, setVersion] = useState(0);
  useEffect(() => {
    const paths = storedPaths(key ? key.split("\n") : []);
    if (!paths.length) return;
    let alive = true;
    signPaths(paths).finally(() => { if (alive) setVersion((v) => v + 1); });
    return () => { alive = false; };
  }, [key]);
  return (list ?? []).map((p) => (isLink(p) ? p : signed.get(p)?.url ?? null));
}
