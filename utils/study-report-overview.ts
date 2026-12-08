import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/src/types/supabase";

export async function getStudyReportOverview(
  supabase: SupabaseClient<Database>,
  studyIds: number[],
  includeNavigation = false,
) {
  if (studyIds.length === 0) return [];

  const { data, error } = await supabase.rpc("lol_report_study_overview", {
    report_study_ids: studyIds,
    include_navigation: includeNavigation,
  });
  if (error?.code === "PGRST202") return null;
  if (error) throw new Error(`Unable to load study overview: ${error.message}`);
  return data;
}
