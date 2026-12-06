import { request } from './http';

export interface ReceiptItem {
  name: string;
  price: number;
  quantity: number;
  sum: number;
}

/** Черновик расходов по чеку (ответ POST /receipts/scan), суммы в рублях. */
export interface ReceiptDraft {
  dateTime: string | null;
  seller: string | null;
  place: string | null;
  total: number | null;
  items: ReceiptItem[];
  source: string;
  warning: string | null;
}

/** Распознаёт чек по строке QR; в БД ничего не сохраняется. */
export async function scanReceipt(qr: string, signal?: AbortSignal): Promise<ReceiptDraft> {
  const response = await request('/receipts/scan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ qr }),
    signal,
  });
  return (await response.json()) as ReceiptDraft;
}
