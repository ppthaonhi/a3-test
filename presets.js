"use strict";

// One selection follows the player between chord lookup and chord practice.
let chordPreset = null;

function closePresetPanel() {
  $("preset-panel").close();
  $("preset-toggle").focus({preventScroll:true});
}

function selectChordPreset(preset) {
  // Selecting a progression from Songs or Camera should open its diagrams.
  chordTab = "chords";
  chordPreset = preset;
  if (preset) drillName = preset.chords[0];
  if (activePage === "chord-practice") renderChordPractice();
  else {
    renderChords();
    $("chords").scrollTop = 0;
  }
  syncPresetButton();
  if (!preset?.sheet) closePresetPanel();
}

function chordPresetHeading() {
  const reset = language === "vi" ? "Bỏ chọn" : "Clear";
  return el("div", {class:"chord-preset-heading"},
    el("b", {text:tr(chordPreset.title)}),
    chordPreset.sheet ? sheetChordPages() : null,
    el("button", {type:"button", text:reset + " ×", onclick:() => selectChordPreset(null)}));
}

function syncPresetButton() {
  const button = $("preset-toggle");
  const tool = toolForRoute(activePage);
  button.hidden = !Object.hasOwn(practiceRoutes, tool);
  // Keep the score available for rhythm and chords, except while editing a song.
  const editingSong = activePage === "chords" && chordTab === "songs" && !!sbState.editing;
  $("sheet-toggle").hidden = editingSong || !["tempo","chords"].includes(tool);
  if ($("sheet-toggle").hidden) $("sheet-panel").close();
  button.classList.toggle("has-selection", Boolean(chordPreset) && tool === "chords");
}

function updatePresetTitle() {
  const en = language === "en";
  if (toolForRoute(activePage) === "tuner") {
    $("preset-title").textContent = tr("Thư viện lên dây");
  } else if (activePage === "speed" && speedRun) {
    $("preset-title").textContent = en ? "Stop to change presets" : "Dừng tập để đổi bài";
  } else if (activePage === "speed") {
    $("preset-title").textContent = en ? "Speed Trainer presets" : "Bài luyện tốc độ";
  } else if (activePage === "tempo") {
    $("preset-title").textContent = en ? "Tempo presets" : "Chọn nhanh tốc độ";
  } else {
    $("preset-title").textContent = en ? "Chord presets" : "Vòng hợp âm";
  }
}

function initPresets() {
  const panel = $("preset-panel");
  const button = $("preset-toggle");
  const list = $("chord-presets");
  const sequences = [
    ["Đổi hai hợp âm", ["Em", "Am"]],
    ...Object.entries(PROGRESSIONS)
  ].map(([title, chords]) => ({title, chords}));
  translations["Đổi hai hợp âm"] = "First changes";
  for (const preset of sequences) {
    list.append(el("button", {
      type:"button", onclick:() => selectChordPreset(preset)
    }, el("strong", {"data-translate":preset.title}), el("small", {text:preset.chords.join(" · ")})));
  }

  button.onclick = () => {
    if (panel.open) return panel.close();
    const tempo = activePage === "tempo", speed = activePage === "speed";
    updatePresetTitle();
    $("tempo-preset-list").hidden = !tempo;
    $("speed-presets").hidden = !speed;
    const tuner = toolForRoute(activePage) === "tuner";
    list.hidden = tempo || speed || tuner;
    $("tuning-info").hidden = $("tuning-presets").hidden = !tuner;
    if (tuner) renderTuningLibrary();
    sequences.forEach((preset, i) => list.children[i].setAttribute("aria-pressed", String(preset === chordPreset)));
    button.setAttribute("aria-expanded","true");
    panel.show();
    panel.scrollTop = 0;
    const visibleList = panel.querySelector(".preset-list:not([hidden])");
    const focus = visibleList.querySelector('button[aria-pressed=true]:enabled') ||
      visibleList.querySelector("button:enabled") || panel.querySelector(".studio-close");
    focus.focus({preventScroll:true});
    if (tuner && focus.offsetTop + focus.offsetHeight > panel.clientHeight) {
      panel.scrollTop = focus.offsetTop + focus.offsetHeight - panel.clientHeight + 8;
    }
  };
  panel.addEventListener("close", () => button.setAttribute("aria-expanded", String(panel.open)));
  document.addEventListener("keydown", event => {
    if (panel.open && event.key === "Escape") {
      event.preventDefault();
      closePresetPanel();
    }
  });
  panel.addEventListener("keydown", event => {
    const offset = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-2, ArrowDown:2}[event.key];
    if (!offset || !event.target.closest(".preset-list")) return;
    event.preventDefault();
    event.stopPropagation();
    const choices = [...event.target.parentNode.children];
    choices[choices.indexOf(event.target) + offset]?.focus();
  });
  function dismiss(event) {
    if (panel.open && !panel.contains(event.target) && !button.contains(event.target)) panel.close();
  }
  document.addEventListener("pointerdown", dismiss);
  document.addEventListener("focusin", dismiss);
}
