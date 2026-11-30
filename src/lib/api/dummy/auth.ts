import type { DemoRole } from "@/lib/api/demo-roles";
import { API_BASE } from "@/lib/api/base-url";

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "::1", "0.0.0.0"]);

/** A deployed page must never send credentials to the visitor's own device. */
export function validateLoginConnection(apiBase: string, pageOrigin: string): void {
  const page = new URL(pageOrigin);
  const api = new URL(apiBase, page);
  if (!LOOPBACK_HOSTS.has(page.hostname) && LOOPBACK_HOSTS.has(api.hostname)) {
    throw new Error("Sign-in is unavailable because this site's server connection has not been configured. Please contact the site administrator.");
  }
  if (page.protocol === "https:" && api.protocol !== "https:") {
    throw new Error("Sign-in is unavailable because the server connection is not secure. Please contact the site administrator.");
  }
}

async function requestLogin(path: string, payload: Record<string, string>, expectedDemoRole?: DemoRole) {
  if (typeof window !== "undefined") {
    validateLoginConnection(API_BASE, window.location.origin);
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45_000);
  try {
    let res: Response;
    try {
      res = await fetch(`${API_BASE}/api/auth/${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
    } catch {
      throw new Error(controller.signal.aborted
        ? "The sign-in service took too long to respond. Please try again."
        : "Unable to reach the sign-in service. Please check your connection and try again.");
    }
    if (expectedDemoRole && !res.ok) {
      throw new Error(res.status === 403
        ? "Demo access is not enabled yet. Please try again later."
        : "This demo is temporarily unavailable. Please try again.");
    }
    if (res.status === 401 || res.status === 403) {
      throw new Error("Unable to sign in. Please check your user ID, password and selected role.");
    }
    if (!res.ok) throw new Error("The sign-in service is temporarily unavailable. Please try again.");
    const data: { token?: unknown; role?: unknown; farmer?: { name?: string } } = await res.json().catch(() => {
      throw new Error("The sign-in service returned an invalid response. Please try again.");
    });
    if (typeof data?.token !== "string" || !data.token.trim()) {
      throw new Error("The sign-in service returned an invalid response. Please try again.");
    }
    if (expectedDemoRole && data.role !== expectedDemoRole) {
      throw new Error("The demo service returned the wrong workspace. Please try again.");
    }
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("token", data.token);
      } catch {
        throw new Error("Your browser could not save your sign-in. Please allow site storage and try again.");
      }
    }
    return data;
  } finally {
    clearTimeout(timeout);
  }

}

export const loginUser = async (role: string, userId: string, password: string) => {
  const data = await requestLogin("login", { username: userId.trim(), password, role });
  return { role, userId: userId.trim(), name: data.farmer?.name || "Dummy User" };
};

export const loginDemo = async (role: DemoRole) => {
  await requestLogin("demo", { role }, role);
};
