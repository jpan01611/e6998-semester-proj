export type ParticipantStudyActivity = {
  study_id: number;
  seen: number;
  liked: number;
  median_next_ms: number | null;
  median_like_ms: number | null;
};

export function isFlaggedStudy(activity: ParticipantStudyActivity) {
  return activity.seen > 0 && activity.median_next_ms !== null &&
    activity.median_next_ms >= 0 && activity.median_next_ms <= 1_000 &&
    (activity.liked * 100 > activity.seen * 95 || activity.liked * 100 < activity.seen * 5);
}

export function getParticipantReview(activity: ParticipantStudyActivity[], orderedStudyIds: number[]) {
  const flaggedIds = new Set(activity.filter(isFlaggedStudy).map((row) => row.study_id));
  let streak = 0;
  let longestStreak = 0;
  for (const id of orderedStudyIds) {
    streak = flaggedIds.has(id) ? streak + 1 : 0;
    longestStreak = Math.max(longestStreak, streak);
  }
  return { flaggedCount: flaggedIds.size, longestStreak };
}
