const status = document.querySelector("#status");
const textarea = document.querySelector("#source-text");
document.querySelector("#translate-button").addEventListener("click", () => {
  status.textContent = textarea.value.trim() ? "Configure your backend in Settings to translate." : "Enter or select some text first.";
});
