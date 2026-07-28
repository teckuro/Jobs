import { NextResponse } from "next/server";
import { getDashboardStats } from "@/lib/db/repository";
import { isSupabaseConfigured } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({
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
          supabaseConfigured: false,
          huntingEnabled: false,
          environment: process.env.VERCEL_ENV || process.env.NODE_ENV || "development",
        },
      });
    }
    return NextResponse.json(await getDashboardStats());
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : String(error),
        system: {
          supabaseConfigured: isSupabaseConfigured(),
          huntingEnabled: false,
          environment: process.env.VERCEL_ENV || process.env.NODE_ENV || "development",
        },
      },
      { status: 500 },
    );
  }
}
