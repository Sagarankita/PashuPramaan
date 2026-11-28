"use client";

import type { ReactNode } from "react";
import PortalShell from "@/components/layout/PortalShell";
import ReactQueryProvider from "@/providers/ReactQueryProvider";

export default function LabLayout({ children }: { children: ReactNode }) {
  return (
    <ReactQueryProvider>
      <PortalShell role="lab">{children}</PortalShell>
    </ReactQueryProvider>
  );
}
