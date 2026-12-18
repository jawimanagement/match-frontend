const { randomBytes } = require("node:crypto");
const { writeFileSync, existsSync } = require("node:fs");
const path = require("node:path");
const file = path.resolve(__dirname, "../.env.v2.local");
if (existsSync(file)) console.log("Existing v2 local configuration retained");
else {
    const lines = ["# Local v2 authentication; do not commit."];
    for (const key of ["V2_JWT_ACCESS_SECRET", "V2_JWT_REFRESH_SECRET", "V2_CSRF_SECRET"]) lines.push(`${key}=${randomBytes(48).toString("base64url")}`);
    lines.push("V2_CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173,http://localhost:3001,http://localhost:3000");
    writeFileSync(file, lines.join("\n") + "\n", { flag: "wx", mode: 0o600 });
    console.log("Created private v2 configuration (secrets not printed)");
}
