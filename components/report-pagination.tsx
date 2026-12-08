"use client";

import { useState } from "react";

const PAGE_SIZE = 50;

export function useReportPagination<T>(rows: T[], resetKey: string) {
  const [selection, setSelection] = useState({ resetKey, page: 0 });
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const page = selection.resetKey === resetKey ? Math.min(selection.page, pageCount - 1) : 0;
  const start = page * PAGE_SIZE;

  return {
    visibleRows: rows.slice(start, start + PAGE_SIZE),
    controls: {
      page,
      pageCount,
      start,
      end: Math.min(start + PAGE_SIZE, rows.length),
      total: rows.length,
      changePage: (next: number) => setSelection({ resetKey, page: next }),
    },
  };
}

type PaginationProps = ReturnType<typeof useReportPagination>["controls"];

export function ReportPagination({ page, pageCount, start, end, total, changePage }: PaginationProps) {
  if (pageCount < 2) return null;

  return (
    <div role="group" aria-label="Report results pages" className="flex flex-wrap items-center gap-2 py-2 text-sm">
      <button
        type="button"
        onClick={() => changePage(page - 1)}
        disabled={page === 0}
        className="app-button rounded-lg px-3 py-1.5 disabled:opacity-50"
      >
        Previous
      </button>
      <button
        type="button"
        onClick={() => changePage(page + 1)}
        disabled={page === pageCount - 1}
        className="app-button rounded-lg px-3 py-1.5 disabled:opacity-50"
      >
        Next
      </button>
      <p role="status" className="app-muted">
        {start + 1}–{end} of {total.toLocaleString()}
      </p>
    </div>
  );
}
