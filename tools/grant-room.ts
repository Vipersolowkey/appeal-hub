import "dotenv/config";
import mongoose from "mongoose";
import { parseArgs } from "node:util";
import { z } from "zod";
import { Membership } from "../server/models";
const { values } = parseArgs({
  options: { uid: { type: "string" }, room: { type: "string" } },
});
const parsed = z
  .object({
    uid: z.string().min(1).max(128),
    room: z.enum(["appeal", "tactics"]),
  })
  .safeParse(values);
if (!parsed.success)
  throw new Error(
    "Usage: npm run grant-room -- --uid <firebase-uid> --room appeal|tactics",
  );
if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI required");
try {
  await mongoose.connect(process.env.MONGODB_URI);
  await Membership.init();
  await Membership.updateOne(
    { uid: parsed.data.uid, roomId: parsed.data.room },
    { $setOnInsert: { uid: parsed.data.uid, roomId: parsed.data.room } },
    { upsert: true },
  );
  console.log("Room membership granted.");
} finally {
  await mongoose.disconnect();
}
