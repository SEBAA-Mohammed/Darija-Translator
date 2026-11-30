import assert from "node:assert/strict";
import test from "node:test";
import { ensureBackendPermission, requestBackendPermission } from "../src/lib/api.js";

test("requests access for localhost ports outside the manifest defaults", async (t) => {
  const checked = [];
  const requested = [];
  globalThis.chrome = {
    permissions: {
      async contains(permission) {
        checked.push(permission);
        return true;
      },
      async request(permission) {
        requested.push(permission);
        return true;
      },
    },
  };
  t.after(() => {
    delete globalThis.chrome;
  });
  assert.equal(await ensureBackendPermission("http://localhost:8081"), true);
  assert.equal(await requestBackendPermission("https://localhost:8080"), true);
  assert.deepEqual(checked, [{ origins: ["http://localhost:8081/*"] }]);
  assert.deepEqual(requested, [{ origins: ["https://localhost:8080/*"] }]);
});

test("does not request optional access for the two manifest localhost origins", async () => {
  assert.equal(await ensureBackendPermission("http://localhost:8080"), true);
  assert.equal(await requestBackendPermission("http://127.0.0.1:8080"), true);
});

test("checks the exact configured remote origin before an automatic request", async (t) => {
  let permissionRequest;
  globalThis.chrome = {
    permissions: {
      async contains(permission) {
        permissionRequest = permission;
        return true;
      },
    },
  };
  t.after(() => {
    delete globalThis.chrome;
  });
  assert.equal(await ensureBackendPermission("https://api.example.test:8443/"), true);
  assert.deepEqual(permissionRequest, { origins: ["https://api.example.test:8443/*"] });
});

test("requests only the configured remote origin during explicit settings actions", async (t) => {
  let requested;
  globalThis.chrome = {
    permissions: {
      async request(permission) {
        requested = permission;
        return true;
      },
    },
  };
  t.after(() => {
    delete globalThis.chrome;
  });
  assert.equal(await requestBackendPermission("https://api.example.test"), true);
  assert.deepEqual(requested, { origins: ["https://api.example.test/*"] });
});
