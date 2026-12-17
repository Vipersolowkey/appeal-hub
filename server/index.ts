import "dotenv/config";
import mongoose from "mongoose";
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { verifyFirebaseToken } from "./firebase";
import Pusher from "pusher";
import express from "express";
import { resolve } from "node:path";
import { readConfig } from "./config";
import { createApp } from "./app";
import { initModels } from "./models";
import { startMessageStream, pusherPublisher } from "./realtime";
const c = readConfig(process.env);
await mongoose.connect(c.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
await initModels();
const hello = await mongoose.connection.db!.admin().command({ hello: 1 });
if (!hello.setName && hello.msg !== "isdbgrid")
  throw new Error("MongoDB replica set or sharded cluster required");
initializeApp({
  credential: applicationDefault(),
  projectId: c.FIREBASE_PROJECT_ID,
});
const pusher = c.PUSHER_APP_ID
  ? new Pusher({
      appId: c.PUSHER_APP_ID,
      key: c.PUSHER_KEY!,
      secret: c.PUSHER_SECRET!,
      cluster: c.PUSHER_CLUSTER!,
      useTLS: true,
    })
  : undefined;
const app = createApp({
  verifyToken: verifyFirebaseToken,
  secret: c.VOTER_HASH_SECRET,
  origin: c.APP_ORIGIN,
  demo: false,
  proxyHops: c.TRUST_PROXY_HOPS,
  authorizeChannel: pusher
    ? (socket, channel) => pusher.authorizeChannel(socket, channel)
    : undefined,
});
const stream = pusher ? startMessageStream(pusherPublisher(pusher)) : undefined;
let stopping = false;
app.get("/api/realtime-status", (_req, res) =>
  res.json(stream?.status() ?? { lastError: "not_configured" }),
);
app.get("/api/ready", (_req, res) => {
  const ready =
    !stopping &&
    mongoose.connection.readyState === 1 &&
    Boolean(stream) &&
    stream!.status().lastError === null;
  res.status(ready ? 200 : 503).json({
    ready,
    database:
      mongoose.connection.readyState === 1 ? "connected" : "disconnected",
    realtime: stream?.status() ?? { lastError: "not_configured" },
  });
});
app.use(express.static(resolve("dist")));
app.get("/{*path}", (req, res) => {
  if (req.path.startsWith("/api/"))
    return res.status(404).json({ error: "Unknown API" });
  res.sendFile(resolve("dist/index.html"));
});
const server = app.listen(c.PORT, "0.0.0.0", () =>
  console.log(`Appeal Hub listening on ${c.PORT}`),
);
const close = async () => {
  if (stopping) return;
  stopping = true;
  const force = setTimeout(() => process.exit(1), 10000);
  force.unref();
  await new Promise<void>((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
  await stream?.close();
  await mongoose.disconnect();
  clearTimeout(force);
  process.exit(0);
};
process.on("SIGINT", close);
process.on("SIGTERM", close);
