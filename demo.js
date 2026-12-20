import { empty, personal, monday, plus, clock, dow } from "./model.js";

const timetable = [
  ["english", "algebra", "geography", "biology", "art", "pe"],
  ["history", "physics", "english", "computing", "algebra", "music"],
  ["geography", "biology", "algebra", "english", "pe", "art"],
  ["english", "chemistry", "history", "geometry", "computing", "music"],
  ["geometry", "english", "chemistry", "art", "pe", "physics"],
];
const rooms = {
  english: 204,
  algebra: 312,
  geography: 212,
  biology: 117,
  art: 108,
  history: 220,
  physics: 115,
  computing: 305,
  music: 102,
  chemistry: 119,
  geometry: 312,
  pe: "",
};
const evenings = [
  [
    "15:00",
    "22:00",
    ["homework", "16:00", "17:00"],
    ["basketball", "18:00", "20:00"],
  ],
  [
    "15:00",
    "22:00",
    ["robotics", "15:45", "17:30"],
    ["homework", "18:30", "20:00"],
  ],
  [
    "15:20",
    "21:30",
    ["basketball", "16:00", "17:30"],
    ["homework", "19:00", "20:00"],
  ],
  [
    "15:00",
    "22:00",
    ["guitar", "16:30", "17:15"],
    ["homework", "18:00", "19:00"],
  ],
  [
    "14:30",
    "22:00",
    ["basketball", "16:00", "17:30"],
    ["cinema", "19:00", "21:00"],
  ],
  [
    "10:00",
    "21:00",
    ["swimming", "11:00", "12:30"],
    ["family", "14:00", "18:00"],
  ],
  [
    "11:00",
    "21:00",
    ["family", "12:30", "15:00"],
    ["homework", "17:00", "18:30"],
  ],
];
export function seed(today) {
  const s = empty(),
    p = personal(),
    base = monday(today);
  const on = (n) => plus(base, n);
  evenings.forEach(([start, end, ...activities], i) => {
    const date = on(i);
    timetable[i]?.forEach((title, j) => {
      const at = [480, 540, 600, 670, 725, 780][j] - (i === 4 ? 15 : 0);
      s.lessons.push({
        id: "l" + i + j,
        title: "@" + title,
        date,
        room: String(rooms[title]),
        once: false,
        deleted: false,
        start: clock(at),
        end: clock(at + 45),
      });
    });
    p.routine.push({
      id: "day",
      date,
      once: false,
      start,
      end,
      blocks: activities.map(([key, start, end]) => ({
        title: "@" + key,
        start,
        end,
      })),
    });
  });
  s.events.push(
    ...[
      [11, "fair"],
      [7, "assembly"],
      [12, "cleanup"],
      [6, "books"],
      [3, "debate"],
    ].map(([offset, id]) => ({ id, date: on(offset), title: "@" + id })),
  );
  s.checks.push(
    { date: on(9), id: "bio", lesson: "l21", type: "SOCH" },
    { date: on(9), id: "alg", lesson: "l22", type: "SOCH" },
    { date: on(4), id: "phy", lesson: "l45", type: "SOR" },
    { date: on(11), id: "chem", lesson: "l42", type: "SOR" },
  );
  p.students = ["aya", "dan", "mia", "noor", "kai", "sofi", "sam", "lia"].map(
    (key, i) => ({
      id: "s" + i,
      title: "@" + key,
      hobby:
        "@" +
        [
          "robotics",
          "music",
          "art",
          "chess",
          "basketball",
          "guitar",
          "swimming",
          "booksClub",
        ][i],
      birth: [
        "03-12",
        "08-17",
        "05-24",
        "06-03",
        "10-11",
        "09-20",
        "11-07",
        "02-28",
      ][i],
    }),
  );
  p.tasks = [
    ["read", "l30", 10, 11, "16:00", 25],
    ["report", "l01", 7, 9, "10:00", 30],
    ["build", "l13", 8, 10, "12:05", 40],
    ["map", "l02", 0, 2, "08:00", 15],
    ["draft", "l30", 3, 7, "08:00", 35],
    ["sketch", "l43", 4, 7, "12:05", 15, true],
  ].map(([id, lesson, assigned, due, time, duration, done = false]) => ({
    id,
    lesson,
    title: "@" + id,
    date: on(assigned),
    due: on(due),
    time,
    duration,
    done,
  }));
  p.durations = { bio: 20, alg: 30, phy: 15, chem: 25 };
  return { s, p, school: "@school", grade: "8B", edition: 2 };
}

// Refresh only untouched starter content. Never overwrite a custom lesson or a saved plan.
export function upgradeDemo(saved) {
  if (saved.edition) return saved;
  const base = saved.s.lessons.find((l) => l.id === "l00" && !l.once)?.date;
  if (!base) return { ...saved, edition: 2 };
  const fresh = seed(base),
    { s, p } = saved;
  const original = [
    "english",
    "biology",
    "algebra",
    "art",
    "history",
    "physics",
  ];
  for (const x of fresh.s.lessons) {
    const prev = s.lessons.find(
      (y) => y.id === x.id && y.date === x.date && !y.once,
    );
    const j = Number(x.id[2]);
    if (
      prev &&
      !prev.deleted &&
      prev.title === "@" + original[j] &&
      prev.room === String(201 + j * 3) &&
      prev.start === clock(480 + j * 60) &&
      prev.end === clock(525 + j * 60) &&
      !s.checks.some(
        (c) => c.lesson === x.id && !["bio", "alg", "phy"].includes(c.id),
      ) &&
      !p.tasks.some((t) => t.lesson === x.id && t.id !== "read")
    )
      Object.assign(prev, x);
  }
  for (const day of fresh.p.routine) {
    const r = p.routine.find((r) => r.date === day.date && !r.once);
    if (
      r &&
      r.start === "15:00" &&
      r.end === "22:00" &&
      r.blocks.length === 2 &&
      r.blocks.every(
        (b, i) =>
          b.title === ["@homework", "@training"][i] &&
          b.start === ["16:00", "18:00"][i] &&
          b.end === ["17:00", "20:00"][i],
      ) &&
      !p.plans.some((plan) => dow(plan.date) === dow(day.date))
    )
      Object.assign(r, day);
  }
  for (const [rows, items] of [
    [s.events, fresh.s.events.slice(1)],
    [p.tasks, fresh.p.tasks.slice(1)],
    [p.students, fresh.p.students.slice(4)],
  ])
    for (const x of items) if (!rows.some((y) => y.id === x.id)) rows.push(x);
  return { ...saved, edition: 2 };
}
