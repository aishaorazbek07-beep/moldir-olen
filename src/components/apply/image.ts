/**
 * Сжатие картинок прямо в телефоне.
 *
 * Снимок с камеры весит 3–8 МБ, а Vercel принимает запрос не больше 4,5 МБ на
 * всё сразу. Поэтому фото уменьшается по длинной стороне и пережимается в
 * JPEG, пока не станет меньше заданного размера.
 */
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image'));
    img.src = src;
  });
}

export async function compressImage(file: File, maxSide: number, targetBytes: number): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas');

    // Прозрачный PNG без подложки превратился бы в чёрный JPEG.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);

    let quality = 0.86;
    let data = canvas.toDataURL('image/jpeg', quality);
    while (data.length * 0.75 > targetBytes && quality > 0.5) {
      quality -= 0.08;
      data = canvas.toDataURL('image/jpeg', quality);
    }
    return data;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Фото участника: 1400 px и до ~600 КБ — для просмотра и афиши достаточно. */
export function compressPhoto(file: File): Promise<string> {
  return compressImage(file, 1400, 600_000);
}

/**
 * Скриншот чека: длинная узкая картинка с мелким текстом. Сжимаем бережнее,
 * чтобы сумма и номер в чеке читались.
 */
export function compressReceipt(file: File): Promise<string> {
  return compressImage(file, 2200, 1_100_000);
}

/** PDF-чек из Kaspi — как есть, только в виде data URL. */
export function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('read'));
    reader.readAsDataURL(file);
  });
}
