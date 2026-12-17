import "dotenv/config";
import { z } from "zod";
export function readConfig(env: NodeJS.ProcessEnv) {
  const schema = z.object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(3).default(0),
    PORT: z.coerce.number().int().min(1).max(65535).default(3001),
    APP_ORIGIN: z.url().default("http://127.0.0.1:5173"),
    MONGODB_URI: z.string().regex(/^mongodb(?:\+srv)?:\/\//),
    VOTER_HASH_SECRET: z.string().min(32),
    FIREBASE_PROJECT_ID: z.string().min(1),
    PUSHER_APP_ID: z.string().optional(),
    PUSHER_KEY: z.string().optional(),
    PUSHER_SECRET: z.string().optional(),
    PUSHER_CLUSTER: z.string().optional(),
  });
  const result = schema.safeParse(env);
  if (!result.success)
    throw new Error(
      "Invalid/missing environment fields: " +
        result.error.issues.map((i) => i.path.join(".")).join(", "),
    );
  const c = result.data;
  const keys = [
    c.PUSHER_APP_ID,
    c.PUSHER_KEY,
    c.PUSHER_SECRET,
    c.PUSHER_CLUSTER,
  ];
  if (keys.some(Boolean) && !keys.every(Boolean))
    throw new Error("Configure all four PUSHER_* fields or leave all empty");
  if (c.NODE_ENV === "production") {
    if (!keys.every(Boolean))
      throw new Error("Production requires all four PUSHER_* fields");
    if (new URL(c.APP_ORIGIN).protocol !== "https:")
      throw new Error("Production APP_ORIGIN must use HTTPS");
  }
  if (new URL(c.APP_ORIGIN).origin !== c.APP_ORIGIN)
    throw new Error(
      "APP_ORIGIN must be an origin without a path or trailing slash",
    );
  return c;
}
