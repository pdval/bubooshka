import { request } from './http';

export interface Shop {
  id: number;
  name: string;
}

export interface ShopPage {
  content: Shop[];
  page: {
    size: number;
    number: number;
    totalElements: number;
    totalPages: number;
  };
}

export type SortDirection = 'asc' | 'desc';

const JSON_HEADERS = { 'Content-Type': 'application/json' };

/** Страница магазинов (GET /shops), номер страницы с 0, сортировка по наименованию. */
export async function fetchShops(
  page: number,
  size: number,
  direction: SortDirection,
  signal?: AbortSignal,
): Promise<ShopPage> {
  const params = new URLSearchParams({ page: String(page), size: String(size), sort: `name,${direction}` });
  const response = await request(`/shops?${params}`, { signal });
  return (await response.json()) as ShopPage;
}

export async function createShop(name: string): Promise<Shop> {
  const response = await request('/shops', {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify({ name }),
  });
  return (await response.json()) as Shop;
}

export async function updateShop(id: number, name: string): Promise<Shop> {
  const response = await request(`/shops/${id}`, {
    method: 'PUT',
    headers: JSON_HEADERS,
    body: JSON.stringify({ name }),
  });
  return (await response.json()) as Shop;
}

export async function deleteShop(id: number): Promise<void> {
  await request(`/shops/${id}`, { method: 'DELETE' });
}
