import { readFileSync } from "fs";
import { createRequire } from "module";
import { resolve } from "path";

const require = createRequire(import.meta.url);
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

function loadEnv(file) {
  try {
    const text = readFileSync(resolve(file), "utf8");
    for (const line of text.split(/\r?\n/)) {
      const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (match && !process.env[match[1]]) process.env[match[1]] = match[2].trim();
    }
  } catch {
    /* optional */
  }
}

loadEnv(".env.local");
loadEnv(".env");

const password = process.argv[2];
if (!password || password.length < 8) {
  console.error('Usage: npm run reset-password -- "a new password"');
  process.exit(1);
}

await mongoose.connect(process.env.MONGODB_URI);
const hash = await bcrypt.hash(password, 12);
const result = await mongoose.connection.collection("settings").updateOne(
  { singleton: "studio" },
  { $set: { "admin.passwordHash": hash, "admin.resetTokenHash": "", "admin.resetExpires": null } },
);
if (!result.matchedCount) {
  console.error("Studio settings were not found. Start the app once so the account is created.");
  process.exit(1);
}
console.log("Password updated.");
await mongoose.disconnect();
