import { lang, t, langs } from "./i18n";
import { date } from "./model";
const paths = {
  moon: "M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5",
  book: "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
  warning: "M12 3 2 21h20L12 3zM12 10v4m0 3v.1",
  today: "M4 5h16v16H4zM8 3v5m8-5v5M4 11h16M9 16l2 2 4-4",
  week: "M3 4h18v16H3zM3 9h18M9 9v11m6-11v11",
  brand:
    "M9 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM2 21q0-7 7-7t7 7M16 5a4 4 0 0 1 0 8m1 2q5 0 5 6",
  settings:
    "M3 6h4m4 0h10M3 12h11m4 0h3M3 18h5m4 0h9M7 4h4v4H7zM14 10h4v4h-4zM8 16h4v4H8z",
  next: "M9 5l7 7-7 7",
  prev: "M15 5l-7 7 7 7",
  add: "M12 4v16M4 12h16",
  close: "M5 5l14 14M19 5L5 19",
  SOCH: "M6 3h12v18l-6-4-6 4zM9 9l2 2 4-4",
  SOR: "M5 3h14v18H5zM9 8h6m-6 4h4",
  event: "M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1Z",
  free: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2",
  radar: "M21 12a9 9 0 1 1-9-9M17 12a5 5 0 1 1-5-5M12 12l9-9",
  tasks: "M4 15L16 3l5 5L9 20l-6 1ZM13 6l5 5",
  demo: "M3 6l18-3-7 18-3-9ZM11 12L21 3",
  use: "M3 21h18M5 21V9l7-6 7 6v12M10 21v-6h4v6M12 9v1",
  done: "M4 12l5 5L20 6",
  language:
    "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20",
};
export const icon = (k) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' +
  paths[k] +
  '"/></svg>';
export const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export const fmt = (s, opts = { day: "numeric", month: "short" }) =>
  date(s).toLocaleDateString(lang, opts);
export const dur = (n) =>
  [
    n >= 60 ? Math.floor(n / 60) + " " + t("hr") : "",
    n % 60 || !n ? (n % 60) + " " + t("min") : "",
  ]
    .filter(Boolean)
    .join(" ");
export const btn = (a, html, cls = "", label = "") =>
  `<button type="button" data-a="${esc(a)}" class="${cls}" ${a.startsWith("day:") ? `aria-pressed="${cls.includes("chosen")}"` : ""} ${label ? 'aria-label="' + esc(t(label)) + '"' : ""}>${html}</button>`;
export const field = (
  key,
  name = key,
  value = "",
  type = "text",
  attr = "required",
) =>
  `<label>${t(key)}<input name="${name}" type="${type}" value="${esc(value)}" maxlength="100" ${attr}></label>`;
export const option = (value, label, v) =>
  `<option value="${esc(value)}" ${value === v ? "selected" : ""}>${esc(label)}</option>`;
export const languageSelect = () =>
  `<div class="language">${icon("language")}<select aria-label="${t("lang")}" id="lang">${langs.map((l, i) => option(l, ["English", "Қазақша", "Русский"][i], lang)).join("")}</select></div>`;
export const logo = () =>
  `<strong class="logo"><svg viewBox="0 0 40 40"><rect width="40" height="40" rx="12" fill="#305cee"/><path fill="white" d="M7 11q7-1 12 3v17q-5-4-12-3zm26 0q-7-1-12 3v17q5-4 12-3z"/><path fill="#ffce4c" d="M25 8h5v12l-2.5-2-2.5 2z"/></svg>${t("brand")}</strong>`;
