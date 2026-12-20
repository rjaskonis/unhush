import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { buildStartupSettingsScript } from "./startupSettings.cjs";

function createProfile() {
  const values = new Map<string, string>();
  const localStorage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  };
  return {
    values,
    start: (settings: unknown) =>
      runInNewContext(buildStartupSettingsScript(settings), { localStorage }),
  };
}

describe("settings.json startup import", () => {
  it("seeds missing preferences and preserves UI changes across restarts", () => {
    const { values, start } = createProfile();
    const config = { provider: "custom", output_method: "paste", custom_key: "seed-key", custom_warmup: true };
    start(config);
    expect(values.get("unhush_provider")).toBe("custom");
    expect(values.get("unhush_custom_warmup")).toBe("true");
    values.set("unhush_provider", "groq");
    values.set("unhush_output_method", "clipboard");
    values.set("unhush_custom_key", "");
    values.set("unhush_custom_warmup", "false");

    start(config);
    expect(values.get("unhush_provider")).toBe("groq");
    expect(values.get("unhush_output_method")).toBe("clipboard");
    expect(values.get("unhush_custom_key")).toBe("");
    expect(values.get("unhush_custom_warmup")).toBe("false");
  });

  it("still applies advanced file options on each launch and imports new defaults", () => {
    const { values, start } = createProfile();
    start({ debug_audio: true, language: "pt" });
    start({ debug_audio: false, language: "en", warmup_interval_sec: 600, shortcut: "Ctrl+F8" });
    expect(values.get("unhush_debug_audio")).toBe("false");
    expect(values.get("unhush_language")).toBe("en");
    expect(values.get("unhush_warmup_interval_sec")).toBe("600");
    expect(values.get("unhush_shortcut")).toBe("Ctrl+F8");
  });

  it("ignores legacy playback attenuation settings", () => {
    const { values, start } = createProfile();
    start({ ducking_amount: 100, chimes_enabled: false });
    expect(values.has("unhush_ducking_amount")).toBe(false);
    expect(values.get("unhush_chimes_enabled")).toBe("false");
  });

  it("treats configuration text as data and rejects malformed top-level values", () => {
    const { values, start } = createProfile();
    const text = 'Example "); throw new Error("not code"); //\n';
    start({ llm_system_prompt: text });
    expect(values.get("unhush_llm_system_prompt")).toBe(text);
    for (const value of [null, [], "invalid"]) {
      expect(() => start(value)).toThrow("Expected a JSON object");
    }
  });
});
