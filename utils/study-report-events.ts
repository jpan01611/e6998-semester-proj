import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "@/src/types/supabase";
import type { StudyCaptionVoteEventRow } from "@/utils/study-vote-events";

type NavigationEvent = Pick<Tables<"study_caption_navigation_events">,
  "profile_id" | "study_caption_mapping_id" | "time_to_next_caption_ms" |
  "input_method" | "session_id" | "created_datetime_utc"
>;
type VoteEvent = StudyCaptionVoteEventRow &
  Pick<Tables<"study_caption_vote_events">, "input_method" | "session_id">;

export async function getStudyReportEvents(
  supabase: SupabaseClient<Database>,
  studyId: number,
  includeNavigation: boolean,
) {
  const { data, error } = await supabase.rpc("lol_report_study_events", {
    report_study_id: studyId,
    include_navigation: includeNavigation,
  });
  if (error?.code === "PGRST202") return null;
  if (error) throw new Error(`Unable to load study activity: ${error.message}`);
  return data as { navigation: NavigationEvent[]; votes: VoteEvent[] };
}

export async function getStudyReportVotes<T extends Partial<VoteEvent>>(
  supabase: SupabaseClient<Database>,
  studyId: number,
  fallback: () => Promise<T[]>,
): Promise<VoteEvent[] | T[]> {
  const events = await getStudyReportEvents(supabase, studyId, false);
  return events?.votes ?? fallback();
}
