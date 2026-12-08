import jsQR from 'jsqr';
import { readBarcodes } from 'zxing-wasm/reader';

export const ACCEPT_ATTRIBUTE = 'image/jpeg,image/png';
export const MAX_FILE_BYTES = 10 * 1024 * 1024;

const ACCEPTED_TYPES = ['image/jpeg', 'image/png'];
// Фото пробуется на нескольких размерах по большей стороне: QR чека плотный, и результат зависит от масштаба
const SCAN_SIDES = [2400, 1600, 1000, 600];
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

/** Основной декодер: ZXing-C++ (WebAssembly). Читает плотные и наклонные коды заметно лучше jsQR. */
async function decodeWithZxing(image: ImageData): Promise<string | null> {
  try {
    const results = await readBarcodes(image, {
      tryHarder: true,
      formats: ['QRCode'],
      maxNumberOfSymbols: 3,
    });
    const texts = results.map((result) => result.text.trim()).filter((text) => text !== '');
    return texts.find(isReceiptQr) ?? texts[0] ?? null;
  } catch {
    // Например, не удалось загрузить .wasm: тогда остаётся запасной декодер
    return null;
  }
}

/** Запасной декодер: jsQR (чистый JavaScript, работает без загрузки .wasm). */
function decodeWithJsQr(image: ImageData): string | null {
  const result = jsQR(image.data, image.width, image.height, { inversionAttempts: 'attemptBoth' });
  if (result !== null && result.data.trim() !== '') {
    return result.data.trim();
  }
  return null;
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
      const text = (await decodeWithZxing(image)) ?? decodeWithJsQr(image);
      if (text !== null) {
        return text;
      }
    }
    return null;
  } finally {
    bitmap.close();
  }
}
