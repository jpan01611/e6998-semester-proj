import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "@/src/types/supabase";
import { ACTIVE_STUDY_SEMESTER } from "@/utils/study-semester";

type ParticipatingStudy = Pick<Tables<"studies">,
  "id" | "slug" | "description" | "start_datetime_utc" | "end_datetime_utc" | "created_datetime_utc"
>;

export async function getParticipatingStudies(supabase: SupabaseClient<Database>) {
  const { data, error } = await supabase.rpc("lol_report_participating_studies", {
    semester_start: ACTIVE_STUDY_SEMESTER.start,
    semester_end: ACTIVE_STUDY_SEMESTER.end,
  });
  if (error) throw new Error(`Unable to load participating studies: ${error.message}`);
  return data as ParticipatingStudy[];
}
