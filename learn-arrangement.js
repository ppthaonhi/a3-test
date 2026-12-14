"use strict";

// Transpose pitch classes only. C#m7, for instance, always remains a minor
// seventh chord. The scanner has normalized all accepted notes to sharps.
function learnShift(name, steps) {
  if (!steps) return name;
  const notes = ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];
  const {root,suffix} = sbParseChord(name);
  return notes[((root+steps)%12+12)%12]+suffix;
}

// The input is always the original chart, including when navigating back,
// re-opening a saved path or trying a different capo in the survey.
function learnArrangement(song) {
  const sourceChords = song.sourceChords || song.chords;
  const sourceCapo = song.sourceCapo || 0;
  const semitones = song.semitones || 0;
  const shift = sourceCapo+semitones;
  const choice = song.capoChoice || "none";
  let capo = 0;
  if (choice==="auto") {
    // Prefer the written part if it already works on a low fret. On guitar
    // compare alternate voicings with the familiar shapes from Songbook.
    const recommended = song.instrument==="bass" ? 0 : sbCapoAdvice(sourceChords,shift).capo;
    capo = !semitones && sourceCapo ? sourceCapo : recommended;
  } else if (choice!=="none") {
    capo = Number(choice);
  }
  const chords = sourceChords.map(name=>learnShift(name,shift-capo));
  return {...song,sourceChords,sourceCapo,semitones,capoChoice:choice,capo,chords};
}

// Use standard tuning, even if the tuner is set to an alternate tuning.
// Each 12-string course shares one fret, numbered 1–6 by its primary string.
function learnNotePosition(name,song) {
  const bass = song.instrument==="bass";
  const capo = song.capo || 0;
  const family = tuningFamily(song.instrument);
  const count = countsFor(song.instrument).includes(song.strings) ? song.strings : bass ? 4 : 6;
  const open = family[count===12 ? 6 : count][0][2];
  // Rhythm starts on the lowest string. For lead, step down one string
  // with a high capo so the highest note stays below the mic's 800 Hz limit.
  const lead = open.length - (!bass && capo>=9 ? 3 : 2);
  const first = open[song.role==="lead" ? lead : 0];
  const midi = first+(sbParseChord(name).root-first%12+12)%12;
  const index = open.findLastIndex(note=>note<=midi);
  return {string:open.length-index,fret:midi-open[index],midi:midi+capo};
}

function learnChordPreview(name,song,lefty) {
  // Six-string shapes also fit the top six strings of a seven-string guitar.
  return chordDiagram(name,true,lefty,song.strings===7);
}

function playLearnShape(name,capo=0,instrument,strings,stroke) {
  const paired = strings===12;
  const up = stroke==="up";
  if (!capo && !instrument && !paired && !up) return playItem(name);
  const audio = soundContext();
  hushAll();
  const volume = (paired ? .12 : .22)*volumeLevel();
  if (!volume) return;
  const {frets} = CHORD_INFO[name];
  const open = paired ? twelveString[0][2] : OPEN_STRINGS;
  let at = audio.currentTime+.03;
  for (let n=0;n<open.length;n++) {
    const i = up ? open.length-1-n : n;
    const fret = frets[paired ? Math.floor(i/2) : i];
    if (fret===null) continue;
    playPluck(open[i]+fret+capo,at,volume,1.4,instrument);
    // The two strings within each course sound almost together.
    at += !paired ? .018 : n%2===0 ? .004 : .014;
  }
}
