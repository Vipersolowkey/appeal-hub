import "dotenv/config";
const required = [
  "VITE_FIREBASE_API_KEY",
  "VITE_FIREBASE_AUTH_DOMAIN",
  "VITE_FIREBASE_PROJECT_ID",
  "VITE_PUSHER_KEY",
  "VITE_PUSHER_CLUSTER",
];
const missing = required.filter((key) => !process.env[key]?.trim());
if (missing.length) {
  console.error("Missing client build fields: " + missing.join(", "));
  process.exitCode = 1;
} else
  console.log(
    "Client build fields are present. Live service validity has not been tested.",
  );
