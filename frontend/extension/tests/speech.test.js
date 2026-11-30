import assert from "node:assert/strict";
import test from "node:test";
import { createRecognition, speak, stopSpeaking } from "../src/lib/speech.js";

test("returns no recognition instance when the browser API is absent", (t) => {
  globalThis.window = {};
  t.after(() => {
    delete globalThis.window;
  });
  assert.equal(createRecognition("en-US", {}), null);
});

test("configures recognition language and forwards transcripts", (t) => {
  class Recognition {
    start() {}
    abort() {}
  }
  globalThis.window = { SpeechRecognition: Recognition };
  t.after(() => {
    delete globalThis.window;
  });
  let transcript;
  const recognition = createRecognition("fr-FR", {
    onResult: (value, isFinal) => {
      transcript = [value, isFinal];
    },
    onEnd() {},
    onError() {},
  });
  recognition.onresult({
    resultIndex: 0,
    results: [{ 0: { transcript: "Bonjour" }, length: 1, isFinal: true }],
  });
  assert.equal(recognition.lang, "fr-FR");
  assert.deepEqual(transcript, ["Bonjour", true]);
});

test("prefers Moroccan Arabic, then Saudi Arabic, for Arabic speech", (t) => {
  class Utterance {
    constructor(text) {
      this.text = text;
    }
  }
  const spoken = [];
  globalThis.window = {
    speechSynthesis: {
      getVoices: () => [{ lang: "ar-SA" }, { lang: "ar-MA" }],
      speak: (utterance) => spoken.push(utterance),
      cancel() {
        spoken.length = 0;
      },
    },
  };
  globalThis.SpeechSynthesisUtterance = Utterance;
  t.after(() => {
    delete globalThis.window;
    delete globalThis.SpeechSynthesisUtterance;
  });
  assert.deepEqual(speak("سلام", { language: "ar-MA" }), { ok: true });
  assert.equal(spoken[0].voice.lang, "ar-MA");
  stopSpeaking();
  assert.equal(spoken.length, 0);
});

test("reports missing Arabic voices without attempting playback", (t) => {
  globalThis.window = {
    speechSynthesis: {
      getVoices: () => [],
      speak() {
        assert.fail("must not speak");
      },
    },
  };
  t.after(() => {
    delete globalThis.window;
  });
  assert.deepEqual(speak("سلام"), { ok: false, reason: "no-arabic-voice" });
});
