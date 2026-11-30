"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Beef, Stethoscope, FlaskConical, Landmark, LoaderCircle } from "lucide-react";
import { Select, SelectOption } from "@/components/ui/Select";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { DEMO_ROLES, type DemoRole } from "@/lib/api/demo-roles";
import { loginDemo, loginUser } from "@/lib/api/dummy/auth";

const DEMO_ICONS = { farmer: Beef, vet: Stethoscope, lab: FlaskConical, admin: Landmark };

const ROLE_OPTIONS: SelectOption[] = [
  { label: "Farmer / Animal Owner", value: "farmer" },
  { label: "Veterinarian / Vet Officer", value: "vet" },
  { label: "Administrator / Inspector", value: "admin" },
  { label: "Lab Technician", value: "lab" },
];

export default function LoginPage() {
  const router = useRouter();
  
  const [role, setRole] = React.useState<string>("");
  const [userId, setUserId] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(false);
  const loginInFlight = React.useRef(false);
  const [activeDemo, setActiveDemo] = React.useState<DemoRole | null>(null);
  const [loginError, setLoginError] = React.useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loginInFlight.current || !role || !userId.trim() || !password) return;

    loginInFlight.current = true;

    setLoginError(null);
    setIsLoading(true);
    try {
      await loginUser(role, userId, password);
      
      if (role === "farmer") {
        router.push("/farmer/home");
      } else if (role === "vet") {
        router.push("/vet/home");
      } else if (role === "admin") {
        router.push("/admin/overview");
      } else if (role === "lab") {
        router.push("/lab/dashboard");
      }
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : "Unable to sign in. Please try again.");
    } finally {
      loginInFlight.current = false;
      setIsLoading(false);
    }
  };

  const handleDemoLogin = async (demoRole: DemoRole, href: string) => {
    if (loginInFlight.current) return;
    loginInFlight.current = true;
    setActiveDemo(demoRole);
    setLoginError(null);
    setIsLoading(true);
    try {
      await loginDemo(demoRole);
      // A fresh document discards pending requests and cached data from an old session.
      window.location.assign(href);
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : "Unable to open the demo. Please try again.");
      loginInFlight.current = false;
      setIsLoading(false);
      setActiveDemo(null);
    }
  };

  return (
    <div className="min-h-screen relative flex flex-col items-center justify-center p-4">
      {/* Background with cream overlay wash */}
      <div className="absolute inset-0 z-0">
        {/* Layer 1: Cow photograph */}
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: 'url("/images/cow_background.jpeg")' }}
        />
        {/* Layer 2: Cream/green translucent overlay */}
        {/* Using the cream background color with opacity, plus a hint of the primary green color for tint */}
        <div className="absolute inset-0 bg-[var(--color-bg)] opacity-80" />
        <div className="absolute inset-0 bg-[var(--color-primary)] opacity-10 mix-blend-multiply" />
      </div>

      {/* Login Card */}
      <div className="relative z-10 w-full max-w-[480px] bg-[var(--color-surface)] rounded-2xl p-5 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.06)]">
        
        {/* Header section */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-12 h-12 bg-[var(--color-primary)] rounded-full flex items-center justify-center text-white mb-4">
            <Beef size={24} />
          </div>
          
          <div className="text-[10px] font-bold tracking-widest text-[var(--color-primary)] uppercase mb-1">
            PASHUPRAMAAN
          </div>
          <h1 className="text-3xl font-display text-[var(--color-primary-dark)] mb-2">
            Login
          </h1>
          <p className="text-sm text-[var(--color-text-muted)]">
            Enter your credentials to access your account
          </p>
        </div>

        {loginError && (
          <p role="alert" className="mb-5 rounded-lg border border-[var(--status-high-text)]/20 bg-[var(--status-high-bg)] px-3 py-3 text-sm leading-relaxed text-[var(--status-high-text)]">
            {loginError}
          </p>
        )}

        {/* Form section */}
        <form onSubmit={handleLogin} className="space-y-4" aria-busy={isLoading}>
          <div className="space-y-1.5 relative z-50">
            <label className="block text-xs font-semibold text-[var(--color-text)]">
              Select your role
            </label>
            <Select 
              options={ROLE_OPTIONS} 
              value={role} 
              onChange={setRole} 
              placeholder="Select Role"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="login-user-id" className="block text-xs font-semibold text-[var(--color-text)]">
              User ID
            </label>
            <Input 
              id="login-user-id"
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              type="text" 
              placeholder="Enter User ID" 
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="login-password" className="block text-xs font-semibold text-[var(--color-text)]">
              Password
            </label>
            <Input 
              id="login-password"
              name="password"
              autoComplete="current-password"
              type="password" 
              placeholder="Enter Password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div className="pt-2">
            <Button type="submit" disabled={isLoading || !role || !userId.trim() || !password}>
              {isLoading && !activeDemo ? "Logging in..." : "Login"}
            </Button>
          </div>
        </form>

        <section aria-labelledby="demo-heading" aria-busy={isLoading} className="mt-6">
          <div className="mb-3 flex items-center gap-3 text-xs text-[var(--color-text-muted)]">
            <span className="h-px flex-1 bg-[var(--color-border)]" />
            <h2 id="demo-heading">Or explore a demo</h2>
            <span className="h-px flex-1 bg-[var(--color-border)]" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_ROLES.map(({ role: demoRole, label, href }) => {
              const Icon = DEMO_ICONS[demoRole];
              const opening = activeDemo === demoRole;
              return (
                <button
                  key={demoRole}
                  type="button"
                  aria-label={label}
                  disabled={isLoading}
                  onClick={() => handleDemoLogin(demoRole, href)}
                  className="flex h-12 items-center justify-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-xs font-medium text-[var(--color-primary)] transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--color-surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60 motion-reduce:transition-none sm:text-sm"
                >
                  {opening ? <LoaderCircle size={16} className="shrink-0 motion-safe:animate-spin" aria-hidden="true" /> : <Icon size={16} className="shrink-0" aria-hidden="true" />}
                  <span>{label.replace(" Demo", "")}</span>
                </button>
              );
            })}
          </div>
          {activeDemo && <p role="status" className="mt-3 text-sm text-[var(--color-primary)]">Opening {DEMO_ROLES.find(item => item.role === activeDemo)?.label}…</p>}
        </section>

        {/* Footer links */}
        <div className="mt-6 flex flex-col items-center gap-2 text-sm text-[var(--color-text-muted)]">
          <button type="button" className="hover:text-[var(--color-text)] transition-colors">
            Forgot Password?
          </button>
          <div>
            Don&apos;t have an account?{" "}
            <button type="button" className="font-semibold text-[var(--color-primary)] hover:text-[var(--color-primary-dark)] transition-colors">
              Sign Up
            </button>
          </div>
        </div>
      </div>

      {/* Page Footer */}
      <div className="relative z-10 mt-8 text-xs text-[var(--color-text-muted)] opacity-80">
        PashuPramaan — Livestock Management Platform
      </div>
    </div>
  );
}
