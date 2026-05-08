export async function authFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  const res = await fetch(url, {
    ...options, headers, credentials: 'include',

  });

  const farmerAppUrl = process.env.NEXT_PUBLIC_FARMER_PORTAL_URL || 'http://localhost:3001';

  if (res.status === 401 || res.status === 403) {
    localStorage.removeItem('krishi_user');
    if (typeof window !== "undefined" && !window.location.pathname.includes('/login')) {
      window.location.href = `${farmerAppUrl}/login`;
    }
  }
  return res;
}

export async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await authFetch(url, options);
  let data: any = null;
  try {
    data = await res.json();
  }
  catch (err) {
    data = null;
  }

  if (!res.ok) {
    throw new Error(data?.error ?? `Request failed: ${res.status}`);
  }
  return data as T;
}
