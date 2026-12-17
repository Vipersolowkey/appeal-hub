import { chromium } from "playwright";
import { WebSocketServer } from "ws";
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
const results: Record<string, unknown> = {};
try {
  await page.goto("http://127.0.0.1:3001");
  await page
    .getByRole("heading", { name: "Every frame deserves context." })
    .waitFor();
  await page.getByRole("article").first().waitFor();
  results.webmcp = await page.evaluate(() => ({
    userAgent: navigator.userAgent,
    documentModelContext: "modelContext" in document,
    navigatorModelContext: "modelContext" in navigator,
  }));
  await page
    .locator(".feed")
    .evaluate((el) => el.scrollIntoView({ block: "start" }));
  await page.waitForFunction(() => {
    const v = document.querySelector("video");
    return v && v.readyState >= 2 && !v.paused;
  });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: "reports/desktop-reels.png", fullPage: true });
  await page.getByRole("button", { name: "TanVuu", exact: true }).click();
  await page.getByRole("button", { name: "Group", exact: true }).click();
  await page
    .getByRole("status")
    .filter({ hasText: "Chưa có bằng chứng" })
    .waitFor();
  results.emptyFilter = true;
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
  await page
    .getByRole("button", { name: /Ủng hộ/ })
    .first()
    .click();
  await page.getByRole("button", { name: "Ủng hộ · 1", exact: true }).waitFor();
  await page.getByRole("button", { name: "Ủng hộ · 1", exact: true }).click();
  await page.getByRole("alert").filter({ hasText: "Bạn đã endorse" }).waitFor();
  results.endorseAndDuplicate = true;
  await page.getByRole("button", { name: /Evidence copilot/ }).click();
  await page.getByRole("button", { name: /Đối chiếu timeline/ }).click();
  await page
    .locator("pre")
    .filter({ hasText: "insufficient_evidence" })
    .waitFor();
  await page.getByRole("button", { name: /Xem trước bản nháp/ }).click();
  await page.getByRole("dialog").waitFor();
  await page.getByRole("button", { name: "Hủy · Không lưu" }).click();
  await page
    .locator("pre")
    .filter({ hasText: "Người dùng đã từ chối" })
    .waitFor();
  results.draftCancelled = true;
  await page.getByRole("button", { name: /Xem trước bản nháp/ }).click();
  await page.getByRole("button", { name: "Xác nhận lưu bản nháp" }).click();
  await page.locator("pre").filter({ hasText: '"status": "draft"' }).waitFor();
  results.draftConfirmed = true;
  await page.screenshot({
    path: "reports/desktop-copilot.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: /Community rooms/ }).click();
  await page
    .getByLabel("Tin nhắn", { exact: true })
    .fill("<script>window.__injected=true</script> Chat data");
  await page.getByRole("button", { name: "Gửi ↗" }).click();
  await page
    .getByRole("log")
    .getByText("<script>window.__injected=true</script> Chat data", {
      exact: true,
    })
    .waitFor();
  assert.equal(await page.evaluate(() => "__injected" in window), false);
  results.literalUntrustedChat = true;
  await page.screenshot({ path: "reports/desktop-chat.png", fullPage: true });
  await page.getByRole("button", { name: /Hẹn Hò Nhưng Không Yêu/ }).click();
  await page
    .getByRole("heading", { name: "Bắt đầu một cuộc trao đổi" })
    .waitFor();
  results.roomIsolation = true;
  await page.setViewportSize({ width: 390, height: 844 });
  const drawer = page.getByRole("button", { name: "☰ Không gian làm việc" });
  await drawer.waitFor();
  assert.equal(await drawer.getAttribute("aria-expanded"), "false");
  await drawer.click();
  assert.equal(await drawer.getAttribute("aria-expanded"), "true");
  await page.getByRole("button", { name: /Telemetry reels/ }).click();
  assert.equal(await drawer.getAttribute("aria-expanded"), "false");
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    ),
    false,
  );
  await page.screenshot({ path: "reports/mobile-reels.png", fullPage: true });
  results.mobileDrawer = true;
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole("article").first().waitFor();
  await page
    .locator(".feed")
    .evaluate((el) => el.scrollIntoView({ block: "start" }));
  await page.waitForFunction(() => {
    const v = document.querySelector("video");
    return v && v.readyState >= 2 && !v.paused;
  });
  const before = await page
    .locator("video")
    .first()
    .evaluate((v) => (v as HTMLVideoElement).paused);
  assert.equal(before, false);
  await page.locator(".feed").evaluate((el) => {
    el.scrollTo(0, el.clientHeight + 20);
  });
  await page.waitForFunction(
    () => document.querySelector("video")?.paused === true,
  );
  results.nativeVideoPlaybackAndPause = true;
  // Real WebSocket transport, local server implementing only the tested Pusher messages.
  let connections = 0,
    closed = 0;
  let subscribed = false;
  const sockets = new Set<import("ws").WebSocket>();
  const wss = new WebSocketServer({ host: "127.0.0.1", port: 0 });
  await new Promise<void>((r) => wss.on("listening", r));
  const address = wss.address();
  assert.ok(address && typeof address !== "string");
  wss.on("connection", (ws) => {
    connections++;
    sockets.add(ws);
    ws.on("close", () => {
      closed++;
      sockets.delete(ws);
    });
    ws.send(
      JSON.stringify({
        event: "pusher:connection_established",
        data: JSON.stringify({ socket_id: "123.456", activity_timeout: 120 }),
      }),
    );
    ws.on("message", (raw) => {
      const msg = JSON.parse(String(raw));
      if (msg.event === "pusher:subscribe") {
        subscribed = true;
        ws.send(
          JSON.stringify({
            event: "pusher_internal:subscription_succeeded",
            channel: msg.data.channel,
            data: "{}",
          }),
        );
        for (let i = 0; i < 25; i++)
          ws.send(
            JSON.stringify({
              event: "message",
              channel: msg.data.channel,
              data: JSON.stringify({
                id: String(i),
                roomId: "appeal",
                uid: "fixture",
                displayName: "Fixture",
                text: `Message ${i}`,
                createdAt: new Date(i).toISOString(),
                clientId: String(i),
              }),
            }),
          );
      }
    });
  });
  try {
    await page.goto("http://127.0.0.1:5173/tools/browser-harness.html");
    await page.waitForFunction(() => Boolean(window.transportTest));
    await page.evaluate(
      (port) => window.transportTest.start(port),
      address.port,
    );
    await page.waitForFunction(() => window.transportTest.count() === 25);
    assert.equal(connections, 1);
    assert.equal(subscribed, true);
    await page.evaluate(() => window.transportTest.stop());
    for (let i = 0; i < 30 && closed < 1; i++)
      await new Promise((r) => setTimeout(r, 50));
    assert.equal(closed, 1);
    results.websocket = {
      server: "local Pusher-protocol fixture, NOT Pusher cloud",
      messages: 25,
      connections,
      closed,
    };
  } finally {
    for (const ws of sockets) ws.terminate();
    await new Promise<void>((r) => wss.close(() => r()));
  }
  assert.deepEqual(errors, []);
  results.pageErrors = errors;
  results.status = "passed";
} catch (e) {
  results.status = "failed";
  results.error = (e as Error).stack;
  throw e;
} finally {
  await writeFile(
    "reports/browser-results.json",
    JSON.stringify(results, null, 2),
  );
  await browser.close();
}
