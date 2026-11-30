const status = document.querySelector("#permission-status");
document.querySelector("#request-mic").addEventListener("click", async (event) => {
  const button = event.currentTarget;
  button.disabled = true;
  status.textContent = "Waiting for microphone permission…";
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop());
    status.textContent = "Microphone access granted. Return to the Darija Translator panel.";
  } catch (error) {
    status.textContent =
      error.name === "NotAllowedError"
        ? "Microphone access was denied. Review this site’s microphone permission in Chrome settings."
        : "The microphone is unavailable. Check that a device is connected.";
  } finally {
    button.disabled = false;
  }
});
