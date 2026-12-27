import { describe, expect, it } from "vitest";

import { getPortalAction } from "./portal-actions";

describe("portal actions", () => {
  it("keeps registration actions for students and guests", () => {
    expect(getPortalAction(null, "event", "event-1")).toEqual({ label: "Daftar event", href: null });
    expect(getPortalAction("student", "recruitment", "recruitment-1")).toEqual({ label: "Daftar sekarang", href: null });
  });

  it("sends UKM managers to the selected resource in management", () => {
    expect(getPortalAction("ukm_admin", "event", "event-1")).toEqual({ label: "Kelola event", href: "/manage?tab=advanced&eventId=event-1" });
    expect(getPortalAction("admin", "recruitment", "recruitment-1")).toEqual({ label: "Kelola recruitment", href: "/manage?tab=advanced&recruitmentId=recruitment-1" });
  });
});
