"use client";

import type { ReactNode } from "react";
import PortalShell from "@/components/layout/PortalShell";
import ReactQueryProvider from "@/providers/ReactQueryProvider";

export default function VetLayout({ children }: { children: ReactNode }) {
  return (
    <ReactQueryProvider>
      <PortalShell role="vet">{children}</PortalShell>
    </ReactQueryProvider>
  );
}
