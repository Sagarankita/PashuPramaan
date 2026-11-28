import { API_BASE } from "@/lib/api/base-url";
import { getToken } from "./auth-utils";

export const getVetDashboard = async () => {
  const token = getToken();
  const res = await fetch(`${API_BASE}/api/vet/dashboard`, {
    method: "GET",
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (!res.ok) {
    throw new Error("Unable to load the veterinary workspace. Please sign in and try again.");
  }
  const data = await res.json();
  if (!data?.vet?.name || !data?.workload) {
    throw new Error("The veterinary dashboard response is incomplete.");
  }
  return data;
};
