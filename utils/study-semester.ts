export const ACTIVE_STUDY_SEMESTER = {
  label: "Fall 2026",
  start: "2026-09-01T04:00:00Z",
  end: "2027-01-01T05:00:00Z",
};

const { start, end } = ACTIVE_STUDY_SEMESTER;

// Prefer the scheduled start, with the creation date for unscheduled studies.
export const ACTIVE_STUDY_DATE_FILTER =
  `and(start_datetime_utc.gte.${start},start_datetime_utc.lt.${end}),` +
  `and(start_datetime_utc.is.null,created_datetime_utc.gte.${start},created_datetime_utc.lt.${end})`;

export const ARCHIVED_STUDY_DATE_FILTER =
  `start_datetime_utc.lt.${start},and(start_datetime_utc.is.null,created_datetime_utc.lt.${start})`;
