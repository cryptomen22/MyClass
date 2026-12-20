import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  for (const width of [414, 1366])
    for (const lang of ["en", "ru", "kk"]) {
      const p = await browser.newPage({
        viewport: { width, height: width === 414 ? 896 : 900 },
      });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.setDefaultTimeout(15000);
      const click = (a) =>
        p
          .locator('[data-a="' + a + '"]')
          .first()
          .click();
      const save = () => p.locator("dialog button:not([type])").click();
      const check = async () =>
        assert.equal(
          await p.evaluate(() =>
            [
              document.documentElement,
              ...document.querySelectorAll("dialog[open],dialog[open] form"),
            ].every((x) => x.scrollWidth <= x.clientWidth + 1),
          ),
          true,
        );
      const load = () =>
        p.evaluate(() => JSON.parse(localStorage.getItem("mc.demo.1")));
      await p.goto("http://127.0.0.1:3000");
      assert.equal(await p.locator("html").getAttribute("lang"), "en");
      await p.selectOption("#lang", lang);
      assert.ok(
        await p
          .locator("img")
          .evaluate((x) => x.complete && x.naturalWidth > 0),
      );
      await check();
      if (lang === "en")
        await p.screenshot({ path: "tests/entry" + width + ".png" });
      await click("demo");
      await click("week");
      await check();
      if (lang === "en")
        await p.screenshot({ path: "tests/week" + width + ".png" });
      await click("check:bio");
      await save();
      await check();
      assert.equal((await load()).p.plans.length, 0);
      await p.locator("[name=slot]").last().check();
      await save();
      let state = await load();
      assert.equal(state.p.plans[0].end, "20:20");
      await p.reload();
      assert.equal(await p.locator("html").getAttribute("lang"), lang);
      await click("demo");
      await click("week");
      assert.equal((await load()).p.plans.length, 1);
      await click("check:alg");
      await click("editCheck:alg");
      const dest = state.s.events[0].date;
      await p.fill("dialog [name=date]", dest);
      await p.locator("[name=date]").dispatchEvent("change");
      await save();
      state = await load();
      assert.equal(
        state.s.checks.filter((x) => x.id === "alg" && x.date === dest).length,
        1,
      );
      await click("detail:l40");
      await click("lesson:l40");
      await check();
      await p.fill("[name=title]", "Test");
      await p.selectOption("[name=scope]", "once");
      await save();
      await click("forward");
      assert.ok(
        !(await p
          .locator(".timeline")
          .innerText()
          .then((x) => x.includes("Test"))),
      );
      await click("prev");
      await click("routine");
      await check();
      await save();
      await click("detail:l40");
      await click("newTask:l40");
      await p.fill("[name=title]", "Essay");
      await save();
      const task = (await load()).p.tasks.at(-1);
      await click("task:" + task.id);
      await click("editTask:" + task.id);
      await p.check("[name=done]");
      await save();
      assert.equal((await load()).p.tasks.at(-1).done, true);
      await click("brand");
      await click("student");
      await check();
      await p.fill("[name=title]", "Test <b>");
      await save();
      assert.equal((await load()).p.students.length, 5);
      const download = p.waitForEvent("download");
      await click("export");
      const file = await (await download).path();
      const upload = async (path) => {
        const chooser = p.waitForEvent("filechooser");
        await click("import");
        await (await chooser).setFiles(path);
      };
      const content = JSON.parse(
        await (await import("node:fs/promises")).readFile(file, "utf8"),
      );
      assert.deepEqual(Object.keys(content.schedule).sort(), [
        "checks",
        "events",
        "lessons",
      ]);
      assert.ok(!JSON.stringify(content).includes("Essay"));
      await upload(file);
      await save();
      await upload(file);
      await save();
      assert.equal((await load()).s.lessons.length, 31);
      assert.equal((await load()).p.students.length, 5);
      await p.evaluate(
        () => (document.querySelector("#notice").className = ""),
      );
      await upload({
        name: "bad.json",
        mimeType: "application/json",
        buffer: Buffer.from("{}"),
      });
      await p.locator("#notice.visible").waitFor();
      await p.evaluate(() =>
        localStorage.setItem("mc.private.test.id", "sentinel"),
      );
      await click("settings");
      await click("resetDemo");
      await save();
      assert.equal((await load()).p.plans.length, 0);
      assert.equal(
        await p.evaluate(() => localStorage.getItem("mc.private.test.id")),
        "sentinel",
      );
      assert.deepEqual(errors, []);
      console.log(width, lang, "passed");
      await p.close();
    }
} finally {
  await browser.close();
}
