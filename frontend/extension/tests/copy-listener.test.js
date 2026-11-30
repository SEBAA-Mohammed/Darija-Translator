import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { fileURLToPath } from "node:url";
import test from "node:test";

const listenerPath = new URL("../src/content/copy-listener.js", import.meta.url);
const source = readFileSync(fileURLToPath(listenerPath), "utf8");

class HTMLInputElement {
  constructor(type, value, selectionStart, selectionEnd) {
    this.type = type;
    this.value = value;
    this.selectionStart = selectionStart;
    this.selectionEnd = selectionEnd;
  }
}
class HTMLTextAreaElement extends HTMLInputElement {}

function runCopyListener({ active = null, selection = "" } = {}) {
  const sent = [];
  let onCopy;
  runInNewContext(source, {
    document: {
      activeElement: active,
      addEventListener(type, callback) {
        if (type === "copy") onCopy = callback;
      },
    },
    HTMLInputElement,
    HTMLTextAreaElement,
    window: { getSelection: () => ({ toString: () => selection }) },
    location: { href: "https://news.example/story" },
    chrome: {
      runtime: {
        sendMessage(message) {
          sent.push(message);
          return Promise.resolve();
        },
      },
    },
  });
  onCopy();
  return sent;
}

test("captures selected webpage text and includes its page URL", () => {
  assert.deepEqual(JSON.parse(JSON.stringify(runCopyListener({ selection: "  Salam  " }))), [
    {
      type: "TEXT_COPIED",
      text: "Salam",
      truncated: false,
      url: "https://news.example/story",
    },
  ]);
});

test("reads selected textarea text and ignores password fields", () => {
  const selected = new HTMLTextAreaElement("textarea", "hello world", 0, 5);
  assert.equal(runCopyListener({ active: selected })[0].text, "hello");
  const password = new HTMLInputElement("password", "secret", 0, 6);
  assert.deepEqual(runCopyListener({ active: password, selection: "secret" }), []);
});

test("limits copied payloads to 5,000 characters and flags truncation", () => {
  const message = runCopyListener({ selection: "x".repeat(6000) })[0];
  assert.equal(message.text.length, 5000);
  assert.equal(message.truncated, true);
});
