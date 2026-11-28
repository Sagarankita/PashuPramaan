import { afterEach, describe, expect, it, vi } from "vitest";
import { getVetDashboard } from "./vet-dashboard";

afterEach(() => vi.unstubAllGlobals());

describe("veterinary dashboard response handling", () => {
  it("rejects expired-session responses instead of returning them as dashboard data", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ detail: "Unauthorized" }), { status: 401 })));
    await expect(getVetDashboard()).rejects.toThrow("Please sign in");
  });

  it("rejects an incomplete success response before the page dereferences vet.name", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ workload: {} }))));
    await expect(getVetDashboard()).rejects.toThrow("incomplete");
  });

  it("preserves a valid dashboard response", async () => {
    const payload = { vet: { name: "Demo veterinarian" }, workload: { awaiting_signature: 3 }, attention_items: [] };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify(payload))));
    await expect(getVetDashboard()).resolves.toEqual(payload);
  });
});
