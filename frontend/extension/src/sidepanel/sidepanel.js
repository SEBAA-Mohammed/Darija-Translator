/** Side panel interaction controller for translation, capture, speech, and local collections. */
import { ensureBackendPermission, translateText } from "../lib/api.js";
import { MESSAGE } from "../lib/messages.js";
import { createRecognition, speak, stopSpeaking } from "../lib/speech.js";
import {
  addHistory,
  clearHistory,
  deleteHistoryEntry,
  deleteSavedPhrase,
  getHistory,
  getSavedPhrases,
  getSettings,
  savePhrase,
  saveSettings,
} from "../lib/storage.js";

const $ = (selector) => document.querySelector(selector);
const source = $("#source-text");
const translateButton = $("#translate-button");
let settings = await getSettings();
let requestController;
let isDirty = false;
let latestCapture = null;
let lastPendingTimestamp = 0;
let lastPendingId;
let lastTranslation = null;
let recognition;
let voiceFlow = false;
let toastTimer;

function announce(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 2600);
}

function setSourceText(text, { dirty = false } = {}) {
  requestController?.abort();
  lastTranslation = null;
  $("#result-card").hidden = true;
  $("#empty-state").hidden = false;
  source.value = text.slice(0, 5000);
  isDirty = dirty;
  $("#character-count").textContent = `${source.value.length.toLocaleString()} / 5,000`;
  $("#use-capture").hidden = true;
}

function showError(message) {
  $("#error-message").textContent = message;
  $("#error-banner").hidden = false;
}

function clearError() {
  $("#error-banner").hidden = true;
  $("#error-message").textContent = "";
}

function setLoading(loading) {
  translateButton.disabled = loading;
  $(".button-label").textContent = loading ? "Translating…" : "Translate to Darija";
  $(".spinner").hidden = !loading;
}

function createCollectionItem(item, { saved = false } = {}) {
  const row = document.createElement("div");
  row.className = "collection-item";
  const restore = document.createElement("button");
  restore.type = "button";
  restore.className = "collection-main";
  const sourceLabel = document.createElement("strong");
  sourceLabel.textContent = item.originalText || item.text || "";
  const translationLabel = document.createElement("span");
  translationLabel.textContent = item.translation;
  restore.append(sourceLabel, translationLabel);
  restore.addEventListener("click", () => {
    setSourceText(item.originalText || item.text || "");
    renderTranslation(item);
    announce(saved ? "Saved phrase restored." : "Translation restored.");
  });
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "delete-item";
  remove.textContent = "×";
  remove.setAttribute(
    "aria-label",
    saved ? "Delete saved phrase" : "Delete translation from history",
  );
  remove.addEventListener("click", async () => {
    if (saved) await deleteSavedPhrase(item.id);
    else await deleteHistoryEntry(item.id);
    await refreshCollections();
  });
  row.append(restore, remove);
  return row;
}

async function refreshCollections() {
  const [history, saved] = await Promise.all([getHistory(), getSavedPhrases()]);
  const historyList = $("#history-list");
  const savedList = $("#saved-list");
  historyList.replaceChildren(...history.map((entry) => createCollectionItem(entry)));
  savedList.replaceChildren(...saved.map((entry) => createCollectionItem(entry, { saved: true })));
  $("#history-count").textContent = String(history.length);
  $("#saved-count").textContent = String(saved.length);
  $("#clear-history").hidden = history.length === 0;
  if (!history.length) historyList.textContent = "Translations you request will appear here.";
  if (!saved.length) savedList.textContent = "Star a translation to keep it here.";
}

function renderTranslation(result) {
  lastTranslation = result;
  const latin = result.script === "latin";
  const text = $("#translation-text");
  text.textContent = result.translation;
  text.dir = latin ? "ltr" : "rtl";
  text.lang = latin ? "ar-Latn" : "ar-MA";
  $("#result-script").textContent = latin ? "Latin" : "Arabic";
  $("#detected-language").textContent = result.detectedSourceLanguage || "Source detected";
  $("#latency").textContent = Number.isFinite(result.latencyMs) ? `${result.latencyMs} ms` : "";
  $("#result-card").hidden = false;
  $("#empty-state").hidden = true;
  const existing = $("#save-phrase");
  existing.setAttribute("aria-pressed", "false");
  existing.textContent = "☆ Save";
}

async function translateCurrent({ autoRead = false } = {}) {
  const text = source.value.trim();
  if (!text) {
    showError("Enter or select text before translating.");
    return;
  }
  if (text.length > 5000) {
    showError("This text is too long. The limit is 5,000 characters.");
    return;
  }
  requestController?.abort();
  const controller = new AbortController();
  requestController = controller;
  clearError();
  setLoading(true);
  const activeSettings = {
    ...settings,
    script: $("#script").value,
    sourceLanguage: $("#source-language").value,
  };
  try {
    if (!activeSettings.username || !activeSettings.password) {
      const error = new Error(
        "Add your backend username and password in Settings before translating.",
      );
      error.code = "MISSING_CREDENTIALS";
      throw error;
    }
    const permitted = await ensureBackendPermission(activeSettings.backendUrl);
    if (!permitted) {
      const error = new Error("Allow this backend host in Settings before translating.");
      error.code = "HOST_PERMISSION_REQUIRED";
      throw error;
    }
    const result = await translateText(text, activeSettings, { signal: controller.signal });
    renderTranslation(result);
    await addHistory(result);
    await chrome.storage.local.set({ lastClipboardValue: text });
    await refreshCollections();
    if (autoRead || (voiceFlow && settings.autoReadAloud)) readTranslation();
    voiceFlow = false;
  } catch (error) {
    if (error.name !== "AbortError") {
      if (error.code === "MISSING_CREDENTIALS" || error.code === "HOST_PERMISSION_REQUIRED") {
        showError(`${error.message} `);
        const openSettings = document.createElement("button");
        openSettings.type = "button";
        openSettings.className = "inline-link-button";
        openSettings.textContent = "Open Settings";
        openSettings.addEventListener("click", () => chrome.runtime.openOptionsPage());
        $("#error-message").append(openSettings);
      } else {
        showError(error.message || "Translation failed. Try again.");
      }
    }
  } finally {
    if (requestController === controller) setLoading(false);
    voiceFlow = false;
  }
}

function offerCapture(capture, { force = false } = {}) {
  if (!capture?.text) return;
  latestCapture = capture;
  const text = capture.text.trim();
  if (!text || text === source.value.trim()) {
    void consumeCapture(capture);
    return;
  }
  if (isDirty && !force) {
    $("#use-capture").hidden = false;
    $("#capture-toast").textContent = "New copied text is ready";
    return;
  }
  setSourceText(text);
  $("#capture-toast").textContent = capture.truncated
    ? "Copied text shortened to 5,000 characters"
    : "Copied text is ready";
  announce(`Text captured from ${safeHostname(capture.url)}`);
  void consumeCapture(capture);
  void getSettings().then((current) => {
    if (current.autoTranslateCapturedText) void translateCurrent();
  });
}

async function consumeCapture(capture) {
  const session = await chrome.storage.session.get("capturedText");
  if (session.capturedText?.timestamp === capture.timestamp) {
    await chrome.storage.session.remove("capturedText");
    await chrome.action.setBadgeText({ text: "" });
  }
  await chrome.storage.local.set({ lastClipboardValue: capture.text });
}

function safeHostname(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return "this page";
  }
}

async function consumePending(pending) {
  const pendingId = pending?.id || pending?.timestamp;
  if (!pending?.text || pending.timestamp < lastPendingTimestamp || pendingId === lastPendingId)
    return;
  lastPendingTimestamp = Math.max(lastPendingTimestamp, pending.timestamp);
  lastPendingId = pendingId;
  setSourceText(pending.text);
  clearError();
  $("#capture-toast").textContent = pending.truncated
    ? "Selection shortened to 5,000 characters"
    : "";
  const current = await chrome.storage.session.get("pendingTranslation");
  if (
    current.pendingTranslation &&
    (current.pendingTranslation.id || current.pendingTranslation.timestamp) === pendingId
  ) {
    await chrome.storage.session.remove("pendingTranslation");
  }
  void translateCurrent();
}

function readTranslation() {
  if (!lastTranslation?.translation) return;
  const result = speak(lastTranslation.translation, {
    language: "ar-MA",
    onEnd: () => {
      $("#stop-reading").hidden = true;
    },
  });
  if (!result.ok)
    announce(
      result.reason === "no-arabic-voice"
        ? "No Arabic voice is installed on this device."
        : "Speech playback is not available.",
    );
  else $("#stop-reading").hidden = false;
}

function speakOriginal() {
  const language =
    $("#source-language").value === "auto" ? settings.voiceLanguage : $("#source-language").value;
  const result = speak(source.value.trim(), { language });
  if (!result.ok) announce("Speech playback is not available.");
  else $("#stop-reading").hidden = false;
}

async function startVoiceInput() {
  if (recognition) {
    recognition.stop();
    return;
  }
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    announce("Voice input is not supported in this browser.");
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop());
  } catch {
    announce("Microphone access needs approval. Opening the permission helper.");
    await chrome.tabs.create({ url: chrome.runtime.getURL("src/permission/permission.html") });
    return;
  }
  recognition?.abort();
  voiceFlow = true;
  const language = settings.voiceLanguage || "en-US";
  recognition = createRecognition(language, {
    onResult: (transcript, isFinal) => {
      setSourceText(transcript, { dirty: true });
      if (isFinal) $("#capture-toast").textContent = "Voice captured";
    },
    onEnd: () => {
      recognition = null;
      $("#voice-input").setAttribute("aria-pressed", "false");
      $("#voice-input").setAttribute("aria-label", "Start voice input");
      $("#voice-input").title = "Start voice input";
      if (source.value.trim()) void translateCurrent();
      else voiceFlow = false;
    },
    onError: (event) => {
      voiceFlow = false;
      recognition = null;
      $("#voice-input").setAttribute("aria-pressed", "false");
      $("#voice-input").setAttribute("aria-label", "Start voice input");
      $("#voice-input").title = "Start voice input";
      announce(
        event.error === "not-allowed"
          ? "Microphone permission was denied. Use the permission helper page."
          : `Voice input stopped: ${event.error}.`,
      );
    },
  });
  $("#voice-input").setAttribute("aria-pressed", "true");
  $("#voice-input").setAttribute("aria-label", "Stop voice input");
  $("#voice-input").title = "Stop voice input";
  $("#capture-toast").textContent = "Listening…";
  recognition.start();
}

source.addEventListener("input", () => {
  requestController?.abort();
  lastTranslation = null;
  $("#result-card").hidden = true;
  $("#empty-state").hidden = false;
  isDirty = true;
  $("#character-count").textContent = `${source.value.length.toLocaleString()} / 5,000`;
});
source.addEventListener("keydown", (event) => {
  if (
    (event.ctrlKey || event.metaKey) &&
    event.key === "Enter" &&
    !event.isComposing &&
    event.keyCode !== 229
  ) {
    event.preventDefault();
    void translateCurrent();
  }
});
translateButton.addEventListener("click", () => void translateCurrent());
$("#retry-button").addEventListener("click", () => void translateCurrent());
$("#clear-source").addEventListener("click", () => {
  requestController?.abort();
  setSourceText("");
  $("#character-count").textContent = "0 / 5,000";
  clearError();
});
$("#use-capture").addEventListener("click", () => offerCapture(latestCapture, { force: true }));
$("#script").addEventListener(
  "change",
  (event) => void saveSettings({ script: event.target.value }),
);
$("#source-language").addEventListener(
  "change",
  (event) => void saveSettings({ sourceLanguage: event.target.value }),
);
$("#copy-translation").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(lastTranslation.translation);
    announce("Translation copied.");
  } catch {
    announce("Could not access the clipboard.");
  }
});
$("#save-phrase").addEventListener("click", async () => {
  if (!lastTranslation) return;
  const saved = await savePhrase(lastTranslation);
  await refreshCollections();
  const button = $("#save-phrase");
  const exists = saved.some((phrase) => phrase.translation === lastTranslation.translation);
  button.textContent = exists ? "★ Saved" : "☆ Save";
  button.setAttribute("aria-pressed", String(exists));
  announce(exists ? "Phrase saved." : "Phrase already saved.");
});
$("#read-translation").addEventListener("click", readTranslation);
$("#read-original").addEventListener("click", speakOriginal);
$("#stop-reading").addEventListener("click", () => {
  stopSpeaking();
  $("#stop-reading").hidden = true;
});
$("#voice-input").addEventListener("click", () => void startVoiceInput());
$("#clear-history").addEventListener("click", async () => {
  await clearHistory();
  await refreshCollections();
});

chrome.runtime.onMessage.addListener((message) => {
  if (message?.type === MESSAGE.TRANSLATE_PENDING) void consumePending(message.pendingTranslation);
  if (message?.type === MESSAGE.SELECTION_EMPTY)
    announce("Select text on the page before using the shortcut.");
  if (message?.type === MESSAGE.SELECTION_UNAVAILABLE)
    announce(
      "This page restricts selection access. Use a regular webpage or copy text into the panel.",
    );
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.settings?.newValue) {
    settings = { ...settings, ...changes.settings.newValue };
    $("#script").value = settings.script;
    $("#source-language").value = settings.sourceLanguage;
    return;
  }
  if (area !== "session") return;
  if (changes.pendingTranslation?.newValue)
    void consumePending(changes.pendingTranslation.newValue);
  if (changes.capturedText?.newValue) offerCapture(changes.capturedText.newValue);
});

window.addEventListener("focus", async () => {
  const current = await getSettings();
  if (!current.readClipboardOnFocus) return;
  try {
    const clipboardText = (await navigator.clipboard.readText()).trim();
    const stored = await chrome.storage.local.get("lastClipboardValue");
    if (
      clipboardText &&
      clipboardText !== stored.lastClipboardValue &&
      clipboardText !== source.value.trim()
    ) {
      offerCapture({
        text: clipboardText.slice(0, 5000),
        timestamp: Date.now(),
        url: "",
        source: "clipboard-fallback",
        truncated: clipboardText.length > 5000,
      });
    }
  } catch {
    // Clipboard access can be denied when the browser does not grant focus permission.
  }
});

$("#script").value = settings.script;
$("#source-language").value = settings.sourceLanguage;
await refreshCollections();
const session = await chrome.storage.session.get(["pendingTranslation", "capturedText"]);
if (session.pendingTranslation) await consumePending(session.pendingTranslation);
else if (session.capturedText) offerCapture(session.capturedText);
