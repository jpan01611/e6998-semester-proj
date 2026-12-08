import Link from "next/link";

export default function StudyNotFound() {
  return (
    <main className="page-shell min-h-screen p-6 text-foreground">
      <section className="app-panel mx-auto max-w-2xl space-y-4 rounded-2xl p-6">
        <h1 className="text-2xl font-semibold">Study unavailable</h1>
        <p className="app-muted text-sm">
          This study is unavailable in the current report. Open the latest available study to continue.
        </p>
        <Link
          href="/reports/study-detail"
          className="app-button app-button-primary inline-flex rounded-lg px-4 py-2 text-sm font-semibold"
        >
          Open latest study
        </Link>
        <Link className="app-button ml-2 inline-flex rounded-lg px-4 py-2 text-sm" href="/reports/archives">
          Browse past semesters
        </Link>
      </section>
    </main>
  );
}
