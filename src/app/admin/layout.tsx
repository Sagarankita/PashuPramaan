"use client";
import React, { useState, createContext, useContext } from "react";
import { useRouter } from "next/navigation";
import PortalShell from "@/components/layout/PortalShell";
import { SAVED_INSIGHTS_INIT, SavedInsight, TabId } from "@/components/admin/AdminShared";
import ReactQueryProvider from "@/providers/ReactQueryProvider";

type AdminContextType = {
  savedInsights: SavedInsight[];
  setSavedInsights: React.Dispatch<React.SetStateAction<SavedInsight[]>>;
  navigateAnomaly: string | null;
  setNavigateAnomaly: React.Dispatch<React.SetStateAction<string | null>>;
  anomaliesStatusFilter: string;
  setAnomaliesStatusFilter: React.Dispatch<React.SetStateAction<string>>;
  anomaliesMedicineFilter: string;
  setAnomaliesMedicineFilter: React.Dispatch<React.SetStateAction<string>>;
  analyticsMetricFilter: string;
  setAnalyticsMetricFilter: React.Dispatch<React.SetStateAction<string>>;
  analyticsStateFilter: string;
  setAnalyticsStateFilter: React.Dispatch<React.SetStateAction<string>>;
  handleNavigate: (tab: TabId, filters?: { status?: string; medicine?: string; metric?: string; state?: string }) => void;
  saveInsight: (ins: SavedInsight) => void;
  openAnalysis: (anomalyId: string) => void;
};

const AdminContext = createContext<AdminContextType | null>(null);
export const useAdmin = () => {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdmin must be used within AdminProvider");
  return ctx;
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  const [savedInsights, setSavedInsights] = useState<SavedInsight[]>(SAVED_INSIGHTS_INIT);
  const [navigateAnomaly, setNavigateAnomaly] = useState<string|null>(null);
  const [anomaliesStatusFilter, setAnomaliesStatusFilter] = useState<string>("All");
  const [anomaliesMedicineFilter, setAnomaliesMedicineFilter] = useState<string>("All Medicines");
  const [analyticsMetricFilter, setAnalyticsMetricFilter] = useState<string>("AMU");
  const [analyticsStateFilter, setAnalyticsStateFilter] = useState<string>("All States");

  const saveInsight = (ins: SavedInsight) => {
    setSavedInsights(prev => {
      if (prev.some(p => p.linkedAnomalyId === ins.linkedAnomalyId && ins.linkedAnomalyId)) return prev;
      return [ins, ...prev];
    });
  };

  const openAnalysis = (anomalyId: string) => {
    setNavigateAnomaly(anomalyId);
    setAnomaliesStatusFilter("All");
    setAnomaliesMedicineFilter("All Medicines");
    router.push("/admin/anomalies");
  };

  const handleNavigate = (tab: TabId, filters?: { status?: string; medicine?: string; metric?: string; state?: string }) => {
    if (tab === "anomalies") {
      setAnomaliesStatusFilter(filters?.status ?? "All");
      setAnomaliesMedicineFilter(filters?.medicine ?? "All Medicines");
      setNavigateAnomaly(null);
    } else if (tab === "analytics") {
      setAnalyticsMetricFilter(filters?.metric ?? "AMU");
      setAnalyticsStateFilter(filters?.state ?? "All States");
    } else {
      setNavigateAnomaly(null);
    }
    router.push(`/admin/${tab}`);
  };

  return (
    <ReactQueryProvider>
    <AdminContext.Provider value={{
      savedInsights, setSavedInsights,
      navigateAnomaly, setNavigateAnomaly,
      anomaliesStatusFilter, setAnomaliesStatusFilter,
      anomaliesMedicineFilter, setAnomaliesMedicineFilter,
      analyticsMetricFilter, setAnalyticsMetricFilter,
      analyticsStateFilter, setAnalyticsStateFilter,
      handleNavigate, saveInsight, openAnalysis
    }}>
      <PortalShell role="admin">{children}</PortalShell>
    </AdminContext.Provider>
    </ReactQueryProvider>
  );
}
