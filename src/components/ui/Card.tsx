import * as React from "react";

export function Card({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`ui-card bg-[var(--color-surface)] rounded-2xl border border-[var(--color-border)] p-5 sm:p-6 shadow-[0_3px_0_#e5eadf80,0_9px_24px_#243b2710] ${className || ""}`} {...props}>
      {children}
    </div>
  );
}
