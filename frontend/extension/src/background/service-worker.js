/** Manifest V3 event handlers persist work in Chrome storage between worker lifetimes. */
import { MESSAGE } from "../lib/messages.js";
import { getSettings } from "../lib/storage.js";

const MENU_ID = "translate-selection-to-darija";

async function installContextMenu() {
  await chrome.contextMenus.removeAll();
  chrome.contextMenus.create({
    id: MENU_ID,
    title: 'Translate "%s" to Darija',
    contexts: ["selection"],
  });
  await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
}

chrome.runtime.onInstalled.addListener(() => {
  void installContextMenu();
});

/** Start the side panel immediately during a user gesture, then persist its request. */
function openForTranslation(tabId, text, source = "selection") {
  if (!Number.isInteger(tabId) || !text?.trim()) return;
  const panelOpening = chrome.sidePanel.open({ tabId });
  const normalizedText = text.trim();
  const pendingTranslation = {
    id: crypto.randomUUID(),
    text: normalizedText.slice(0, 5000),
    timestamp: Date.now(),
    source,
    truncated: normalizedText.length > 5000,
  };
  void chrome.storage.session
    .set({ pendingTranslation })
    .then(() => chrome.runtime.sendMessage({ type: MESSAGE.TRANSLATE_PENDING, pendingTranslation }))
    .catch(() => {});
  void panelOpening.catch(() => {});
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === MENU_ID && tab?.id)
    openForTranslation(tab.id, info.selectionText, "context-menu");
});

chrome.commands.onCommand.addListener((command, tab) => {
  if (command !== "translate-selection" || !tab?.id) return;
  const panelOpening = chrome.sidePanel.open({ tabId: tab.id });
  void panelOpening.catch(() => {});
  void chrome.scripting
    .executeScript({
      target: { tabId: tab.id },
      func: () => window.getSelection()?.toString() || "",
    })
    .then((results) => {
      const selectedText = results?.[0]?.result;
      if (!selectedText?.trim()) {
        void chrome.runtime.sendMessage({ type: MESSAGE.SELECTION_EMPTY }).catch(() => {});
        return;
      }
      const normalizedText = selectedText.trim();
      const pendingTranslation = {
        id: crypto.randomUUID(),
        text: normalizedText.slice(0, 5000),
        timestamp: Date.now(),
        source: "keyboard",
        truncated: normalizedText.length > 5000,
      };
      void chrome.storage.session
        .set({ pendingTranslation })
        .then(() =>
          chrome.runtime.sendMessage({ type: MESSAGE.TRANSLATE_PENDING, pendingTranslation }),
        )
        .catch(() => {});
    })
    .catch(() => {
      void chrome.runtime.sendMessage({ type: MESSAGE.SELECTION_UNAVAILABLE }).catch(() => {});
    });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== MESSAGE.TEXT_COPIED || typeof message.text !== "string") return false;
  void (async () => {
    const settings = await getSettings();
    const text = message.text.trim();
    if (!settings.captureCopiedText || !text) {
      sendResponse({ ok: false });
      return;
    }
    const capturedText = {
      text: text.slice(0, 5000),
      url: typeof message.url === "string" ? message.url : sender.url || "",
      timestamp: Date.now(),
      truncated: text.length > 5000 || message.truncated === true,
    };
    await chrome.storage.session.set({ capturedText });
    await chrome.action.setBadgeBackgroundColor({ color: "#e1a13b" });
    await chrome.action.setBadgeText({ text: "1" });
    sendResponse({ ok: true, capturedText });
  })().catch(() => sendResponse({ ok: false }));
  return true;
});
