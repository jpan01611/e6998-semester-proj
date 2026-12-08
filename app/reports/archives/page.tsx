import Link from "next/link";
import { ReportIdentity } from "@/components/report-identity";
import { ReportNavigation } from "@/components/report-navigation";
import { ARCHIVED_STUDY_DATE_FILTER } from "@/utils/study-semester";
import { createReportClient } from "@/utils/supabase/server";

const PAGE_SIZE = 100;
const dateParts = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York", year: "numeric", month: "numeric",
});

function getSemester(date: string) {
  const parts = dateParts.formatToParts(new Date(date));
  const year = parts.find((part) => part.type === "year")?.value;
  const month = Number(parts.find((part) => part.type === "month")?.value);
  return `${month >= 9 ? "Fall" : month >= 6 ? "Summer" : "Spring"} ${year}`;
}

export default async function StudyArchivesPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const rawPage = Number((await searchParams).page);
  const page = Number.isSafeInteger(rawPage) && rawPage > 0 && rawPage <= 10_000 ? rawPage : 1;
  const supabase = await createReportClient();
  const start = (page - 1) * PAGE_SIZE;
  const { data, error } = await supabase.from("studies")
    .select("id, slug, description, start_datetime_utc, created_datetime_utc")
    .or(ARCHIVED_STUDY_DATE_FILTER).order("id", { ascending: false }).range(start, start + PAGE_SIZE);
  if (error) throw new Error(`Unable to load past studies: ${error.message}`);

  const semesters = new Map<string, typeof data>();
  for (const study of (data ?? []).slice(0, PAGE_SIZE)) {
    const semester = getSemester(study.start_datetime_utc ?? study.created_datetime_utc);
    semesters.set(semester, [...(semesters.get(semester) ?? []), study]);
  }
  return (
    <main className="page-shell min-h-screen p-6 text-foreground">
      <section className="app-panel mx-auto max-w-6xl space-y-5 rounded-2xl p-6">
        <ReportIdentity />
        <ReportNavigation currentStudyId={null} activeHref="/reports/archives" />
        <h1 className="text-2xl font-semibold">Past semesters</h1>
        {Array.from(semesters, ([semester, studies]) => (
          <section key={semester} className="app-card space-y-2 rounded-xl p-4">
            <h2 className="text-lg font-semibold">{semester}</h2>
            <ul className="space-y-2 text-sm">
              {studies?.map((study) => (
                <li key={study.id}>
                  <Link className="underline underline-offset-4" href={`/study/${study.id}/study-detail?archive=1`}>
                    {study.slug || study.description || `Study ${study.id}`}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {semesters.size === 0 ? <p className="app-muted text-sm">No past studies on this page.</p> : null}
        <div className="flex gap-2">
          {page > 1 ? <Link className="app-button rounded-lg px-3 py-2 text-sm" href={`?page=${page - 1}`}>Previous</Link> : null}
          {(data?.length ?? 0) > PAGE_SIZE ? <Link className="app-button rounded-lg px-3 py-2 text-sm" href={`?page=${page + 1}`}>Next</Link> : null}
        </div>
      </section>
    </main>
  );
}
