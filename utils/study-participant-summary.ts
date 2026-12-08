import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "@/src/types/supabase";
import type { StudyVoteValue } from "@/utils/study-vote-events";

type Profile = Pick<Tables<"profiles">, "id" | "email" | "first_name" | "last_name">;
type Summary = {
  total_votes: number;
  distinct_voters: number;
  upvotes: number;
  study_median_ms: number | null;
  selected_median_ms: number | null;
  people: {
    profile_id: string;
    total_votes: number;
    upvotes: number;
    first_vote: string | null;
    last_vote: string | null;
    median_vote_ms: number | null;
    median_gap: number | null;
  }[];
  profiles: Profile[];
  risk_votes: [number, string, string, StudyVoteValue, string][];
  risk_captions: Pick<Tables<"captions">, "id" | "content">[];
};

export async function getStudyParticipantSummary(
  supabase: SupabaseClient<Database>,
  studyId: number,
  kind: "risk" | "upvote" | "timing" | "selected",
  selectedProfileIds: string[] = [],
) {
  const { data, error } = await supabase.rpc("lol_report_participant_summary", {
    report_study_id: studyId,
    report_kind: kind,
    selected_profile_ids: selectedProfileIds,
  });
  if (error?.code === "PGRST202") return null;
  if (error) throw new Error(`Unable to load participant summary: ${error.message}`);
  const summary = data as Summary;
  return { ...summary, profilesById: new Map(summary.profiles.map((profile) => [profile.id, profile])) };
}
