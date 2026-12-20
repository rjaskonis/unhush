// Keep in sync with the localStorage settings written by src/components/Settings.tsx.
const uiSettingKeys = new Set([
  "provider", "groq_key", "openai_key", "custom_key", "custom_url",
  "custom_model", "custom_start_cmd", "custom_warmup", "shortcut",
  "output_method", "chimes_enabled", "keep_mic_warm",
  "llm_provider", "llm_model_groq", "llm_model_openai", "llm_model_custom",
  "llm_custom_url", "llm_custom_key", "llm_custom_start_cmd",
  "llm_custom_warmup", "llm_system_prompt",
]);

// This function runs in the renderer; it must not depend on main-process state.
function applyStartupSettings(entries, storage) {
  for (const [key, value, seedOnly] of entries) {
    if (!seedOnly || storage.getItem(key) === null) {
      storage.setItem(key, value);
    }
  }
}

function buildStartupSettingsScript(settings) {
  if (!settings || typeof settings !== "object" || Array.isArray(settings)) {
    throw new TypeError("Expected a JSON object");
  }
  const entries = Object.entries(settings)
    .filter(([key]) => key !== "ducking_amount")
    .map(([key, value]) => [
      `unhush_${key}`,
      typeof value === "string" ? value : JSON.stringify(value),
      uiSettingKeys.has(key),
    ]);
  return `(${applyStartupSettings.toString()})(${JSON.stringify(entries)}, localStorage)`;
}

module.exports = { buildStartupSettingsScript };
