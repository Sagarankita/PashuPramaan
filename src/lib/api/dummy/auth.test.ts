import { afterEach, describe, expect, it, vi } from "vitest";
import { loginUser, validateLoginConnection } from "./auth";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("mobile deployment connection", () => {
  it.each(["http://localhost:8000", "http://127.0.0.1:8000", "http://[::1]:8000", "http://0.0.0.0:8000"])("rejects a device-local backend from a deployed site: %s", api => {
    expect(() => validateLoginConnection(api, "https://pashupramaan.example")).toThrow("not been configured");
  });

  it("rejects a mixed-content login connection", () => {
    expect(() => validateLoginConnection("http://api.example", "https://app.example")).toThrow("not secure");
  });

  it.each([
    ["http://localhost:8000", "http://localhost:3000"],
    ["https://api.example", "https://app.example"],
    ["/backend", "https://app.example"],
  ])("allows a reachable connection configuration: %s", (api, page) => {
    expect(() => validateLoginConnection(api, page)).not.toThrow();
  });
});

describe("login requests", () => {
  it("stores a valid token and preserves password input", async () => {
    const setItem = vi.fn();
    vi.stubGlobal("window", { location: { origin: "http://localhost:3000" } });
    vi.stubGlobal("localStorage", { setItem });
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ token: "demo-token" }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(loginUser("farmer", " farmer01 ", " demo ")).resolves.toMatchObject({ role: "farmer", userId: "farmer01" });
    expect(setItem).toHaveBeenCalledWith("token", "demo-token");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ username: "farmer01", password: " demo ", role: "farmer" });
  });

  it("returns a useful error when the backend rejects sign-in", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ detail: "Invalid credentials" }, { status: 401 })));
    await expect(loginUser("farmer", "farmer01", "demo")).rejects.toThrow("check your user ID");
  });

  it("reports unreachable backend errors", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    await expect(loginUser("farmer", "farmer01", "demo")).rejects.toThrow("Unable to reach");
  });

  it.each([{}, { token: null }, { token: "" }])("rejects malformed success responses: %j", async response => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(response)));
    await expect(loginUser("farmer", "farmer01", "demo")).rejects.toThrow("invalid response");
  });

  it("stops waiting when the sign-in service does not respond", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn((_url: string, options: RequestInit) => new Promise<Response>((_resolve, reject) => {
      options.signal?.addEventListener("abort", () => reject(new Error("Aborted")));
    })));
    const result = expect(loginUser("farmer", "farmer01", "demo")).rejects.toThrow("too long");
    await vi.advanceTimersByTimeAsync(45_000);
    await result;
  });
});
