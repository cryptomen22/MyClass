import {
  iso,
  plus,
  date,
  monday,
  minutes,
  clock,
  uid,
  active,
  lessons,
  free,
  studyOptions,
  upsert,
  validate,
  merge,
  validDate,
} from "./model";
import { selectTheme, themeSelect, toggleTheme } from "./theme";
import { seed } from "./demo";
import { readDemo, writeDemo, readPrivate, writePrivate } from "./storage";
import { lang, t, language } from "./i18n";
import {
  btn as b,
  field as f,
  icon as i,
  esc,
  fmt,
  dur,
  option,
  languageSelect,
  logo,
} from "./ui";
const main = document.querySelector("main"),
  dialog = document.querySelector("dialog"),
  notice = document.querySelector("#notice");
let today = iso(new Date()),
  day = today,
  page = "today",
  mode = "",
  data,
  user,
  cloud,
  classStore,
  cid,
  owner,
  people = [],
  subscriptions = [],
  revision,
  submit,
  modalAction,
  timer,
  working = false;
const days = (d, n = 7) => Array.from({ length: n }, (_, j) => plus(d, j));
const now = () => {
  let d = new Date();
  return d.getHours() * 60 + d.getMinutes() + Number(d.getSeconds() > 0);
};
const demo = () => mode === "demo";
const plain = (s) =>
  demo() && s?.startsWith("@")
    ? s.startsWith("@@")
      ? s.slice(1)
      : t(s.slice(1))
    : s;
const name = (s) => esc(plain(s));
const entered = (s) => (demo() && s?.startsWith("@") ? "@" + s : s);
const item = (list, id) => list.find((x) => x.id === id);
const weekday = (d) => {
  const text = fmt(d, { weekday: "long" });
  return text[0].toLocaleUpperCase(lang) + text.slice(1);
};
const full = (d) => weekday(d) + ", " + fmt(d);
const sum = (w) => w.reduce((n, [a, z]) => n + z - a, 0);
const short = (k, style = "") => b(k, t(k), style);
const arrow = i("next");
const plusBtn = (k, a = k) => b(a, i("add") + t(k), "soft");
const pair = (...html) => '<div class="pair">' + html.join("") + "</div>";
const note = (x) => '<p class="note">' + x + "</p>";
const stamp = (type) => `<span class="tag ${type}">${i(type)}${t(type)}</span>`;
const assessment = (type) =>
  lang === "en" ? t(type) : t(type) + " · " + t(type + "info");
const headerTools = () =>
  '<div class="tools">' + toggleTheme() + languageSelect() + "</div>";
const school = () => name(data.school) + " · " + esc(data.grade);
function toast(msg) {
  clearTimeout(timer);
  notice.textContent = t(msg);
  notice.className = "visible";
  timer = setTimeout(() => (notice.className = ""), 3800);
}
function error(msg = "invalid") {
  if (dialog.open) {
    const message = dialog.querySelector(".error");
    message.textContent = t(msg);
    message.scrollIntoView({ block: "nearest" });
  } else if (main.querySelector(".feedback")) feedback(msg);
  else toast(msg);
}
function modal(key, body, fn, action, save = "save") {
  submit = fn;
  modalAction = action;
  dialog.dataset.kind = key;
  dialog.setAttribute("aria-label", t(key));
  dialog.innerHTML = `<div class="row"><h2>${t(key)}</h2>${b("close", i("close"), "circle", "close")}</div><form id="editor" novalidate>${body}<div class="error" role="alert"></div></form>${fn ? '<button form="editor" class="primary wide">' + t(save) + "</button>" : ""}`;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  dialog.querySelector("form").scrollTop = 0;
}
function close() {
  dialog.close();
  submit = modalAction = null;
}
function landing() {
  main.innerHTML = `<header>${logo()}${headerTools()}</header>
 <section class="landing"><div class="hero"><div><h1>${t("hero")}<br><em>${t("focus")}</em></h1><p>${t("intro")}</p></div><img src="${import.meta.env.BASE_URL}school.svg" alt=""></div>
 <div class="choices">${["demo", "use"].map((k, j) => b(k, `<span class="tile">${i(k)}</span><span><strong>${t(k)}</strong><small>${t(j ? "real" : "sample")}</small></span>${arrow}`, "choice " + k)).join("")}</div></section>`;
}
function render() {
  document.documentElement.lang = lang;
  document.title = t("brand");
  const route = [mode, !!data, page, day].join(":");
  main.classList.toggle("changing", main.dataset.route !== route);
  main.dataset.route = route;
  main.dataset.page = page;
  if (!mode) return landing();
  if (!data) return account();
  const nav =
    "<nav>" +
    ["today", "week", "brand"]
      .map((k) => b(k, i(k) + t(k), k === page ? "selected" : ""))
      .join("") +
    "</nav>";
  main.innerHTML = `<header>${logo()}${nav}<div class="tools">${demo() ? '<span class="demoLabel">' + t("badge") + "</span>" : ""}${b("settings", i("settings"), "circle", "settings")}</div></header>
 <div class="context">${i("use")}${school()}</div>${page === "brand" ? roster() : dashboard()}`;
}
function nextLesson() {
  for (const d of days(today, 15)) {
    const l = lessons(data.s, d).find(
      (l) => d !== today || minutes(l.end) > now(),
    );
    if (l)
      return `<div class="banner"><div><small>${t(d === today && minutes(l.start) <= now() ? "now" : "next")}</small><h2>${name(l.title)}</h2><span>${d !== today ? full(d) + "<br>" : ""}<time>${l.start}–${l.end}</time>${l.room ? " · " + t("room") + " " + esc(l.room) : ""}</span></div></div>`;
  }
  return "";
}
const checks = (d) => data.s.checks.filter((x) => x.date === d);
function strip() {
  return (
    '<div class="strip">' +
    days(monday(day))
      .map((d) => {
        const tags = [
          ...new Set([
            ...checks(d).map((c) => c.type),
            ...data.s.events.filter((e) => e.date === d).map(() => "event"),
          ]),
        ];
        return b(
          "day:" + d,
          `<small>${fmt(d, { weekday: "short" })}</small><strong>${date(d).getDate()}</strong><div class="${checks(d).length ? "exam" : ""}">${tags.map((k) => i(k)).join("")}</div>`,
          (day === d ? "chosen " : "") + (tags.length ? "marked" : ""),
        );
      })
      .join("") +
    "</div>"
  );
}
function dayCount() {
  const count = checks(day).length;
  if (count)
    return lang === "en"
      ? count + " " + (count === 1 ? t("oneCheck") : t("checks").toLowerCase())
      : t("checks") + " · " + count;
  const ls = lessons(data.s, day);
  return ls.length
    ? t("lessons") +
        " · " +
        ls.length +
        "  /  " +
        ls[0].start +
        "–" +
        ls.at(-1).end
    : t("weekend");
}
function dashboard() {
  const mon = monday(day),
    week = page === "week",
    w = free(data.p, day);
  return `<section class="row heading"><div><h1>${t(page)}</h1><p>${week ? fmt(mon) + " – " + fmt(plus(mon, 6), { day: "numeric", month: "short", year: "numeric" }) : full(day)}</p></div>
 ${week ? '<div class="tools">' + b("prev", i("prev"), "circle", "prev") + b("forward", arrow, "circle", "nextWeek") + "</div>" : b("week", t("nextWeek") + arrow, "soft")}</section>
 ${week ? strip() : nextLesson()}
 <div class="daySummary" aria-live="polite">
 ${week ? `<div><strong>${full(day)}</strong><small>${dayCount()}</small></div>` : ""}
 ${b(w ? "jump" : "set", i("free") + (w ? `<span>${t("free")}<b>${dur(sum(w))}</b></span>` : t("set")) + arrow, "summary")}
 </div>
 <div class="grid"><div class="panel timeline"><div class="row"><h2>${t("lessons")}</h2>${owner ? b("add", i("add"), "circle primary", "add") : ""}</div>${timeline()}</div>
 <aside>${radar()}${windows()}</aside></div>`;
}
function timeline() {
  const { p, s } = data,
    ls = lessons(s, day);
  let html = "";
  let last = 0;
  for (const l of ls) {
    const gap = minutes(l.start) - last;
    if (last && gap)
      html +=
        '<small class="gap ' +
        (gap < 0 ? "warning" : "") +
        '">' +
        (gap < 0 ? t("conflict") : t("break") + " · " + dur(gap)) +
        "</small>";
    last = Math.max(last, minutes(l.end));
    html += b(
      "detail:" + l.id,
      `<span class="times">${l.start}<small>${l.end}</small></span><span class="subject"><strong>${name(l.title)}</strong>${l.room ? "<small>" + t("room") + " " + esc(l.room) + "</small>" : ""}${checks(
        day,
      )
        .filter((c) => c.lesson === l.id)
        .map((c) => stamp(c.type))
        .join("")}</span>${arrow}`,
      "lesson",
    );
  }
  const tasks = page === "week" ? [] : p.tasks.filter((x) => x.date === day);
  return (
    html +
    (ls.length ? "" : note(t("empty"))) +
    (tasks.length
      ? "<h3>" +
        t("tasks") +
        "</h3>" +
        tasks
          .map((x) =>
            b(
              "task:" + x.id,
              i(x.done ? "done" : "tasks") + name(x.title),
              "line",
            ),
          )
          .join("")
      : "")
  );
}
function target(x) {
  if (!x.type)
    return { title: name(x.title), time: x.time || "23:59", date: x.due };
  const l = item(lessons(data.s, x.date), x.lesson);
  return { title: name(l.title), date: x.date, time: l.start };
}
function radarRow(x, d) {
  const a = target(x),
    n = x.type ? data.p.durations?.[x.id] : x.duration;
  const plan = data.p.plans.find((r) => r.task === x.id);
  const label = x.type ? t(x.type) : x.due === d ? t("dueToday") : t("tasks");
  const when = x.type || x.due === d ? a.time : "";
  const sub = [label, when, n ? dur(n) : ""].filter(Boolean).join(" · ");
  const status = x.done
    ? t("done")
    : plan
      ? t("planned") + " · " + fmt(plan.date) + " " + plan.start
      : "";
  return b(
    (x.type ? "check:" : "task:") + x.id,
    `<span class="tile ${x.type || "tasks"}">${i(x.done ? "done" : x.type || "tasks")}</span><span><strong>${a.title}</strong><small>${sub}</small>${status ? '<small class="green">' + status + "</small>" : ""}</span>${arrow}`,
    "line",
  );
}
function radarGroup(d, withEvents = false, showAll = false) {
  const list = [
    ...checks(d).sort((x, y) => target(x).time.localeCompare(target(y).time)),
    ...data.p.tasks.filter((x) =>
      withEvents
        ? x.date === d || (x.due === d && !x.done)
        : !x.done && (x.due || x.date) === d,
    ),
  ];
  let rows = list.map((x) => radarRow(x, d)).join("");
  if (withEvents || d === today) {
    for (const e of data.s.events.filter((e) => e.date === d))
      rows += b(
        "event:" + e.id,
        `<span class="tile event">${i("event")}</span><span><strong>${name(e.title)}</strong><small>${t("event")}</small></span>${arrow}`,
        "line",
      );
    for (const plan of data.p.plans.filter((plan) => plan.date === d)) {
      const task =
        item(data.s.checks, plan.task) || item(data.p.tasks, plan.task);
      if (task && !list.includes(task))
        rows += b(
          (task.type ? "check:" : "task:") + task.id,
          `<span class="tile">${i("book")}</span><span><strong>${target(task).title}</strong><small>${t("prep")} · ${plan.start}–${plan.end}</small></span>${arrow}`,
          "line",
        );
    }
  }
  if (!rows) return "";
  const group = showAll
    ? b("showDate:" + d, full(d) + arrow, "showDate")
    : withEvents && d === day
      ? ""
      : "<h4>" + full(d) + "</h4>";
  return '<section class="radarGroup">' + group + rows + "</section>";
}
function radar() {
  const week = page === "week";
  let rows = week
    ? radarGroup(day, true)
    : days(today, 14)
        .map((d) => radarGroup(d))
        .filter(Boolean)
        .slice(0, 3)
        .join("");
  if (week && !rows) {
    const first = lessons(data.s, day)[0];
    const activity = active(data.p.routine, day)[0]?.blocks[0];
    if (first)
      rows = b(
        "detail:" + first.id,
        '<span class="tile">' +
          i("book") +
          "</span><span><strong>" +
          name(first.title) +
          "</strong><small>" +
          t("first") +
          " · " +
          first.start +
          "</small></span>" +
          arrow,
        "line",
      );
    if (activity)
      rows += b(
        "jump",
        '<span class="tile">' +
          i("free") +
          "</span><span><strong>" +
          name(activity.title) +
          "</strong><small>" +
          activity.start +
          "–" +
          activity.end +
          "</small></span>" +
          arrow,
        "line",
      );
  }
  return `<section class="panel radar"><div class="row"><h2>${i("radar")}${t("radar")}</h2>${week ? b("weekRadar", t("allWeek") + arrow, "weekLink") : ""}</div>${rows || note(t(week ? "nothing" : "clear"))}</section>`;
}
function windows() {
  const p = data.p,
    r = active(p.routine, day)[0],
    w = free(p, day);
  let html =
    '<section class="panel"><div class="row"><h2>' +
    i("free") +
    t("free") +
    "</h2>" +
    b("routine", i("tasks"), "circle", "edit") +
    "</div>";
  if (!w) return html + short("set", "soft wide") + "</section>";
  html +=
    '<h2 class="amount">' +
    dur(sum(w)) +
    '</h2><div class="bar">' +
    w
      .map(
        ([a, z]) =>
          `<span style="left:${(100 * (a - minutes(r.start))) / (minutes(r.end) - minutes(r.start))}%;width:${(100 * (z - a)) / (minutes(r.end) - minutes(r.start))}%"></span>`,
      )
      .join("") +
    "</div>";
  html +=
    '<div class="chips">' +
    w
      .map(([a, z]) => "<span>" + clock(a) + "–" + clock(z) + "</span>")
      .join("") +
    "</div>";
  for (const x of [...r.blocks, ...p.plans.filter((x) => x.date === day)].sort(
    (a, b) => a.start.localeCompare(b.start),
  )) {
    const task =
      x.task && (item(data.s.checks, x.task) || item(p.tasks, x.task));
    html += note(
      x.start +
        "–" +
        x.end +
        " · " +
        (x.task
          ? t("prep") +
            (task ? " · " + target(task).title : "") +
            b("cancel:" + x.id, i("close"), "tiny", "remove")
          : name(x.title)),
    );
  }
  return html + "</section>";
}
function roster() {
  const students = [...data.p.students].sort((a, b) =>
    plain(a.title).localeCompare(plain(b.title), lang, { sensitivity: "base" }),
  );
  return `<h1>${t("brand")}</h1><div class="grid"><section class="panel"><div class="row"><h2>${t("students")} · ${students.length}</h2>${plusBtn("student")}</div>${note(t("private"))}
 ${students.map((x) => b("student:" + x.id, '<span class="tile">' + name(x.title).slice(0, 1) + "</span><span><strong>" + name(x.title) + "</strong><small>" + [x.birth ? fmt("2000-" + x.birth) : "", name(x.hobby)].filter(Boolean).join(" · ") + "</small></span>" + arrow, "line")).join("")}</section>
 <aside><section class="panel"><h2>${school()}</h2>${demo() ? "" : note(t(owner ? "owner" : "member") + " · " + t("code") + "<br>" + esc(cid))}${short("export", "soft wide")}${owner ? short("import", "soft wide") : ""}</section>
 ${owner && !demo() ? '<section class="panel"><h2>' + t("access") + "</h2>" + people.map((x) => note(esc(x.id)) + (x.role === "pending" ? b("approve:" + x.id, t("approve"), "soft") : t("member")) + b("deny:" + x.id, t("remove"), "danger")).join("") + "</section>" : ""}</aside></div>`;
}
async function commit(patch) {
  const next = { ...data, ...patch };
  if (patch.s) validate(patch.s);
  if (demo()) writeDemo(next);
  else if (patch.s) await classStore.save(cid, patch.s, revision);
  else writePrivate(user.uid, cid, next.p);
  data = next;
  close();
  render();
}
const privateEdit = (fn) => {
  const p = structuredClone(data.p);
  fn(p);
  return commit({ p });
};
const getDate = (d = day) =>
  f("date", "date", d, "date", 'required min="2000-01-01" max="2099-12-31"');
const time = (k, v, name = k) => f(k, name, v, "time");
const numbers = (key, v) =>
  f(key, key, v || "", "number", 'min="1" max="1440"');
const optional = (key, v) =>
  f(key, key, v, "text", 'placeholder="' + t("optional") + '"');
const scope = (once) =>
  "<label>" +
  t("scope") +
  '<select name="scope">' +
  option("once", t("once"), once ? "once" : "") +
  option("repeat", t("repeat"), !once ? "repeat" : "") +
  "</select></label>";
const del = (x) => (x ? short("remove", "danger") : "");
const range = (o) => o.start < o.end;
function detail(l) {
  const hw = data.p.tasks
    .filter((x) => x.date === day && x.lesson === l.id)
    .map((x) => b("task:" + x.id, i("tasks") + name(x.title), "line"))
    .join("");
  const links = checks(day)
    .filter((c) => c.lesson === l.id)
    .map((c) => b("check:" + c.id, stamp(c.type) + t(c.type + "info"), "line"))
    .join("");
  modal(
    "lesson",
    "<h2>" +
      name(l.title) +
      "</h2>" +
      note(full(day) + " · " + l.start + "–" + l.end) +
      links +
      hw +
      (owner
        ? b("lesson:" + l.id, i("tasks") + t("edit"), "soft wide") +
          plusBtn("check", "newCheck:" + l.id)
        : "") +
      plusBtn("homework", "newTask:" + l.id),
  );
}
function shared(key, id, lessonId) {
  const kind = { lessons: "lesson", checks: "check", events: "event" }[key];
  const isLesson = key === "lessons",
    isCheck = key === "checks";
  const x = isLesson ? item(lessons(data.s, day), id) : item(data.s[key], id),
    d = isLesson ? day : x?.date || day;
  const r = x || { title: "", start: "08:00", end: "08:45" };
  const options = (d) =>
    lessons(data.s, d)
      .map((l) =>
        option(l.id, l.start + " · " + plain(l.title), x?.lesson || lessonId),
      )
      .join("") || option("", t("empty"), "");
  let fields = getDate(d);
  if (isCheck)
    fields +=
      "<label>" +
      t("lesson") +
      '<select required name="lesson">' +
      options(d) +
      "</select></label><label>" +
      t("check") +
      '<select name="type">' +
      ["SOR", "SOCH"].map((k) => option(k, assessment(k), r.type)).join("") +
      "</select></label>";
  else fields += f(isLesson ? "subject" : "title", "title", plain(r.title));
  if (isLesson)
    fields +=
      pair(time("start", r.start), time("end", r.end)) +
      optional("room", r.room) +
      scope(x?.once);
  async function change(v, remove = false) {
    const s = structuredClone(data.s);
    if (remove && !isLesson) s[key] = s[key].filter((y) => y.id !== id);
    else {
      if (!validDate(v.date) || (isLesson && !range(v))) return error();
      const row = { id: id || uid(), date: v.date };
      if (isCheck) Object.assign(row, { type: v.type, lesson: v.lesson });
      else row.title = plain(r.title) === v.title ? r.title : entered(v.title);
      if (isLesson) {
        Object.assign(row, {
          start: v.start,
          end: v.end,
          room: v.room,
          once: v.scope === "once",
          deleted: remove,
        });
        if (x && v.date !== day)
          upsert(
            s.lessons,
            { ...x, date: day, once: row.once, deleted: true },
            true,
          );
        if (!row.once)
          s.lessons = s.lessons.filter(
            (y) => !(y.id === id && y.once && [day, v.date].includes(y.date)),
          );
      }
      upsert(s[key], row, isLesson);
    }
    try {
      validate(s);
    } catch {
      return error("linked");
    }
    day = v.date;
    if (day !== today) page = "week";
    await commit({ s });
  }
  modal(
    kind,
    fields + del(x),
    change,
    (a, v) => a === "remove" && change(v, true),
  );
  if (isCheck)
    dialog.querySelector("[name=date]").onchange = (e) => {
      dialog.querySelector("[name=lesson]").innerHTML = options(e.target.value);
    };
}
function student(id) {
  const x = item(data.p.students, id),
    [month, d] = (x?.birth || "").split("-");
  modal(
    "student",
    f("name", "title", plain(x?.title)) +
      optional("hobby", plain(x?.hobby)) +
      note(t("birth") + " · " + t("optional")) +
      pair(
        f("day", "day", d, "number", "min=1 max=31"),
        f("month", "month", month, "number", "min=1 max=12"),
      ) +
      del(x),
    (v) => {
      const birth =
        v.day || v.month
          ? [v.month, v.day].map((n) => n.padStart(2, "0")).join("-")
          : "";
      if (birth && !validDate("2000-" + birth)) return error();
      return privateEdit((p) =>
        upsert(p.students, {
          id: id || uid(),
          title: x && plain(x.title) === v.title ? x.title : entered(v.title),
          hobby: x && plain(x.hobby) === v.hobby ? x.hobby : entered(v.hobby),
          birth,
        }),
      );
    },
    (a) =>
      a === "remove" &&
      privateEdit((p) => (p.students = p.students.filter((y) => y.id !== id))),
  );
}
function routine() {
  const r = active(data.p.routine, day)[0] || {
    start: "15:00",
    end: "22:00",
    blocks: [
      { title: t("homework"), start: "16:00", end: "17:00" },
      { title: t("training"), start: "18:00", end: "20:00" },
    ],
  };
  let count = 0;
  function block(x) {
    const j = count++;
    return `<div class="block" data-index="${j}"><div class="row">${f("busy", "b" + j, plain(x.title))}${b("drop:" + j, i("close"), "circle", "remove")}</div>${pair(time("start", x.start, "a" + j), time("end", x.end, "z" + j))}</div>`;
  }
  modal(
    "routine",
    getDate() +
      pair(time("home", r.start, "start"), time("evening", r.end, "end")) +
      scope(r.once) +
      '<section id="blocks">' +
      r.blocks.map(block).join("") +
      "</section>" +
      plusBtn("block"),
    (v) => {
      const blocks = [...dialog.querySelectorAll(".block")].map((el) => {
        const j = el.dataset.index,
          title = v["b" + j],
          old = r.blocks[j]?.title;
        return {
          title: plain(old) === title ? old : entered(title),
          start: v["a" + j],
          end: v["z" + j],
        };
      });
      if (!validDate(v.date) || !range(v) || !blocks.every(range))
        return error();
      day = v.date;
      if (day !== today) page = "week";
      return privateEdit((p) => {
        if (v.scope === "repeat")
          p.routine = p.routine.filter((x) => !(x.date === v.date && x.once));
        upsert(
          p.routine,
          {
            id: "day",
            date: v.date,
            once: v.scope === "once",
            start: v.start,
            end: v.end,
            blocks,
          },
          true,
        );
      });
    },
    (a) => {
      if (a === "block")
        dialog
          .querySelector("#blocks")
          .insertAdjacentHTML(
            "beforeend",
            block({ title: "", start: "17:00", end: "18:00" }),
          );
      if (a.startsWith("drop:"))
        dialog.querySelector('[data-index="' + a.split(":")[1] + '"]').remove();
    },
  );
}
function taskForm(id, lessonId) {
  const x = item(data.p.tasks, id);
  modal(
    "homework",
    getDate(x?.date) +
      f("title", "title", plain(x?.title)) +
      pair(
        f("due", "due", x?.due, "date", 'min="2000-01-01" max="2099-12-31"'),
        time("end", x?.time || "23:59", "time"),
      ) +
      numbers("duration", x?.duration) +
      '<label class="tick"><input type="checkbox" name="done" ' +
      (x?.done ? "checked" : "") +
      ">" +
      t("done") +
      "</label>" +
      del(x),
    (v) => {
      if (v.due && !validDate(v.due)) return error();
      return privateEdit((p) => {
        if (
          x &&
          (v.done ||
            x.due !== v.due ||
            x.time !== v.time ||
            x.duration !== +v.duration)
        )
          p.plans = p.plans.filter((y) => y.task !== id);
        upsert(p.tasks, {
          id: id || uid(),
          title: x && plain(x.title) === v.title ? x.title : entered(v.title),
          date: v.date,
          due: v.due,
          time: v.time,
          lesson: x?.lesson || lessonId,
          duration: +v.duration,
          done: !!v.done,
        });
      });
    },
    (a) =>
      a === "remove" &&
      privateEdit((p) => {
        p.tasks = p.tasks.filter((y) => y.id !== id);
        p.plans = p.plans.filter((y) => y.task !== id);
      }),
  );
}
function study(x) {
  const info = target(x),
    plan = data.p.plans.find((y) => y.task === x.id);
  const head =
    "<h2>" +
    info.title +
    "</h2>" +
    note(
      (x.type ? assessment(x.type) + " · " : t("due") + " · ") +
        (info.date ? full(info.date) + " " + info.time : t("optional")),
    );
  const edit = x.type
    ? owner
      ? b("editCheck:" + x.id, t("edit"), "soft")
      : ""
    : b("editTask:" + x.id, t("edit"), "soft");
  if (plan)
    return modal(
      "planned",
      head +
        note(full(plan.date) + " · " + plan.start + "–" + plan.end) +
        b("view:" + plan.date, t("free"), "soft") +
        edit +
        b("cancel:" + plan.id, t("remove"), "danger"),
    );
  if (x.done) return modal("done", head + edit);
  const duration = x.type ? data.p.durations?.[x.id] : x.duration;
  modal(
    "radar",
    head + edit + numbers("duration", duration),
    (v) => {
      const n = +v.duration;
      if (!n) return error("need");
      if (!info.date) return error("dueNeed");
      const otherTasks = [...data.s.checks, ...data.p.tasks]
        .filter(
          (y) =>
            y.id !== x.id &&
            !y.done &&
            !data.p.plans.some((plan) => plan.task === y.id),
        )
        .map((y) => ({
          ...target(y),
          id: y.id,
          duration: y.type ? data.p.durations?.[y.id] : y.duration,
        }))
        .filter((y) => y.date && y.date >= today && y.duration > 0);
      const available = studyOptions(
        data.p,
        today,
        now(),
        { ...info, id: x.id, duration: n },
        otherTasks,
        day,
      );
      if (!available.length) {
        error("none");
        return;
      }
      modal(
        "find",
        "<h3>" +
          info.title +
          " · " +
          dur(n) +
          "</h3>" +
          '<div class="slots">' +
          available
            .map(
              (slot, j) =>
                `<label><input type="radio" name="slot" value="${j}" required><span>${full(slot.date)}<strong>${slot.start}–${slot.end}</strong><small>${t("rest")} · ${dur(slot.left)}</small>${slot.suggested ? '<small class="green">' + i("done") + t("suggestion") + "</small>" : ""}${slot.blocked.length ? '<small class="warning">' + i("warning") + t("lastSlot") + " · " + slot.blocked.map((id) => item(otherTasks, id).title).join(", ") + "</small>" : ""}</span></label>`,
            )
            .join("") +
          "</div>",
        async (v) => {
          const slot = available[v.slot];
          if (!slot || (slot.date === today && minutes(slot.start) < now()))
            return error("none");
          day = slot.date;
          page = day === today ? "today" : "week";
          await privateEdit((p) => {
            if (x.type) {
              p.durations ??= {};
              p.durations[x.id] = n;
            } else item(p.tasks, x.id).duration = n;
            p.plans.push({
              date: slot.date,
              start: slot.start,
              end: slot.end,
              id: uid(),
              task: x.id,
            });
          });
          document.querySelector(".amount")?.scrollIntoView({
            block: "center",
            behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
              ? "instant"
              : "smooth",
          });
          toast(t("rest") + " · " + dur(sum(free(data.p, day))));
        },
        null,
        "plan",
      );
      const recommended = dialog
        .querySelector(".slots .green")
        ?.closest("label");
      if (recommended) dialog.querySelector(".slots").prepend(recommended);
      dialog.querySelector("button.primary").disabled = true;
      dialog.querySelector(".slots").onchange = () => {
        dialog.querySelector("button.primary").disabled = false;
      };
    },
    null,
    "find",
  );
}
function exportSchedule() {
  const s = structuredClone(data.s);
  for (const x of [...s.events, ...s.lessons]) x.title = plain(x.title);
  const link = document.createElement("a");
  link.download = "my-class.json";
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify({ version: 1, schedule: s }, null, 2)], {
      type: "application/json",
    }),
  );
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}
function importSchedule() {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".json";
  input.onchange = async () => {
    try {
      const file = input.files[0];
      if (!file || file.size > 1000000) throw Error();
      const doc = JSON.parse(await file.text());
      merge(data.s, doc);
      const s = doc.schedule;
      for (const x of [...s.events, ...s.lessons]) x.title = entered(x.title);
      const html = Object.entries(s)
        .map(
          ([k, list]) =>
            "<h3>" +
            t(k) +
            " · " +
            list.length +
            "</h3>" +
            list
              .slice(0, 6)
              .map((x) =>
                note(
                  x.date +
                    " · " +
                    (x.type ? t(x.type) : esc(x.title)) +
                    " " +
                    (x.start || ""),
                ),
              )
              .join(""),
        )
        .join("");
      modal(
        "preview",
        note(t("merge")) + html,
        () => commit({ s: merge(data.s, doc) }),
        null,
        "confirm",
      );
    } catch {
      error("fileError");
    }
  };
  input.click();
}
const configured =
  import.meta.env.MODE !== "portable" &&
  ((import.meta.env.DEV && import.meta.env.MODE === "emulator") ||
    !!(import.meta.env.VITE_APP_ID && import.meta.env.VITE_API_KEY));
let stopAuth,
  pending = false;
function detach() {
  subscriptions.forEach((stop) => stop());
  subscriptions = [];
  data = null;
  people = [];
  owner = false;
  pending = false;
}
function home() {
  detach();
  stopAuth?.();
  user = null;
  mode = "";
  page = "today";
  day = today;
  close();
  render();
}
function updateMailButton() {
  const el = main.querySelector('[data-a="verify"]');
  if (!el || !user) return;
  const seconds = Math.ceil(
    (Number(localStorage.getItem("mc.mail." + user.uid)) - Date.now()) / 1000,
  );
  el.disabled = seconds > 0;
  el.textContent = t("verify") + (seconds > 0 ? " (" + seconds + ")" : "");
}
setInterval(updateMailButton, 1000);
function account() {
  const email = f("email", "email", "", "email");
  const auth =
    email +
    f("password", "password", "", "password", "required minlength=6") +
    short("login", "primary wide") +
    short("register", "soft wide") +
    short("reset", "wide");
  const verify =
    note(esc(user?.email)) +
    note(t("verifyHint")) +
    short("refresh", "primary wide") +
    short("verify", "soft wide");
  const join =
    f(
      "code",
      "code",
      localStorage.getItem("mc.last." + user?.uid) || "",
      "text",
      'required autocomplete="off" autocapitalize="none" spellcheck="false"',
    ) +
    short("request", "primary wide") +
    short("open", "soft wide");
  const create =
    f("schoolName", "school") + f("grade") + short("create", "primary wide");
  const content = !configured
    ? note(t(import.meta.env.MODE === "portable" ? "portable" : "offline")) +
      short("demo", "primary wide")
    : !cloud
      ? t("loading")
      : !user
        ? auth
        : !user.emailVerified
          ? verify
          : pending
            ? note(t("pending") + "<br>" + esc(user.uid)) +
              short("switch", "soft wide")
            : (localStorage.getItem("mc.last." + user.uid)
                ? short("resume", "primary wide")
                : "") +
              "<details open><summary>" +
              t("create") +
              "</summary>" +
              note(t("createHint")) +
              create +
              "</details><details><summary>" +
              t("join") +
              "</summary>" +
              note(t("joinHint")) +
              join +
              "</details>";
  main.innerHTML =
    "<header>" +
    logo() +
    headerTools() +
    '</header><section class="panel account"><div class="row"><h2>' +
    t("use") +
    "</h2>" +
    b("exit", i("close"), "circle", "exit") +
    "</div><form novalidate>" +
    content +
    '<div class="feedback" role="alert"></div></form>' +
    (user ? short("logout", "wide") : "") +
    "</section>";
  updateMailButton();
}
function feedback(key) {
  const el = main.querySelector(".feedback");
  if (!el) return toast(key);
  el.textContent = t(key);
  el.scrollIntoView({ block: "nearest" });
}
function openClass(id) {
  detach();
  cid = id;
  day = today;
  page = "today";
  close();
  const fail = (e) => {
    const opened = !!data;
    detach();
    if (opened) {
      close();
      render();
    }
    feedback(e?.code === "permission-denied" ? "noAccess" : "fail");
  };
  subscriptions.push(
    classStore.subscribe(
      id,
      (x) => {
        if (!x) return fail();
        try {
          const s = validate(x.schedule);
          if (data && revision !== x.revision && dialog.open && !working) {
            close();
            toast("fail");
          }
          revision = x.revision;
          owner = x.owner === user.uid;
          if (!data && owner)
            subscriptions.push(
              classStore.members(
                id,
                (list) => {
                  people = list;
                  render();
                },
                () => error("fail"),
              ),
            );
          data = {
            school: x.school,
            grade: x.grade,
            s,
            p: readPrivate(user.uid, id),
          };
          localStorage.setItem("mc.last." + user.uid, id);
          render();
        } catch {
          fail();
        }
      },
      fail,
    ),
  );
}
async function authAction(a) {
  const form = main.querySelector("form"),
    v = form ? values(form) : {};
  const check = (keys) =>
    keys.every((key) => v[key] && form.elements[key].validity.valid);
  if (a === "switch") {
    detach();
    close();
    render();
    return;
  }
  if (a === "logout") {
    await cloud.logout();
    home();
    return;
  }
  if (a === "resume") {
    v.code = localStorage.getItem("mc.last." + user.uid);
    a = "open";
  }
  if (["create", "open", "request"].includes(a)) {
    if (a === "create" && !check(["school", "grade"]))
      return feedback("invalid");
    if (a !== "create" && !/^[a-zA-Z0-9]{20}$/.test(v.code))
      return feedback("joinHint");
    feedback("loading");
    await user.getIdToken(true);
    if (!configured) return error("offline");
    if (!user?.emailVerified) return error("sent");
    classStore ??= await import("./class-store");
    if (a === "create") {
      if (!check(["school", "grade"])) return error();
      try {
        return openClass(await classStore.create(v.school, v.grade));
      } catch (e) {
        if (e.code === "permission-denied") return feedback("createDenied");
        throw e;
      }
    }

    if (a === "open") return openClass(v.code);
    await classStore.request(v.code);
    localStorage.setItem("mc.last." + user.uid, v.code);
    pending = true;
    render();
    subscriptions.push(
      classStore.status(
        v.code,
        (role) => {
          if (role === "member") openClass(v.code);
          if (!role) {
            detach();
            render();
            error("fail");
          }
        },
        () => error("fail"),
      ),
    );
    return;
  }
  if (!check(a === "reset" ? ["email"] : user ? [] : ["email", "password"]))
    return error("authError");
  try {
    const result = await cloud.login(
      a,
      v.email,
      form.elements.password?.value,
      lang,
    );
    if (a === "refresh") {
      user = result;
      render();
    }
    if (a === "refresh" && !user.emailVerified) feedback("verifyHint");
    if (["verify", "register"].includes(a)) {
      const uid = cloud.currentUid();
      if (uid)
        localStorage.setItem("mc.mail." + uid, String(Date.now() + 60000));
      updateMailButton();
      feedback("sent");
    }
    if (a === "reset") feedback("sent");
  } catch (e) {
    feedback(
      {
        "auth/quota-exceeded": "later",
        "auth/email-already-in-use": "existing",
        "auth/network-request-failed": "network",
        "auth/operation-not-allowed": "provider",
        "auth/too-many-requests": "later",
        "auth/invalid-credential": "credentials",
        "auth/invalid-api-key": "offline",
      }[e.code] || "authError",
    );
  }
}
const values = (form) =>
  Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));
async function action(key) {
  const [a, id] = key.split(":");
  if (a === "theme") return selectTheme();
  if (a === "close") return close();
  if (a === "exit") return home();
  if (a === "demo") {
    home();
    today = iso(new Date());
    day = today;
    mode = "demo";
    owner = true;
    data = readDemo(today);
    writeDemo(data);
    return render();
  }
  if (a === "use") {
    mode = "cloud";
    render();
    if (configured) {
      try {
        cloud = await import("./cloud");
      } catch {
        home();
        return error("network");
      }
      stopAuth = cloud.watch((u) => {
        detach();
        close();
        user = u;
        render();
      });
    }
    return;
  }
  if (!data || ["switch", "logout"].includes(a)) return authAction(a);
  if (a === "settings")
    return modal(
      "settings",
      languageSelect() +
        themeSelect() +
        (demo()
          ? short("resetDemo", "soft wide") + short("exit", "wide")
          : short("switch", "soft wide") + short("logout", "wide")),
    );
  if (a === "resetDemo")
    return modal(
      a,
      "",
      () => {
        writeDemo(seed(today));
        return action("demo");
      },
      null,
      "confirm",
    );
  if (a === "today" || a === "week" || a === "brand") {
    window.scrollTo(0, 0);
    page = a;
    day = today;
    if (a === "week") {
      const next = plus(monday(today), 7);
      day = days(next).find((d) => checks(d).length) || next;
    }
    return render();
  }
  if (a === "showDate") {
    close();
    day = id;
    page = "week";
    render();
    window.scrollTo(0, 0);
    return;
  }
  if (a === "view") {
    close();
    day = id;
    page = "week";
    render();
    return document.querySelector(".amount")?.scrollIntoView({
      block: "center",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  if (a === "day" || a === "prev" || a === "forward") {
    const previousFocus = document.activeElement?.dataset.a;
    day = id || plus(day, a === "prev" ? -7 : 7);
    render();
    if (previousFocus === key)
      document
        .querySelector(a === "day" ? ".strip .chosen" : '[data-a="' + a + '"]')
        ?.focus({ preventScroll: true });
    return;
  }
  if (a === "weekRadar")
    return modal(
      "allWeek",
      days(monday(day))
        .map((d) => radarGroup(d, true, true))
        .join("") || note(t("clear")),
    );
  if (a === "event" && !owner) {
    const e = item(data.s.events, id);
    return modal(
      "event",
      "<h2>" + name(e.title) + "</h2>" + note(full(e.date)),
    );
  }
  if (a === "detail") return detail(item(lessons(data.s, day), id));
  if (a === "add")
    return modal(
      "add",
      plusBtn("lesson") + plusBtn("event") + plusBtn("check", "newCheck"),
    );
  if (a === "check" || a === "task")
    return study(item(a === "check" ? data.s.checks : data.p.tasks, id));
  if (a === "editTask" || a === "newTask")
    return taskForm(a === "editTask" ? id : null, id);
  if (a === "jump")
    return document.querySelector(".amount").scrollIntoView({
      block: "center",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  if (a === "routine" || a === "set") return routine();
  if (a === "student") return student(id);
  if (a === "cancel")
    return privateEdit((p) => (p.plans = p.plans.filter((y) => y.id !== id)));
  if (a === "export") return exportSchedule();
  if (owner) {
    if (a === "lesson") return shared("lessons", id);
    if (a === "event") return shared("events", id);
    if (a === "editCheck" || a === "newCheck")
      return shared("checks", a === "editCheck" ? id : null, id);
    if (a === "approve" || a === "deny")
      return classStore.approve(cid, id, a === "approve");
    if (a === "import") return importSchedule();
  }
  if (modalAction)
    return modalAction(key, values(dialog.querySelector("form")));
}
async function run(fn) {
  if (working) return;
  working = true;
  try {
    await fn();
  } catch (e) {
    console.warn(
      import.meta.env.MODE === "emulator" ? e.stack : e.code || e.name,
    );
    if (main.querySelector(".feedback"))
      feedback(
        e.code === "permission-denied"
          ? "noAccess"
          : e.code === "unavailable" || e.code === "auth/network-request-failed"
            ? "network"
            : "fail",
      );
    else error("fail");
  } finally {
    working = false;
  }
}
document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-a]");
  if (btn) run(() => action(btn.dataset.a));
});
document.addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.target,
    v = values(form);
  if (!dialog.open)
    return run(() =>
      action(
        user
          ? user.emailVerified
            ? form.elements.code?.value
              ? "open"
              : "create"
            : "refresh"
          : "login",
      ),
    );
  if (!submit) return;
  if (
    !form.checkValidity() ||
    [...form.elements].some(
      (el) => el.required && el.type === "text" && !v[el.name],
    )
  )
    return error();
  run(() => submit(v));
});
document.addEventListener("change", (e) => {
  if (e.target.id === "appearance") selectTheme(e.target.value);
  if (e.target.id === "lang") {
    language(e.target.value);
    render();
    if (dialog.open) action("settings");
  }
});
setInterval(() => {
  if (!data || dialog.open || working) return;
  if (today !== iso(new Date())) {
    today = iso(new Date());
    if (page === "today") day = today;
  }
  if (page === "today") render();
}, 60000);
render();
