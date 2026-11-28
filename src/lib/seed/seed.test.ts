import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { store } from "./store";
import { getFarmDetail } from "@/lib/api/dummy/farm-detail";
import { getFarmerDashboard } from "@/lib/api/dummy/farmer-dashboard";
import { getTreatments, getTreatmentDetail } from "@/lib/api/dummy/treatments";
import { getDispatches, getDispatchDetail } from "@/lib/api/dummy/dispatch";
import { getPrescriptionsList } from "@/lib/api/dummy/vet-prescriptions";
import { getVetDashboard } from "@/lib/api/dummy/vet-dashboard";
import { getPrescriptionForSigning } from "@/lib/api/dummy/vet-sign-flow";
import { getVetPatients } from "@/lib/api/dummy/vet-patients";
import { fetchTestingQueue } from "@/lib/api/dummy/lab-testing";
import { fetchLabResults } from "@/lib/api/dummy/lab-results";
import { fetchLabReports } from "@/lib/api/dummy/lab-reports";
import { fetchLabDispatches } from "@/lib/api/dummy/lab-dispatches";
import apiResponses from "./fixtures/fastapi-responses.json";

// The integrated adapters fetch FastAPI; unit tests must not depend on a running
// API, local login state or a mutable database. These are demo API snapshots.
vi.mock("@/lib/api/dummy/auth-utils", () => ({ getToken: () => "test-token" }));

beforeEach(() => {
  const responses: Record<string, unknown> = apiResponses;
  vi.stubGlobal("fetch", vi.fn<typeof fetch>(async input => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
    if (!(url.pathname in responses)) throw new Error(`Unmocked API request: ${url.pathname}`);
    return Response.json(responses[url.pathname]);
  }));
});

afterEach(() => vi.unstubAllGlobals());

const duplicates = (ids: string[]): string[] => ids.filter((id, i) => ids.indexOf(id) !== i);

describe("canonical ids", () => {
  it("has one row per id in every collection", () => {
    const state = store.getState();
    expect(duplicates(state.farms.map((f) => f.id))).toEqual([]);
    expect(duplicates(state.animals.map((a) => a.id))).toEqual([]);
    expect(duplicates(state.prescriptions.map((p) => p.id))).toEqual([]);
    expect(duplicates(state.treatments.map((t) => t.id))).toEqual([]);
    expect(duplicates(state.farmerDispatches.map((d) => d.id))).toEqual([]);
    expect(duplicates(state.labSamples.map((s) => s.dispatchId))).toEqual([]);
    expect(duplicates(state.labSamples.map((s) => s.sampleId))).toEqual([]);
    expect(duplicates(state.adminAnomalies.map((a) => a.id))).toEqual([]);
  });

  it("resolves every reference to a real row", () => {
    const state = store.getState();
    const farmIds = state.farms.map((f) => f.id);
    const animalIds = state.animals.map((a) => a.id);
    const rxIds = state.prescriptions.map((p) => p.id);
    const treatmentIds = state.treatments.map((t) => t.id);
    const dispatchIds = state.farmerDispatches.map((d) => d.id);

    state.animals.forEach((animal) => expect(farmIds).toContain(animal.farmId));
    state.healthEvents.forEach((event) => expect(animalIds).toContain(event.animalId));
    state.prescriptions.forEach((rx) => {
      expect(farmIds).toContain(rx.farmId);
      expect(animalIds).toContain(rx.animalId);
    });
    state.treatments.forEach((treatment) => {
      expect(animalIds).toContain(treatment.animalId);
      expect(farmIds).toContain(treatment.farmId);
      if (treatment.prescriptionId) expect(rxIds).toContain(treatment.prescriptionId);
    });
    state.farmerDispatches.forEach((dispatch) => {
      expect(animalIds).toContain(dispatch.animalId);
      if (dispatch.treatmentId) expect(treatmentIds).toContain(dispatch.treatmentId);
      if (dispatch.labDispatchId) expect(store.getLabSample(dispatch.labDispatchId)).toBeDefined();
    });
    state.prescriptionOptions.forEach((option) => {
      if (option.prescriptionId) expect(rxIds).toContain(option.prescriptionId);
    });
    state.labSamples.forEach((sample) => {
      if (sample.farmId) expect(farmIds).toContain(sample.farmId);
      if (sample.animalId) expect(animalIds).toContain(sample.animalId);
      if (sample.farmerDispatchId) expect(dispatchIds).toContain(sample.farmerDispatchId);
    });
  });
});

describe("farmer adapters", () => {
  it("shows MP-104 as a Buffalo under treatment", async () => {
    const farm = await getFarmDetail();
    const mp104 = farm.animals.find((a) => a.id === "MP-104");
    expect(mp104).toMatchObject({ species: "Buffalo", type: "Dairy", status: "under_treatment" });
    expect(farm.farm.name).toBe("Shree Krishna Dairy");
  });

  it("keeps home counts and species overview in step with the roster", async () => {
    const farm = await getFarmDetail();
    const dashboard = await getFarmerDashboard();

    expect(dashboard.farm.animal_count).toBe(farm.farm.total_animals);
    expect(dashboard.farm.under_treatment_count).toBe(farm.farm.under_treatment_count);
    expect(
      dashboard.farm.clear_count + dashboard.farm.under_treatment_count + dashboard.farm.waiting_count,
    ).toBe(dashboard.farm.animal_count);

    const rosterUnderTreatment = farm.animals.filter((a) => a.status === "under_treatment").length;
    expect(farm.farm.under_treatment_count).toBe(rosterUnderTreatment);
    expect(
      farm.species_overview.reduce((sum, row) => sum + row.under_treatment_count, 0),
    ).toBe(rosterUnderTreatment);
  });

  it("counts each species from its returned care statuses rather than its production type", async () => {
    const farm = await getFarmDetail();
    expect(farm.species_overview).toEqual([
      { species: "Cows", count: 3, healthy_count: 2, under_treatment_count: 0, waiting_count: 1 },
      { species: "Buffaloes", count: 6, healthy_count: 3, under_treatment_count: 1, waiting_count: 2 },
      { species: "Goats", count: 2, healthy_count: 2, under_treatment_count: 0, waiting_count: 0 },
    ]);
    expect(farm.farm).toMatchObject({ cows_count: 3, buffaloes_count: 6, goats_count: 2 });
  });

  it("names the low medicine instead of 'Medicine A'", async () => {
    const dashboard = await getFarmerDashboard();
    const medicine = dashboard.attention_items.find((item) => item.type === "medicine");
    expect(medicine?.title).toBe("Oxytetracycline");
  });

  it("opens each treatment on its own animal", async () => {
    const { items } = await getTreatments();
    expect(items.find((t) => t.id === "trt-1")).toMatchObject({ animal_flock: "MP-104", species: "Buffalo" });

    const trt2 = await getTreatmentDetail("trt-2");
    expect(trt2.animal_id).toBe("Flock P-01");
    expect(trt2.species).toBe("Poultry");
  });

  it("keeps dispatch counts consistent with the integrated list endpoint", async () => {
    const { items, summary } = await getDispatches();
    // FastAPI intentionally excludes the short legacy seed IDs from this list.
    expect(items.every(dispatch => dispatch.id.length > 7)).toBe(true);
    expect(summary.under_withdrawal).toBe(items.filter((d) => d.status === "withdrawal").length);
  });

  it("preserves a withdrawal dispatch's missing assay values and passport fields", async () => {
    const detail = await getDispatchDetail("DSP-024");
    const response = apiResponses["/api/farmer/dispatch/DSP-024"];
    expect(detail.status).toBe("withdrawal");
    expect(detail.mrlMeasuredPpm).toBeNull();
    expect(detail.mrlPermittedPpm).toBeNull();
    expect(detail.passport_id).toBe(response.passport_id);
    expect(detail.qr_data).toBe(response.qr_data);
    expect(detail.timeline.find(step => step.status === "current")?.label).toBe("Withdrawal");
  });

  it("uses the lab verification timeline for a pending dispatch without adding assay values", async () => {
    const response = { ...apiResponses["/api/farmer/dispatch/DSP-024"], status: "lab_pending" };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(response)));
    const detail = await getDispatchDetail("DSP-024");
    expect(detail.status).toBe("lab_pending");
    expect(detail.mrlMeasuredPpm).toBeNull();
    expect(detail.mrlPermittedPpm).toBeNull();
    expect(detail.timeline.find(step => step.status === "current")?.label).toBe("Lab Verification");
  });
});

describe("vet adapters", () => {
  it("provides the raw statuses used by every prescription filter", async () => {
    const { items, summary } = await getPrescriptionsList();
    expect(items).toHaveLength(summary.all_count);
    expect(items.filter(item => item.status === "SIGN_REQUIRED")).toHaveLength(summary.awaiting_signature_count);
    expect(items.filter(item => item.status === "UNSIGNED_EMERGENCY")).toHaveLength(summary.unsigned_emergency_count);
    expect(items.filter(item => item.status === "SIGNED" || item.status === "COUNTERSIGNED")).toHaveLength(summary.signed_count);
    expect(items.filter(item => item.status === "VOIDED")).toHaveLength(summary.voided_count);
  });

  it("keeps Rx-207 an unsigned emergency everywhere", async () => {
    const list = await getPrescriptionsList();
    const rx207 = list.items.find((item) => item.rx_id === "Rx-207");
    expect(rx207?.status_badges[0].text).toBe("UNSIGNED EMERGENCY");
    expect(list.summary.unsigned_emergency_count).toBe(1);

    const dashboard: typeof apiResponses["/api/vet/dashboard"] = await getVetDashboard();
    expect(dashboard.workload.unsigned_emergency).toBe(1);
    expect(dashboard.alerts).toHaveLength(1);
    expect(dashboard.alerts[0].animal_flock).toBe("Flock P-01");
  });

  it("agrees on Rx-205's animal across dashboard, list and sign flow", async () => {
    const list = await getPrescriptionsList();
    const dashboard: typeof apiResponses["/api/vet/dashboard"] = await getVetDashboard();
    const signFlow = await getPrescriptionForSigning("Rx-205");

    expect(list.items.find((i) => i.rx_id === "Rx-205")?.animal_flock).toBe("MP-118");
    // FastAPI embeds attention items, not a second prescriptions list.
    expect(dashboard.attention_items.find((item) => item.id === "Rx-205")?.title).toContain("MP-118");
    expect(signFlow.animal).toBe("MP-118");
  });

  it("branches the sign flow on the prescription", async () => {
    const rx208 = await getPrescriptionForSigning("Rx-208");
    expect(rx208).toMatchObject({
      rx_id: "Rx-208",
      farm: "Shree Krishna Dairy",
      animal: "MP-104",
      requires_stewardship_notice: false,
    });
    expect(rx208.prescription.drug).toBe("Oxytetracycline");

    const rx205 = await getPrescriptionForSigning("Rx-205");
    expect(rx205.prescription.drug).toBe("Enrofloxacin");
    expect(rx205.requires_stewardship_notice).toBe(true);
  });

  it("preserves the flock's care status when its follow-up badge takes priority", async () => {
    const patients = await getVetPatients();
    const flock = patients.items.find((p) => p.id === "Flock P-01");
    expect(flock?.care_status).toBe("UNDER_TREATMENT");
    expect(flock?.follow_up_due).toBe(true);
    expect(flock?.status.text).toBe("Follow-up Due");
    expect(patients.summary.under_treatment_count).toBe(2);
  });
});

describe("lab adapters", () => {
  it("preserves the reports envelope, including an empty items collection", async () => {
    const reports = await fetchLabReports();
    expect(reports.summary).toEqual(apiResponses["/api/lab/reports"].summary);
    expect(reports.items).toEqual(apiResponses["/api/lab/reports"].items);
    expect(Array.isArray(reports)).toBe(false);
    expect(Array.isArray(reports.items)).toBe(true);
  });

  it("never lists a sample as both awaiting receipt and ready", async () => {
    const queue = await fetchTestingQueue();
    const awaiting = queue.awaiting.map((a) => a.id);
    const ready = queue.ready.map((r) => r.id);
    expect(awaiting.filter((id) => ready.includes(id))).toEqual([]);
    expect(awaiting).toContain("MEAT-2026-00091");
    expect(ready).not.toContain("MEAT-2026-00091");
  });

  it("keeps the milk lot on the bench instead of cleared", async () => {
    const results = await fetchLabResults();
    const { items: reports } = await fetchLabReports();
    const dispatches = await fetchLabDispatches();

    expect(results.map((r) => r.id)).not.toContain("MLK-2026-00124");
    expect(reports.map((r) => r.id)).not.toContain("MLK-2026-00124");
    expect(dispatches.find((d) => d.id === "MLK-2026-00124")?.status).toBe("TESTING");
  });

  it("tells one story per lot across dispatches, results and reports", async () => {
    const dispatches = await fetchLabDispatches();
    const results = await fetchLabResults();
    const { items: reports } = await fetchLabReports();

    results.forEach((result) => {
      const dispatch = dispatches.find((d) => d.id === result.id);
      expect(dispatch, `${result.id} missing from dispatches`).toBeDefined();
      expect(dispatch!.sample).toBe(result.sample);
      expect(dispatch!.source).toBe(result.source);
    });

    reports.forEach((report) => {
      const result = results.find((r) => r.id === report.id);
      expect(result, `${report.id} has a report but no result row`).toBeDefined();
      expect(report.sample).toBe(result!.sample);
    });
  });
});

describe("admin data", () => {
  it("joins the Meena Poultry anomaly to the vet's poultry farm", () => {
    const a002 = store.getState().adminAnomalies.find((row) => row.id === "A002");
    expect(a002?.healthEvent).toBe("Gumboro (IBD)");
    expect(a002?.farm).toBe("Meena Poultry");
    expect(store.getFarm(a002!.farmId!)?.name).toBe("Meena Poultry");
  });
});
