// Cliente API compartido con renovación automática de sesión.
export const API_BASE = window.EJ_API_BASE || "http://127.0.0.1:8000";

const ACCESS_TOKEN_KEY = "ej-token";
const REFRESH_TOKEN_KEY = "ej-refresh-token";
const USER_KEY = "ej-user";

export function saveSession(session) {
  if (!session?.access_token) return false;
  localStorage.setItem(ACCESS_TOKEN_KEY, session.access_token);
  if (session.refresh_token) localStorage.setItem(REFRESH_TOKEN_KEY, session.refresh_token);
  if (session.user_id) localStorage.setItem(USER_KEY, session.user_id);
  return true;
}

export function clearSession() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function hasSession() {
  return Boolean(localStorage.getItem(ACCESS_TOKEN_KEY));
}

async function renewSession() {
  const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
  if (!refreshToken) return false;
  const response = await fetch(`${API_BASE}/api/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: refreshToken }),
  });
  if (!response.ok) {
    clearSession();
    return false;
  }
  return saveSession(await response.json());
}

export async function apiFetch(path, options = {}, authenticated = false, retry = true) {
  const headers = new Headers(options.headers || {});
  if (authenticated) {
    const accessToken = localStorage.getItem(ACCESS_TOKEN_KEY);
    if (!accessToken) throw new Error("Inicia sesión para continuar");
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (authenticated && response.status === 401 && retry && await renewSession()) {
    return apiFetch(path, options, true, false);
  }
  return response;
}

export async function apiJSON(path, options = {}, authenticated = false) {
  const response = await apiFetch(path, options, authenticated);
  if (!response.ok) {
    let message = `HTTP ${response.status}`;
    try {
      const body = await response.json();
      if (body.detail) message = body.detail;
    } catch {
      // La respuesta no contiene JSON.
    }
    throw new Error(message);
  }
  return response.json();
}

export async function logoutSession() {
  try {
    if (hasSession()) await apiFetch("/api/auth/logout", { method: "POST" }, true);
  } finally {
    clearSession();
  }
}

export async function healthCheck() {
  return apiJSON("/api/health");
}
