async function render(bitmap: ImageBitmap, max: number, quality: number): Promise<Blob> {
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not prepare that photo.');
  context.drawImage(bitmap, 0, 0, width, height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
  if (!blob) throw new Error('Could not prepare that photo.');
  return blob;
}

export async function compressImage(file: File): Promise<{ blob: Blob; thumb: Blob }> {
  try {
    const bitmap = await createImageBitmap(file);
    try {
      const blob = await render(bitmap, 1280, 0.82);
      const thumb = await render(bitmap, 360, 0.74);
      return { blob, thumb };
    } finally {
      bitmap.close();
    }
  } catch {
    return { blob: file, thumb: file };
  }
}
