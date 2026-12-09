"use client";

import { Fragment, useMemo, useState } from "react";
import { ReportPagination, useReportPagination } from "@/components/report-pagination";
import {
  ACROSS_STUDIES_THRESHOLD, getParticipantReview, getStudyParticipantAverages,
  isFlaggedStudy, type ParticipantStudyActivity,
} from "@/utils/participant-review";

export type SemesterParticipantData = {
  studies: { id: number; slug: string | null; description: string | null }[];
  participants: {
    profile_id: string;
    first_name: string | null;
    last_name: string | null;
    email: string | null;
    undergraduate_status: string | null;
    activity: ParticipantStudyActivity[];
  }[];
};

const rate = (value: number | null) => value === null ? "—" : `${value.toFixed(1)}%`;
const seconds = (ms: number | null) => ms === null ? "—" : `${(ms / 1000).toFixed(2)} s`;
const median = (values: (number | null)[]) => {
  const sorted = values.filter((value): value is number => value !== null).sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length ? (sorted[middle] + sorted[Math.floor((sorted.length - 1) / 2)]) / 2 : null;
};
const statuses: Record<string, string> = { current: "Current", former: "Former", never: "Never" };
const columns = [
  { key: "name", label: "Participant", firstDirection: "asc" },
  { key: "likeRate", label: "Like rate", firstDirection: "desc" },
  { key: "next", label: "Median next", firstDirection: "desc" },
  { key: "like", label: "Median like", firstDirection: "desc" },
  { key: "undergraduate", label: "Undergraduate status", firstDirection: "asc" },
] as const;
type SortColumn = (typeof columns)[number]["key"];
type SortDirection = "asc" | "desc";

function compareSortValues(a: string | number | null, b: string | number | null, direction: SortDirection) {
  if (a === null || b === null) return a === b ? 0 : a === null ? 1 : -1;
  const order = typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b));
  return direction === "asc" ? order : -order;
}

export function StudyParticipantsTable({ report, semesterLabel }: {
  report: SemesterParticipantData;
  semesterLabel: string;
}) {
  const [search, setSearch] = useState("");
  const [reviewOnly, setReviewOnly] = useState(false);
  const [participantSort, setParticipantSort] = useState<{ column: SortColumn; direction: SortDirection } | null>(null);
  const [reviewSort, setReviewSort] = useState<typeof participantSort>(null);
  const sort = reviewOnly ? reviewSort : participantSort;
  const setSort = reviewOnly ? setReviewSort : setParticipantSort;
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set());
  const studyAverages = useMemo(() => getStudyParticipantAverages(
    report.participants
      // The optional meeting fixture adds synthetic profiles to the report.
      .filter(({ profile_id }) => !profile_id.startsWith("synthetic-meeting-"))
      .map(({ activity }) => activity),
  ), [report.participants]);
  const indexed = useMemo(() => {
    const order = report.studies.map((study) => study.id);
    return report.participants.map((participant) => {
      const seen = participant.activity.reduce((sum, item) => sum + item.seen, 0);
      const liked = participant.activity.reduce((sum, item) => sum + item.liked, 0);
      return {
        ...participant,
        name: [participant.first_name, participant.last_name].filter(Boolean).join(" ") ||
          participant.email || `Participant ${participant.profile_id.slice(0, 8)}`,
        ...getParticipantReview(participant.activity, order),
        byStudy: new Map(participant.activity.map((row) => [row.study_id, row])),
        likeRate: seen ? (100 * liked / seen) : null,
        undergraduate: statuses[participant.undergraduate_status ?? ""] ?? null,
        next: median(participant.activity.map((item) => item.median_next_ms)),
        like: median(participant.activity.map((item) => item.median_like_ms)),
      };
    });
  }, [report]);
  const sorted = useMemo(() => [...indexed].sort((a, b) => {
    const categoryOrder = reviewOnly && !sort ? Number(b.isAcrossStudies) - Number(a.isAcrossStudies) : 0;
    const primary = sort
      ? compareSortValues(a[sort.column], b[sort.column], sort.direction)
      : b.flaggedCount - a.flaggedCount;
    return categoryOrder || primary || a.name.localeCompare(b.name) || a.profile_id.localeCompare(b.profile_id);
  }), [indexed, reviewOnly, sort]);
  const query = search.trim().toLowerCase();
  const matches = sorted.filter((row) =>
    (!reviewOnly || row.flaggedCount > 0) && `${row.name} ${row.email ?? ""}`.toLowerCase().includes(query));
  const acrossStudiesCount = reviewOnly ? matches.filter((row) => row.isAcrossStudies).length : 0;
  const { visibleRows, controls } = useReportPagination(matches, `${query}:${reviewOnly}:${sort?.column}:${sort?.direction}`);

  return (
    <>
      <header>
        <h1 className="text-2xl font-semibold">{reviewOnly ? "Participants - Likely Cheaters" : "Study participants"}</h1>
        <p className="app-muted mt-1 text-sm">{semesterLabel}</p>
      </header>
      {reviewOnly ? (
        <section aria-labelledby="study-flag-rule"
          className="app-card flex flex-wrap items-center gap-x-5 gap-y-3 rounded-xl px-4 py-3">
          <div className="min-w-0 flex-1 basis-64 space-y-1">
            <h2 id="study-flag-rule" className="text-sm font-semibold">What flags a single study?</h2>
            <p className="app-muted text-xs">
              A participant is flagged for a study if their like rate is below 5% or above 95%
              {" "}<strong>and</strong> their median time to the next caption is 1 second or less.
            </p>
          </div>
          <dl className="grid w-full grid-cols-2 gap-2 sm:w-auto">
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 dark:border-red-900 dark:bg-red-950/60">
              <dt className="text-xs font-semibold text-red-900 dark:text-red-200">Across Studies</dt>
              <dd className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-lg font-semibold tabular-nums">{acrossStudiesCount.toLocaleString()}</span>
                <span className="app-muted text-xs">≥{ACROSS_STUDIES_THRESHOLD}% flagged</span>
              </dd>
            </div>
            <div className="rounded-lg border border-yellow-200 bg-yellow-50 px-3 py-1.5 dark:border-yellow-800 dark:bg-yellow-950/50">
              <dt className="text-xs font-semibold text-yellow-900 dark:text-yellow-200">Occasional</dt>
              <dd className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-lg font-semibold tabular-nums">{(matches.length - acrossStudiesCount).toLocaleString()}</span>
                <span className="app-muted text-xs">&lt;{ACROSS_STUDIES_THRESHOLD}% flagged</span>
              </dd>
            </div>
          </dl>
        </section>
      ) : null}
      <div className="flex flex-wrap items-end gap-3">
        <label className="app-muted space-y-1 text-sm">
          <span className="block">Find a participant</span>
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)}
            placeholder="Name or email" className="app-input h-9 max-w-full rounded-lg px-3" />
        </label>
        <button type="button" aria-pressed={reviewOnly} onClick={() => {
          setReviewSort(null);
          setReviewOnly(!reviewOnly);
        }}
          className="app-button rounded-lg px-3 py-2 text-sm aria-pressed:border-amber-500 aria-pressed:bg-amber-100 dark:aria-pressed:bg-amber-950">
          Find Likely Cheaters
        </button>
        <p role="status" className="app-muted text-sm">{matches.length.toLocaleString()} participants</p>
      </div>
      <div className="flex flex-wrap items-center gap-3 empty:hidden">
        {reviewOnly ? (
          <button
            type="button"
            aria-pressed={reviewSort === null}
            onClick={() => setReviewSort(null)}
            className="app-button rounded-md px-2.5 py-1 text-xs font-medium aria-pressed:border-amber-500"
          >
            sort in categories
          </button>
        ) : null}
        <ReportPagination {...controls} />
      </div>
      {visibleRows.length ? (
        <div className="app-table-shell overflow-x-auto rounded-xl">
          <table className="app-table w-full min-w-[42rem] text-left text-sm">
            <thead><tr>
              {columns.map(({ key, label, firstDirection }) => (
                <th key={key} scope="col" className="px-3 py-2"
                  aria-sort={sort?.column === key ? (sort.direction === "asc" ? "ascending" : "descending") : undefined}>
                  <button type="button" className="inline-flex items-center gap-2 text-left hover:underline"
                    onClick={() => setSort((current) => ({
                      column: key,
                      direction: current?.column === key
                        ? (current.direction === "asc" ? "desc" : "asc")
                        : firstDirection,
                    }))}>
                    {label}
                    {sort?.column === key ? <span aria-hidden="true">{sort.direction === "asc" ? "↑" : "↓"}</span> : null}
                  </button>
                </th>
              ))}
            </tr></thead>
            <tbody>
              {visibleRows.map((row) => {
                const isExpanded = expanded.has(row.profile_id);
                const detailId = `participant-studies-${row.profile_id}`;
                return (
                  <Fragment key={row.profile_id}>
                    <tr className={!reviewOnly ? undefined : row.isAcrossStudies
                      ? "bg-red-100 dark:bg-red-950/60"
                      : "bg-yellow-200 dark:bg-[oklch(57%_0.13_89_/_0.40)]"}>
                      <td className="min-w-60 px-3 py-2 align-top">
                        <button type="button" aria-expanded={isExpanded} aria-controls={isExpanded ? detailId : undefined}
                          className="text-left font-semibold hover:underline"
                          onClick={() => setExpanded((current) => {
                            const next = new Set(current);
                            if (next.has(row.profile_id)) next.delete(row.profile_id);
                            else next.add(row.profile_id);
                            return next;
                          })}>
                          <span aria-hidden="true" className="mr-2">{isExpanded ? "▾" : "▸"}</span>
                          {row.name}
                        </button>
                        {reviewOnly ? (
                          <p className="mt-1 text-xs font-semibold">
                            {row.isAcrossStudies ? "⚠ Across Studies" : "Occasional"}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-3 py-2 align-top">{rate(row.likeRate)}</td>
                      <td className="px-3 py-2 align-top">{seconds(row.next)}</td>
                      <td className="px-3 py-2 align-top">{seconds(row.like)}</td>
                      <td className="px-3 py-2 align-top">{row.undergraduate ?? "Unknown"}</td>
                    </tr>
                    {isExpanded ? (
                      <tr id={detailId}>
                        <td colSpan={columns.length} className="px-4 py-4">
                          {reviewOnly ? (
                            <p className="mb-2 text-sm font-semibold">
                              {row.flaggedCount} of {row.participatedCount} studies flagged{" "}
                              ({rate(100 * row.flaggedCount / row.participatedCount)} of studies joined)
                              {" · "}{row.longestStreak} consecutive
                            </p>
                          ) : null}
                          {row.email ? <p className="app-muted mb-2 break-all">{row.email}</p> : null}
                          <ul className="grid gap-3 xl:grid-cols-2">
                            {report.studies.flatMap((study) => {
                              const activity = row.byStudy.get(study.id);
                              if (reviewOnly && (!activity || !isFlaggedStudy(activity))) return [];
                              const [averageRate, averageNext, averageLike] = studyAverages.get(study.id) ?? [null, null, null];
                              const studyName = study.slug || study.description || `Study ${study.id}`;
                              const metrics = [
                                ["Like rate", rate(activity?.seen ? 100 * activity.liked / activity.seen : null), rate(averageRate)],
                                ["Median next", seconds(activity?.median_next_ms ?? null), seconds(averageNext)],
                                ["Median like", seconds(activity?.median_like_ms ?? null), seconds(averageLike)],
                              ];
                              return (
                                <li key={study.id} className="app-panel rounded-lg p-3">
                                  <table className="w-full text-left text-sm tabular-nums">
                                    <caption className="mb-1 break-words text-left font-semibold">
                                      {studyName}
                                      {!activity ? (
                                        <span className="app-muted ml-2 text-xs font-normal">No recorded participation</span>
                                      ) : reviewOnly ? (
                                        <span className="ml-2 text-xs">Flagged</span>
                                      ) : null}
                                    </caption>
                                    <thead className="app-muted text-xs">
                                      <tr>
                                        <th scope="col" className="p-1">Metric</th>
                                        <th scope="col" className="p-1">Participant</th>
                                        <th scope="col" className="p-1">Study average</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {metrics.map(([label, participantValue, averageValue]) => (
                                        <tr key={label}>
                                          <th scope="row" className="p-1 font-medium">{label}</th>
                                          <td className="p-1">{participantValue}</td>
                                          <td className="p-1">{averageValue}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </li>
                              );
                            })}
                          </ul>
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : <p className="app-muted text-sm">No participants match the current filters.</p>}
    </>
  );
}
