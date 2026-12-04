import { request } from './http';

// Базовый адрес API. В dev-режиме /api проксируется Vite на backend (см. vite.config.ts).
const API_BASE: string = import.meta.env.VITE_API_BASE ?? '/api';

export interface Expense {
  id: number;
  date: string;
  description: string | null;
  categoryId: number;
  shopId: number | null;
  productId: number;
  cost: number;
  quantity: number;
}

export type ExpenseInput = Omit<Expense, 'id'>;

interface ExpensePage {
  content: Expense[];
  page: {
    size: number;
    number: number;
    totalElements: number;
    totalPages: number;
  };
}

const LOAD_PAGE_SIZE = 500;
const JSON_HEADERS = { 'Content-Type': 'application/json' };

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

/** Все расходы за период (GET /expenses, страницы читаются до конца): сортировка и пейджинг выполняются на клиенте. */
export async function fetchExpenses(dateFrom: string, dateTo: string, signal?: AbortSignal): Promise<Expense[]> {
  const result: Expense[] = [];
  let page = 0;
  let totalPages = 1;
  while (page < totalPages) {
    const params = new URLSearchParams({
      dateFrom,
      dateTo,
      page: String(page),
      size: String(LOAD_PAGE_SIZE),
      sort: 'date,desc',
    });
    const response = await request(`/expenses?${params}`, { signal });
    const data = (await response.json()) as ExpensePage;
    result.push(...data.content);
    totalPages = data.page.totalPages;
    page += 1;
  }
  return result;
}

export async function createExpense(input: ExpenseInput): Promise<Expense> {
  const response = await request('/expenses', {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  });
  return (await response.json()) as Expense;
}

export async function updateExpense(id: number, input: ExpenseInput): Promise<Expense> {
  const response = await request(`/expenses/${id}`, {
    method: 'PUT',
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
  });
  return (await response.json()) as Expense;
}

export async function deleteExpense(id: number): Promise<void> {
  await request(`/expenses/${id}`, { method: 'DELETE' });
}
