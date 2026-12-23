import { API_BASE_URL, DEFAULT_OPTIONS } from '@utils/constants';

import type { TServerResponse } from '@utils/types';

export type TRequestOptions = Omit<RequestInit, 'headers'> & {
  headers?: Record<string, string>;
};

export class ServerError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = 'ServerError';
    this.statusCode = statusCode;
  }
}

export async function checkResponse<T extends TServerResponse>(
  response: Response
): Promise<T> {
  const result = (await response.json().catch(() => null)) as
    | (T & { message?: string })
    | null;

  if (response.ok && result?.success === true) {
    return result;
  }

  throw new ServerError(
    result?.message ??
      (response.ok
        ? 'Некорректный ответ сервера'
        : `Ошибка сервера: ${response.status}`),
    response.status
  );
}

export async function request<T extends TServerResponse>(
  endpoint: string,
  options: TRequestOptions = {}
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}/${endpoint}`, {
    ...DEFAULT_OPTIONS,
    ...options,
    headers: { ...DEFAULT_OPTIONS.headers, ...options.headers },
  });

  return await checkResponse<T>(response);
}
