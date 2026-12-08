import { ReportIdentity } from "@/components/report-identity";
import { ReportNavigation } from "@/components/report-navigation";
import { StudyParticipantsTable, type SemesterParticipantData } from "@/components/study-participants-table";
import { ACTIVE_STUDY_SEMESTER } from "@/utils/study-semester";
import { createReportClient } from "@/utils/supabase/server";

async function loadSemesterParticipants() {
  const supabase = await createReportClient();
  const semester = ACTIVE_STUDY_SEMESTER;
  const { data, error } = await supabase.rpc("lol_report_semester_participants", {
    semester_start: semester.start,
    semester_end: semester.end,
  });
  if (error && error.code !== "PGRST202") throw new Error(`Unable to load semester participants: ${error.message}`);
  return data as SemesterParticipantData | null;
}

export default async function StudyParticipantsPage() {
  const report = await loadSemesterParticipants();
  return (
    <main className="page-shell min-h-screen p-6 text-foreground">
      <section className="app-panel mx-auto max-w-7xl space-y-5 rounded-2xl p-6">
        <ReportIdentity />
        <ReportNavigation
          currentStudyId={report?.studies.at(-1)?.id ?? null}
          activeHref="/reports/study-participants"
        />
        <header>
          <h1 className="text-2xl font-semibold">Study participants</h1>
          <p className="app-muted mt-1 text-sm">{ACTIVE_STUDY_SEMESTER.label}</p>
        </header>
        {report ? <StudyParticipantsTable report={report} /> : (
          <p className="app-muted text-sm">Apply the semester participants migration in Supabase to load this report.</p>
        )}
      </section>
    </main>
  );
}
