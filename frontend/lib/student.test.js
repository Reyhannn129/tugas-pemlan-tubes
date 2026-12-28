import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiRequest } from "./api";
import {
  getEvent,
  isRegistrationActive,
  registerForEvent,
  submitApplication,
  listNotifications,
  markNotificationRead,
} from "./student";
vi.mock("./api", () => ({ apiRequest: vi.fn() }));

beforeEach(() => apiRequest.mockClear());

describe("student API helpers", () => {
  it("builds event detail request", async () => {
    apiRequest.mockResolvedValue({ id: "event-1" });
    await getEvent("event-1");
    expect(apiRequest).toHaveBeenCalledWith("/events/event-1");
  });

  it("sends application JSON payload", async () => {
    apiRequest.mockResolvedValue({ id: "application-1" });
    await submitApplication("recruitment-1", { division_id: "division-1", motivation: "Motivasi cukup panjang" });
    expect(apiRequest).toHaveBeenCalledWith("/recruitments/recruitment-1/applications", {
      method: "POST",
      body: { division_id: "division-1", motivation: "Motivasi cukup panjang" },
    });
  });

  it("sends event registration form payload", async () => {
    apiRequest.mockResolvedValue({ id: "registration-1" });
    const details = { phone: "+6281234567890", faculty: "Fakultas Ilmu Komputer", motivation: "Ingin mengikuti event ini." };
    await registerForEvent("event-1", details);
    expect(apiRequest).toHaveBeenCalledWith("/events/event-1/registrations", { method: "POST", body: details });
  });

  it("only treats registered status as active", () => {
    expect(isRegistrationActive({ status: "registered" })).toBe(true);
    expect(isRegistrationActive({ status: "cancelled" })).toBe(false);
  });


  it("marks a notification read", async () => {
    apiRequest.mockResolvedValue({ id: "notification-1" });
    await listNotifications();
    await markNotificationRead("notification-1");
    expect(apiRequest).toHaveBeenNthCalledWith(1, "/notifications");
    expect(apiRequest).toHaveBeenNthCalledWith(2, "/notifications/notification-1/read", { method: "PATCH" });
  });
});
