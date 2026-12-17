import "dotenv/config";
import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { readConfig } from "../server/config";
const clientFields = [
  "VITE_FIREBASE_API_KEY",
  "VITE_FIREBASE_AUTH_DOMAIN",
  "VITE_FIREBASE_PROJECT_ID",
  "VITE_PUSHER_KEY",
  "VITE_PUSHER_CLUSTER",
];
const runtimeFields = [
  "MONGODB_URI",
  "VOTER_HASH_SECRET",
  "FIREBASE_PROJECT_ID",
  "PUSHER_APP_ID",
  "PUSHER_KEY",
  "PUSHER_SECRET",
  "PUSHER_CLUSTER",
  "APP_ORIGIN",
];
let configError: string | null = null;
try {
  readConfig({ ...process.env, NODE_ENV: "production" });
} catch (e) {
  configError = (e as Error).message;
}
const docker = spawnSync("docker", ["info", "--format", "{{.ServerVersion}}"], {
  stdio: "pipe",
  windowsHide: true,
  timeout: 8000,
});
const report = {
  checkedAt: new Date().toISOString(),
  envFilePresent: existsSync(".env"),
  missingClientFields: clientFields.filter((k) => !process.env[k]?.trim()),
  missingRuntimeFields: runtimeFields.filter((k) => !process.env[k]?.trim()),
  runtimeValidationError: configError,
  dockerDaemonAvailable: docker.status === 0,
  deployed: false,
  hostingDestination: "not supplied",
  liveFirebaseVerified: false,
  livePusherVerified: false,
};
await writeFile("reports/deploy-status.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
