export async function authFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  const res = await fetch(url, { ...options, headers, credentials: 'include' });

  if (res.status === 401) {
    localStorage.removeItem('krishi_user');
    window.location.href = 'http://localhost:3001/login';
  }
  if (res.status === 403) {
    window.location.href = 'http://localhost:3001/unauthorized';
  }
  return res;
}

export async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await authFetch(url, options);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}
