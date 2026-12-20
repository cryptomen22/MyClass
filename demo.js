import { empty, personal, monday, plus, clock } from "./model.js";
export function seed(today) {
  const s = empty(),
    p = personal(),
    base = monday(today);
  for (let i = 0; i < 7; i++) {
    const date = plus(base, i);
    if (i < 5)
      ["english", "biology", "algebra", "art", "history", "physics"].forEach(
        (title, j) => {
          const start = 480 + j * 60;
          s.lessons.push({
            id: "l" + i + j,
            title: "@" + title,
            date,
            room: String(201 + j * 3),
            once: false,
            deleted: false,
            start: clock(start),
            end: clock(start + 45),
          });
        },
      );
    p.routine.push({
      id: "day",
      date,
      once: false,
      start: "15:00",
      end: "22:00",
      blocks: [
        { title: "@homework", start: "16:00", end: "17:00" },
        { title: "@training", start: "18:00", end: "20:00" },
      ],
    });
  }
  s.events.push({ id: "fair", date: plus(base, 11), title: "@fair" });
  s.checks.push(
    { date: plus(base, 9), id: "bio", lesson: "l21", type: "SOCH" },
    { date: plus(base, 9), id: "alg", lesson: "l22", type: "SOCH" },
    { date: plus(base, 4), id: "phy", lesson: "l45", type: "SOR" },
  );
  p.students = ["@aya", "@dan", "@mia", "@noor"].map((title, i) => ({
    id: "s" + i,
    title,
    hobby: i % 2 ? "@art" : "@chess",
    birth: "0" + (i + 3) + "-12",
  }));
  p.tasks.push({
    id: "read",
    title: "@read",
    lesson: "l30",
    date: plus(base, 10),
    due: plus(base, 11),
    time: "16:00",
    duration: 25,
    done: false,
  });
  p.durations = { bio: 20, alg: 30, phy: 15 };
  return { s, p, school: "@school", grade: "8B" };
}
