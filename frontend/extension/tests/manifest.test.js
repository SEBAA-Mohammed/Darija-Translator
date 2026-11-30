import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(readFileSync(resolve(root, "manifest.json"), "utf8"));

test("declares the required Manifest V3 extension entry points", () => {
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.minimum_chrome_version, "116");
  for (const path of [
    manifest.background.service_worker,
    manifest.side_panel.default_path,
    manifest.options_page,
  ]) {
    assert.ok(existsSync(resolve(root, path)), `missing manifest entry point: ${path}`);
  }
  for (const script of manifest.content_scripts.flatMap((entry) => entry.js)) {
    assert.ok(existsSync(resolve(root, script)), `missing content script: ${script}`);
  }
  assert.equal(manifest.background.type, "module");
  assert.equal(manifest.action.default_icon["16"], manifest.icons["16"]);
  assert.equal(manifest.action.default_icon["32"], manifest.icons["32"]);
  assert.equal(manifest.commands["translate-selection"].suggested_key.default, "Ctrl+Shift+D");
});

test("includes properly sized PNG icons for each Chrome extension surface", () => {
  for (const [size, path] of Object.entries(manifest.icons)) {
    const png = readFileSync(resolve(root, path));
    assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    assert.equal(png.readUInt32BE(16), Number(size));
    assert.equal(png.readUInt32BE(20), Number(size));
  }
});

test("requests only documented extension permissions and localhost backend hosts", () => {
  assert.deepEqual(manifest.host_permissions, [
    "http://localhost:8080/*",
    "http://127.0.0.1:8080/*",
  ]);
  assert.ok(manifest.optional_host_permissions.includes("https://*/*"));
  assert.ok(manifest.permissions.includes("sidePanel"));
  assert.ok(manifest.permissions.includes("clipboardRead"));
});
