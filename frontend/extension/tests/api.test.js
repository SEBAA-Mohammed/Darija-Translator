import assert from "node:assert/strict";
import test from "node:test";
import {
  apiRequest,
  ensureBackendPermission,
  normalizeBackendUrl,
  requestBackendPermission,
  testConnection,
  translateText,
} from "../src/lib/api.js";

const settings = {
  backendUrl: "http://localhost:8080/",
  username: "student",
  password: "changeme",
};

test("normalizes a backend URL and rejects unsupported or credential-bearing URLs", () => {
  assert.equal(normalizeBackendUrl(" http://localhost:8080/// "), "http://localhost:8080");
  assert.throws(() => normalizeBackendUrl("file:///tmp/api"), /HTTP or HTTPS/);
  assert.throws(
    () => normalizeBackendUrl("https://user:pass@example.test"),
    /must not include credentials/,
  );
});

test("sends Basic authorization and the fixed translation payload", async (t) => {
  const previousFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = previousFetch;
  });
  let request;
  globalThis.fetch = async (url, init) => {
    request = { url, init };
    return Response.json({ translation: "كيداير؟", script: "arabic" });
  };
  const result = await translateText("How are you?", {
    ...settings,
    sourceLanguage: "en",
    script: "arabic",
  });
  assert.equal(request.url, "http://localhost:8080/api/translate");
  assert.equal(request.init.headers.Authorization, "Basic c3R1ZGVudDpjaGFuZ2VtZQ==");
  assert.equal(request.init.headers["Content-Type"], "application/json");
  assert.deepEqual(JSON.parse(request.init.body), {
    text: "How are you?",
    sourceLanguage: "en",
    script: "arabic",
  });
  assert.equal(result.translation, "كيداير؟");
});

test("uses the authenticated identity endpoint for connection checks", async (t) => {
  const previousFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = previousFetch;
  });
  globalThis.fetch = async (url) => {
    assert.equal(url, "http://localhost:8080/api/me");
    return Response.json({ username: "student", roles: ["USER"] });
  };
  assert.deepEqual(await testConnection(settings), { username: "student", roles: ["USER"] });
});

test("maps authentication and throttling failures to friendly messages", async (t) => {
  const previousFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = previousFetch;
  });
  for (const [status, message] of [
    [401, "Wrong username or password"],
    [429, "Too many requests"],
  ]) {
    globalThis.fetch = async () => Response.json({ message: "backend detail" }, { status });
    await assert.rejects(apiRequest("/api/me", settings), new RegExp(message));
  }
});

test("rejects a missing credential before making a request", async () => {
  await assert.rejects(apiRequest("/api/me", { ...settings, username: "" }), {
    code: "MISSING_CREDENTIALS",
  });
});
