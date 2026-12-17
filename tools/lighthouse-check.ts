import lighthouse from "lighthouse";
import { launch } from "chrome-launcher";
import { mkdir, writeFile } from "node:fs/promises";
await mkdir("reports", { recursive: true });
const chrome = await launch({
  chromePath:
    process.env.CHROME_PATH ??
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
  chromeFlags: ["--headless=new", "--no-sandbox", "--disable-dev-shm-usage"],
});
const summary: unknown[] = [];
try {
  for (const view of ["reels", "copilot", "chat", "chat-mobile"]) {
    const mobile = view === "chat-mobile";
    const result = await lighthouse(
      `http://127.0.0.1:3001/#${mobile ? "chat" : view}`,
      {
        port: chrome.port,
        onlyCategories: ["accessibility"],
        output: ["html", "json"],
        formFactor: mobile ? "mobile" : "desktop",
        screenEmulation: {
          mobile,
          width: mobile ? 390 : 1440,
          height: mobile ? 844 : 1000,
          deviceScaleFactor: 1,
          disabled: false,
        },
      },
    );
    if (!result) throw new Error("Lighthouse returned no result");
    const score = result.lhr.categories.accessibility.score;
    const failures = Object.values(result.lhr.audits)
      .filter((a) => a.score !== null && a.score < 1)
      .map((a) => ({ id: a.id, title: a.title, details: a.details }));
    await writeFile(`reports/lighthouse-${view}.html`, result.report[0]);
    await writeFile(`reports/lighthouse-${view}.json`, result.report[1]);
    summary.push({ view, score, failures });
    console.log(`${view}: ${Number(score) * 100}`);
  }
  await writeFile(
    "reports/lighthouse-summary.json",
    JSON.stringify(summary, null, 2),
  );
  if (summary.some((r) => (r as { score: number }).score < 0.95))
    process.exitCode = 1;
} finally {
  await chrome.kill();
}
