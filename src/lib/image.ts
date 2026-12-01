/** Уменьшает фото до maxSide по длинной стороне и переводит в WebP — прямо в браузере. */
export async function toWebp(file: File, maxSide: number, quality = 0.84): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("Этот файл не открывается как картинка. Подойдут JPG, PNG и WebP.");
  }
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Браузер не дал обработать фото.");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Браузер не дал сохранить фото."))),
      "image/webp",
      quality,
    ),
  );
}
