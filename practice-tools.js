"use strict";

let precisionWindow = 2;

const drillLevels = {
  basic:["Em", "Am", "C", "D", "G", "E", "A", "Dm"],
  intermediate:["A7", "B7", "D7", "E7", "G7", "Am7", "Cmaj7", "Dsus4"],
  advanced:["F", "Bm", "F#m", "C#m", "G#m", "F#7", "G#m7", "C#m7"]
};
const drillSelections = {};
let drillMode = "random";
let drillName;
let drillShapeVisible = true;

function renderChordPractice() {
  const level = $("drill-level").querySelector("input:checked").value;
  const names = drillLevels[level].filter(name => Object.hasOwn(CHORD_INFO, name) && (guitar !== "bass" || bassShape(name)));
  const selected = drillSelections[level] ??= new Set(names.slice(0, 2));
  const pool = chordPreset?.chords ?? (drillMode === "selected" ? names.filter(name => selected.has(name)) : names);
  if (!pool.includes(drillName)) drillName = pool[0];
  $("drill-name").textContent = drillName.replace("#", "♯");
  $("drill-description").textContent = chordLongName(drillName);
  const shape = guitar === "bass" ? bassShape(drillName, easyOn.has(drillName))
    : withShape(drillName, () => CHORD_INFO[drillName]);
  chordPractice.render(drillName,shape,drillShapeVisible);
  $("drill-shape").dataset.translate = drillShapeVisible ? "Ẩn thế bấm" : "Hiện thế bấm";
  $("drill-shape").textContent = tr($("drill-shape").dataset.translate);
  $("drill-shape").removeAttribute("aria-expanded");
  $("drill-bass-tip").hidden = guitar !== "bass";
  for (const button of document.querySelectorAll("[data-drill-mode]")) {
    button.setAttribute("aria-pressed", String(drillMode === button.dataset.drillMode));
  }
  const choices = $("drill-pool");
  $("drill-level").hidden = $("drill-modes").hidden = Boolean(chordPreset);
  $("drill-preset").hidden = !chordPreset;
  if (chordPreset) $("drill-preset").replaceChildren(chordPresetHeading());
  choices.hidden = !chordPreset && drillMode !== "selected";
  const sheet = chordPreset?.sheet;
  const start = sheet ? Math.floor(chordPreset.index / SHEET_CHORD_PAGE) * SHEET_CHORD_PAGE : 0;
  const visible = sheet ? pool.slice(start, start + SHEET_CHORD_PAGE) : chordPreset ? pool : names;
  choices.replaceChildren(...visible.map((name, offset) => {
    const picked = sheet ? start + offset === chordPreset.index : chordPreset ? name === drillName : selected.has(name);
    const button = el("button", {
      type:"button", text:name.replace("#", "♯"), "aria-pressed":String(picked),
      "aria-label":sheet ? name + " · " + (start + offset + 1) + " / " + pool.length : null,
      "data-drill-chord":name,
      onclick:() => {
        if (sheet) setSheetChordIndex(start + offset);
        else if (chordPreset) drillName = name;
        else if (selected.has(name) && selected.size <= 1) return;
        else if (selected.has(name)) selected.delete(name);
        else { selected.add(name); drillName = name; }
        renderChordPractice();
        choices.children[offset]?.focus({preventScroll:true});
      }
    });
    return button;
  }));
  $("drill-next").disabled = pool.length <= 1;
  $("drill-next").onclick = () => {
    if (sheet) setSheetChordIndex((chordPreset.index + 1) % pool.length);
    else if (chordPreset || drillMode === "selected") drillName = pool[(pool.indexOf(drillName) + 1) % pool.length];
    else {
      const others = pool.filter(name => name !== drillName);
      if (others.length) drillName = others[Math.floor(Math.random() * others.length)];
    }
    renderChordPractice();
  };
}

function tuningWindow() {
  return $("precision-controls").hidden ? 5 : precisionWindow;
}

function showPrecisionTuner(visible) {
  const controls = $("precision-controls");
  if (controls.hidden === !visible) return;
  controls.hidden = !visible;
  const heading = $("tuner-title");
  heading.dataset.translate = visible ? "Lên dây chính xác" : "Lên dây";
  heading.textContent = tr(heading.dataset.translate);
  tuneHits = 0;
  tuneArmed = true;
  paintPegs();
  renderPrecision();
}

function renderPrecision(hz = 0, target = tunerNotes()[selectedString]) {
  if ($("precision-controls").hidden) return;
  const reference = hertz(target);
  const cents = hz ? Math.round(1200 * Math.log2(hz / reference)) : null;
  const formatter = new Intl.NumberFormat(language, {maximumFractionDigits:1, minimumFractionDigits:1});
  const hzText = value => formatter.format(value) + " Hz";
  const pitch = hz ? hzText(hz) + " · " + (cents > 0 ? "+" : "") + cents + " ¢" : "—";
  const message = tr("Nốt đích") + " " + hzText(reference) + " · " + tr("Đo được") + " " + pitch;
  if ($("precision-reading").textContent !== message) $("precision-reading").textContent = message;
}

function initPracticeTools() {
  Object.assign(translations, {
    "Luyện hợp âm":"Chord Practice",
    "Mức luyện":"Level",
    "Cơ bản":"Basic",
    "Trung cấp":"Intermediate",
    "Nâng cao":"Advanced",
    "Cách chọn hợp âm":"How to pick chords",
    "Tự chọn":"Select",
    "Hợp âm muốn tập":"Chords to practice",
    "Ở Bass, nghe và chơi từng nốt trong thế bấm.":"For bass, listen and play the notes in each shape one at a time.",
    "Hiện thế bấm":"Show shape",
    "Ẩn thế bấm":"Hide shape",
    "Lên dây chính xác":"Precision Tuner",
    "Dung sai":"Tolerance",
    "Đo được":"Detected"
  });

  precisionWindow = preferences.read("precision-window", 2) === 5 ? 5 : 2;
  $("precision-window").value = String(precisionWindow);
  $("precision-a4").value = String(opt.a4);
  $("precision-a4").onchange = event => {
    const value = event.target.valueAsNumber;
    const a4 = Number.isFinite(value) ? Math.max(430, Math.min(450, Math.round(value))) : opt.a4;
    tuneHits = 0; tuneArmed = true;
    saveOpt("a4", a4);
    renderPrecision();
  };
  $("precision-window").onchange = event => {
    precisionWindow = Number(event.target.value);
    preferences.save("precision-window", precisionWindow);
    tuneHits = 0; tuneArmed = true;
    paintPegs();
  };
  for (const button of document.querySelectorAll("[data-drill-mode]")) button.onclick = () => {
    drillMode = button.dataset.drillMode;
    renderChordPractice();
  };
  for (const names of Object.values(drillLevels)) {
    for (const name of names) if (!CHORD_INFO[name]) sbLibraryName(name);
  }
  $("drill-level").onchange = renderChordPractice;
  $("drill-shape").onclick = () => { drillShapeVisible = !drillShapeVisible; renderChordPractice(); };
  $("drill-listen").onclick = () => {
    if (!drillName) return;
    if (guitar === "bass") bassPlay(drillName, true);
    else withShape(drillName, () => playItem(drillName));
  };

}
