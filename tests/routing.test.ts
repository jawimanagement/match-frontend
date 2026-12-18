import assert from "node:assert/strict";
import { test } from "node:test";
import { getRouteRedirect } from "../src/application/routing/access.ts";

test("global routes bypass setup and authentication", () => {
  assert.equal(getRouteRedirect({ isGlobal: true, isAuthProtected: true }, false, false), undefined);
});
test("non-global routes require setup before authentication", () => {
  assert.equal(getRouteRedirect({ isAdmin: true, isAuthProtected: true }, false, true), "/init-app");
});
test("admin and match routes preserve their existing login and home redirects", () => {
  for (const isAdmin of [false, true]) {
    assert.equal(getRouteRedirect({ isAdmin, isAuthProtected: true }, true, false), isAdmin ? "/admin/login" : "/login");
    assert.equal(getRouteRedirect({ isAdmin, isAuthProtected: false }, true, true), isAdmin ? "/admin/dashboard" : "/home");
    assert.equal(getRouteRedirect({ isAdmin, isAuthProtected: true }, true, true), undefined);
    assert.equal(getRouteRedirect({ isAdmin, isAuthProtected: false }, true, false), undefined);
  }
  assert.equal(getRouteRedirect({}, true, false), undefined);
});
