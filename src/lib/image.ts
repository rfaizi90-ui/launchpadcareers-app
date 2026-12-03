// Client-side helpers to keep resume photos small.
//
// Photos are stored inline (as data URLs) inside each resume's JSON. A raw phone
// photo is several MB, and it gets copied into every tailored resume, downloaded
// for every card in the library, and (in the guest builder) re-saved to
// localStorage on each keystroke — which makes the app lag and stall. A resume
// photo is shown at ~100px, so a 400px JPEG (~20–40 KB) is plenty.

const MAX_DIM = 400;
const QUALITY = 0.85;
/** Data URLs at or under this size are left untouched. */
const SMALL_ENOUGH = 120_000;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Couldn't read that image"));
    img.src = src;
  });
}

/** Downscale an image data URL to a small JPEG. Returns the input unchanged if already small or on failure. */
export async function shrinkImageDataUrl(dataUrl: string | undefined | null): Promise<string | undefined> {
  if (!dataUrl) return undefined;
  if (typeof document === "undefined" || dataUrl.length <= SMALL_ENOUGH) return dataUrl;
  try {
    const img = await loadImage(dataUrl);
    const scale = Math.min(1, MAX_DIM / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return dataUrl;
    ctx.fillStyle = "#ffffff"; // JPEG has no transparency
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const out = canvas.toDataURL("image/jpeg", QUALITY);
    return out.length < dataUrl.length ? out : dataUrl;
  } catch {
    return dataUrl;
  }
}

/** Read an uploaded image file and return a small JPEG data URL. */
export async function fileToSmallDataUrl(file: File): Promise<string> {
  const raw = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Couldn't read that image"));
    reader.readAsDataURL(file);
  });
  return (await shrinkImageDataUrl(raw)) ?? raw;
}
