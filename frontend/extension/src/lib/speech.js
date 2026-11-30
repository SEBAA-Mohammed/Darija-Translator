/** Create a speech recognition instance when this browser supports the Web Speech API. */
export function createRecognition(language, { onResult, onEnd, onError }) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) return null;
  const recognition = new Recognition();
  recognition.lang = language;
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.onresult = (event) => {
    let transcript = "";
    for (let index = event.resultIndex; index < event.results.length; index += 1) {
      transcript += event.results[index][0].transcript;
    }
    onResult(transcript, event.results[event.results.length - 1]?.isFinal ?? false);
  };
  recognition.onend = onEnd;
  recognition.onerror = onError;
  return recognition;
}

/** Speak text with a Moroccan Arabic voice where available. */
export function speak(text, { language = "ar-MA", onEnd } = {}) {
  if (!window.speechSynthesis || !text.trim()) return { ok: false, reason: "unavailable" };
  const voices = window.speechSynthesis.getVoices();
  const arabicVoices = voices.filter((voice) => voice.lang.toLowerCase().startsWith("ar"));
  if (language.startsWith("ar") && arabicVoices.length === 0) {
    return { ok: false, reason: "no-arabic-voice" };
  }
  const utterance = new SpeechSynthesisUtterance(text);
  const normalizedLanguage = language.toLowerCase();
  const matchingVoice = voices.find((voice) =>
    voice.lang.toLowerCase().startsWith(normalizedLanguage),
  );
  const arabicVoice =
    arabicVoices.find((voice) => voice.lang.toLowerCase() === "ar-ma") ||
    arabicVoices.find((voice) => voice.lang.toLowerCase() === "ar-sa") ||
    arabicVoices[0];
  utterance.voice = matchingVoice || (normalizedLanguage.startsWith("ar") ? arabicVoice : null);
  utterance.lang = utterance.voice?.lang || language;
  utterance.onend = onEnd;
  window.speechSynthesis.speak(utterance);
  return { ok: true };
}

/** Stop the active speech utterance. */
export function stopSpeaking() {
  window.speechSynthesis?.cancel();
}
