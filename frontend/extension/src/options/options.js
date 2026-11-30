/** Options page controller for locally stored backend and workflow preferences. */
import { normalizeBackendUrl, requestBackendPermission, testConnection } from "../lib/api.js";
import { DEFAULT_SETTINGS, getSettings, saveSettings } from "../lib/storage.js";

const form = document.querySelector("#settings-form");
const status = document.querySelector("#connection-status");
const testButton = document.querySelector("#test-connection");
const saveButton = document.querySelector("#save-settings");
const fields = Object.fromEntries(
  [...form.querySelectorAll("[name]")].map((field) => [field.name, field]),
);

function valuesFromForm() {
  return Object.fromEntries(
    Object.entries(fields).map(([name, field]) => [
      name,
      field.type === "checkbox" ? field.checked : field.value,
    ]),
  );
}

function showStatus(message, isError = false) {
  status.textContent = message;
  status.dataset.error = String(isError);
}

async function requestHostAccess(url) {
  try {
    return await requestBackendPermission(url);
  } catch (error) {
    showStatus(error.message || "Could not request access to this backend.", true);
    return false;
  }
}

async function loadSettings() {
  const settings = { ...DEFAULT_SETTINGS, ...(await getSettings()) };
  for (const [name, field] of Object.entries(fields)) {
    if (field.type === "checkbox") field.checked = Boolean(settings[name]);
    else field.value = settings[name] ?? "";
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  saveButton.disabled = true;
  showStatus("Saving settings…");
  try {
    const values = valuesFromForm();
    values.backendUrl = normalizeBackendUrl(values.backendUrl);
    const permitted = await requestHostAccess(values.backendUrl);
    await saveSettings(values);
    showStatus(
      permitted
        ? "Settings saved on this device."
        : "Settings saved. Allow backend access before testing or translating.",
      !permitted,
    );
  } catch (error) {
    showStatus(error.message || "Could not save settings.", true);
  } finally {
    saveButton.disabled = false;
  }
});

testButton.addEventListener("click", async () => {
  testButton.disabled = true;
  showStatus("Checking backend connection…");
  try {
    const settings = { ...(await getSettings()), ...valuesFromForm() };
    settings.backendUrl = normalizeBackendUrl(settings.backendUrl);
    if (!(await requestHostAccess(settings.backendUrl)))
      throw new Error("Backend host access was not granted.");
    const user = await testConnection(settings, { timeoutMs: 12000 });
    showStatus(`Connected as ${user.username || settings.username}.`);
  } catch (error) {
    showStatus(error.message || "Could not connect to the backend.", true);
  } finally {
    testButton.disabled = false;
  }
});

void loadSettings().catch((error) => showStatus(error.message || "Could not load settings.", true));
