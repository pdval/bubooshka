import jsQR from 'jsqr';

export const ACCEPT_ATTRIBUTE = 'image/jpeg,image/png';
export const MAX_FILE_BYTES = 10 * 1024 * 1024;

const ACCEPTED_TYPES = ['image/jpeg', 'image/png'];
// Фото сначала сжимается до этих размеров по большей стороне: на мелких копиях QR часто читается надёжнее
const SCAN_SIDES = [1600, 1000, 600];
const REQUIRED_KEYS = ['t', 's', 'fn', 'i', 'fp'];

/** Возвращает текст ошибки, если файл не подходит для сканирования. */
export function validateImageFile(file: File): string | null {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    return 'Подходят только изображения JPG и PNG';
  }
  if (file.size > MAX_FILE_BYTES) {
    return `Файл слишком большой: не больше ${MAX_FILE_BYTES / (1024 * 1024)} МБ`;
  }
  return null;
}

/** Проверяет, что строка похожа на QR кассового чека: t=...&s=...&fn=...&i=...&fp=... */
export function isReceiptQr(text: string): boolean {
  const keys = new Set(text.split('&').map((part) => part.split('=')[0].trim()));
  return REQUIRED_KEYS.every((key) => keys.has(key));
}

/** Ищет QR-код на изображении в браузере; возвращает его текст или null, если код не найден. */
export async function decodeQr(file: File): Promise<string | null> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('Не удалось открыть изображение');
  }
  try {
    const tried = new Set<number>();
    for (const side of SCAN_SIDES) {
      const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
      const width = Math.max(1, Math.round(bitmap.width * scale));
      const height = Math.max(1, Math.round(bitmap.height * scale));
      if (tried.has(width)) {
        continue;
      }
      tried.add(width);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (context === null) {
        throw new Error('Браузер не поддерживает обработку изображений');
      }
      context.drawImage(bitmap, 0, 0, width, height);
      const image = context.getImageData(0, 0, width, height);
      const result = jsQR(image.data, width, height, { inversionAttempts: 'attemptBoth' });
      if (result !== null && result.data.trim() !== '') {
        return result.data.trim();
      }
    }
    return null;
  } finally {
    bitmap.close();
  }
}
