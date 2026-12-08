import assert from "node:assert/strict";
import test from "node:test";
import { performance } from "node:perf_hooks";
import { filterStudyUsers, indexStudyUsers } from "../utils/study-user-filters.ts";
import { sortStudyNewStyleUserRows } from "../utils/study-new-style-user-sort.ts";

const unrestricted = {
  minNavigationEvents: 0,
  maxNavigationEvents: null,
  minLikes: 0,
  maxLikes: null,
  minLikeRate: 0,
  maxLikeRate: 100,
};

test("combined report filters preserve sort order and exclude missing like rates", () => {
  const base = { navigation_events: 5, like_events: 1, user_label: "Analyst", email: null };
  const rows = [
    { ...base, captions_seen: 10, captions_liked: 10, like_rate: 1 },
    { ...base, captions_seen: 30000, captions_liked: 29999, like_rate: 1 },
    { ...base, captions_seen: 0, captions_liked: 0, like_rate: null },
  ];
  const index = indexStudyUsers(rows);
  const filters = { ...unrestricted, minNavigationEvents: 5, minLikes: 1, minLikeRate: 100 };
  assert.deepEqual(filterStudyUsers(index, "analyst", filters), rows.slice(0, 2));
});

test("navigation and like count ranges apply both endpoints inclusively", () => {
  const base = { user_label: "Participant", email: null, captions_seen: 8, captions_liked: 4, like_rate: 0.5 };
  const rows = [
    { ...base, navigation_events: 12, like_events: 0 },
    { ...base, navigation_events: 16, like_events: 2 },
    { ...base, navigation_events: 20, like_events: 3 },
    { ...base, navigation_events: 10, like_events: 0 },
  ];
  const index = indexStudyUsers(rows);
  const filters = { ...unrestricted, minNavigationEvents: 12, maxNavigationEvents: 16, maxLikes: 2 };
  assert.deepEqual(filterStudyUsers(index, "", filters), rows.slice(0, 2));
  assert.deepEqual(filterStudyUsers(index, "", { ...filters, maxLikes: 0 }), rows.slice(0, 1));
  assert.deepEqual(filterStudyUsers(index, "", { ...filters, minLikes: 2 }), rows.slice(1, 2));
});

test("navigation event and like rate sorts each support both directions", () => {
  const base = {
    like_events: 1,
    captions_seen: 10,
    median_time_to_next_caption_minutes: null,
    median_time_to_vote_minutes: null,
    primary_input_method: "Button",
  };
  const rows = [
    { ...base, user_label: "A", navigation_events: 30, like_rate: 0.1 },
    { ...base, user_label: "B", navigation_events: 10, like_rate: 0.9 },
  ];
  assert.deepEqual(sortStudyNewStyleUserRows(rows, "navigation_events", "desc"), rows);
  assert.deepEqual(sortStudyNewStyleUserRows(rows, "navigation_events", "asc"), [rows[1], rows[0]]);
  assert.deepEqual(sortStudyNewStyleUserRows(rows, "like_rate", "asc"), rows);
  assert.deepEqual(sortStudyNewStyleUserRows(rows, "like_rate", "desc"), [rows[1], rows[0]]);
});

test("applying a filter to 100,000 indexed users takes under one second", (context) => {
  const rows = Array.from({ length: 100_000 }, (_, id) => ({
    user_label: `Participant ${id}`,
    email: null,
    navigation_events: 100,
    like_events: 80,
    captions_seen: 100,
    captions_liked: 80,
    like_rate: 0.8,
  }));
  const index = indexStudyUsers(rows);
  const filters = { ...unrestricted, minNavigationEvents: 50, minLikes: 20, minLikeRate: 50 };
  const start = performance.now();
  const matches = filterStudyUsers(index, "Participant", filters);
  const elapsed = performance.now() - start;
  assert.equal(matches.length, rows.length);
  assert.ok(elapsed < 1_000, `Filtering took ${elapsed.toFixed(1)} ms.`);
  context.diagnostic(`Filter scan completed in ${elapsed.toFixed(1)} ms.`);
});
