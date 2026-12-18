import assert from "node:assert/strict";
import { test } from "node:test";
import type { AxiosAdapter } from "axios";
import { createClient } from "../src/infrastructure/api/createClient.ts";

const success: AxiosAdapter = async config => ({ data: { message: "OK" }, status: 200, statusText: "OK", headers: {}, config });
test("admin requests read the current token each time", async () => {
  let token = "first";
  const client = createClient({ baseURL: "https://example.invalid/api/", postContentType: "application/json", getAuthToken: () => token });
  client.defaults.adapter = success;
  assert.equal((await client.post("auth/logout", { id: "user" })).config.headers.Authorization, "Bearer first");
  token = "second";
  assert.equal((await client.get("event/all")).config.headers.Authorization, "Bearer second");
  assert.equal(client.defaults.headers.post["Content-Type"], "application/json");
});

test("scoring requests preserve form encoding and omit admin authorization", async () => {
  const client = createClient({ baseURL: "http://localhost/api/", postContentType: "application/x-www-form-urlencoded" });
  client.defaults.adapter = success;
  const response = await client.post("auth/logout", { id: "user" });
  assert.equal(response.config.headers.Authorization, undefined);
  assert.equal(response.config.headers.getContentType(), "application/x-www-form-urlencoded");
  assert.equal(response.config.data, "id=user");
});

test("only status 200 succeeds and server error messages are retained", async () => {
  const client = createClient({ baseURL: "https://example.invalid/", postContentType: "application/json" });
  for (const status of [201, 400, 401, 404]) {
    client.defaults.adapter = async config => ({ data: { message: "Rejected" }, status, statusText: "Error", headers: {}, config });
    await assert.rejects(client.get("test"), error => error === "Rejected");
  }
});
