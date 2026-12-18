const { randomBytes, randomUUID } = require("node:crypto");
const bcrypt = require("bcrypt");
const { ulid } = require("ulid");
const db = require("../dist/infrastructure/database/knexPostgresDB").default;
const { AuditWriter } = require("../dist/infrastructure/v2/audit");
/** Create and audit the first administrator without replacing an existing account. */
(async () => {
    try {
        const username = process.env.V2_BOOTSTRAP_USERNAME || "superadmin";
        const password = process.env.V2_BOOTSTRAP_PASSWORD || randomBytes(20).toString("base64url");
        if (password.length < 12 || Buffer.byteLength(password) > 72) throw new Error("Password must be 12 to 72 bytes");
        const audit = new AuditWriter(db);
        // Create the role, account and success audit in one transaction.
        const result = await db.transaction(async trx => {
            // Existing account credentials are never silently reset.
            if (await trx("users").whereRaw("lower(username) = ?", [username.toLowerCase()]).first()) throw new Error("Username already exists; no credentials changed");
            let role = await trx("roles").where({ level: 1 }).first();
            const context = { actor_id: null, request_id: randomUUID() };
            if (!role) {
                role = { id: ulid(), name: "Super Administrator", description: "Initial local v2 administrator", level: 1 };
                await trx("roles").insert(role);
                await audit.success(trx, "roles", role.id, "create", { after: role, action: "bootstrap" }, context);
            }
            const user = { id: ulid(), username, name: "Super Administrator", password: await bcrypt.hash(password, 10), roles_id: role.id };
            await trx("users").insert(user);
            await audit.success(trx, "users", user.id, "create", { after: { ...user, password: "[REDACTED]" }, action: "bootstrap" }, context);
            return user.id;
        });
        console.log(JSON.stringify({ username, password, user_id: result, level: 1 }, null, 2));
    } catch (error) { console.error(error.message); process.exitCode = 1; }
    finally { await db.destroy(); }
})();
