"use strict";

function sheetMeterOptions() {
  const field = $(activePage === "speed" ? "speed-meter" : "meter");
  return Array.from(field.options, option => tempoAccents.signature(option.value));
}

function sheetSettingsLocked() {
  return Boolean(speedRun);
}

function applySheetSettings({bpm, meter} = {}) {
  if (sheetSettingsLocked() || (bpm == null && meter == null)) return false;

  // Validate both fields before changing either player. A missing field stays as is.
  const start = typeof bpm === "string" ? Number(bpm) : bpm;
  if (start != null && (!Number.isInteger(start) || clampBpm(start) !== start)) return false;
  if (meter != null && !sheetMeterOptions().includes(meter)) return false;
  const key = meter?.endsWith("/4") ? parseInt(meter, 10) : meter;

  if (activePage === "speed") {
    const patch = {};
    if (start != null) {
      patch.start = start;
      // Even when the planned start matches, don't resume at the last run's peak.
      speedResult = null;
    }
    if (key != null) patch.meter = key;
    updateSpeedPlan(patch);
  } else {
    if (start != null) setBpm(start);
    if (key != null && key !== tempoAccents.key()) {
      $("meter").value = String(key);
      $("meter").dispatchEvent(new Event("change", {bubbles:true}));
    }
  }
  return true;
}
