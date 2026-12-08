export type ParticipantStudyActivity = {
  study_id: number;
  seen: number;
  liked: number;
  median_next_ms: number | null;
  median_like_ms: number | null;
};

export const ACROSS_STUDIES_THRESHOLD = 30;

export function getStudyParticipantAverages(activities: ParticipantStudyActivity[][]) {
  type MetricTotals = [likeRate: number, medianNextMs: number, medianLikeMs: number];
  const byStudy = new Map<number, { sums: MetricTotals; counts: MetricTotals }>();
  for (const activity of activities) {
    for (const row of activity) {
      const totals = byStudy.get(row.study_id) ?? { sums: [0, 0, 0], counts: [0, 0, 0] };
      const values = [
        row.seen > 0 ? 100 * row.liked / row.seen : null,
        row.median_next_ms,
        row.median_like_ms,
      ];
      values.forEach((value, index) => {
        if (value === null) return;
        totals.sums[index] += value;
        totals.counts[index] += 1;
      });
      byStudy.set(row.study_id, totals);
    }
  }
  return new Map(Array.from(byStudy, ([id, { sums, counts }]) => [
    id,
    sums.map((sum, index) => counts[index] ? sum / counts[index] : null),
  ]));
}

export function isFlaggedStudy(activity: ParticipantStudyActivity) {
  return activity.seen > 0 && activity.median_next_ms !== null &&
    activity.median_next_ms >= 0 && activity.median_next_ms <= 1_000 &&
    (activity.liked * 100 > activity.seen * 95 || activity.liked * 100 < activity.seen * 5);
}

export function getParticipantReview(activity: ParticipantStudyActivity[], orderedStudyIds: number[]) {
  const flaggedIds = new Set(activity.filter(isFlaggedStudy).map((row) => row.study_id));
  const participatedCount = new Set(activity.map((row) => row.study_id)).size;
  let streak = 0;
  let longestStreak = 0;
  for (const id of orderedStudyIds) {
    streak = flaggedIds.has(id) ? streak + 1 : 0;
    longestStreak = Math.max(longestStreak, streak);
  }
  return {
    flaggedCount: flaggedIds.size,
    participatedCount,
    isAcrossStudies: participatedCount > 0 && 100 * flaggedIds.size >= ACROSS_STUDIES_THRESHOLD * participatedCount,
    longestStreak,
  };
}
