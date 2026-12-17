import mongoose from "mongoose";
const { Schema } = mongoose;
// Strictly controlled ingestion only: no public write route can mark evidence verified.
export const ReelModel = mongoose.model(
  "Reel",
  new Schema(
    {
      _id: String,
      player: { type: String, enum: ["Himass", "TanVuu"], required: true },
      stage: { type: String, enum: ["Group", "Final"], required: true },
      title: String,
      videoUrl: String,
      endorsements: { type: Number, default: 0, min: 0 },
      telemetry: {
        fps: [Number],
        verticalRecoilDeg: Number,
        syncOffsetMs: Number,
      },
      source: { url: String, label: String },
      timestamp: String,
      provenance: {
        kind: { type: String, enum: ["demo", "verified"] },
        reviewedBy: String,
        reviewedAt: String,
      },
      banTimeline: {
        requestedDate: String,
        officialLogTimestamp: String,
        povTimestamp: String,
      },
    },
    { versionKey: false },
  ),
);
const signatureSchema = new Schema(
  {
    reelId: { type: String, required: true },
    voterHash: { type: String, required: true },
  },
  { timestamps: true, collection: "AppealSignature" },
);
signatureSchema.index({ reelId: 1, voterHash: 1 }, { unique: true });
export const AppealSignature = mongoose.model(
  "AppealSignature",
  signatureSchema,
);
const msgSchema = new Schema(
  {
    roomId: { type: String, enum: ["appeal", "tactics"], required: true },
    uid: { type: String, required: true },
    displayName: String,
    text: { type: String, required: true },
    clientId: { type: String, required: true },
  },
  { timestamps: true },
);
msgSchema.index({ roomId: 1, uid: 1, clientId: 1 }, { unique: true });
msgSchema.index({ roomId: 1, createdAt: -1 });
export const Message = mongoose.model("Message", msgSchema);
export const Membership = mongoose.model(
  "Membership",
  new Schema({
    uid: { type: String, required: true },
    roomId: { type: String, enum: ["appeal", "tactics"], required: true },
  }).index({ uid: 1, roomId: 1 }, { unique: true }),
);
export const Draft = mongoose.model(
  "Draft",
  new Schema(
    {
      uid: { type: String, required: true },
      body: { type: String, required: true },
      reelIds: [String],
      status: { type: String, default: "draft", enum: ["draft"] },
    },
    { timestamps: true },
  ),
);
export async function initModels() {
  await Promise.all([
    ReelModel.init(),
    AppealSignature.init(),
    Message.init(),
    Membership.init(),
    Draft.init(),
  ]);
}
