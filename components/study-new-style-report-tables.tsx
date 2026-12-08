"use client";

import { useDeferredValue, useId, useMemo, useState, useTransition } from "react";

import { ReportPagination, useReportPagination } from "@/components/report-pagination";
import { ReportRangeFilter } from "@/components/report-range-filter";
import {
  filterStudyUsers,
  indexStudyUsers,
  type StudyUserMetricFilters,
} from "@/utils/study-user-filters";
import { formatDurationFromMinutes } from "@/utils/format-duration";
import {
  DEFAULT_STUDY_NEW_STYLE_SORT_DIRECTION,
  DEFAULT_STUDY_NEW_STYLE_USER_SORT_KEY,
  getNextStudyNewStyleUserSortDirection,
  sortStudyNewStyleUserRows,
  type StudyNewStyleSortDirection,
  type StudyNewStyleUserSortKey,
} from "@/utils/study-new-style-user-sort";

export type StudyNewStyleUserTableRow = {
  profile_id: string;
  user_label: string;
  email: string | null;
  navigation_events: number;
  like_events: number;
  captions_seen: number;
  captions_liked: number;
  like_rate: number | null;
  median_time_to_next_caption_minutes: number | null;
  median_time_to_vote_minutes: number | null;
  primary_input_method: string;
  undergraduate_status: string | null;
};

const UserSortArrowIcon = ({ direction }: { direction: StudyNewStyleSortDirection }) => (
  <svg
    aria-hidden="true"
    className="size-3.5 shrink-0 stroke-current"
    fill="none"
    viewBox="0 0 16 16"
  >
    {direction === "asc" ? (
      <path
        d="M8 3.5v9M4.5 7 8 3.5 11.5 7"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    ) : (
      <path
        d="M8 12.5v-9M4.5 9 8 12.5 11.5 9"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    )}
  </svg>
);

const getAriaSort = (
  activeSortBy: StudyNewStyleUserSortKey,
  activeSortDirection: StudyNewStyleSortDirection,
  column: StudyNewStyleUserSortKey,
) => {
  if (activeSortBy !== column) {
    return "none";
  }

  return activeSortDirection === "asc" ? "ascending" : "descending";
};

const formatPercent = (value: number | null) => {
  if (value === null || !Number.isFinite(value)) {
    return "n/a";
  }

  return `${(value * 100).toFixed(1)}%`;
};

const undergraduateStatusLabels: Record<string, string> = {
  current: "Current",
  former: "Former",
  never: "Never",
};

const emptyMetricFilters: StudyUserMetricFilters = {
  minNavigationEvents: 0,
  maxNavigationEvents: null,
  minLikes: 0,
  maxLikes: null,
  minLikeRate: 0,
  maxLikeRate: 100,
};

type StudyNewStyleUserTableProps = {
  rows: StudyNewStyleUserTableRow[];
  voteBased?: boolean;
};

export function StudyNewStyleUserTable({ rows, voteBased = false }: StudyNewStyleUserTableProps) {
  const [sortBy, setSortBy] = useState<StudyNewStyleUserSortKey>(
    DEFAULT_STUDY_NEW_STYLE_USER_SORT_KEY,
  );
  const [sortDirection, setSortDirection] = useState<StudyNewStyleSortDirection>(
    DEFAULT_STUDY_NEW_STYLE_SORT_DIRECTION,
  );
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filtersId = useId();
  const [filterText, setFilterText] = useState("");
  const [metrics, setMetrics] = useState(emptyMetricFilters);
  const deferredFilterText = useDeferredValue(filterText);
  const deferredMetrics = useDeferredValue(metrics);
  const [isPending, startTransition] = useTransition();
  const indexedRows = useMemo(
    () => indexStudyUsers(sortStudyNewStyleUserRows(rows, sortBy, sortDirection)),
    [rows, sortBy, sortDirection],
  );
  const sortedRows = useMemo(
    () => filterStudyUsers(indexedRows, deferredFilterText, deferredMetrics),
    [indexedRows, deferredFilterText, deferredMetrics],
  );
  const { visibleRows, controls } = useReportPagination(
    sortedRows,
    JSON.stringify([deferredFilterText, deferredMetrics, sortBy, sortDirection]),
  );
  const isFiltering = filterText !== deferredFilterText || metrics !== deferredMetrics;
  const hasFilters = Boolean(filterText.trim()) ||
    metrics.minNavigationEvents > 0 || metrics.maxNavigationEvents !== null ||
    metrics.minLikes > 0 || metrics.maxLikes !== null ||
    metrics.minLikeRate > 0 || metrics.maxLikeRate < 100;
  const { navigationMax, likesMax } = useMemo(() => rows.reduce(
    (limits, row) => {
      limits.navigationMax = Math.max(limits.navigationMax, row.navigation_events);
      limits.likesMax = Math.max(limits.likesMax, row.like_events);
      return limits;
    },
    { navigationMax: 0, likesMax: 0 },
  ), [rows]);

  const handleSort = (column: StudyNewStyleUserSortKey) => {
    const nextSortDirection = getNextStudyNewStyleUserSortDirection({
      activeSortBy: sortBy,
      activeSortDirection: sortDirection,
      nextSortBy: column,
    });

    startTransition(() => {
      setSortBy(column);
      setSortDirection(nextSortDirection);
    });
  };

  const renderSortableHeader = (label: string, column: StudyNewStyleUserSortKey) => (
    <th
      aria-sort={getAriaSort(sortBy, sortDirection, column)}
      className="px-3 py-2 text-left font-semibold"
      scope="col"
    >
      <button
        type="button"
        disabled={isPending}
        onClick={() => handleSort(column)}
        className="inline-flex cursor-pointer items-center gap-2 text-left hover:underline focus-visible:outline-none focus-visible:underline disabled:cursor-wait"
      >
        <span>{label}</span>
        {sortBy === column ? (
          <span className="app-muted inline-flex items-center" aria-hidden="true">
            <UserSortArrowIcon direction={sortDirection} />
          </span>
        ) : null}
      </button>
    </th>
  );

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-expanded={filtersOpen}
          aria-controls={filtersId}
          onClick={() => setFiltersOpen((current) => !current)}
          className="app-button group inline-flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium"
        >
          Filters
          <span
            aria-hidden="true"
            className="mr-1 size-2 rotate-45 border-b-2 border-r-2 group-aria-expanded:rotate-[225deg]"
          />
        </button>
        <p role="status" className="app-muted text-sm">
          Showing {sortedRows.length.toLocaleString()} of {rows.length.toLocaleString()} users
          {isFiltering ? "..." : ""}
        </p>
      </div>
      <div id={filtersId} hidden={!filtersOpen} className="app-card space-y-4 rounded-xl p-4">
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="app-muted space-y-1 text-sm">
            <span className="block">Filter users</span>
            <input
              type="search"
              value={filterText}
              onChange={(event) => setFilterText(event.target.value)}
              placeholder="Name or email"
              className="app-input h-9 w-full rounded-md px-2 text-sm outline-none"
            />
          </label>
          <ReportRangeFilter
            label="Navigation events"
            min={metrics.minNavigationEvents}
            max={metrics.maxNavigationEvents ?? navigationMax}
            maximum={navigationMax}
            onChange={(min, max) => setMetrics((current) => ({
              ...current,
              minNavigationEvents: min,
              maxNavigationEvents: max === navigationMax ? null : max,
            }))}
          />
          <ReportRangeFilter
            label={voteBased ? "Vote events" : "Likes"}
            min={metrics.minLikes}
            max={metrics.maxLikes ?? likesMax}
            maximum={likesMax}
            onChange={(min, max) => setMetrics((current) => ({
              ...current,
              minLikes: min,
              maxLikes: max === likesMax ? null : max,
            }))}
          />
          <ReportRangeFilter
            label="Like rate"
            min={metrics.minLikeRate}
            max={metrics.maxLikeRate}
            maximum={100}
            percentage
            onChange={(min, max) => setMetrics((current) => ({
              ...current,
              minLikeRate: min,
              maxLikeRate: max,
            }))}
          />
        </div>
        {hasFilters ? (
          <button
            type="button"
            onClick={() => {
              setFilterText("");
              setMetrics(emptyMetricFilters);
            }}
            className="app-button cursor-pointer rounded-lg px-3 py-2 text-sm font-medium transition"
          >
            Clear filters
          </button>
        ) : null}
      </div>
      <ReportPagination {...controls} />
      <div
        className="app-table-shell overflow-x-auto rounded-xl"
        aria-busy={isPending || isFiltering}
      >
        {sortedRows.length ? (
          <table className="app-table min-w-full divide-y divide-slate-200/60 text-sm dark:divide-slate-700/60">
            <thead>
              <tr>
                {renderSortableHeader("User", "user_label")}
                {renderSortableHeader("Nav events", "navigation_events")}
                {renderSortableHeader(voteBased ? "Vote events" : "Likes", "like_events")}
                {renderSortableHeader("Seen", "captions_seen")}
                {renderSortableHeader("Like rate", "like_rate")}
                {renderSortableHeader("Median next", "median_time_to_next_caption_minutes")}
                {renderSortableHeader(voteBased ? "Median vote" : "Median like", "median_time_to_vote_minutes")}
                {renderSortableHeader("Input", "primary_input_method")}
                <th scope="col" className="px-3 py-2 text-left font-semibold">Undergraduate status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {visibleRows.map((row) => (
                <tr key={row.profile_id}>
                  <td className="min-w-56 px-3 py-2 align-top">
                    <div className="font-medium">{row.user_label}</div>
                    <div className="app-muted mt-1 break-all text-xs">{row.email ?? "n/a"}</div>
                  </td>
                  <td className="px-3 py-2 align-top">{row.navigation_events.toLocaleString()}</td>
                  <td className="px-3 py-2 align-top">{row.like_events.toLocaleString()}</td>
                  <td className="px-3 py-2 align-top">{row.captions_seen.toLocaleString()}</td>
                  <td className="px-3 py-2 align-top">
                    <div>{formatPercent(row.like_rate)}</div>
                    <div className="app-muted text-xs">
                      {row.captions_liked.toLocaleString()} liked /{" "}
                      {row.captions_seen.toLocaleString()} seen
                    </div>
                  </td>
                  <td className="px-3 py-2 align-top">
                    {formatDurationFromMinutes(row.median_time_to_next_caption_minutes)}
                  </td>
                  <td className="px-3 py-2 align-top">
                    {formatDurationFromMinutes(row.median_time_to_vote_minutes)}
                  </td>
                  <td className="px-3 py-2 align-top">{row.primary_input_method}</td>
                  <td className="whitespace-nowrap px-3 py-2 align-top">
                    {undergraduateStatusLabels[row.undergraduate_status ?? ""] ?? "Unknown"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="app-muted p-3 text-sm">No users match the current filters.</p>
        )}
      </div>
    </>
  );
}
