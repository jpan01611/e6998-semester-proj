import { ReportIdentity } from "@/components/report-identity";
import { ReportNavigation } from "@/components/report-navigation";
import { StudyParticipantsTable, type SemesterParticipantData } from "@/components/study-participants-table";
import { getParticipatingStudies } from "@/utils/participating-study-catalog";
import { ACTIVE_STUDY_SEMESTER } from "@/utils/study-semester";
import { createReportClient } from "@/utils/supabase/server";

async function loadSemesterParticipants() {
  const supabase = await createReportClient();
  const semester = ACTIVE_STUDY_SEMESTER;
  const [{ data, error }, eligibleStudies] = await Promise.all([
    supabase.rpc("lol_report_semester_participants", {
      semester_start: semester.start,
      semester_end: semester.end,
    }),
    getParticipatingStudies(supabase),
  ]);
  if (error && error.code !== "PGRST202") throw new Error(`Unable to load semester participants: ${error.message}`);
  const report = data as SemesterParticipantData | null;
  if (!report) return null;

  const eligibleIds = new Set(eligibleStudies.map(({ id }) => id));
  const participants = report.participants.map((participant) => ({
    ...participant,
    activity: participant.activity.filter(({ study_id }) => eligibleIds.has(study_id)),
  })).filter((participant) => participant.activity.length > 0);

  return {
    studies: report.studies.filter(({ id }) => eligibleIds.has(id)),
    participants,
    latestStudyId: eligibleStudies[0]?.id ?? null,
  };
}

export default async function StudyParticipantsPage() {
  const report = await loadSemesterParticipants();
  return (
    <main className="page-shell flex-1 p-6 text-foreground">
      <section className="app-panel mx-auto max-w-7xl space-y-5 rounded-2xl p-6">
        <ReportIdentity />
        <ReportNavigation
          currentStudyId={report?.latestStudyId ?? null}
          activeHref="/reports/study-participants"
        />
        {report ? <StudyParticipantsTable report={report} semesterLabel={ACTIVE_STUDY_SEMESTER.label} /> : (
          <>
            <header>
              <h1 className="text-2xl font-semibold">Study participants</h1>
              <p className="app-muted mt-1 text-sm">{ACTIVE_STUDY_SEMESTER.label}</p>
            </header>
            <p className="app-muted text-sm">Apply the semester participants migration in Supabase to load this report.</p>
          </>
        )}
      </section>
    </main>
  );
}
