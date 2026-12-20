import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
});
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  p.setDefaultTimeout(12000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const loads = [];
  p.on("request", (req) => loads.push(new URL(req.url()).pathname));
  await p.goto("http://127.0.0.1:3000");
  await p.click('[data-a="use"]');
  await p.waitForSelector('[data-a="register"]');
  assert.ok(loads.some((url) => url.includes("assets/cloud-")));
  assert.ok(!loads.some((url) => url.includes("assets/class-store-")));
  console.log("Production login form ready, Firestore deferred");
  const offline = await browser.newPage();
  offline.on("pageerror", (e) => errors.push(e.message));
  await offline.route("**/*", (route) =>
    route.request().isNavigationRequest()
      ? route.fulfill({
          path: "portable/My-Class-Demo.html",
          contentType: "text/html",
        })
      : route.abort(),
  );
  await offline.goto("http://localhost/demo");
  await offline.click('[data-a="demo"]');
  await offline.click('[data-a="week"]');
  assert.equal(await offline.locator(".radar .SOCH").count(), 2);
  await offline.click('[data-a="check:bio"]');
  await offline.click("dialog .primary");
  await offline.locator(".slots label").first().click();
  await offline.click("dialog .primary");
  assert.equal(
    await offline.evaluate(
      () => JSON.parse(localStorage.getItem("mc.demo.1")).p.plans.length,
    ),
    1,
  );
  assert.ok(await offline.evaluate(() => Boolean(document.styleSheets.length)));
  assert.deepEqual(errors, []);
  console.log("Standalone demo with all subrequests blocked passed");
} finally {
  await browser.close();
}
