// Keep bearer session token in JS memory only (never stored in localStorage/sessionStorage)
let inMemoryToken: string | null = null;
let unauthorizedHandler: ((code?: string, message?: string) => void) | null = null;

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

export function setAuthToken(token: string | null) {
  inMemoryToken = token;
}

export function setUnauthorizedHandler(fn: ((code?: string, message?: string) => void) | null) {
  unauthorizedHandler = fn;
}

export async function apiFetch<T>(
  url: string,
  options: RequestInit & { timeoutMs?: number; skipAuthEvent?: boolean } = {}
): Promise<T> {
  const { timeoutMs = 10000, skipAuthEvent = false, ...fetchOptions } = options;
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Requested-With': 'MalayHouseClient',
    ...((fetchOptions.headers as Record<string, string>) || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const res = await fetch(url, {
      ...fetchOptions,
      headers,
      credentials: fetchOptions.credentials || 'same-origin',
      signal: fetchOptions.signal || controller.signal,
    });

    const contentType = res.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');
    const data = isJson ? await res.json().catch(() => null) : null;

    if (!res.ok) {
      const message =
        data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
          ? data.error
          : `Yêu cầu tạm thời không khả dụng (${res.status})`;
      const code =
        data && typeof data === 'object' && 'code' in data && typeof data.code === 'string'
          ? data.code
          : undefined;

      if (
        res.status === 401 &&
        !skipAuthEvent &&
        !url.startsWith('/api/auth/session') &&
        !url.startsWith('/api/auth/demo-login') &&
        unauthorizedHandler
      ) {
        unauthorizedHandler(code, message);
      }

      throw new ApiError(message, res.status, code);
    }

    if (!isJson || data === null) {
      throw new ApiError('Phản hồi từ máy chủ không đúng định dạng JSON.', res.status);
    }

    return data as T;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError('Kết nối máy chủ quá thời gian chờ. Vui lòng thử lại.', 408, 'TIMEOUT');
    }
    throw err;
  } finally {
    window.clearTimeout(timeoutId);
  }
}
