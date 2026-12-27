const API_PREFIX = "/api/backend/v1";

function getApiBaseUrl() {
  return typeof window === "undefined"
    ? `${process.env.BACKEND_URL || "http://127.0.0.1:8000"}/api/v1`
    : API_PREFIX;
}

function getStoredToken() {
  return typeof window !== "undefined" ? window.localStorage.getItem("access_token") : null;
}

function clearStoredToken() {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem("access_token");
    window.dispatchEvent(new Event("session-expired"));
  }
}

async function readResponseBody(response) {
  if (response.status === 204) return null;
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

async function apiRequest(path, options = {}) {
  const { body, headers: customHeaders, ...requestOptions } = options;
  const token = getStoredToken();
  const headers = { ...(customHeaders || {}) };
  if (body !== undefined && !(body instanceof FormData)) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${getApiBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`, {
    ...requestOptions,
    headers,
    body: body === undefined || body instanceof FormData ? body : JSON.stringify(body),
  });
  const payload = await readResponseBody(response);
  if (!response.ok) {
    if (response.status === 401) clearStoredToken();
    const error = new Error(payload?.message || `API request failed with status ${response.status}`);
    error.status = response.status;
    error.code = payload?.error || "api_error";
    error.details = payload?.details;
    throw error;
  }
  return payload;
}

export { apiRequest, clearStoredToken };

