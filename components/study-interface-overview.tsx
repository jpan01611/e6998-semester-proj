import { cache } from "react";
import { StudyNewStyleUserTable } from "@/components/study-new-style-report-tables";
import { createClient } from "@/utils/supabase/server";
import { NEW_STYLE_MIN_STUDY_ID } from "@/utils/study-ids";

const getStudyInterfaceSummary = cache(async (studyId: number) => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("lol_report_latest_study_summary", { report_study_id: studyId });
  if (error?.code === "PGRST202") return null;
  if (error) throw new Error(`Unable to load study interface activity: ${error.message}`);
  return data as {
    distinct_navigation_users: number;
    median_next_ms: number | null;
    users: {
      profile_id: string;
      first_name: string | null;
      last_name: string | null;
      email: string | null;
      undergraduate_status: string | null;
      navigation_events: number;
      like_events: number;
      captions_seen: number;
      captions_liked: number;
      median_next_ms: number | null;
      median_vote_ms: number | null;
      primary_input_method: string | null;
    }[];
  };
});

export async function StudyInterfaceOverview({ studyId }: { studyId: number }) {
  if (studyId < NEW_STYLE_MIN_STUDY_ID) return null;
  const summary = await getStudyInterfaceSummary(studyId);
  if (!summary) return null;
  const seen = summary.users.reduce((sum, row) => sum + row.captions_seen, 0);
  const liked = summary.users.reduce((sum, row) => sum + row.captions_liked, 0);
  return (
    <section className="app-card space-y-2 rounded-xl p-4">
      <h2 className="text-lg font-semibold">Study interface activity</h2>
      <dl className="grid gap-3 text-sm sm:grid-cols-3">
        <div><dt className="app-muted">Participants who viewed captions</dt><dd>{summary.distinct_navigation_users.toLocaleString()}</dd></div>
        <div><dt className="app-muted">Like rate</dt><dd>{seen ? `${((liked / seen) * 100).toFixed(1)}%` : "—"}</dd></div>
        <div><dt className="app-muted">Median time to next caption</dt><dd>{summary.median_next_ms === null ? "—" : `${(summary.median_next_ms / 1000).toFixed(2)} s`}</dd></div>
      </dl>
    </section>
  );
}

export async function StudyInterfaceUsers({ studyId }: { studyId: number }) {
  const summary = await getStudyInterfaceSummary(studyId);
  const voteBased = studyId < NEW_STYLE_MIN_STUDY_ID;
  const rows = summary?.users.map((user) => ({
    profile_id: user.profile_id,
    user_label: [user.first_name, user.last_name].filter(Boolean).join(" ") ||
      user.email || `Participant ${user.profile_id.slice(0, 8)}`,
    email: user.email,
    undergraduate_status: user.undergraduate_status,
    navigation_events: user.navigation_events,
    like_events: user.like_events,
    captions_seen: user.captions_seen,
    captions_liked: user.captions_liked,
    like_rate: user.captions_seen === 0 ? null : Number((user.captions_liked / user.captions_seen).toFixed(4)),
    median_time_to_next_caption_minutes: user.median_next_ms === null ? null : Number((user.median_next_ms / 60_000).toFixed(2)),
    median_time_to_vote_minutes: user.median_vote_ms === null ? null : Number((user.median_vote_ms / 60_000).toFixed(2)),
    primary_input_method: user.primary_input_method
      ? user.primary_input_method.charAt(0).toUpperCase() + user.primary_input_method.slice(1)
      : "n/a",
  }));
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">User Breakdown</h2>
      {!summary ? <p className="app-muted text-sm">The study summary migration is required to load this table.</p>
        : rows?.length ? (
          <>
            <p className="app-muted text-sm">Includes all recorded participant activity for this study.</p>
            <StudyNewStyleUserTable key={studyId} rows={rows} voteBased={voteBased} />
          </>
        ) : <p className="app-muted text-sm">This study has no recorded participant activity.</p>}
    </section>
  );
}
