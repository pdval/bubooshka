import { request } from './http';
import type { SortDirection } from './shops';

export interface Product {
  id: number;
  name: string;
}

export interface ProductPage {
  content: Product[];
  page: {
    size: number;
    number: number;
    totalElements: number;
    totalPages: number;
  };
}

const JSON_HEADERS = { 'Content-Type': 'application/json' };

/** Страница товаров (GET /products), номер страницы с 0, сортировка по наименованию. */
export async function fetchProducts(
  page: number,
  size: number,
  direction: SortDirection,
  signal?: AbortSignal,
): Promise<ProductPage> {
  const params = new URLSearchParams({ page: String(page), size: String(size), sort: `name,${direction}` });
  const response = await request(`/products?${params}`, { signal });
  return (await response.json()) as ProductPage;
}

export async function createProduct(name: string): Promise<Product> {
  const response = await request('/products', {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify({ name }),
  });
  return (await response.json()) as Product;
}

export async function updateProduct(id: number, name: string): Promise<Product> {
  const response = await request(`/products/${id}`, {
    method: 'PUT',
    headers: JSON_HEADERS,
    body: JSON.stringify({ name }),
  });
  return (await response.json()) as Product;
}

export async function deleteProduct(id: number): Promise<void> {
  await request(`/products/${id}`, { method: 'DELETE' });
}
