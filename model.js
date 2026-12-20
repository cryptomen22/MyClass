const pad = (n) => String(n).padStart(2, "0");
export const iso = (d) =>
  [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-");
export const date = (s) => new Date(s + "T12:00:00");
export function plus(s, n) {
  let d = date(s);
  d.setDate(d.getDate() + n);
  return iso(d);
}
export const dow = (s) => (date(s).getDay() + 6) % 7;
export const monday = (s) => plus(s, -dow(s));
export const minutes = (s) => +s.slice(0, 2) * 60 + +s.slice(3);
export const clock = (n) => pad(Math.floor(n / 60)) + ":" + pad(n % 60);
export const uid = () => crypto.randomUUID();
export const empty = () => ({ lessons: [], events: [], checks: [] });
export const personal = () => ({
  students: [],
  tasks: [],
  routine: [],
  plans: [],
});
export function active(rows, d) {
  const found = new Map();
  for (const r of rows) {
    if (r.date > d || dow(r.date) !== dow(d) || (r.once && r.date !== d))
      continue;
    const old = found.get(r.id);
    if (!old || r.once || (!old.once && old.date < r.date)) found.set(r.id, r);
  }
  return [...found.values()].filter((r) => !r.deleted);
}
export const lessons = (s, d) =>
  active(s.lessons, d).sort((a, b) => a.start.localeCompare(b.start));
export function upsert(rows, r, version = false) {
  const i = rows.findIndex(
    (x) =>
      x.id === r.id && (!version || (x.date === r.date && x.once === r.once)),
  );
  if (i < 0) rows.push(r);
  else rows[i] = r;
}
export function free(p, d) {
  const r = active(p.routine, d)[0];
  if (!r) return null;
  const out = [],
    end = minutes(r.end);
  let a = minutes(r.start);
  for (const b of [...r.blocks, ...p.plans.filter((x) => x.date === d)].sort(
    (x, y) => x.start.localeCompare(y.start),
  )) {
    const t = Math.min(minutes(b.start), end);
    if (a < t) out.push([a, t]);
    a = Math.max(a, minutes(b.end));
  }
  if (a < end) out.push([a, end]);
  return out;
}
export function slots(p, day, now, deadline, time, n, limit = Infinity) {
  const res = [];
  if (!(n > 0)) return res;
  for (let d = day; d <= deadline; d = plus(d, 1)) {
    for (let [a, b] of free(p, d) || []) {
      if (d === day) a = Math.max(a, now);
      if (d === deadline) b = Math.min(b, minutes(time));
      if (b - a >= n)
        res.push({
          date: d,
          start: clock(a),
          end: clock(a + n),
          until: clock(b),
        });
      if (res.length >= limit) return res;
    }
  }
  return res;
}
const schema = {
  lessons: {
    id: "id",
    date: "date",
    once: "bool",
    deleted: "bool",
    title: "text",
    start: "time",
    end: "time",
    room: "optional",
  },
  events: { id: "id", date: "date", title: "text" },
  checks: { id: "id", date: "date", lesson: "id", type: "type" },
};
export const validDate = (s) =>
  typeof s === "string" && /^20\d\d-\d\d-\d\d$/.test(s) && iso(date(s)) === s;
const tests = {
  date: validDate,
  bool: (v) => typeof v === "boolean",
  id: (v) => typeof v === "string" && /^[\w-]{1,80}$/.test(v),
  text: (v) => tests.optional(v) && !!v.trim(),
  optional: (v) => typeof v === "string" && v.length <= 100,
  time: (v) => typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v),
  type: (v) => ["SOR", "SOCH"].includes(v),
};
export function validate(s) {
  if (!s || Object.keys(s).length !== 3) throw Error();
  for (const [key, fields] of Object.entries(schema)) {
    if (!Array.isArray(s[key])) throw Error();
    const ids = new Set();
    for (const r of s[key]) {
      if (
        !r ||
        Object.keys(r).length !== Object.keys(fields).length ||
        !Object.entries(fields).every(([k, t]) => tests[t](r[k]))
      )
        throw Error();
      const id = key === "lessons" ? [r.id, r.date, r.once].join(":") : r.id;
      if (ids.has(id) || (key === "lessons" && r.start >= r.end)) throw Error();
      ids.add(id);
    }
  }
  for (const c of s.checks)
    if (!lessons(s, c.date).some((l) => l.id === c.lesson)) throw Error();
  return s;
}
export function merge(s, data) {
  if (data?.version !== 1 || Object.keys(data).length !== 2) throw Error();
  const out = structuredClone(s);
  for (const [k, rows] of Object.entries(validate(data.schedule)))
    for (const r of rows) upsert(out[k], r, k === "lessons");
  return validate(out);
}

// Return at most two windows when checking a competing task. A single booking
// can only consume one window, so two different fits are already sufficient.
export function studyOptions(p, day, now, task, others, preferred) {
  const options = slots(p, day, now, task.date, task.time, task.duration);
  if (!options.length) return [];
  const constraints = new Map();
  for (const other of others) {
    if (!other.duration || !other.date || other.id === task.id) continue;
    const fits = slots(p, day, now, other.date, other.time, other.duration, 2);
    if (fits.length !== 1) continue;
    const w = fits[0];
    if (!constraints.has(w.date)) constraints.set(w.date, []);
    constraints.get(w.date).push({ w, other });
  }
  const choices = options.map((o) => {
    const blocked = (constraints.get(o.date) || [])
      .filter(
        ({ w, other }) =>
          minutes(o.start) - minutes(w.start) < other.duration &&
          minutes(w.until) - minutes(o.end) < other.duration,
      )
      .map(({ other }) => other.id);
    const left =
      free(p, o.date).reduce((total, [a, z]) => total + z - a, 0) -
      task.duration;
    return { ...o, left, blocked };
  });
  const best =
    choices.find((o) => !o.blocked.length && o.date === preferred) ||
    choices.find((o) => !o.blocked.length);
  if (best) best.suggested = true;
  return choices;
}
