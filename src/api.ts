import { AppData, AuthSession } from './types';

export async function apiRequest<
  T = {
    ok: boolean;
    id?: number;
    data: AppData;
    passed?: boolean;
    value?: string;
    session?: AuthSession;
  }
>(
  url: string,
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE' = 'GET',
  body?: unknown
): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || 'Request failed');
  }
  return json as T;
}

export async function fetchBootstrap(): Promise<AppData> {
  return apiRequest<AppData>('/api/bootstrap', 'GET');
}

export function formatNaira(amount: number): string {
  return `₦${Math.round(amount || 0).toLocaleString('en-NG')}`;
}
