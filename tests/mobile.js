import { webkit } from "playwright";
import assert from "node:assert/strict";
import { seed } from "../demo.js";
const browser = await webkit.launch({
  executablePath: webkit.executablePath(),
});
try {
  const p = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    colorScheme: "dark",
    locale: "ru-RU",
  });
  p.setDefaultTimeout(15000);
  const click = (key) =>
    p
      .locator('[data-a="' + key + '"]')
      .first()
      .click();
  const screenshot = async (k) => {
    await p.waitForTimeout(350);
    await p.screenshot({ path: "tests/" + k + ".png" });
  };
  const check = async () => {
    assert.equal(
      await p.evaluate(() =>
        [
          document.documentElement,
          ...document.querySelectorAll("dialog[open],dialog[open] form"),
        ].every((x) => x.scrollWidth <= x.clientWidth + 1),
      ),
      true,
    );
  };
  await p.goto("http://127.0.0.1:3000");
  for (const width of [320, 375, 390, 414]) {
    await p.setViewportSize({ width, height: width === 320 ? 568 : 896 });
    await p.selectOption("#lang", width === 320 ? "kk" : "ru");
    await check();
    await click("demo");
    await click("week");
    await check();
    await p.locator(".strip button").nth(4).click();
    if (width === 414) await screenshot("friday");
    await click("routine");
    await check();
    if (width === 414) await screenshot("routine");
    for (const pair of await p.locator("dialog .pair").all()) {
      const a = await pair.locator("input").first().boundingBox();
      const b = await pair.locator("input").last().boundingBox();
      assert.ok(a.x + a.width + 8 <= b.x || a.y + a.height + 8 <= b.y);
    }
    await click("block");
    await p.fill("[name=b2]", "Extra");
    await check();
    await click("drop:2");
    await click("close");
    await click("settings");
    await click("exit");
    console.log("Time fields", width, "ok");
  }
  // Deterministic two-task case, with no external accounts.
  await p.clock.setFixedTime(new Date("2026-03-30T07:15:00"));
  const sample = seed("2026-03-30");
  sample.s.checks = sample.s.checks
    .slice(0, 2)
    .map((x) => ({ ...x, date: "2026-04-01" }));
  sample.p.routine[0].end = "15:30";
  sample.p.routine[1].end = "15:25";
  sample.p.tasks = [];
  await p.evaluate(
    (d) => localStorage.setItem("mc.demo.1", JSON.stringify(d)),
    sample,
  );
  await click("demo");
  await click("check:bio");
  const save = () => p.locator("dialog button.primary").click();
  await save();
  await screenshot("guard");
  assert.equal(await p.locator(".slots label").count(), 2);
  assert.match(await p.locator(".slots .warning").innerText(), /Алгебра/);
  assert.match(await p.locator(".slots label").first().innerText(), /31 мар/);
  await p.locator(".slots label").first().click();
  await save();
  assert.match(await p.locator(".amount").innerText(), /5 мин/);
  await p.locator(".strip button").nth(2).click();
  await click("check:alg");
  await save();
  assert.equal(await p.locator(".slots label").count(), 1);
  assert.match(await p.locator(".slots label").first().innerText(), /30 мар/);
  console.log("Last-slot flow passed");
} finally {
  await browser.close();
}
