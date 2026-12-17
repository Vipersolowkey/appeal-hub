import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
await mkdir("reports", { recursive: true });
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH ??
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
const page = await browser.newPage({
  viewport: { width: 1440, height: 1000 },
  reducedMotion: "reduce",
});
const errors: string[] = [];
page.on("pageerror", (e) => errors.push(e.message));
const report: Record<string, unknown> = {
  scope: "Homework 1",
  timestamp: new Date().toISOString(),
};
try {
  let failOnce = true;
  await page.route("**/api/v2/reels?*", async (route) => {
    if (failOnce) {
      failOnce = false;
      await route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ error: "Temporary API failure — browser test" }),
      });
    } else await route.continue();
  });
  await page.goto("http://127.0.0.1:3001");
  await page
    .getByRole("alert")
    .filter({ hasText: "Temporary API failure" })
    .waitFor();
  await page.getByRole("button", { name: "Thử lại", exact: true }).click();
  await page.getByRole("article").first().waitFor();
  report.apiErrorAndRetry = true;
  const layout = await page
    .locator(".feed")
    .evaluate((el) => ({
      height: el.getBoundingClientRect().height,
      viewport: innerHeight,
      snap: getComputedStyle(el).scrollSnapType,
    }));
  assert.equal(layout.height, layout.viewport);
  assert.equal(layout.snap, "y mandatory");
  report.feedLayout = layout;
  const filter = page.getByRole("button", { name: "TanVuu", exact: true });
  await filter.focus();
  await page.keyboard.press("Enter");
  assert.equal(await filter.getAttribute("aria-pressed"), "true");
  await page.getByRole("button", { name: "Group", exact: true }).click();
  await page
    .getByRole("status")
    .filter({ hasText: "Chưa có bằng chứng" })
    .waitFor();
  report.keyboardFilterAndEmpty = true;
  await page
    .getByRole("button", { name: "Tất cả", exact: true })
    .first()
    .click();
  await page
    .getByRole("button", { name: "Tất cả", exact: true })
    .last()
    .click();
  await page.getByRole("article").first().waitFor();
  await page.getByRole("button", { name: "Vào phiên demo" }).click();
  await page.getByRole("button", { name: /Đăng xuất/ }).waitFor();
  const button = page
    .getByRole("button", { name: "Ủng hộ · 0", exact: true })
    .first();
  await button.click();
  await page
    .getByRole("button", { name: "Ủng hộ · 1", exact: true })
    .first()
    .waitFor();
  await page
    .getByRole("button", { name: "Ủng hộ · 1", exact: true })
    .first()
    .click();
  await page.getByRole("alert").filter({ hasText: "Bạn đã endorse" }).waitFor();
  report.endorseAnd409 = true;
  const pause = page
    .getByRole("button", { name: "Dừng chữ chạy", exact: true })
    .first();
  await pause.click();
  assert.equal(
    await page
      .getByRole("button", { name: "Tiếp tục chữ chạy", exact: true })
      .getAttribute("aria-pressed"),
    "true",
  );
  report.marqueePause = true;
  await page
    .locator(".feed")
    .evaluate((el) => el.scrollIntoView({ block: "start" }));
  await page.waitForFunction(() => {
    const v = document.querySelector("video");
    return v && v.readyState >= 2 && !v.paused;
  });
  await page.locator(".feed").evaluate((el) => el.scrollTo(0, el.clientHeight));
  await page.waitForFunction(() => {
    const videos = [...document.querySelectorAll("video")];
    return videos[0].paused && !videos[1].paused;
  });
  report.nativeVideoLifecycle = true;
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: "reports/homework1-desktop.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: "reports/homework1-mobile.png",
    fullPage: true,
  });
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
    false,
  );
  report.mobileOverflow = false;
  assert.deepEqual(errors, []);
  report.pageErrors = errors;
  report.status = "passed";
} catch (e) {
  report.status = "failed";
  report.error = (e as Error).stack;
  throw e;
} finally {
  await writeFile(
    "reports/homework1-browser.json",
    JSON.stringify(report, null, 2),
  );
  await browser.close();
}
