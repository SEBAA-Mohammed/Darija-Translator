(() => {
  /** Read the current text selection, including form-control ranges. */
  function getSelectedText() {
    const active = document.activeElement;
    if (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) {
      if (active.type === "password") return "";
      try {
        const start = active.selectionStart;
        const end = active.selectionEnd;
        if (start !== null && end !== null && end > start) return active.value.slice(start, end);
      } catch {
        // Some input types do not expose text-range selection offsets.
      }
    }
    return window.getSelection()?.toString() || "";
  }

  document.addEventListener(
    "copy",
    () => {
      try {
        const text = getSelectedText().trim();
        if (!text) return;
        void chrome.runtime
          .sendMessage({
            type: "TEXT_COPIED",
            text: text.slice(0, 5000),
            truncated: text.length > 5000,
            url: location.href,
          })
          .catch(() => {});
      } catch {
        // The context can be invalidated while an extension reload is in progress.
      }
    },
    true,
  );
})();
