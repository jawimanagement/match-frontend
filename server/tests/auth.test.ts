import assert from "node:assert/strict";
import { test } from "node:test";
import jwt from "jsonwebtoken";
import { createAuthService } from "../src/application/auth/auth.service";
import type { AuthDependencies } from "../src/application/ports/auth";
import type { CredentialUser, SessionRecord } from "../src/domain/Auth";
import { passwords } from "../src/infrastructure/security/passwords";
import { createTokenService } from "../src/infrastructure/security/tokens";

function setup() {
  const account: CredentialUser = { id: "account", name: "Admin", email: "admin@example.test", password: "hash", role_id: "1" };
  const sessions: SessionRecord[] = [];
  const events: string[] = [];
  const dependencies: AuthDependencies = {
    repository: {
      async findCredentials(username) { events.push(`credentials:${username}`); return account; },
      async insertSession(session) { events.push("insert"); sessions.push(session); },
      async removeSession(id) { const index = sessions.findIndex(session => session.id === id); if (index < 0) throw new Error("User not found"); sessions.splice(index, 1); },
      async findByTokenAndID() { throw new Error("User not found"); },
      async onlineUser() { return { list: [], total: 0 }; },
    },
    passwords: {
      async hash(value) { return value; },
      async matches(password, hash) { events.push(`password:${hash}`); return password === "correct"; },
    },
    tokens: {
      sign(id, email) { events.push(`sign:${id}:${email}`); return "signed-token"; },
      verify() { return { id: "account" }; },
    },
    newId() { events.push("id"); return "session"; },
  };
  return { account, sessions, events, dependencies, service: createAuthService(dependencies) };
}

test("login preserves credential checks, session identity, and response shape", async () => {
  const fixture = setup();
  const result = await fixture.service.login({ username: "admin", password: "correct" });
  assert.deepEqual(result, { user: { id: "session", name: "Admin", email: "admin@example.test", role_id: "1" }, token: "signed-token" });
  assert.deepEqual(fixture.sessions, [{ id: "session", user_id: "account", created_by: "account", token: "signed-token" }]);
  assert.deepEqual(fixture.events, ["credentials:admin", "id", "password:hash", "sign:account:admin@example.test", "insert"]);
});

test("unknown users and mismatched or missing passwords cannot create sessions", async () => {
  const fixture = setup();
  await assert.rejects(fixture.service.login({ username: "admin", password: "wrong" }), /Password mismatch/);
  fixture.account.password = "";
  await assert.rejects(fixture.service.login({ username: "admin", password: "correct" }), /Unknown Error/);
  fixture.dependencies.repository.findCredentials = async () => undefined;
  await assert.rejects(fixture.service.login({ username: "missing", password: "correct" }), /Invalid credentials/);
  assert.deepEqual(fixture.sessions, []);
  assert.ok(!fixture.events.includes("insert"));
});

test("logout and termination delete sessions and retain existing missing-session errors", async () => {
  const fixture = setup();
  await fixture.service.login({ username: "admin", password: "correct" });
  await fixture.service.logout("session");
  assert.deepEqual(fixture.sessions, []);
  await assert.rejects(fixture.service.logout("missing"), { message: "Error: User not found" });
  await fixture.service.login({ username: "admin", password: "correct" });
  await fixture.service.terminateSession("session");
  assert.deepEqual(fixture.sessions, []);
  await assert.rejects(fixture.service.findByTokenAndID("missing", "account"), { message: "Error: User not found" });
});

test("failed session persistence rejects login", async () => {
  const fixture = setup();
  fixture.dependencies.repository.insertSession = async () => { throw new Error("Database unavailable"); };
  await assert.rejects(fixture.service.login({ username: "admin", password: "correct" }), /Database unavailable/);
  assert.deepEqual(fixture.sessions, []);
});

test("bcrypt hashes and legacy $2y$ hashes keep matching behavior", async () => {
  const hash = await passwords.hash("correct");
  assert.equal(await passwords.matches("correct", hash), true);
  assert.equal(await passwords.matches("wrong", hash), false);
  assert.equal(await passwords.matches("correct", hash.replace(/^\$2b\$/, "$2y$")), true);
});

test("JWT claims and 72-hour lifetime remain unchanged", () => {
  const tokens = createTokenService("test-only-signing-secret");
  const token = tokens.sign("account", "admin@example.test");
  assert.deepEqual(tokens.verify(token), { id: "account" });
  const payload = jwt.decode(token) as jwt.JwtPayload;
  assert.equal(payload.email, "admin@example.test");
  assert.equal(payload.exp! - payload.iat!, 72 * 60 * 60);
  assert.throws(() => tokens.verify(`${token}tampered`), /invalid signature/);
});
