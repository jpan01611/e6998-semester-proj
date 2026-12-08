"use client";

import { useMemo, useState } from "react";
import { ReportPagination, useReportPagination } from "@/components/report-pagination";
import { getParticipantReview, isFlaggedStudy, type ParticipantStudyActivity } from "@/utils/participant-review";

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

const rate = (liked: number, seen: number) => seen ? `${(100 * liked / seen).toFixed(1)}%` : "—";
const seconds = (ms: number | null) => ms === null ? "—" : `${(ms / 1000).toFixed(2)} s`;
const median = (values: (number | null)[]) => {
  const sorted = values.filter((value): value is number => value !== null).sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length ? (sorted[middle] + sorted[Math.floor((sorted.length - 1) / 2)]) / 2 : null;
};
const statuses: Record<string, string> = { current: "Current", former: "Former", never: "Never" };
const REPEATED_FLAG_MINIMUM = 5;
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

export function StudyParticipantsTable({ report }: { report: SemesterParticipantData }) {
  const [search, setSearch] = useState("");
  const [reviewOnly, setReviewOnly] = useState(false);
  const [sort, setSort] = useState<{ column: SortColumn; direction: SortDirection } | null>(null);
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
    const primary = sort
      ? compareSortValues(a[sort.column], b[sort.column], sort.direction)
      : b.flaggedCount - a.flaggedCount;
    return primary || a.name.localeCompare(b.name) || a.profile_id.localeCompare(b.profile_id);
  }), [indexed, sort]);
  const query = search.trim().toLowerCase();
  const matches = sorted.filter((row) =>
    (!reviewOnly || row.flaggedCount > 0) && `${row.name} ${row.email ?? ""}`.toLowerCase().includes(query));
  const { visibleRows, controls } = useReportPagination(matches, `${query}:${reviewOnly}:${sort?.column}:${sort?.direction}`);

  return (
    <>
      <p className="app-muted text-sm">
        A study is flagged when like rate is above 95% or below 5% and median time to the next
        caption is at most one second. Use Likely cheaters to review flags. One to four flagged
        studies are marked yellow, and five or more are marked red.
        Expand a participant to review the study sequence before contacting them.
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <label className="app-muted space-y-1 text-sm">
          <span className="block">Find a participant</span>
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)}
            placeholder="Name or email" className="app-input h-9 max-w-full rounded-lg px-3" />
        </label>
        <button type="button" aria-pressed={reviewOnly} onClick={() => setReviewOnly((value) => !value)}
          className="app-button rounded-lg px-3 py-2 text-sm aria-pressed:border-amber-500 aria-pressed:bg-amber-100 dark:aria-pressed:bg-amber-950">
          Likely cheaters
        </button>
        <p role="status" className="app-muted text-sm">{matches.length.toLocaleString()} participants</p>
      </div>
      <p className="app-muted text-sm">
        Semester like rate pools captions across studies. Timing columns show the median of each participant’s study medians.
      </p>
      <ReportPagination {...controls} />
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
              {visibleRows.map((row) => (
                <tr key={row.profile_id} className={!reviewOnly ? undefined : row.flaggedCount >= REPEATED_FLAG_MINIMUM
                  ? "bg-red-100 dark:bg-red-950/60"
                  : "bg-yellow-200 dark:bg-[oklch(57%_0.13_89_/_0.40)]"}>
                  <td className="min-w-60 px-3 py-2 align-top">
                    <details>
                      <summary className="cursor-pointer font-semibold">{row.name}</summary>
                      {row.email ? <p className="app-muted break-all">{row.email}</p> : null}
                      <ul className="mt-2 space-y-2">
                        {report.studies.map((study) => {
                          const activity = row.byStudy.get(study.id);
                          return <li key={study.id}>
                            <span className="font-medium">{study.slug || study.description || `Study ${study.id}`}</span>
                            <span className="app-muted block">
                              {activity
                                ? `${rate(activity.liked, activity.seen)} · ${activity.liked}/${activity.seen} liked · Next ${seconds(activity.median_next_ms)} · Like ${seconds(activity.median_like_ms)}${reviewOnly && isFlaggedStudy(activity) ? " · Flagged" : ""}`
                                : "No recorded participation"}
                            </span>
                          </li>;
                        })}
                      </ul>
                    </details>
                    {reviewOnly ? (
                      <p className="mt-1 text-xs font-semibold">
                        {row.flaggedCount >= REPEATED_FLAG_MINIMUM ? "⚠ Across studies" : "Occasional"} · {row.flaggedCount} flagged · {row.longestStreak} consecutive
                      </p>
                    ) : null}
                  </td>
                  <td className="px-3 py-2 align-top">{row.likeRate === null ? "—" : `${row.likeRate.toFixed(1)}%`}</td>
                  <td className="px-3 py-2 align-top">{seconds(row.next)}</td>
                  <td className="px-3 py-2 align-top">{seconds(row.like)}</td>
                  <td className="px-3 py-2 align-top">{row.undergraduate ?? "Unknown"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="app-muted text-sm">No participants match the current filters.</p>}
    </>
  );
}
