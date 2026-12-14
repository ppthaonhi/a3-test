"use strict";

// Local recognition. No recordings, remote calls or model downloads.
// The weighted k-NN model uses 12-bin pitch-class spectra, plus the
// lowest prominent pitch. Relative templates are shared across all keys.
const learnSound = (() => {
  const pitches = "C C# D D# E F F# G G# A A# B".split(" ");
  const intervals = {
    "":[0,4,7], m:[0,3,7], "5":[0,7], "7":[0,4,7,10], m7:[0,3,7,10],
    maj7:[0,4,7,11], sus2:[0,2,7], sus4:[0,5,7], dim:[0,3,6]
  };
  const bins = () => new Float32Array(12);
  function normalize(values) {
    const norm = Math.hypot(...values) || 1;
    return Array.from(values,v=>v/norm);
  }

  // Fit reproducibly on simulated strums. Vary relative string strength,
  // duplicated notes, harmonics, and low-level energy in neighboring bins.
  function train() {
    const records = [];
    let seed = 743;
    const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (const [suffix,notes] of Object.entries(intervals)) {
      for (let sample=0;sample<96;sample++) {
        const energy = bins();
        const overtone = rand()*.32;
        for (const n of notes) {
          const a = (.5 + rand()*.7) * (rand() < (n === 0 ? .7 : .25) ? 1.75 : 1);
          energy[n] += a;
          energy[(n+7)%12] += a*overtone;
          energy[(n+4)%12] += a*overtone*.4;
        }
        for (let i=0;i<12;i++) energy[i] += .06*rand();
        records.push({suffix,vector:normalize(energy)});
      }
    }
    return records;
  }

  const examples = train();
  function predict(chroma,lowest) {
    // Consider every possible root: the bass is a clue, not always the root.
    const neighbors = [];
    for (let root=0;root<12;root++) {
      if (chroma[root]<.12) continue;
      const rotated = chroma.slice(root).concat(chroma.slice(0,root));
      for (const {suffix,vector} of examples) {
        let score = root === lowest ? .095 : 0;
        for (let i=0;i<12;i++) score += rotated[i]*vector[i];
        if (neighbors.length === 9 && score <= neighbors[8].score) continue;
        const i = neighbors.findIndex(n=>n.score<score);
        neighbors.splice(i<0 ? neighbors.length : i,0,{name:pitches[root]+suffix,score});
        if (neighbors.length>9) neighbors.pop();
      }
    }
    const votes = new Map();
    for (const {name,score} of neighbors) {
      const weight = 1 / Math.max(.005,1.10-score);
      votes.set(name,(votes.get(name)||0)+weight);
    }
    const [name,weight] = [...votes].sort((a,b)=>b[1]-a[1])[0] || [];
    if (!name) return null;
    const share = weight / [...votes.values()].reduce((a,b)=>a+b,0);
    const best = neighbors.find(n=>n.name===name).score;
    return best >= 1.01 && share >= .6 ? name : null;
  }

  // Web Audio returns Blackman-windowed FFT levels in dB. Quadratic
  // interpolation of local maxima matters at the low end of a bass guitar.
  function describe(spectrum, binHz, a4) {
    const peaks = [], energy=bins();
    const top = Math.min(spectrum.length-2,Math.floor(1600/binHz));
    const quiet = {chroma:normalize(energy),root:null,confidence:0};
    let max=-Infinity;
    for (let i=1;i<=top;i++) max=Math.max(max,spectrum[i]);
    if (!Number.isFinite(max) || max < -80) return quiet;
    // Reject broadband noise before attempting to assign any pitch.
    let spread=0;
    for (let i=1;i<=top;i++) spread+=10**((spectrum[i]-max)/10);
    if (spread > 22) return quiet;
    for (let i=2;i<=top;i++) {
      const [l,c,r] = [spectrum[i-1],spectrum[i],spectrum[i+1]];
      if (!Number.isFinite(c) || c < max-26 || c<=l || c<r) continue;
      const offset = .5*(l-r)/(l-2*c+r) || 0;
      const hz = (i+offset)*binHz;
      if (hz<28) continue;
      const midi = 69+12*Math.log2(hz/a4);
      const pc = Math.round(midi)%12;
      const loudness = 10**((c-max)/20);
      const strength = loudness * (1-.7*Math.abs(midi-Math.round(midi)));
      peaks.push({hz,pc,loudness,strength});
      energy[pc] += strength;
    }
    const bass = peaks.find(p=>p.loudness>=.23);
    // The training exercises all have bass notes below 800 Hz. A leaked
    // metronome click on its own sits above this range (900 Hz or higher).
    if (!bass || bass.hz>800 || peaks.length>45) return quiet;
    const chroma = normalize(energy);
    // A single pluck contains several harmonics, which should not be
    // mistaken for simultaneous notes of a chord.
    const harmonic = peaks.reduce((sum,p)=>{
      const n = Math.round(p.hz / bass.hz);
      return sum + (n>=1 && Math.abs(p.hz-n*bass.hz)<Math.max(3,p.hz*.016) ? p.strength : 0);
    },0);
    const confidence = Math.min(1,harmonic/energy.reduce((a,b)=>a+b,0));
    const chord = confidence < .84 ? predict(chroma,bass.pc) : null;
    return {chroma,root:confidence>=.72 ? bass.pc : null,confidence,chord};
  }

  function score(attack,name,mode) {
    const token = /^([A-G])([#b♯♭]?)(.*)$/.exec(name);
    const unsure = {correct:null,heard:""};
    if (!token || !attack) return unsure;
    const [,letter,sign,suffix]=token;
    const root = (pitches.indexOf(letter) + (/[#♯]/.test(sign)?1:sign?-1:0) + 12)%12;
    if (mode==="root" && attack.root != null) {
      return {correct:root===attack.root,heard:pitches[attack.root]};
    }
    if (mode==="chord" && attack.chord && Object.hasOwn(intervals,suffix)) {
      return {correct:pitches[root]+suffix===attack.chord,heard:attack.chord};
    }
    return unsure;
  }

  // Evaluate newly arrived 10 ms blocks only. A short refractory period
  // groups the strings of a strum, while the adaptive gate follows its tail.
  function onsetDetector(threshold) {
    let brightness=0, envelope=0, last=-Infinity, previous=0;
    return (samples,from,to,time)=>{
      let power=0,edge=0;
      for (let i=from;i<to;i++) {
        const sample=samples[i];
        power += sample*sample;
        edge += (sample-previous)**2;
        previous=sample;
      }
      const rms=Math.sqrt(power/(to-from));
      const level=rms, treble=Math.sqrt(edge/(to-from));
      const hit = rms>threshold() && (level>envelope*1.75 || treble>brightness*1.8) && time-last>155;
      if (hit) last=time;
      envelope=Math.max(level,envelope*.86);
      brightness=Math.max(treble,brightness*.86);
      return hit;
    };
  }
  return {describe,score,onsetDetector};
})();

function scoreLearnPitch(attack,name,mode) {
  return learnSound.score(attack,name,mode);
}

async function startLearnListener(onAttack,onError,{signal}={}) {
  signal?.throwIfAborted();
  const audio=soundContext();
  const stream=await navigator.mediaDevices.getUserMedia(micConstraints());
  const tracks=stream.getTracks();
  let source, analyser, frame, stopped=false;
  function stop() {
    if (stopped) return;
    stopped=true;
    cancelAnimationFrame(frame);
    signal?.removeEventListener("abort",stop);
    tracks.forEach(track=>{ track.removeEventListener("ended",lost); track.stop(); });
    source?.disconnect();
    analyser?.disconnect();
  }
  function lost() {
    if (stopped) return;
    stop();
    onError?.(new Error("Microphone disconnected"));
  }
  try {
    signal?.throwIfAborted();
    signal?.addEventListener("abort",stop,{once:true});
    tracks.forEach(track=>track.addEventListener("ended",lost));
    analyser=audio.createAnalyser();
    const rate=audio.sampleRate;
    const size=analyser.fftSize=Math.min(32768,2**Math.round(Math.log2(rate*.18)));
    analyser.smoothingTimeConstant=0;
    source=micBoost(audio.createMediaStreamSource(stream));
    source.connect(analyser);
    const samples=new Float32Array(size), spectrum=new Float32Array(size/2);
    const block=Math.round(rate*.01);
    const detect=learnSound.onsetDetector(micThreshold);
    const pending=[];
    let last=audio.currentTime;
    function process() {
      if (stopped) return;
      try {
        const now=audio.currentTime, clock=performance.now();
        const incoming=Math.min(size,Math.round((now-last)*rate));
        if (incoming>=block) {
          analyser.getFloatTimeDomainData(samples);
          const end=size-incoming%block;
          for (let i=size-incoming;i<end;i+=block) {
            const at=now-(size-i)/rate;
            if (detect(samples,i,i+block,at*1000)) pending.push({at,time:clock-(now-at)*1000});
          }
          last=now-(size-end)/rate;
        }
        while (pending.length && now-pending[0].at>=size/rate*.92) {
          const {at,time}=pending.shift();
          if (now-at>size/rate+.05) continue;
          analyser.getFloatFrequencyData(spectrum);
          const result=learnSound.describe(spectrum,rate/size,opt.a4 || 440);
          if (result.chroma.some(Boolean)) onAttack({time,...result});
          if (stopped) return;
        }
        frame=requestAnimationFrame(process);
      } catch (e) { stop(); onError?.(e); }
    }
    frame=requestAnimationFrame(process);
    return stop;
  } catch (e) { stop(); throw e; }
}
