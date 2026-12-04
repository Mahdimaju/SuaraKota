import test from "node:test";
import assert from "node:assert/strict";

// Import pure TypeScript logic directly via Node's native TS stripping (Node 24!)
import {
  buildShareQuery,
  clampVolume,
  parseMixFromSearchParams,
  resolveThemeFromTime,
  sanitizeAudioMix,
} from "../lib/types.ts";

test("resolveThemeFromTime follows PRD 5.3 schedule accurately", () => {
  assert.equal(resolveThemeFromTime("auto", 5, 0), "day");
  assert.equal(resolveThemeFromTime("auto", 12, 30), "day");
  assert.equal(resolveThemeFromTime("auto", 15, 59), "day");

  assert.equal(resolveThemeFromTime("auto", 16, 0), "sunset");
  assert.equal(resolveThemeFromTime("auto", 17, 45), "sunset");
  assert.equal(resolveThemeFromTime("auto", 18, 29), "sunset");

  assert.equal(resolveThemeFromTime("auto", 18, 30), "night");
  assert.equal(resolveThemeFromTime("auto", 23, 15), "night");
  assert.equal(resolveThemeFromTime("auto", 4, 59), "night");

  // Manual overrides ignore clock hour
  assert.equal(resolveThemeFromTime("night", 10, 0), "night");
  assert.equal(resolveThemeFromTime("day", 22, 0), "day");
  assert.equal(resolveThemeFromTime("sunset", 3, 0), "sunset");
});

test("clampVolume and sanitizeAudioMix handle edge and invalid inputs", () => {
  assert.equal(clampVolume(-0.4), 0);
  assert.equal(clampVolume(1.8), 1);
  assert.equal(clampVolume("0.654"), 0.65);
  assert.equal(clampVolume("not-a-number", 0.2), 0.2);

  const sanitized = sanitizeAudioMix({
    rain: 1.5,
    river: -2,
    lofi: 0.42,
    unknown: 0.9,
  });
  assert.equal(sanitized.rain, 1);
  assert.equal(sanitized.river, 0);
  assert.equal(sanitized.lofi, 0.42);
  assert.equal("unknown" in sanitized, false);
});

test("URL share query round-trips audio mix and time mode cleanly", () => {
  const mix = { rain: 0.8, river: 0, wind: 0.25, cafe: 0, lofi: 0.4 };
  const qs = buildShareQuery(mix, "night");
  assert.equal(qs, "?rain=0.8&wind=0.25&lofi=0.4&time=night");

  const parsed = parseMixFromSearchParams(new URLSearchParams(qs));
  assert.equal(parsed.hasMixParams, true);
  assert.equal(parsed.timeMode, "night");
  assert.deepEqual(parsed.mix, mix);
});

test("URL preset code parses alongside invalid time fallback", () => {
  const parsed = parseMixFromSearchParams(
    new URLSearchParams("?preset=kafe-senja&time=invalid")
  );
  assert.equal(parsed.presetCode, "kafe-senja");
  assert.equal(parsed.timeMode, undefined);
  assert.equal(parsed.hasMixParams, false);
});
