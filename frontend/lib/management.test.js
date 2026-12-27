import { beforeEach, describe, expect, it, vi } from "vitest";

import { createEvent, announceRecruitment, updateApplicationStatus, setRecruitmentQuota, listMyUkm } from "./management";

vi.mock("./api", () => ({ apiRequest: vi.fn() }));
import { apiRequest } from "./api";

beforeEach(() => apiRequest.mockClear());
describe("management API helpers", () => {
  it("sends event creation payload", async () => {
    apiRequest.mockResolvedValue({ id: "event-1" });
    const payload = { ukm_id: "ukm-1", title: "Event", starts_at: "2027-01-01T10:00:00Z", deadline: "2026-12-30T10:00:00Z", quota: 10 };
    await createEvent(payload);
    expect(apiRequest).toHaveBeenCalledWith("/events", { method: "POST", body: payload });
  });

  it("uses existing recruitment moderation paths", async () => {
    apiRequest.mockClear();
    apiRequest.mockResolvedValue({});
    await announceRecruitment("recruitment-1");
    await updateApplicationStatus("application-1", "diterima");
    await setRecruitmentQuota("recruitment-1", "division-1", 12);
    expect(apiRequest).toHaveBeenNthCalledWith(1, "/recruitments/recruitment-1/announce", { method: "POST" });
    expect(apiRequest).toHaveBeenNthCalledWith(2, "/applications/application-1/status", { method: "PATCH", body: { status: "diterima" } });
    expect(apiRequest).toHaveBeenNthCalledWith(3, "/recruitments/recruitment-1/divisions/division-1?quota=12", { method: "PUT" });
  });

  it("loads management detail and report endpoints", async () => {
    apiRequest.mockResolvedValue({});
    const { listEventRegistrations, setRecruitmentQuota, getReportSummary, listApplicationEvaluations, getDocumentDownload } = await import("./management");
    await listEventRegistrations("event-1");
    await setRecruitmentQuota("recruitment-1", "division-1", 12);
    await getReportSummary();
    await listApplicationEvaluations("application-1");
    await getDocumentDownload("document-1");
    expect(apiRequest).toHaveBeenNthCalledWith(1, "/events/event-1/registrations");
    expect(apiRequest).toHaveBeenNthCalledWith(2, "/recruitments/recruitment-1/divisions/division-1?quota=12", { method: "PUT" });
    expect(apiRequest).toHaveBeenNthCalledWith(3, "/reports/summary");
    expect(apiRequest).toHaveBeenNthCalledWith(4, "/applications/application-1/evaluations");
    expect(apiRequest).toHaveBeenNthCalledWith(5, "/documents/document-1/download");
  });

  it("loads UKM assigned to the current manager", async () => {
    apiRequest.mockResolvedValue([]);
    await listMyUkm();
    expect(apiRequest).toHaveBeenCalledWith("/ukm/mine");
  });
});
