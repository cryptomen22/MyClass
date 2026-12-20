import test from "node:test";
import assert from "node:assert/strict";
import {
  free,
  slots,
  studyOptions,
  plus,
  lessons,
  upsert,
  merge,
  validate,
} from "../model.js";
import { seed, upgradeDemo } from "../demo.js";
const mon = "2026-03-30",
  tue = plus(mon, 1),
  wed = plus(mon, 2);
test("radar respects deadlines, reserved time and 29 minutes", () => {
  const { p } = seed(mon);
  p.routine[0].end = "15:30";
  p.routine[1].end = "15:25";
  const find = (n) => slots(p, mon, 0, wed, "09:00", n);
  assert.deepEqual(
    find(20).map((x) => x.date),
    [mon, tue],
  );
  p.plans.push(find(20)[1]);
  assert.deepEqual(free(p, tue), [[920, 925]]);
  assert.deepEqual(
    find(30).map((x) => x.date),
    [mon],
  );
  p.routine[0].end = "15:29";
  assert.deepEqual(find(30), []);
  assert.deepEqual(find(0), []);
});
test("overlap clipped once", () => {
  const { p } = seed(mon);
  assert.deepEqual(free(p, mon), [
    [900, 960],
    [1020, 1080],
    [1200, 1320],
  ]);
  p.routine[0].blocks.push({ start: "16:30", end: "19:30" });
  assert.deepEqual(free(p, mon), [
    [900, 960],
    [1200, 1320],
  ]);
});
test("month, single replacement and future version", () => {
  const { s } = seed(mon);
  assert.equal(wed, "2026-04-01");
  const l = lessons(s, mon)[0];
  upsert(s.lessons, { ...l, date: plus(mon, 7), title: "B" }, true);
  upsert(
    s.lessons,
    { ...l, date: plus(mon, 14), once: true, title: "C" },
    true,
  );
  assert.deepEqual(
    [0, 7, 14, 21].map((i) => lessons(s, plus(mon, i))[0].title),
    [l.title, "B", "C", "B"],
  );
});
test("move a check independently and merge twice", () => {
  const { s } = seed(mon),
    old = structuredClone(s),
    date = plus(mon, 8);
  upsert(s.checks, { ...s.checks[0], date, lesson: lessons(s, date)[1].id });
  assert.equal(s.checks.length, old.checks.length);
  assert.deepEqual(s.lessons, old.lessons);
  const file = { version: 1, schedule: s };
  assert.deepEqual(merge(merge(old, file), file), s);
  s.events[0].date = "2026-02-30";
  assert.throws(() => merge(old, file));
  assert.throws(() => validate({ ...old, students: [] }));
});

test("only slot warning leaves the larger block free", () => {
  const { p } = seed(mon);
  p.routine[0].end = "15:30";
  p.routine[1].end = "15:25";
  const biology = { id: "bio", date: wed, time: "09:00", duration: 20 };
  const algebra = { id: "alg", date: wed, time: "10:00", duration: 30 };
  const choices = studyOptions(p, mon, 0, biology, [algebra], mon);
  assert.deepEqual(choices[0].blocked, ["alg"]);
  assert.equal(choices[1].suggested, true);
  assert.equal(choices[1].left, 5);
  assert.equal(p.plans.length, 0);
  p.routine[0].end = "15:50";
  assert.deepEqual(
    studyOptions(p, mon, 0, biology, [algebra], mon)[0].blocked,
    [],
  );
});
test("demo changes by day, preserves personalized entries and plans during upgrade", () => {
  const saved = seed(mon);
  delete saved.edition;
  saved.s.lessons[0].title = "My subject";
  saved.p.plans.push({ date: mon, start: "17:00", end: "17:30", task: "bio" });
  const changed = upgradeDemo(saved);
  assert.equal(changed.s.lessons[0].title, "My subject");
  assert.equal(changed.p.plans.length, 1);
  assert.notDeepEqual(
    lessons(changed.s, mon).map((l) => l.title),
    lessons(changed.s, tue).map((l) => l.title),
  );
  validate(changed.s);
  assert.deepEqual(changed, upgradeDemo(structuredClone(changed)));
});
