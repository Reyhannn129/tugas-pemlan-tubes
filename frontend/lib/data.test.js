import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { fetchPortalData } from "./data";

describe("fetchPortalData", () => {
  beforeEach(() => {
    global.window = {};
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete global.window;
  });

  it("returns live backend data when the portal endpoint succeeds", async () => {
    global.fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      events: [{ id: "event-live", title: "Live Event" }],
      recruitments: [{ id: "recruitment-live", title: "Live Recruitment" }],
    }), { status: 200 }));

    await expect(fetchPortalData()).resolves.toEqual({
      data: {
        events: [{ id: "event-live", title: "Live Event" }],
        recruitments: [{ id: "recruitment-live", title: "Live Recruitment" }],
      },
      source: "api",
      errorMessage: null,
    });
    expect(fetch).toHaveBeenCalledWith("/api/backend/v1/portal", { cache: "no-store" });
  });

  it("labels the demo fallback when the backend request fails", async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error("backend unavailable"));

    const result = await fetchPortalData();

    expect(result.source).toBe("sample");
    expect(result.data.events.length).toBeGreaterThan(0);
    expect(result.data.recruitments.length).toBeGreaterThan(0);
    expect(result.errorMessage).toMatch(/Backend belum terhubung/i);
  });
});
