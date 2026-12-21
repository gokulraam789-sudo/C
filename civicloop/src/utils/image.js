export const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_BYTES = 5 * 1024 * 1024;
export const MAX_EDGE = 1280;

/** Validate then resize a gallery image to max 1280px. Returns a JPEG data URL. */
export async function compressImage(file) {
  if (!ALLOWED_TYPES.includes(file.type)) throw new Error(`${file.name}: only JPEG, PNG and WebP images are allowed.`);
  if (file.size > MAX_BYTES) throw new Error(`${file.name}: file is larger than 5 MB.`);
  let bitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error(`${file.name}: could not read this image.`);
  }
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.82);
}
