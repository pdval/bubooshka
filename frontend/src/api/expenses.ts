// Базовый адрес API. В dev-режиме /api проксируется Vite на backend (см. vite.config.ts).
const API_BASE: string = import.meta.env.VITE_API_BASE ?? '/api';

/** Сумма расходов (cost * quantity) за период, границы включительно, формат дат yyyy-MM-dd. */
export async function fetchExpenseTotal(
  dateFrom: string,
  dateTo: string,
  signal?: AbortSignal,
): Promise<number> {
  const params = new URLSearchParams({ dateFrom, dateTo });
  const response = await fetch(`${API_BASE}/expenses/total?${params}`, { signal });
  if (!response.ok) {
    let detail = '';
    try {
      detail = ((await response.json()) as { detail?: string }).detail ?? '';
    } catch {
      // тело ответа не JSON — используем статус
    }
    throw new Error(detail || `HTTP ${response.status}`);
  }
  const data = (await response.json()) as { total: number };
  return data.total;
}
