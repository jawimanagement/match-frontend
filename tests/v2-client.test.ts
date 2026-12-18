import { logServiceApi } from "../src/infrastructure/api/v2/log-service.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { V2ApiError } from "../src/application/v2/contracts.ts";
import { categoryApi } from "../src/infrastructure/api/v2/category.ts";
import { createV2Client, readCsrfCookie, requestData } from "../src/infrastructure/api/v2/client.ts";
import { invalidateV2 } from "../src/presentation/v2/query-cache.ts";
import { queryColumns, views } from "../src/presentation/v2/resources.ts";
import { inputShape } from "../src/presentation/v2/form-fields.ts";

test("resource columns keep hydrated display fields out of datatable requests", () => {
  assert.ok(views.weight.columns.some(({ column }) => column === "category_info"));
  assert.deepEqual(queryColumns(views.weight.columns), [
    { column: "external_id", searchable: true, sortDir: "" },
  ]);
  const sort = { column: "date", searchable: false, sortDir: "desc" } as const;
  assert.deepEqual(queryColumns([...views.match_schedule.columns, sort]), [
    { column: "schedule_number", searchable: false, sortDir: "asc" },
    { column: "qualification", searchable: true, sortDir: "" },
    sort,
  ]);
});

function reply(config: InternalAxiosRequestConfig, status: number, data: unknown): AxiosResponse {
  return { config, status, statusText: String(status), headers: {}, data };
}

function expired(config: InternalAxiosRequestConfig): never {
  throw new AxiosError("Expired", AxiosError.ERR_BAD_REQUEST, config, undefined, reply(config, 401, {
    error: "UNAUTHENTICATED", message: "Session expired",
  }));
}

test("a v2 category create accepts 201, sends cookies and CSRF, and invalidates cached category reads", async () => {
  const http = createV2Client({ baseURL: "http://localhost:3001/v2", readCsrf: () => readCsrfCookie("v2_csrf=a%2Fb") });
  const category = categoryApi(http);
  const query = new QueryClient();
  const listKey = ["category", "list", { limit: 25 }];
  const otherPageKey = ["category", "list", { limit: 25, offset: 25 }];
  const detailKey = ["category", "detail", "category-1"];
  let listRequests = 0;
  let otherPageRequests = 0;
  const listOptions = {
    queryKey: listKey,
    queryFn: async () => { listRequests++; return [{ id: "category-1" }]; },
    staleTime: Infinity,
  };
  query.setQueryData(listKey, []);
  await query.prefetchQuery({
    queryKey: otherPageKey,
    queryFn: async () => { otherPageRequests++; return []; },
  });
  query.setQueryData(detailKey, { id: "category-1" });
  query.setQueryData(["events", "list"], []);
  const unsubscribe = new QueryObserver(query, listOptions).subscribe(() => {});
  try {
    http.defaults.adapter = async config => {
      assert.equal(config.baseURL, "http://localhost:3001/v2");
      assert.equal(config.withCredentials, true);
      assert.equal(config.method, "post");
      assert.equal(config.url, "/category");
      assert.equal(config.headers.get("X-CSRF-Token"), "a/b");
      assert.equal(config.headers.get("Authorization"), undefined);
      return reply(config, 201, { success: true, data: { id: "category-1" } });
    };
    const created = await category.create!.execute({ name: "Tanding" });
    assert.equal(created.id, "category-1");
    await invalidateV2(query, category.create!.invalidates);
    assert.equal(listRequests, 1);
    assert.deepEqual(query.getQueryData(listKey), [created]);
    assert.equal(otherPageRequests, 1);
    assert.equal(query.getQueryState(otherPageKey)?.isInvalidated, true);
    assert.equal(query.getQueryState(detailKey)?.isInvalidated, true);
    assert.equal(query.getQueryState(["events", "list"])?.isInvalidated, false);
  } finally {
    unsubscribe();
    query.clear();
  }
});

test("parallel and delayed 401s share a refresh and retry only once", async () => {
  let refreshes = 0;
  let authorized = false;
  let releaseLate!: () => void;
  const late = new Promise<void>(resolve => { releaseLate = resolve; });
  const http = createV2Client({
    baseURL: "http://localhost:3001/v2",
    readCsrf: () => "session-csrf",
    onRefresh: releaseLate,
  });
  http.defaults.adapter = async config => {
    if (config.url === "/auth/refresh") {
      refreshes++;
      assert.equal(config.headers.get("X-CSRF-Token"), "session-csrf");
      authorized = true;
      return reply(config, 200, { success: true, data: {} });
    }
    if (!authorized) {
      if (config.url === "/late") await late;
      expired(config);
    }
    return reply(config, 200, { success: true, data: config.url });
  };
  const results = await Promise.all(["/one", "/two", "/late"].map(url => requestData(http, { url })));
  assert.deepEqual(results, ["/one", "/two", "/late"]);
  assert.equal(refreshes, 1);

  http.defaults.adapter = async config => {
    if (config.url === "/auth/refresh") return reply(config, 200, { success: true });
    expired(config);
  };
  await assert.rejects(requestData(http, { url: "/one" }), error =>
    error instanceof V2ApiError && error.status === 401);
});

test("nullable weight gender stays a numeric choice in the form", () => {
  const gender = inputShape({ anyOf: [
    { anyOf: [{ type: "number", const: 1 }, { type: "number", const: 2 }] },
    { type: "null" },
  ] });
  assert.deepEqual(gender.choices, [1, 2]);
  assert.equal(gender.nullable, true);
});

/** Verify live service writes retain cookie/CSRF protection and invalidate only service reads. */
test("service control uses the protected backend and invalidates the service prefix", async () => {
  const http = createV2Client({ baseURL: "http://localhost:3001/v2", readCsrf: () => "csrf" });
  const service = logServiceApi(http);
  http.defaults.adapter = async config => {
    assert.equal(config.url, "/log/service/control");
    assert.equal(config.method, "put");
    assert.equal(config.withCredentials, true);
    assert.equal(config.headers.get("X-CSRF-Token"), "csrf");
    assert.equal(config.headers.get("Authorization"), undefined);
    assert.deepEqual(JSON.parse(config.data), { enabled: true });
    return reply(config, 200, { success: true, data: { control: { enabled: true } } });
  };
  const result = await service.control.execute({ enabled: true });
  assert.equal(result.control.enabled, true);
  assert.deepEqual(service.control.invalidates, ["log_service"]);
});

/** Keep database verification and saves on the protected client with service-specific invalidation. */
test("database integration test and save retain CSRF and their exact proof", async () => {
  const http = createV2Client({ baseURL: "http://localhost:3001/v2", readCsrf: () => "csrf" });
  const service = logServiceApi(http);
  const settings = { name: "Test", host: "127.0.0.1", port: 5432, database_name: "copy", username: "worker", password: "test-only", use_stored_password: false, tls_mode: "disable" as const, connect_timeout_secs: 5, tables: ["events"], max_attempts: 3, initial_delay_secs: 5, max_delay_secs: 300 };
  http.defaults.adapter = async config => {
    assert.equal(config.method, "post");
    assert.equal(config.withCredentials, true);
    assert.equal(config.headers.get("X-CSRF-Token"), "csrf");
    assert.equal(config.timeout, 30000);
    if (config.url?.endsWith("/test")) {
      assert.deepEqual(JSON.parse(config.data), settings);
      return reply(config, 200, { success: true, data: { test_id: "proof", passed: true, expires_at: "2026-11-22T12:00:00Z", message: "Verified" } });
    }
    assert.equal(config.url, "/log/service/databases");
    assert.deepEqual(JSON.parse(config.data), { ...settings, test_id: "proof" });
    return reply(config, 200, { success: true, data: { id: "database" } });
  };
  const proof = await service.testDatabase.execute(settings);
  assert.equal(proof.passed, true);
  await service.saveDatabase.execute({ ...settings, test_id: proof.test_id });
  assert.deepEqual(service.testDatabase.invalidates, ["log_service"]);
  assert.deepEqual(service.saveDatabase.invalidates, ["log_service"]);
});
