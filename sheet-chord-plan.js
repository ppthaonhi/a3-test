"use strict";

const SHEET_CHORD_PAGE = 4;

// Look up the exact chord quality. The Songbook's beginner fallback would
// reduce an unsupported extension or an inversion to a different chord.
function matchSheetChord(name, instrument = guitar) {
  if (typeof name !== "string" || !Object.hasOwn(guitars, instrument)) return null;
  const token = name.trim().normalize("NFKC").replace(/^([A-G][#b♯♭]?)Maj/, "$1maj");
  const parsed = sbParseChord(token);
  if (!parsed || (parsed.bass !== null && parsed.bass !== parsed.root)) return null;
  const quality = ({maj:"", M7:"maj7", sus:"sus4", "°":"dim"})[parsed.suffix] ?? parsed.suffix;
  // Diagrams and solfège labels in the Chords view use sharp spellings.
  const root = ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"][parsed.root];
  const key = root + quality;
  if (!CHORD_INFO[key] && !sbShapeFor(key)) return null;
  return key;
}

function prepareSheetShapes(chords,instrument) {
  for (const name of new Set(chords)) {
    if (!CHORD_INFO[name]) {
      const {frets, fingers} = sbShapeFor(name);
      CHORD_INFO[name] = {frets, fingers, color:ROOT_COLORS[name[0]], gen:true};
    }
    if (instrument === "bass" && !bassShape(name)) return false;
  }
  return true;
}

function applySheetChords(names, instrument = guitar) {
  if (!Array.isArray(names) || !names.length || (activePage !== "chords" && activePage !== "chord-practice")) return false;
  const chords = names.map(name => matchSheetChord(name, instrument));
  if (chords.includes(null)) return false;
  if (!prepareSheetShapes(chords,instrument)) return false;
  if (instrument !== guitar) {
    guitar = instrument;
    selectedString = 0;
    preferences.save("guitar", guitar);
    refreshTuning();
    sbStopTune();
  }
  selectChordPreset({title:"Bản nhạc", chords, sheet:true, index:0});
  return true;
}

// A position, not a name, identifies one occurrence in a printed progression.
function setSheetChordIndex(index) {
  if (!chordPreset?.sheet || !Number.isInteger(index) || !chordPreset.chords[index]) return;
  chordPreset.index = index;
  drillName = chordPreset.chords[index];
}

function stepSheetChordPage(direction) {
  if (!chordPreset?.sheet) return;
  const count = Math.ceil(chordPreset.chords.length / SHEET_CHORD_PAGE);
  if (count < 2) return;
  const page = Math.floor(chordPreset.index / SHEET_CHORD_PAGE);
  setSheetChordIndex(((page + direction + count) % count) * SHEET_CHORD_PAGE);
  if (activePage === "chord-practice") renderChordPractice();
  else renderChords(direction);
}

function sheetChordPages() {
  const count = Math.ceil(chordPreset.chords.length / SHEET_CHORD_PAGE);
  if (count < 2) return null;
  const page = Math.floor(chordPreset.index / SHEET_CHORD_PAGE);
  const turn = (dir, en, vi) => {
    const label = language === "vi" ? vi : en;
    return el("button", {
      type:"button", "data-chord-page":dir, title:label, "aria-label":label, text:dir < 0 ? "‹" : "›",
      onclick:() => {
        stepSheetChordPage(dir);
        $(activePage).querySelector('[data-chord-page="' + dir + '"]')?.focus({preventScroll:true});
      }
    });
  };
  return el("div", {class:"sheet-chord-pages"},
    turn(-1, "Previous chords", "Nhóm hợp âm trước"),
    el("span", {"aria-live":"polite", text:(page + 1) + " / " + count}),
    turn(1, "Next chords", "Nhóm hợp âm sau"));
}
