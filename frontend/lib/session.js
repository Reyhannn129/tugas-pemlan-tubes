import { apiRequest } from "./api";

const TOKEN_KEY = "access_token";

function decodeToken(token) {
  if (!token || typeof window === "undefined") return null;
  try {
    const payload = token.split(".")[1];
    return JSON.parse(window.atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
  } catch {
    return null;
  }
}

export function getSessionToken() {
  return typeof window === "undefined" ? null : window.localStorage.getItem(TOKEN_KEY);
}

export function getSessionUser() {
  return decodeToken(getSessionToken());
}

export async function loginSession(email, password) {
  const response = await apiRequest("/auth/login", { method: "POST", body: { email, password } });
  window.localStorage.setItem(TOKEN_KEY, response.access_token);
  return decodeToken(response.access_token);
}

export async function registerSession(name, email, password) {
  return apiRequest("/auth/register", { method: "POST", body: { name, email, password } });
}

export function logoutSession() {
  window.localStorage.removeItem(TOKEN_KEY);
  window.dispatchEvent(new Event("session-changed"));
}

export { TOKEN_KEY, decodeToken };
