import { writeFile } from "node:fs/promises";
import { z } from "zod";
import { draftInput, evidenceQuery } from "../shared/domain";
const tools = [
  {
    name: "queryEvidenceTelemetry",
    readOnlyHint: true,
    inputSchema: z.toJSONSchema(evidenceQuery),
  },
  {
    name: "compareBanTimeline",
    readOnlyHint: true,
    inputSchema: z.toJSONSchema(evidenceQuery),
  },
  {
    name: "draftCommunityAppeal",
    readOnlyHint: false,
    inputSchema: z.toJSONSchema(draftInput),
  },
];
await writeFile(
  "public/tools.json",
  JSON.stringify({ version: 1, trust: "untrusted-data", tools }, null, 2) +
    "\n",
);
