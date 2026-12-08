import assert from "node:assert/strict";
import test from "node:test";
import { getParticipantReview, getStudyParticipantAverages, isFlaggedStudy } from "../utils/participant-review.ts";

const activity = (study_id, liked, median_next_ms = 1_000) =>
  ({ study_id, seen: 100, liked, median_next_ms, median_like_ms: null });

test("review signal requires a strict rate threshold and a measured time at or below one second", () => {
  assert.equal(isFlaggedStudy(activity(1, 95)), false);
  assert.equal(isFlaggedStudy(activity(1, 5)), false);
  assert.equal(isFlaggedStudy(activity(1, 96)), true);
  assert.equal(isFlaggedStudy(activity(1, 4)), true);
  assert.equal(isFlaggedStudy(activity(1, 100, 1_001)), false);
  assert.equal(isFlaggedStudy(activity(1, 100, null)), false);
  assert.equal(isFlaggedStudy({ ...activity(1, 0), seen: 0 }), false);
});

test("a missed study breaks a streak while distinct flags still count towards the warning", () => {
  const rows = [1, 2, 4, 5, 5].map((id) => activity(id, 100));
  assert.deepEqual(getParticipantReview(rows, [1, 2, 3, 4, 5]), {
    flaggedCount: 4, participatedCount: 4, isAcrossStudies: true, longestStreak: 2,
  });
  assert.equal(getParticipantReview(rows, [1, 2, 4, 5]).longestStreak, 4);
});

test("30 percent flags is inclusive and counts partial participation but excludes missed studies", () => {
  const studyIds = Array.from({ length: 12 }, (_, index) => index + 1);
  const rows = studyIds.slice(0, 10).map((id) => activity(id, id <= 3 ? 100 : 40));
  rows[9] = { ...activity(10, 0, null), seen: 0, median_like_ms: 2_000 };
  assert.equal(getParticipantReview(rows, studyIds).isAcrossStudies, true);
  assert.equal(getParticipantReview([...rows, activity(11, 40)], studyIds).isAcrossStudies, false);
  assert.equal(getParticipantReview([], studyIds).isAcrossStudies, false);
});

test("study averages weight participants equally and exclude unavailable metrics independently", () => {
  const averages = getStudyParticipantAverages([
    [activity(1, 100), activity(2, 0, null)],
    [{ ...activity(1, 0, 3_000), seen: 1, median_like_ms: 4_000 }],
    [{ ...activity(1, 0, null), seen: 0, median_like_ms: 2_000 }],
  ]);
  assert.deepEqual(averages.get(1), [50, 2_000, 3_000]);
  assert.deepEqual(averages.get(2), [0, null, null]);
});
