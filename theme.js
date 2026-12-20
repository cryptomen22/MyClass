import { btn, icon, option } from "./ui";
import { t } from "./i18n";
const system = window.matchMedia("(prefers-color-scheme: dark)");
const themes = ["auto", "light", "dark"];
let preference = localStorage.getItem("mc.theme");
if (!themes.includes(preference)) preference = "auto";
const isDark = () =>
  preference === "auto" ? system.matches : preference === "dark";
export function applyTheme() {
  const dark = isDark();
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.querySelector('meta[name="theme-color"]').content = dark
    ? "#0e1526"
    : "#f7f9fe";
  document.querySelectorAll('[data-a="theme"]').forEach((el) => {
    el.innerHTML = icon(dark ? "sun" : "moon");
    el.setAttribute("aria-label", t(dark ? "light" : "dark"));
  });
}
export function selectTheme(theme) {
  preference = theme || (isDark() ? "light" : "dark");
  localStorage.setItem("mc.theme", preference);
  applyTheme();
}
export const toggleTheme = () =>
  btn(
    "theme",
    icon(isDark() ? "sun" : "moon"),
    "circle theme",
    isDark() ? "light" : "dark",
  );
export const themeSelect = () =>
  "<label>" +
  t("appearance") +
  '<select id="appearance">' +
  themes.map((x) => option(x, t(x), preference)).join("") +
  "</select></label>";
system.addEventListener("change", applyTheme);
applyTheme();
