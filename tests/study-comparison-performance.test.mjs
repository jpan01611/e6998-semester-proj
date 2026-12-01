import test from "node:test";
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";

const baseUrl = process.env.TEST_BASE_URL ?? "http://localhost:3007";
const authCookie = process.env.TEST_AUTH_COOKIE;
const studyA = process.env.TEST_STUDY_A;
const studyB = process.env.TEST_STUDY_B;
const nextStudyA = process.env.TEST_NEXT_STUDY_A;
const nextStudyB = process.env.TEST_NEXT_STUDY_B;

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
