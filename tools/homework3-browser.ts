import { chromium } from "playwright";
import { WebSocketServer, type WebSocket } from "ws";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import type { ChatMessage } from "../shared/domain";
await mkdir("reports", { recursive: true });
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH ??
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
const result: Record<string, unknown> = { checkedAt: new Date().toISOString() };
const errors: string[] = [];
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://127.0.0.1:3001/#chat");
  await page.getByRole("button", { name: "Vào phiên demo" }).click();
  await page.getByRole("button", { name: /Đăng xuất/ }).waitFor();
  await page.getByRole("textbox", { name: "Tin nhắn", exact: true }).waitFor();
  const text = `Scoped message ${Date.now()}`;
  const clientIds: string[] = [];
  let fail = true;
  await page.route("**/api/rooms/appeal/messages", async (route) => {
    if (route.request().method() === "POST") {
      clientIds.push(route.request().postDataJSON().clientId);
      if (fail) {
        fail = false;
        await route.fulfill({
          status: 503,
          contentType: "application/json",
          body: JSON.stringify({ error: "Temporary send failure — fixture" }),
        });
        return;
      }
    }
    await route.continue();
  });
  await page.getByLabel("Tin nhắn", { exact: true }).fill(text);
  await page.getByRole("button", { name: "Gửi ↗" }).click();
  await page
    .getByRole("alert")
    .filter({ hasText: "Temporary send failure" })
    .waitFor();
  assert.equal(
    await page.getByLabel("Tin nhắn", { exact: true }).inputValue(),
    text,
  );
  await page.getByRole("button", { name: "Gửi ↗" }).click();
  await page.getByRole("log").getByText(text, { exact: true }).waitFor();
  assert.equal(clientIds[0], clientIds[1]);
  result.sendRetry = { sameClientId: true, preservedText: true };
  const colors = await page
    .locator(".bubble")
    .first()
    .evaluate((el) => ({
      foreground: getComputedStyle(el.querySelector("p")!).color,
      background: getComputedStyle(el).backgroundColor,
    }));
  const luminance = (color: string) => {
    const rgb = color
      .match(/[\d.]+/g)!
      .slice(0, 3)
      .map(Number)
      .map((v) => {
        const c = v / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
    return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
  };
  const lum = [luminance(colors.foreground), luminance(colors.background)].sort(
    (a, b) => b - a,
  );
  const contrast = (lum[0] + 0.05) / (lum[1] + 0.05);
  assert.ok(contrast >= 4.5);
  result.bubbleContrast = { ...colors, ratio: contrast };
  await page.screenshot({
    path: "reports/homework3-desktop.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: /Hẹn Hò Nhưng Không Yêu/ }).click();
  assert.equal(
    await page.getByRole("log").getByText(text, { exact: true }).count(),
    0,
  );
  result.roomIsolation = true;
  const drawer = page.getByRole("button", { name: "☰ Không gian làm việc" });
  for (const width of [599, 600, 601]) {
    await page.setViewportSize({ width, height: 844 });
    await page.waitForFunction(
      (w) =>
        document
          .querySelector('[aria-controls="sidebar"]')
          ?.getAttribute("aria-expanded") === (w < 600 ? "false" : "true"),
      width,
    );
    assert.equal(await drawer.isVisible(), width < 600);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await drawer.focus();
  await page.keyboard.press("Enter");
  assert.equal(await drawer.getAttribute("aria-expanded"), "true");
  await page.getByRole("button", { name: /Community rooms/ }).click();
  assert.equal(await drawer.getAttribute("aria-expanded"), "false");
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
    false,
  );
  const targets = await page
    .locator("button,a,textarea,select")
    .evaluateAll((els) =>
      els
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return (
            r.width &&
            r.height &&
            r.bottom > 0 &&
            r.top < innerHeight &&
            getComputedStyle(el).visibility !== "hidden"
          );
        })
        .map((el) => ({
          name:
            el.textContent?.trim().slice(0, 45) ||
            el.getAttribute("aria-label") ||
            el.tagName,
          width: el.getBoundingClientRect().width,
          height: el.getBoundingClientRect().height,
        })),
    );
  assert.ok(targets.every((t) => t.width >= 44 && t.height >= 44));
  result.responsive = {
    breakpoints: [599, 600, 601],
    mobileWidth: 390,
    drawerKeyboard: true,
    minimumTarget: 44,
    targets,
  };
  await page.screenshot({
    path: "reports/homework3-mobile.png",
    fullPage: true,
  });
  // Real Pusher JS, real React useChat, real WebSocket; local protocol server, not Pusher cloud.
  let connections = 0,
    closed = 0,
    subscribed = 0;
  const sockets = new Set<WebSocket>();
  const wss = new WebSocketServer({ host: "127.0.0.1", port: 0 });
  await new Promise<void>((r) => wss.once("listening", r));
  const address = wss.address();
  assert.ok(address && typeof address !== "string");
  const fixtureMessage = (i: number, roomId = "appeal"): ChatMessage => ({
    id: `${roomId}-${i}`,
    roomId,
    uid: "fixture",
    displayName: "Fixture",
    text: `Message ${i}`,
    createdAt: new Date(i).toISOString(),
    clientId: String(i),
  });
  let history: ChatMessage[] = [];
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
        subscribed++;
        const room = msg.data.channel.replace("private-room-", "");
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
              data: JSON.stringify(fixtureMessage(i, room)),
            }),
          );
        ws.send(
          JSON.stringify({
            event: "message",
            channel: msg.data.channel,
            data: JSON.stringify(fixtureMessage(0, room)),
          }),
        );
      }
    });
  });
  try {
    await page.route("**/api/rooms/*/messages", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(history),
      }),
    );
    await page.goto("http://127.0.0.1:5173/tools/browser-harness.html");
    await page.waitForFunction(() => Boolean(window.transportTest));
    await page.evaluate(
      (port) => window.transportTest.start(port),
      address.port,
    );
    await page.waitForFunction(() => window.transportTest.count() === 25);
    assert.equal(connections, 1);
    history = [fixtureMessage(25)];
    await page.evaluate(() => window.transportTest.reload());
    await page.waitForFunction(() => window.transportTest.count() === 26);
    assert.equal(connections, 1);
    result.steadyConnection = {
      messages: 25,
      duplicateIgnored: true,
      connections: 1,
      reloadConnections: 1,
      hook: "real React useChat",
    };
    for (const ws of sockets) ws.close(1001, "intentional reconnect test");
    await page.waitForFunction(
      () => window.transportTest.state() === "subscribed",
    );
    for (let i = 0; i < 80 && connections < 2; i++)
      await new Promise((r) => setTimeout(r, 100));
    assert.equal(connections, 2);
    await page.waitForFunction(
      () => window.transportTest.state() === "subscribed",
    );
    result.reconnect = {
      newConnectionsAfterIntentionalDisconnect: 1,
      historyReconciled: true,
    };
    history = [];
    await page.evaluate(() => window.transportTest.room("tactics"));
    await page.waitForFunction(
      () =>
        window.transportTest.count() === 25 &&
        window.transportTest.state() === "subscribed",
    );
    assert.equal(connections, 3);
    await page.evaluate(() => window.transportTest.stop());
    for (let i = 0; i < 40 && closed < connections; i++)
      await new Promise((r) => setTimeout(r, 50));
    assert.equal(closed, connections);
    result.cleanup = {
      connections,
      closed,
      subscriptions: subscribed,
      server: "local Pusher protocol fixture, NOT cloud",
    };
  } finally {
    for (const ws of sockets) ws.terminate();
    await new Promise<void>((r) => wss.close(() => r()));
  }
  assert.deepEqual(errors, []);
  result.pageErrors = errors;
  result.status = "passed";
} catch (e) {
  result.status = "failed";
  result.error = (e as Error).stack;
  result.pageErrors = errors;
  throw e;
} finally {
  await writeFile(
    "reports/homework3-browser.json",
    JSON.stringify(result, null, 2),
  );
  await browser.close();
}
