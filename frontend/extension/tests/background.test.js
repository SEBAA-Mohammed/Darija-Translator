import assert from "node:assert/strict";
import test from "node:test";

function eventHook() {
  const listeners = [];
  return {
    addListener(listener) {
      listeners.push(listener);
    },
    listeners,
  };
}

test("registers selection actions, opens the panel, and stores copies for the panel", async (t) => {
  const local = {};
  const session = {};
  const menus = [];
  const openedPanels = [];
  const badges = [];
  const storageChanged = eventHook();
  const onInstalled = eventHook();
  const onMessage = eventHook();
  const onClicked = eventHook();
  const onCommand = eventHook();
  globalThis.chrome = {
    runtime: {
      onInstalled,
      onMessage,
      async sendMessage() {},
    },
    storage: {
      local: {
        async get(key) {
          return { [key]: local[key] };
        },
        async set(values) {
          Object.assign(local, values);
        },
      },
      session: {
        async get(key) {
          return Object.fromEntries(
            (Array.isArray(key) ? key : [key]).map((name) => [name, session[name]]),
          );
        },
        async set(values) {
          Object.assign(session, values);
          storageChanged.listeners.forEach((listener) =>
            listener(
              Object.fromEntries(
                Object.entries(values).map(([name, newValue]) => [name, { newValue }]),
              ),
              "session",
            ),
          );
        },
        async remove(key) {
          delete session[key];
        },
      },
      onChanged: storageChanged,
    },
    contextMenus: {
      onClicked,
      async removeAll() {
        menus.length = 0;
      },
      create(item) {
        menus.push(item);
      },
    },
    sidePanel: {
      async setPanelBehavior(value) {
        this.behavior = value;
      },
      open(options) {
        openedPanels.push(options);
        return Promise.resolve();
      },
    },
    commands: { onCommand },
    scripting: {
      async executeScript() {
        return [{ result: "Bonjour" }];
      },
    },
    action: {
      async setBadgeBackgroundColor(value) {
        badges.push(["color", value]);
      },
      async setBadgeText(value) {
        badges.push(["text", value]);
      },
    },
  };
  t.after(() => {
    delete globalThis.chrome;
  });

  await import(`../src/background/service-worker.js?test=${Date.now()}`);
  onInstalled.listeners[0]();
  await new Promise(setImmediate);
  assert.deepEqual(menus, [
    {
      id: "translate-selection-to-darija",
      title: 'Translate "%s" to Darija',
      contexts: ["selection"],
    },
  ]);
  assert.deepEqual(chrome.sidePanel.behavior, { openPanelOnActionClick: true });

  onClicked.listeners[0](
    { menuItemId: "translate-selection-to-darija", selectionText: "  Salam  " },
    { id: 12 },
  );
  await new Promise(setImmediate);
  assert.deepEqual(openedPanels, [{ tabId: 12 }]);
  assert.equal(session.pendingTranslation.text, "Salam");
  assert.equal(session.pendingTranslation.source, "context-menu");

  let response;
  const keepChannelOpen = onMessage.listeners[0](
    { type: "TEXT_COPIED", text: "  Copied phrase  ", url: "https://news.example/page" },
    { url: "https://news.example/page" },
    (value) => {
      response = value;
    },
  );
  await new Promise(setImmediate);
  assert.equal(keepChannelOpen, true);
  assert.equal(response.ok, true);
  assert.equal(session.capturedText.text, "Copied phrase");
  assert.equal(session.capturedText.url, "https://news.example/page");
  assert.deepEqual(badges.at(-1), ["text", { text: "1" }]);

  onCommand.listeners[0]("translate-selection", { id: 15 });
  await new Promise(setImmediate);
  assert.deepEqual(openedPanels.at(-1), { tabId: 15 });
  assert.equal(session.pendingTranslation.text, "Bonjour");
  assert.equal(session.pendingTranslation.source, "keyboard");

  local.settings = { captureCopiedText: false };
  let ignoredResponse;
  onMessage.listeners[0]({ type: "TEXT_COPIED", text: "Do not capture" }, {}, (value) => {
    ignoredResponse = value;
  });
  await new Promise(setImmediate);
  assert.deepEqual(ignoredResponse, { ok: false });
});
