"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, BarChart3, Beef, BookOpen, ChevronRight, ClipboardList, FileText, FlaskConical, HeartPulse, Home, LayoutGrid, Leaf, LogIn, ShieldCheck, Stethoscope, Syringe, Tractor, TrendingUp, TriangleAlert, Truck, Users } from "lucide-react";
import type { ReactNode } from "react";
import "./portal.css";

const workspaces = {
  farmer: { name: "Farmer workspace", short: "Farmer", initials: "FA", icon: Tractor, caption: "A healthier herd, every day.", items: [
    { label: "Home", path: "home", icon: Home }, { label: "My Farm", path: "my-farm", icon: Beef }, { label: "Treatments", path: "treatments", icon: Syringe }, { label: "Dispatch", path: "dispatch", icon: Truck }, { label: "Insights", path: "insights", icon: TrendingUp },
  ] },
  vet: { name: "Veterinary workspace", short: "Veterinarian", initials: "VT", icon: Stethoscope, caption: "Thoughtful care. Clear records.", items: [
    { label: "Home", path: "home", icon: Home }, { label: "Prescriptions", path: "prescriptions", icon: FileText }, { label: "Patients", path: "patients", icon: Users },
  ] },
  lab: { name: "Laboratory workspace", short: "Laboratory", initials: "LT", icon: FlaskConical, caption: "Evidence for every decision.", items: [
    { label: "Dashboard", path: "dashboard", icon: LayoutGrid }, { label: "Dispatches", path: "dispatches", icon: Truck }, { label: "Queue", path: "testing-queue", icon: FlaskConical }, { label: "Results", path: "results", icon: ClipboardList }, { label: "Reports", path: "reports", icon: BarChart3 },
  ] },
  admin: { name: "Research workspace", short: "Administrator", initials: "AD", icon: ShieldCheck, caption: "See the patterns. Connect the picture.", items: [
    { label: "Overview", path: "overview", icon: Home }, { label: "Regional analytics", path: "analytics", icon: BarChart3 }, { label: "Anomalies", path: "anomalies", icon: TriangleAlert }, { label: "Health × AMU", path: "health", icon: Activity }, { label: "Forecast & planning", path: "forecast", icon: TrendingUp }, { label: "Research workspace", path: "workspace", icon: BookOpen },
  ] },
};

export type PortalRole = keyof typeof workspaces;

export default function PortalShell({ role, children }: { role: PortalRole; children: ReactNode }) {
  const pathname = usePathname();
  const workspace = workspaces[role];
  const current = workspace.items.find(item => pathname.startsWith(`/${role}/${item.path}`));
  const WorkspaceIcon = workspace.icon;
  const renderLinks = (mobile = false) => workspace.items.map(item => {
    const active = current?.path === item.path;
    const Icon = item.icon;
    return <Link key={item.path} href={`/${role}/${item.path}`} aria-current={active ? "page" : undefined} className={active ? "portal-nav-active" : ""} title={item.label}><Icon size={mobile ? 20 : 19} strokeWidth={1.7} /><span>{mobile && role === "admin" ? ({ analytics: "Analytics", forecast: "Forecast", workspace: "Research", health: "Health" } as Record<string, string>)[item.path] || item.label : item.label}</span>{!mobile && active && <span className="portal-nav-marker" />}</Link>;
  });

  return <div className={`portal-shell portal-${role}`}>
    <a href="#portal-content" className="portal-skip">Skip to workspace</a>
    <aside className="portal-sidebar">
      <Link className="portal-brand" href="/" aria-label="PashuPramaan landing page"><span className="portal-brand-icon"><Beef size={29} strokeWidth={1.4} /></span><span><strong>PashuPramaan</strong><small lang="hi">पशु प्रमाण</small></span></Link>
      <div className="portal-workspace-label"><WorkspaceIcon size={17} /><span>{workspace.name}</span></div>
      <p className="portal-nav-label">WORKSPACE</p>
      <nav aria-label={`${workspace.short} navigation`} className="portal-side-nav">{renderLinks()}</nav>
      <div className="portal-sidebar-bottom"><div className="portal-sidebar-note"><Leaf size={22} strokeWidth={1.4} /><p>{workspace.caption}</p><span>Connected care. Traceable food.</span></div><Link href="/"><Home size={17} />Public homepage</Link><Link href="/login"><LogIn size={17} />Switch workspace</Link></div>
    </aside>
    <div className="portal-body">
      <header className="portal-topbar"><div className="portal-breadcrumb"><WorkspaceIcon size={18} /><span>{workspace.short}</span><ChevronRight size={13} /><strong>{current?.label ?? "State overview"}</strong></div><Link href="/" className="portal-mobile-brand"><Beef size={24} /><strong>PashuPramaan</strong></Link><div className="portal-account"><span className="portal-account-label">{workspace.name}</span><Link href="/login" className="portal-avatar" aria-label="Switch workspace">{workspace.initials}</Link></div></header>
      <main id="portal-content" tabIndex={-1} className="portal-main">{children}</main>
      <footer className="portal-footer"><span>PashuPramaan</span><span>Care. Clarity. Confidence.</span><Link href="/">About the platform</Link></footer>
    </div>
    <nav className="portal-mobile-nav" aria-label={`${workspace.short} mobile navigation`}>{renderLinks(true)}</nav>
  </div>;
}

export function WorkspaceWelcome({ eyebrow, title, description, children }: { eyebrow: string; title: string; description: string; children?: ReactNode }) {
  return <section className="workspace-welcome"><div><p className="workspace-eyebrow"><span />{eyebrow}</p><h1>{title}</h1><p className="workspace-description">{description}</p></div>{children && <div className="workspace-welcome-action">{children}</div>}<HeartPulse className="workspace-welcome-art" size={140} strokeWidth={.7} aria-hidden="true" /></section>;
}

export function WorkspaceState({ loading = false, onRetry }: { loading?: boolean; onRetry?: () => void }) {
  if (loading) return <div className="workspace-loading" role="status" aria-label="Loading workspace"><div /><div className="workspace-loading-grid"><div /><div /><div /></div><div className="workspace-loading-panel" /><span className="sr-only">Loading workspace…</span></div>;
  return <div className="workspace-error" role="alert"><span><TriangleAlert size={28} /></span><h2>We couldn’t load this workspace.</h2><p>Your session may have expired, or the service may be unavailable. Try again or sign in to continue.</p><div>{onRetry && <button onClick={onRetry}>Try again</button>}<Link href="/login">Go to login</Link></div></div>;
}
