"use strict";

// Open-string MIDI notes, ordered from the bass side of the neck to the treble side.
const sixString = [
  ["standard", "Chuẩn", [40,45,50,55,59,64]],
  ["dropd", "Drop D", [38,45,50,55,59,64]],
  ["half", "Hạ nửa cung", [39,44,49,54,58,63]],
  ["whole", "Hạ một cung", [38,43,48,53,57,62]],
  ["openg", "Open G", [38,43,50,55,59,62]],
  ["opend", "Open D", [38,45,50,54,57,62]],
  ["dadgad", "DADGAD", [38,45,50,55,57,62]],
  ["doubled", "Double Drop D", [38,45,50,55,59,62]],
  ["dropc", "Drop C", [36,43,48,53,57,62]],
  ["dropcs", "Drop C♯", [37,44,49,54,58,63]]
];
// Four octave pairs followed by two unison pairs. Each peg is independently tunable.
const twelveString = sixString.map(([id, name, notes]) =>
  [id, name, notes.flatMap((midi, i) => [i < 4 ? midi + 12 : midi, midi])]);
const TUNINGS = {
  guitar:{
    6:sixString,
    7:[
      ["standard","Chuẩn",[35,40,45,50,55,59,64]],
      ["dropa","Drop A",[33,40,45,50,55,59,64]],
      ["half","Hạ nửa cung",[34,39,44,49,54,58,63]],
      ["whole","Hạ một cung",[33,38,43,48,53,57,62]],
      ["dropgs","Drop G♯",[32,39,44,49,54,58,63]],
      ["dropg","Drop G",[31,38,43,48,53,57,62]]
    ],
    12:twelveString
  },
  bass:{
    4:[
      ["standard","Chuẩn",[28,33,38,43]], ["dropd","Drop D",[26,33,38,43]],
      ["half","Hạ nửa cung",[27,32,37,42]], ["whole","Hạ một cung",[26,31,36,41]],
      ["dropcs","Drop C♯",[25,32,37,42]], ["dropc","Drop C",[24,31,36,41]]
    ],
    5:[
      ["standard","Chuẩn",[23,28,33,38,43]], ["dropa","Drop A",[21,28,33,38,43]],
      ["half","Hạ nửa cung",[22,27,32,37,42]], ["whole","Hạ một cung",[21,26,31,36,41]],
      ["dropgs","Drop G♯",[20,27,32,37,42]], ["dropg","Drop G",[19,26,31,36,41]]
    ],
    6:[
      ["standard","Chuẩn",[23,28,33,38,43,48]], ["dropa","Drop A",[21,28,33,38,43,48]],
      ["half","Hạ nửa cung",[22,27,32,37,42,47]], ["whole","Hạ một cung",[21,26,31,36,41,46]],
      ["dropgs","Drop G♯",[20,27,32,37,42,47]], ["dropg","Drop G",[19,26,31,36,41,46]]
    ]
  }
};

const tuningFamily = type => TUNINGS[type === "bass" ? "bass" : "guitar"];
const countsFor = type => Object.keys(tuningFamily(type)).map(Number);
const stringCountKey = type => "tuner:strings:" + type;
function stringCount(type = guitar) {
  const count = preferences.read(stringCountKey(type), null);
  return countsFor(type).includes(count) ? count : type === "bass" ? 4 : 6;
}
const tuningSet = (type = guitar) => tuningFamily(type)[stringCount(type)];
function tuningKey(type = guitar) {
  const count = stringCount(type);
  // Keep the original keys for existing 6-string guitar and 4-string bass users.
  return "tuning:" + type + (count === (type === "bass" ? 4 : 6) ? "" : ":" + count);
}
function tuningNow(type = guitar) {
  const set = tuningSet(type), id = preferences.read(tuningKey(type), "standard");
  return set.find(t => t[0] === id) || set[0];
}
const tunerNotes = (type = guitar) => tuningNow(type)[2];
const stringLabel = n => n + (language === "en" ? " strings" : " dây");

function refreshTuning() {
  stopTunerNote();
  selectedString = 0;
  tuneHits = autoVotes = 0;
  autoPick = -1;
  tuneArmed = true;
  renderInstrument();
  tunerMeter(0, tunerNotes()[0]);
  if (activePage === "ear-training") earTrainer.render();
}

function selectTuning(id) {
  if (id === tuningNow()[0] || !tuningSet().some(t => t[0] === id)) return;
  preferences.save(tuningKey(), id);
  refreshTuning();
}

function selectStringCount(n) {
  if (!countsFor(guitar).includes(n) || n === stringCount()) return;
  preferences.save(stringCountKey(guitar), n);
  refreshTuning();
}

function syncStringSelectors() {
  const counts = countsFor(guitar), current = stringCount();
  const buttons = $("tuner-string-options"), select = $("ear-strings");
  if (buttons.dataset.counts !== counts.join()) {
    buttons.dataset.counts = counts.join();
    buttons.replaceChildren(...counts.map(n => el("button", {
      type:"button", text:String(n), onclick:() => selectStringCount(n)
    })));
    select.replaceChildren(...counts.map(n => el("option", {value:n, text:String(n)})));
  }
  [...buttons.children].forEach((button,i) => {
    button.setAttribute("aria-pressed", String(counts[i] === current));
    button.setAttribute("aria-label", stringLabel(counts[i]));
  });
  select.value = String(current);
}

function initTuningLibrary() {
  Object.assign(translations, {
    "Hạ một cung":"Whole step down",
    "Số dây":"Number of strings",
    "Thư viện lên dây":"Tuning library",
    "Kiểu lên dây của từng đàn được lưu riêng.":"Each instrument remembers its tuning.",
    "Đổi đàn, số dây hoặc kiểu lên dây sẽ bắt đầu lượt mới.":"Changing the instrument, string count or tuning starts a new round.",
    "Hai bên đầu đàn có thể vặn cùng chiều hoặc ngược chiều.":"The two sides of the headstock can turn in the same or opposite directions.",
    "Ngược chiều":"Opposite",
    "Cùng chiều":"Same way"
  });
  $("ear-strings").onchange = event => selectStringCount(Number(event.target.value));
  syncStringSelectors();
}

function tuningSummary() {
  const [,name,notes] = tuningNow();
  const mainNotes = notes.length === 12 ? notes.filter((_,i) => i % 2) : notes;
  const open = el("button", {id:"current-tuning", type:"button",
    "aria-controls":"preset-panel", "aria-haspopup":"dialog", title:tr("Thư viện lên dây"),
    onclick:() => $("preset-toggle").click()},
    el("b", {text:tr(name)}), el("span", {text:stringLabel(notes.length)}),
    el("small", {text:mainNotes.map(n => noteNames[n % 12]).join(" ")}),
    el("i", {"aria-hidden":"true"}));
  return el("div", {class:"tune-list"}, open);
}

function renderTuningLibrary() {
  const [active] = tuningNow(), count = stringCount();
  $("tuning-instrument").textContent = HS_NAMES[guitar] + " · " + stringLabel(count);
  $("tuning-order").textContent = count === 12
    ? (language === "en" ? "6 pairs · 12 → 1" : "6 cặp · 12 → 1")
    : (language === "en" ? "Strings " : "Dây ") + count + " → 1";
  const note = n => el("span", {}, noteNames[n % 12], el("sub", {text:Math.floor(n / 12) - 1}));
  $("tuning-presets").replaceChildren(...tuningSet().map(([id,name,notes]) => {
    const pitches = el("small", {class:count === 12 ? "paired" : "", "aria-hidden":"true"});
    if (count === 12) {
      for (let i = 0; i < count; i += 2) pitches.append(el("span", {}, note(notes[i]), "·", note(notes[i+1])));
    } else pitches.append(...notes.map(note));
    return el("button", {type:"button", "data-tuning":id, "aria-pressed":String(id === active),
      "aria-label":tr(name) + " · " + notes.map(enPitch).join(", "),
      onclick:() => { selectTuning(id); closePresetPanel(); }
    }, el("strong", {text:tr(name)}), pitches);
  }));
}
