import { describe, expect, it } from "vitest";

import { resolveManagementSelection } from "./management-selection";

describe("management selection", () => {
  it("reports an event outside the manager's UKM instead of falling back", () => {
    expect(resolveManagementSelection("event-foreign", [{ id: "event-owned" }], "Event")).toEqual({
      id: "",
      error: "Event ini bukan bagian dari UKM yang Anda kelola",
    });
  });

  it("selects the requested owned resource", () => {
    expect(resolveManagementSelection("event-owned", [{ id: "event-owned" }], "Event")).toEqual({
      id: "event-owned",
      error: "",
    });
  });
});
