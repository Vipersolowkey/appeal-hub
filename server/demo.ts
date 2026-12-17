import { MongoMemoryReplSet } from "mongodb-memory-server";
import mongoose from "mongoose";
import { randomBytes } from "node:crypto";
import express from "express";
import { resolve } from "node:path";
import { createApp } from "./app";
import { seedDemo } from "./seed";
import { Membership } from "./models";
// Loopback-only demo: ephemeral identity and database, never a production auth bypass.
const repl = await MongoMemoryReplSet.create({
  replSet: { count: 1 },
  binary: { version: "7.0.14" },
});
await mongoose.connect(repl.getUri("appeal_demo"));
await seedDemo();
await Membership.insertMany([
  { uid: "demo-reviewer", roomId: "appeal" },
  { uid: "demo-reviewer", roomId: "tactics" },
]);
const app = createApp({
  verifyToken: async (token) => {
    if (!app.locals.checkDemoToken(token)) throw new Error("Invalid");
    return { uid: "demo-reviewer", name: "Demo reviewer" };
  },
  secret: randomBytes(32).toString("hex"),
  origin: "http://127.0.0.1:5173",
  demo: true,
});
app.use(express.static(resolve("dist")));
app.get("/{*path}", (req, res) => {
  if (req.path.startsWith("/api/"))
    return res.status(404).json({ error: "Unknown API" });
  res.sendFile(resolve("dist/index.html"));
});
const server = app.listen(3001, "127.0.0.1", () =>
  console.log(
    "DEMO ONLY: http://127.0.0.1:3001 — ephemeral MongoDB replica set; Pusher not configured",
  ),
);
const stop = async () => {
  server.close();
  await mongoose.disconnect();
  await repl.stop();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
