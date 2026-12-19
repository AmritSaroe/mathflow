import test from "node:test";
import assert from "node:assert/strict";
import { question, valid, mastery, stats, targets } from "./engine.js";
test("all eight drill ranges and answers", () => {
  for (const i of targets.keys()) {
    let last;
    for (let j = 0; j < 500; j++) {
      const { n, answer } = question(i, [], last);
      assert.notEqual(n, last);
      assert.ok(valid(i, n));
      assert.equal(
        answer,
        [10 - n, 100 - n, 1000 - n, n * 2, n * 2, n / 2, n / 2, n / 2][i],
      );
      last = n;
    }
  }
});
test("mastery requires 50 independent questions and 3 qualifying days", () => {
  const rows = Array.from({ length: 50 }, (_, k) => ({
    i: 0,
    n: 7,
    value: 3,
    t: new Date(2026, 1, 1 + (k % 3)).getTime(),
    ms: 950,
  }));
  assert.equal(mastery(rows, 0).done, true);
  assert.equal(mastery(rows.slice(1), 0).done, false);
  assert.equal(
    mastery(
      rows.map((r) => ({ ...r, t: 0 })),
      0,
    ).done,
    false,
  );
  assert.equal(
    mastery([...rows, { ...rows[0], review: true, value: 0 }], 0).percent,
    100,
  );
  for (const r of rows.slice(0, 6)) r.ms = 1200;
  assert.equal(mastery(rows, 0).percent, 88);
  assert.equal(mastery(rows, 0).done, false);
});
test("mistakes and skips count toward accuracy but not median time", () => {
  const a = [null, 0, 3, 3].map((value, j) => ({
    i: 0,
    n: 7,
    value,
    ms: j * 1000,
  }));
  assert.deepEqual(stats(a), {
    count: 4,
    hits: 2,
    median: 2.5,
    accuracy: "50%",
  });
});
