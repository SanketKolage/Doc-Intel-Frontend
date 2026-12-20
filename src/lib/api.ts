const API_URL = import.meta.env.VITE_API_URL === 'same-origin'
  ? ''
  : (import.meta.env.VITE_API_URL || 'http://localhost:5000');

let accessToken: string | null = localStorage.getItem('pados_access_token');
let refreshingPromise: Promise<boolean> | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
  if (token) localStorage.setItem('pados_access_token', token);
  else localStorage.removeItem('pados_access_token');
}

export function getAccessToken() {
  return accessToken;
}

async function tryRefresh(): Promise<boolean> {
  if (!refreshingPromise) {
    refreshingPromise = fetch(`${API_URL}/api/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    })
      .then(async (res) => {
        if (!res.ok) return false;
        const json = await res.json();
        setAccessToken(json.data.accessToken);
        return true;
      })
      .catch(() => false)
      .finally(() => {
        refreshingPromise = null;
      });
  }
  return refreshingPromise;
}

export class ApiError extends Error {
  status: number;
  details?: unknown;
  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

/** Standard JSON request wrapper: attaches the bearer token, retries once on 401 via refresh. */
export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit = {},
  _retry = true
): Promise<T> {
  const headers = new Headers(options.headers);
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${API_URL}${path}`, { ...options, headers, credentials: 'include' });

  if (res.status === 401 && _retry) {
    const refreshed = await tryRefresh();
    if (refreshed) return apiFetch<T>(path, options, false);
  }

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(json.message || `Request failed (${res.status})`, res.status, json.details);
  }
  return json as T;
}

export interface SseChatEvent {
  type: 'meta' | 'sources' | 'chunk' | 'done' | 'error';
  data: any;
}

/**
 * Streams a POST /api/chat response via manual SSE parsing (EventSource doesn't
 * support POST bodies or custom headers, so we read the fetch body stream directly).
 */
export async function streamChat(
  body: { question: string; conversationId?: string; includeSources?: boolean; allowExternalModel?: boolean; mode?: 'chat' | 'agent' },
  onEvent: (event: SseChatEvent) => void,
  signal?: AbortSignal
): Promise<void> {
  const headers = new Headers({ 'Content-Type': 'application/json' });
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);

  const res = await fetch(`${API_URL}/api/chat`, {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify(body),
    signal,
  });

  if (!res.ok || !res.body) {
    const json = await res.json().catch(() => ({}));
    throw new ApiError(json.message || 'Chat request failed', res.status);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const blocks = buffer.split('\n\n');
    buffer = blocks.pop() ?? '';

    for (const block of blocks) {
      const lines = block.split('\n');
      let event = 'message';
      let data = '';
      for (const line of lines) {
        if (line.startsWith('event: ')) event = line.slice(7);
        if (line.startsWith('data: ')) data = line.slice(6);
      }
      if (data) {
        try {
          onEvent({ type: event as SseChatEvent['type'], data: JSON.parse(data) });
        } catch {
          // ignore malformed chunk
        }
      }
    }
  }
}

export { API_URL };
