import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "@/src/types/supabase";

const STUDY_COLUMNS = "id, slug, description, start_datetime_utc, end_datetime_utc, created_datetime_utc";

type ReportStudy = Pick<Tables<"studies">,
  "id" | "slug" | "description" | "start_datetime_utc" | "end_datetime_utc" | "created_datetime_utc"
>;

export async function includeRequestedReportStudies(
  supabase: SupabaseClient<Database>,
  studies: ReportStudy[],
  requestedIds: number[],
  dateFilter: string,
) {
  const listedIds = new Set(studies.map((study) => study.id));
  const missingIds = [...new Set(requestedIds.filter((id) => !listedIds.has(id)))];
  if (missingIds.length === 0) return studies;

  const { data, error } = await supabase.from("studies").select(STUDY_COLUMNS).in("id", missingIds)
    .or(dateFilter);
  if (error) throw new Error(`Unable to load requested studies: ${error.message}`);

  return [...studies, ...(data ?? [])].sort((left, right) => right.id - left.id);
}
