import { getDashboardStats } from "@/lib/db/repository";
import { isSupabaseConfigured } from "@/lib/supabase/admin";
import { DashboardClient } from "@/components/DashboardClient";
import type { DashboardStats } from "@/lib/types";

export const dynamic = "force-dynamic";

const emptyStats = (supabaseConfigured: boolean): DashboardStats & {
  system: {
    supabaseConfigured: boolean;
    huntingEnabled: boolean;
    environment: string;
  };
} => ({
  jobsFound: 0,
  jobsApplied: 0,
  interviews: 0,
  rejections: 0,
  pending: 0,
  offers: 0,
  avgScore: 0,
  avgSalary: 0,
  responseRate: 0,
  topCompanies: [],
  topTechnologies: [],
  recentAlerts: [],
  lastSearch: null,
  acceptedOffer: false,
  system: {
    supabaseConfigured,
    huntingEnabled: false,
    environment: process.env.VERCEL_ENV || process.env.NODE_ENV || "development",
  },
});

export default async function HomePage() {
  if (!isSupabaseConfigured()) {
    return <DashboardClient initialStats={emptyStats(false)} />;
  }

  let stats = emptyStats(true);
  let bootError: string | undefined;
  try {
    stats = await getDashboardStats();
  } catch (error) {
    bootError = error instanceof Error ? error.message : String(error);
  }

  return <DashboardClient initialStats={stats} bootError={bootError} />;
}
