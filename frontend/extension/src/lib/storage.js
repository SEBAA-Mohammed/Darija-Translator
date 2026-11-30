/** Defaults shared by the options page and side panel. */
export const DEFAULT_SETTINGS = Object.freeze({
  backendUrl: "http://localhost:8080",
  username: "",
  password: "",
  script: "arabic",
  sourceLanguage: "auto",
  voiceLanguage: "en-US",
  autoReadAloud: false,
  captureCopiedText: true,
  autoTranslateCapturedText: false,
  readClipboardOnFocus: false,
});

const SETTINGS_KEY = "settings";
const HISTORY_KEY = "translationHistory";
const SAVED_KEY = "savedPhrases";

/** Read settings with defaults for fresh installations. */
export async function getSettings() {
  const stored = await chrome.storage.local.get(SETTINGS_KEY);
  return { ...DEFAULT_SETTINGS, ...(stored[SETTINGS_KEY] || {}) };
}

/** Persist a partial settings update without dropping other values. */
export async function saveSettings(patch) {
  const settings = { ...(await getSettings()), ...patch };
  await chrome.storage.local.set({ [SETTINGS_KEY]: settings });
  return settings;
}

/** Save one translation at the front of a bounded local history. */
export async function addHistory(translation) {
  const stored = await chrome.storage.local.get(HISTORY_KEY);
  const current = Array.isArray(stored[HISTORY_KEY]) ? stored[HISTORY_KEY] : [];
  const entry = { ...translation, id: crypto.randomUUID(), createdAt: Date.now() };
  const history = [entry, ...current].slice(0, 20);
  await chrome.storage.local.set({ [HISTORY_KEY]: history });
  return history;
}

/** Get the latest translation history entries. */
export async function getHistory() {
  const stored = await chrome.storage.local.get(HISTORY_KEY);
  return Array.isArray(stored[HISTORY_KEY]) ? stored[HISTORY_KEY] : [];
}

/** Remove a single history entry by its stable id. */
export async function deleteHistoryEntry(id) {
  const history = (await getHistory()).filter((entry) => entry.id !== id);
  await chrome.storage.local.set({ [HISTORY_KEY]: history });
  return history;
}

/** Clear all translation history. */
export async function clearHistory() {
  await chrome.storage.local.set({ [HISTORY_KEY]: [] });
}

/** Read all saved phrases. */
export async function getSavedPhrases() {
  const stored = await chrome.storage.local.get(SAVED_KEY);
  return Array.isArray(stored[SAVED_KEY]) ? stored[SAVED_KEY] : [];
}

/** Store a translation as a saved phrase, avoiding duplicate translations. */
export async function savePhrase(translation) {
  const phrases = await getSavedPhrases();
  if (phrases.some((phrase) => phrase.translation === translation.translation)) return phrases;
  const next = [
    { ...translation, id: crypto.randomUUID(), createdAt: Date.now() },
    ...phrases,
  ].slice(0, 50);
  await chrome.storage.local.set({ [SAVED_KEY]: next });
  return next;
}

/** Remove one saved phrase. */
export async function deleteSavedPhrase(id) {
  const phrases = (await getSavedPhrases()).filter((phrase) => phrase.id !== id);
  await chrome.storage.local.set({ [SAVED_KEY]: phrases });
  return phrases;
}
