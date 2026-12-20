import "server-only";
import type { Plan, PlanId } from "@/src/domain/entities/Plan";
import type { IPlanRepository } from "@/src/domain/repositories/IPlanRepository";
import { createClient } from "@/src/infrastructure/supabase/server";

export class SupabasePlanRepository implements IPlanRepository {
  async getActivePlans(): Promise<Plan[]> {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("plans")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    if (error || !data) {
      return [];
    }

    return data.map((row) => ({
      id: row.id as PlanId,
      name: row.name,
      tagline: row.tagline,
      badge: row.badge,
      monthlyPriceKrw: row.monthly_price_krw,
      annualPriceKrw: row.annual_price_krw,
      maxNotes: row.max_notes,
      storageLimitBytes: row.storage_limit_bytes,
      monthlyAiSummaryLimit: row.monthly_ai_summary_limit,
      maxCollaborators: row.max_collaborators,
      versionRetentionDays: row.version_retention_days,
      features: Array.isArray(row.features)
        ? row.features.map((item) => String(item))
        : [],
      sortOrder: row.sort_order,
    }));
  }
}
