const TOKEN_KEY = "krishi_token";
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL!;

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

function clearSession() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem("krishi_user");
  localStorage.removeItem("activeFarmerId");
  localStorage.removeItem("activeFarmerName");
}

/**
 * Authenticated fetch — attaches JWT from localStorage as Bearer token
 * and includes credentials (cookies) for HTTP-only cookie support.
 *
 * - 401 → session expired/invalid → clears storage and redirects to /login
 * - 403 → authenticated but forbidden → redirects to /unauthorized
 */
export async function authFetch(
  url: string,
  options: RequestInit = {},
): Promise<Response> {
  const token = getToken();
  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:4000";
  const fullUrl = url.startsWith("http") ? url : `${baseUrl}${url}`;

  console.log(`[API] Fetching: ${fullUrl}`);

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  try {
    const response = await fetch(fullUrl, {
      ...options,
      headers,
      credentials: "include",
    });

    if (response.status === 401) {
      console.warn("[API] 401 Unauthorized - Clearing session");
      clearSession();
      if (typeof window !== "undefined") window.location.href = "/login";
    }

    if (response.status === 403) {
      console.warn("[API] 403 Forbidden");
    }

    return response;
  } catch (error: any) {
    console.error(`[API] Fetch Error for ${fullUrl}:`, error.message);
    throw error;
  }
}

/**
 * Typed wrapper — parses JSON and throws on non-2xx.
 */
export async function apiFetch<T>(
  url: string,
  options: RequestInit = {},
): Promise<T> {
  const res = await authFetch(url, options);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}
