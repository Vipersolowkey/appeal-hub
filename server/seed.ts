import "dotenv/config";
import mongoose from "mongoose";
import { demoReels } from "../shared/domain";
import { initModels, ReelModel } from "./models";
export async function seedDemo() {
  await initModels();
  for (const r of demoReels) {
    const { id, ...doc } = r;
    await ReelModel.updateOne(
      { _id: id },
      { $setOnInsert: doc },
      { upsert: true },
    );
  }
}
if (process.argv[1]?.endsWith("seed.ts")) {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI required");
  await mongoose.connect(process.env.MONGODB_URI);
  await seedDemo();
  await mongoose.disconnect();
  console.log("Demo fixtures inserted; existing records unchanged.");
}
