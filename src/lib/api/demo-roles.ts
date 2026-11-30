export const DEMO_ROLES = [
  { role: "farmer", label: "Farmer Demo", description: "Animals, treatments and dispatch", href: "/farmer/home" },
  { role: "vet", label: "Veterinarian Demo", description: "Prescriptions and patient follow-ups", href: "/vet/home" },
  { role: "lab", label: "Laboratory Demo", description: "Samples, testing and reports", href: "/lab/dashboard" },
  { role: "admin", label: "Regulator Demo", description: "AMU analytics and alerts", href: "/admin/overview" },
] as const;

export type DemoRole = (typeof DEMO_ROLES)[number]["role"];
