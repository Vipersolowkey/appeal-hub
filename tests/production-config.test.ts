import { expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../server/app";
import { readConfig } from "../server/config";
const base = {
  NODE_ENV: "production",
  MONGODB_URI: "mongodb://127.0.0.1/test?replicaSet=rs0",
  APP_ORIGIN: "https://example.org",
  VOTER_HASH_SECRET: "test-only-hash-secret-at-least-32-chars",
  FIREBASE_PROJECT_ID: "fixture-project",
  PUSHER_APP_ID: "fixture",
  PUSHER_KEY: "fixture-public",
  PUSHER_SECRET: "fixture-secret",
  PUSHER_CLUSTER: "mt1",
};
it("requires complete Pusher and HTTPS in production without disclosing config values", () => {
  expect(readConfig(base).NODE_ENV).toBe("production");
  expect(() => readConfig({ ...base, PUSHER_SECRET: "" })).toThrow(
    "Configure all four",
  );
  expect(() =>
    readConfig({ ...base, APP_ORIGIN: "http://example.org" }),
  ).toThrow("HTTPS");
  expect(() =>
    readConfig({ ...base, APP_ORIGIN: "https://example.org/path" }),
  ).toThrow("without a path");
});
it("accepts only bounded explicit proxy hop counts", () => {
  expect(readConfig({ ...base, TRUST_PROXY_HOPS: "1" }).TRUST_PROXY_HOPS).toBe(
    1,
  );
  expect(() => readConfig({ ...base, TRUST_PROXY_HOPS: "99" })).toThrow(
    "TRUST_PROXY_HOPS",
  );
});
it("production CSP allows the Google loader that Firebase signInWithPopup needs", async () => {
  const app = createApp({
    verifyToken: async () => ({ uid: "unused" }),
    secret: base.VOTER_HASH_SECRET,
    origin: base.APP_ORIGIN,
    demo: false,
  });
  const res = await request(app).get("/api/health");
  const csp = String(res.headers["content-security-policy"]).split(";");
  const directive = (name: string) =>
    csp.find((d) => d.startsWith(name + " "))?.split(" ");
  expect(directive("script-src")).toEqual([
    "script-src",
    "'self'",
    "https://apis.google.com",
  ]);
  expect(directive("frame-src")).toContain("https://*.firebaseapp.com");
});
