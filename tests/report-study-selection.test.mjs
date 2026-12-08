import assert from "node:assert/strict";
import test from "node:test";
import { includeRequestedReportStudies } from "../utils/report-study-selection.ts";
import { NEW_STYLE_MIN_STUDY_ID, parseStudyId } from "../utils/study-ids.ts";

test("study IDs must be whole and safe for exact lookup", () => {
  assert.equal(parseStudyId("123"), 123);
  assert.equal(parseStudyId("0007", NEW_STYLE_MIN_STUDY_ID), 7);
  assert.equal(parseStudyId("6", NEW_STYLE_MIN_STUDY_ID), null);
  for (const value of [undefined, "", "0", "-1", "123abc", "123.5", "1e3", "9007199254740993"]) {
    assert.equal(parseStudyId(value), null);
  }
});

test("accessible direct links are included even outside the picker window", async () => {
  const listed = [{ id: 200 }, { id: 199 }];
  const calls = [];
  const supabase = {
    from: (table) => {
      assert.equal(table, "studies");
      return {
        select: () => ({
          in: (column, ids) => {
            assert.equal(column, "id");
            calls.push(ids);
            return { or: async (filter) => {
            assert.equal(filter, "semester");
            return { data: [{ id: 123 }], error: null };
          } };
          },
        }),
      };
    },
  };

  assert.equal(await includeRequestedReportStudies(supabase, listed, [200], "semester"), listed);
  const all = await includeRequestedReportStudies(supabase, listed, [200, 123, 123, 101], "semester");
  assert.deepEqual(calls, [[123, 101]]);
  assert.deepEqual(all.map((study) => study.id), [200, 199, 123]);
});
