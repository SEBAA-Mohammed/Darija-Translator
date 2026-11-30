import assert from "node:assert/strict";
import test from "node:test";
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
} from "../src/lib/storage.js";

function useMemoryStorage() {
  const data = {};
  globalThis.chrome = {
    storage: {
      local: {
        async get(key) {
          if (Array.isArray(key)) return Object.fromEntries(key.map((name) => [name, data[name]]));
          return { [key]: data[key] };
        },
        async set(values) {
          Object.assign(data, values);
        },
      },
    },
  };
  return data;
}

test("loads defaults and merges partial preference updates", async () => {
  useMemoryStorage();
  const defaults = await getSettings();
  assert.equal(defaults.captureCopiedText, true);
  assert.equal(defaults.autoTranslateCapturedText, false);
  const updated = await saveSettings({ script: "latin" });
  assert.equal(updated.script, "latin");
  assert.equal(updated.backendUrl, "http://localhost:8080");
});

test("keeps only the latest 20 translation history entries", async () => {
  useMemoryStorage();
  let latest;
  for (let index = 0; index < 21; index += 1) {
    latest = await addHistory({ originalText: `source ${index}`, translation: `result ${index}` });
  }
  assert.equal(latest.length, 20);
  assert.equal((await getHistory())[0].translation, "result 20");
  const firstId = (await getHistory())[0].id;
  await deleteHistoryEntry(firstId);
  assert.equal((await getHistory()).length, 19);
  await clearHistory();
  assert.deepEqual(await getHistory(), []);
});

test("saves phrases without duplicates and supports deletion", async () => {
  useMemoryStorage();
  const phrase = { originalText: "hello", translation: "salam" };
  await savePhrase(phrase);
  await savePhrase(phrase);
  const saved = await getSavedPhrases();
  assert.equal(saved.length, 1);
  await deleteSavedPhrase(saved[0].id);
  assert.deepEqual(await getSavedPhrases(), []);
});
