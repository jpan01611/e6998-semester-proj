import assert from "node:assert/strict";
import test from "node:test";
import { getParticipantReview, isFlaggedStudy } from "../utils/participant-review.ts";
import { semesterParticipantDemo } from "../utils/semester-participant-demo.ts";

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
  assert.deepEqual(getParticipantReview(rows, [1, 2, 3, 4, 5]), { flaggedCount: 4, longestStreak: 2 });
  assert.deepEqual(getParticipantReview(rows, [1, 2, 4, 5]), { flaggedCount: 4, longestStreak: 4 });
});

test("the demo includes repeated, occasional, and unflagged participants and mixed undergraduate statuses", () => {
  const { studies, participants } = semesterParticipantDemo;
  const studyIds = studies.map((study) => study.id);
  const counts = participants.map(({ activity }) => getParticipantReview(activity, studyIds).flaggedCount);
  assert.deepEqual(counts, [6, 5, 5, 4, 1, 0, 0, 0]);
  assert.ok(participants.every(({ profile_id, email }) => profile_id.startsWith("demo-") && email === null));
  assert.deepEqual(
    new Set(participants.map(({ undergraduate_status }) => undergraduate_status)),
    new Set(["current", "former", "never", null]),
  );
});
