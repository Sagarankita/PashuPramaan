import { API_BASE } from "@/lib/api/base-url";
import { getToken } from "./auth-utils";
import type { AnimalItem } from "@/components/farmer/AnimalTable";
import type { ComponentProps } from "react";
import type { RecentActivityList } from "@/components/farmer/RecentActivityList";

export interface SpeciesCount {
  species: string;
  count: number;
  healthy_count: number;
  under_treatment_count: number;
  waiting_count: number;
}

/** GET /api/farmer/animals; `type` is production type, not species. */
export interface FarmAnimal extends AnimalItem {
  species?: string;
  breed?: string;
}

export interface FarmAnimalsResponse {
  summary: { all_count: number; under_treatment_count: number };
  items: Array<FarmAnimal & { species: string; breed: string }>;
}

export interface FarmDetail {
  farm: {
    name: string;
    status: string;
    total_animals: number;
    cows_count: number;
    buffaloes_count: number;
    goats_count: number;
    under_treatment_count: number;
  };
  species_overview: SpeciesCount[];
  animals: FarmAnimal[];
  recent_activity: ComponentProps<typeof RecentActivityList>["activities"];
}

export async function getFarmDetail(): Promise<FarmDetail> {
  const token = getToken();
  const res = await fetch(`${API_BASE}/api/farmer/animals`, {
    headers: { "Authorization": `Bearer ${token}` }
  });
  const data: FarmAnimalsResponse = await res.json();
  const animals = data.items ?? [];
  const speciesOverview: SpeciesCount[] = [
    { key: "Cow", label: "Cows" },
    { key: "Buffalo", label: "Buffaloes" },
    { key: "Goat", label: "Goats" },
  ].map(({ key, label }) => {
    const group = animals.filter(animal => animal.species === key);
    return {
      species: label,
      count: group.length,
      healthy_count: group.filter(animal => animal.status === "healthy").length,
      under_treatment_count: group.filter(animal => animal.status === "under_treatment").length,
      waiting_count: group.filter(animal => animal.status === "waiting").length,
    };
  });
  
  return {
    farm: {
      name: "Shree Krishna Dairy",
      status: "GOOD",
      total_animals: data.summary?.all_count || 0,
      cows_count: speciesOverview[0].count,
      buffaloes_count: speciesOverview[1].count,
      goats_count: speciesOverview[2].count,
      under_treatment_count: data.summary?.under_treatment_count || 0
    },
    species_overview: speciesOverview,
    animals,
    recent_activity: []
  };
}
