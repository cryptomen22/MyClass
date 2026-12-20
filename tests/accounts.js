import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
});
const click = (p, key) =>
  p
    .locator('[data-a="' + key + '"]')
    .first()
    .click();
const fill = (p, key, v) => p.fill('[name="' + key + '"]', v);
const save = (p) => p.locator("dialog button:not([type])").click();
const base = "http://127.0.0.1:9099";
async function signup(role) {
  const p = await browser.newPage({ viewport: { width: 414, height: 896 } });
  p.on("console", (m) => {
    if (m.type() === "warning" || m.type() === "error")
      console.log(m.text().slice(0, 300));
  });
  p.on("pageerror", (e) => console.error(e.message));
  p.setDefaultTimeout(30000);
  const email = role + Date.now() + "@example.test";
  await p.goto("http://127.0.0.1:5173");
  await click(p, "use");
  await fill(p, "email", email);
  await fill(p, "password", "Example1234");
  await click(p, "register");
  await p.waitForSelector("[data-a=create]");
  const { oobCodes } = await (
    await fetch(base + "/emulator/v1/projects/demo-class/oobCodes")
  ).json();
  assert.ok(!oobCodes.some((x) => x.email === email));
  await click(p, "logout");
  await click(p, "use");
  await fill(p, "email", email);
  await fill(p, "password", "Example1234");
  await click(p, "login");
  await p.waitForSelector("[data-a=create]");
  return p;
}
try {
  const a = await signup("owner");
  await fill(a, "school", "Example");
  await fill(a, "grade", "8B");
  await click(a, "create");
  await click(a, "brand");
  const code = (await a.locator("aside .note").first().innerText())
    .split("\n")
    .at(-1);
  assert.equal(code.length, 20);
  console.log("Unverified owner created class");
  const b = await signup("student");
  await b.locator("summary").last().click();
  await fill(b, "code", "myclass1234");
  await click(b, "open");
  await b
    .getByText(/Ask the owner for the 20/)
    .last()
    .waitFor();
  await fill(b, "code", code);
  await click(b, "open");
  await b.locator(".feedback").filter({ hasText: "Check the ID" }).waitFor();
  await click(b, "request");
  await b.getByText(/Waiting for approval/).waitFor();
  await a.locator('[data-a^="approve:"]').click();
  await b.waitForSelector(".timeline");
  assert.equal(await b.locator("[data-a=add]").count(), 0);
  await click(a, "today");
  await click(a, "add");
  await click(a, "event");
  await fill(a, "title", "Science fair");
  await save(a);
  await b.getByText("Science fair", { exact: false }).first().waitFor();
  await click(b, "brand");
  await click(b, "student");
  await fill(b, "title", "Local student");
  await save(b);
  assert.ok(!(await a.locator("main").innerText()).includes("Local student"));
  await click(b, "settings");
  await click(b, "logout");
  await b.waitForSelector("[data-a=demo]");
  console.log(
    "Approval, live class update, private roster and sign out passed",
  );
} finally {
  await browser.close();
}
