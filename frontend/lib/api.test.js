import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiRequest } from "./api";

function makeStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  };
}

describe("apiRequest", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    global.window = { localStorage: makeStorage(), dispatchEvent: vi.fn() };
    global.localStorage = window.localStorage;
  });

  it("adds the stored bearer token and JSON body", async () => {
    localStorage.setItem("access_token", "token-123");
    global.fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: "1" }), { status: 200 }));

    await expect(apiRequest("/events", { method: "POST", body: { title: "Campus Event" } })).resolves.toEqual({ id: "1" });
    expect(fetch).toHaveBeenCalledWith("/api/backend/v1/events", expect.objectContaining({
      method: "POST",
      headers: expect.objectContaining({
        Authorization: "Bearer token-123",
        "Content-Type": "application/json",
      }),
      body: JSON.stringify({ title: "Campus Event" }),
    }));
  });

  it("throws the backend error and clears the token on 401", async () => {
    localStorage.setItem("access_token", "expired");
    global.fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: "authentication_error", message: "Token expired" }), { status: 401 }));

    await expect(apiRequest("/applications/me")).rejects.toMatchObject({ status: 401, code: "authentication_error", message: "Token expired" });
    expect(localStorage.getItem("access_token")).toBeNull();
  });
});
