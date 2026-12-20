import { seed, upgradeDemo } from "./demo";
import { personal } from "./model";
export const demoKey = "mc.demo.1";
export const readDemo = (today) =>
  upgradeDemo(JSON.parse(localStorage.getItem(demoKey)) || seed(today));
export const writeDemo = (data) =>
  localStorage.setItem(demoKey, JSON.stringify(data));
export const localKey = (user, id) => "mc.private." + user + "." + id;
export const readPrivate = (user, id) =>
  JSON.parse(localStorage.getItem(localKey(user, id))) || personal();
export const writePrivate = (user, id, p) =>
  localStorage.setItem(localKey(user, id), JSON.stringify(p));
