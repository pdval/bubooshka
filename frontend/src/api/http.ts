// Базовый адрес API. В dev-режиме /api проксируется Vite на backend (см. vite.config.ts).
export const API_BASE: string = import.meta.env.VITE_API_BASE ?? '/api';

/** Ошибка ответа backend: HTTP-статус и текст из ProblemDetail. */
export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function readDetail(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { detail?: string; errors?: Record<string, string> };
    if (body.errors && Object.keys(body.errors).length > 0) {
      return Object.values(body.errors).join('; ');
    }
    return body.detail ?? `HTTP ${response.status}`;
  } catch {
    return `HTTP ${response.status}`;
  }
}

/** fetch к API: при неуспешном статусе бросает ApiError. */
export async function request(path: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(`${API_BASE}${path}`, init);
  if (!response.ok) {
    throw new ApiError(response.status, await readDetail(response));
  }
  return response;
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Неизвестная ошибка';
}
