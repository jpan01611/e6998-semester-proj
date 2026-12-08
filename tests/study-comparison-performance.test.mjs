import test from "node:test";
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";

const baseUrl = process.env.TEST_BASE_URL ?? "http://localhost:3007";
const authCookie = process.env.TEST_AUTH_COOKIE;
const studyA = process.env.TEST_STUDY_A;
const studyB = process.env.TEST_STUDY_B;
const nextStudyA = process.env.TEST_NEXT_STUDY_A;
const nextStudyB = process.env.TEST_NEXT_STUDY_B;
const reportStudyId = process.env.TEST_REPORT_STUDY_ID;
const nextReportStudyId = process.env.TEST_NEXT_REPORT_STUDY_ID;
const profileSearchQuery = process.env.TEST_PROFILE_SEARCH_QUERY;
const selectedProfileId = process.env.TEST_SELECTED_PROFILE_ID;

test(
  "study comparison meets the landing and selected-pair response budgets",
  { timeout: 20_000 },
  async () => {
    const pairs = [[studyA, studyB]];
    if (nextStudyA || nextStudyB) {
      assert.ok(nextStudyA && nextStudyB, "Set both TEST_NEXT_STUDY_A and TEST_NEXT_STUDY_B.");
      pairs.push([nextStudyA, nextStudyB]);
    }

    for (const [a, b] of pairs) {
      const url = new URL("/reports/study-comparison", baseUrl);
      if (a) url.searchParams.set("studyA", a);
      if (b) url.searchParams.set("studyB", b);

      const startedAt = performance.now();
      const response = await fetch(url, {
        headers: authCookie ? { cookie: authCookie } : undefined,
        redirect: "manual",
      });
      const html = await response.text();
      const elapsedMs = performance.now() - startedAt;

      assert.equal(
        response.status,
        200,
        `Expected an authenticated comparison page response. Received HTTP ${response.status}. ` +
          "Set TEST_AUTH_COOKIE to an authenticated browser cookie.",
      );
      const interpretation = html.indexOf("How to interpret the comparison");
      const metrics = html.indexOf("Side-by-Side Metrics");
      assert.ok(interpretation >= 0 && metrics > interpretation, "Expected guidance before metrics.");
      assert.match(html, /What should you do\?/);
      const budgetMs = a && b ? 1_000 : 5_000;
      assert.ok(
        elapsedMs < budgetMs,
        `Study comparison (${a ?? "default"}, ${b ?? "default"}) took ${elapsedMs.toFixed(0)}ms. Expected less than ${budgetMs}ms.`,
      );
    }
  },
);

test("large report loads and study switches meet their response budgets", {
  skip: !reportStudyId,
  timeout: 120_000,
}, async () => {
  assert.ok(authCookie, "Set TEST_AUTH_COOKIE to an authenticated browser cookie.");
  assert.match(reportStudyId, /^\d+$/);
  if (nextReportStudyId) {
    assert.match(nextReportStudyId, /^\d+$/);
    assert.notEqual(reportStudyId, nextReportStudyId, "Use two different large studies.");
  }
  const studyTabs = [
    ["study-detail", "Vote Distribution"],
    ["engagement-risk", "Engagement Risk"],
    ["user-upvote-rate", "User Breakdown"],
    ["vote-timing", "User Breakdown"],
    ["selected-user-report", "Selected User"],
  ];

  const slowReports = [];
  const measure = async (path, heading, budgetMs) => {
    const start = performance.now();
    const response = await fetch(new URL(path, baseUrl), {
      headers: { cookie: authCookie },
      redirect: "manual",
      signal: AbortSignal.timeout(15_000),
    });
    const html = await response.text();
    const elapsed = performance.now() - start;
    assert.equal(response.status, 200, path);
    assert.ok(html.includes(heading), `Expected ${heading} in ${path}.`);
    if (elapsed >= budgetMs) {
      slowReports.push(`${path} took ${elapsed.toFixed(0)} ms (budget ${budgetMs} ms)`);
    }
  };
  await measure("/", "Dashboard", 5_000);
  await measure("/reports/study-participants", "Study participants", 5_000);
  await measure("/reports/archives", "Past semesters", 5_000);
  await measure("/reports/weekly-study-summary?limit=52", "How to read the graphs", 5_000);
  await measure("/reports/weekly-study-summary?limit=8", "How to read the graphs", 3_000);
  await measure("/reports/study-comparison", "Side-by-Side Metrics", 5_000);
  for (const [tab, heading] of studyTabs) {
    await measure(`/study/${reportStudyId}/${tab}`, heading, 5_000);
    if (nextReportStudyId) await measure(`/study/${nextReportStudyId}/${tab}`, heading, 3_000);
  }
  if (nextReportStudyId) {
    await measure(`/reports/study-comparison?studyA=${reportStudyId}&studyB=${nextReportStudyId}`,
      "Side-by-Side Metrics", 3_000);
  }
  if (selectedProfileId) {
    const query = new URLSearchParams({ userId: selectedProfileId });
    await measure(`/study/${reportStudyId}/selected-user-report?${query}`, "Selected User Breakdown", 1_000);
  }
  assert.deepEqual(slowReports, [], "Each report must meet its response budget.");
});

test("authenticated profile search responds in under 1 second", {
  skip: !profileSearchQuery,
  timeout: 10_000,
}, async () => {
  assert.ok(authCookie, "Set TEST_AUTH_COOKIE to an authenticated browser cookie.");
  assert.ok(profileSearchQuery.trim().length >= 3, "Use a known profile search term.");
  const url = new URL("/api/profile-search", baseUrl);
  url.searchParams.set("q", profileSearchQuery);
  const start = performance.now();
  const response = await fetch(url, { headers: { cookie: authCookie }, redirect: "manual" });
  const { results } = await response.json();
  const elapsed = performance.now() - start;
  assert.equal(response.status, 200);
  assert.ok(results?.length, "The test term must match at least one profile.");
  assert.ok(elapsed < 1_000, `Profile search took ${elapsed.toFixed(0)} ms.`);
});
