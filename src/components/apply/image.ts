/**
 * Сжатие фото прямо в телефоне.
 *
 * Снимок с камеры весит 3–8 МБ, а Vercel принимает запрос не больше 4,5 МБ на
 * всё сразу. Поэтому каждое фото уменьшается до 1400 px по длинной стороне и
 * пережимается в JPEG, пока не станет меньше ~600 КБ. Для просмотра в админке
 * и печати на афишу этого достаточно.
 */
const MAX_SIDE = 1400;
const TARGET_BYTES = 600_000;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image'));
    img.src = src;
  });
}

export async function compressPhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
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
    while (data.length * 0.75 > TARGET_BYTES && quality > 0.5) {
      quality -= 0.08;
      data = canvas.toDataURL('image/jpeg', quality);
    }
    return data;
  } finally {
    URL.revokeObjectURL(url);
  }
}
