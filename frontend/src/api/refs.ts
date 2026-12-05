import { request } from './http';

export interface NamedItem {
  id: number;
  name: string;
}

interface NamedPage {
  content: NamedItem[];
  page: {
    totalPages: number;
  };
}

const LOAD_PAGE_SIZE = 500;
const JSON_HEADERS = { 'Content-Type': 'application/json' };

async function fetchAllNamed(path: string, signal?: AbortSignal): Promise<NamedItem[]> {
  const result: NamedItem[] = [];
  let page = 0;
  let totalPages = 1;
  while (page < totalPages) {
    const params = new URLSearchParams({ page: String(page), size: String(LOAD_PAGE_SIZE), sort: 'name,asc' });
    const response = await request(`${path}?${params}`, { signal });
    const data = (await response.json()) as NamedPage;
    result.push(...data.content);
    totalPages = data.page.totalPages;
    page += 1;
  }
  return result;
}

async function createNamed(path: string, name: string): Promise<NamedItem> {
  const response = await request(path, {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify({ name }),
  });
  return (await response.json()) as NamedItem;
}

/** Все магазины: нужны для названий в таблице расходов и для выбора в форме. */
export function fetchAllShops(signal?: AbortSignal): Promise<NamedItem[]> {
  return fetchAllNamed('/shops', signal);
}

/** Все товары: нужны для названий в таблице расходов и для выбора в форме. */
export function fetchAllProducts(signal?: AbortSignal): Promise<NamedItem[]> {
  return fetchAllNamed('/products', signal);
}

/** Создать магазин (POST /shops) из формы расхода. */
export function createShopItem(name: string): Promise<NamedItem> {
  return createNamed('/shops', name);
}

/** Создать товар (POST /products) из формы расхода. */
export function createProductItem(name: string): Promise<NamedItem> {
  return createNamed('/products', name);
}
