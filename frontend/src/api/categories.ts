import { request } from './http';

export interface Category {
  id: number;
  parentId: number | null;
  name: string;
}

interface CategoryPage {
  content: Category[];
  page: {
    size: number;
    number: number;
    totalElements: number;
    totalPages: number;
  };
}

const LOAD_PAGE_SIZE = 500;
const JSON_HEADERS = { 'Content-Type': 'application/json' };

/** Все категории (GET /categories, страницы читаются до конца): дерево строится на клиенте. */
export async function fetchAllCategories(signal?: AbortSignal): Promise<Category[]> {
  const result: Category[] = [];
  let page = 0;
  let totalPages = 1;
  while (page < totalPages) {
    const params = new URLSearchParams({ page: String(page), size: String(LOAD_PAGE_SIZE), sort: 'name,asc' });
    const response = await request(`/categories?${params}`, { signal });
    const data = (await response.json()) as CategoryPage;
    result.push(...data.content);
    totalPages = data.page.totalPages;
    page += 1;
  }
  return result;
}

export async function createCategory(name: string, parentId: number | null): Promise<Category> {
  const response = await request('/categories', {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify({ name, parentId }),
  });
  return (await response.json()) as Category;
}

export async function updateCategory(id: number, name: string, parentId: number | null): Promise<Category> {
  const response = await request(`/categories/${id}`, {
    method: 'PUT',
    headers: JSON_HEADERS,
    body: JSON.stringify({ name, parentId }),
  });
  return (await response.json()) as Category;
}

export async function deleteCategory(id: number): Promise<void> {
  await request(`/categories/${id}`, { method: 'DELETE' });
}
