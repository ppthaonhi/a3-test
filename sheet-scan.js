"use strict";

// Only an explicit capo instruction establishes a fret. English OCR often
// drops Vietnamese accents. Expand Unicode Roman numerals before matching.
function collectSheetCapos(text, capos) {
  const roman = ["","i","ii","iii","iv","v","vi","vii","viii","ix","x","xi"];
  const plain = text.normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase()
    .replace(/\b\d{1,2}\s*\/\s*[248]\b|\b\d{2,3}\s*bpm\b/g,"|");
  const labels = /\b(?:(no|without|kh[oe]ng(?:\s+(?:dung|kep))?)\s+)?capo(?=\b|\d)/g;
  for (const label of plain.matchAll(labels)) {
    if (/\b(?:da|optional)\s+$/.test(plain.slice(0,label.index))) continue;
    const tail = plain.slice(label.index+label[0].length).replace(/^\s*[:=]?\s*/,"")
      .replace(/^(?:on|at)\s+(?:the\s+)?/,"")
      // A single noisy glyph before "ngăn" is common for printed "ở".
      .replace(/^(?:tai|[^\s\d])\s+(?=(?:ngan|phim)\b)/,"")
      .replace(/^(?:fret|ngan|phim)\b(?:\s+(?:so|th[a-z]{0,2}))?\s*[:#]?\s*/,"");
    const value = /^(?:(none|khong)|(\d+)(?:st|nd|rd|th)?|([ivx]+))\b(?:\s+frets?\b)?/.exec(tail);
    if (!label[1] && !value) continue;
    const rest = tail.slice(value?.[0].length || 0).replace(/^\s*[,;]?\s*[(\[]?\s*/,"");
    // Ranges, alternatives, fractional frets and uncertain readings cannot
    // be resolved by taking the first number, even on a later OCR pass.
    if (/^(?:[?/~]|(?:or|hoac|to|and|optional|ngan|phim)\b|[-–—.+&|]?\s*(?:\d|[ivx]+\b))/.test(rest)) {
      capos.add(null);
      continue;
    }
    if (label[1]) capos.add(0);
    if (!value) continue;
    const fret = value[1] ? 0 : value[2] ? Number(value[2]) : roman.indexOf(value[3]);
    capos.add(fret >= 0 && fret <= 11 ? fret : null);
  }
}

// Read the printed opening markings only. Bare numbers on a score can be bar
// numbers, fingerings or page numbers and are never evidence of a tempo.
function parseSheetMarkings(lines, staff, capos = new Set()) {
  const tempos = new Map(), meters = new Set();
  if (staff.meter) meters.add(staff.meter);
  for (const line of lines) {
    const text = line.text.normalize("NFKC").replace(/[⁄∕]/g,"/")
      .replace(/\b(?:page|p\.|trang)\s*\d+\s*\/\s*\d+\b/gi,"").trim();
    collectSheetCapos(text,capos);
    for (const m of text.matchAll(/(?:^|[^\d/])(1[0-2]|[1-9])\s*\/\s*([248])(?=$|[^\d/])/g)) {
      meters.add(m[1]+"/"+m[2]);
    }
    if (/\d\s*[-–—~]\s*\d/.test(text)) continue;
    // OCR often renders the note head and stem as a letter or digit.
    // Require a recognizable beat glyph before auto-applying an unlabeled "=".
    const explicit = /\b(?:b\.?\s*p\.?\s*m\.?|tempo|m\.?\s*m\.?)\s*[:=~-]?\s*(\d{2,3})\b(?!\s*\/)|\b(\d{2,3})\s*b\.?\s*p\.?\s*m\b/gi;
    const marks = /(?:^|\s)[^\s=]{0,2}\s*=\s*(\d{2,3})\b(?!\s*\/)/gu;
    for (const pattern of [explicit,marks]) {
      for (const match of text.matchAll(pattern)) {
        const bpm = Number(match[1] || match[2]);
        if (bpm < 30 || bpm > 300) continue;
        if (pattern === explicit) tempos.set(bpm,{});
        else if (!tempos.has(bpm)) tempos.set(bpm,{box:line.bbox});
      }
    }
  }
  const bpm = tempos.size === 1 ? [...tempos.keys()][0] : null;
  return {
    bpm, meter:meters.size === 1 ? [...meters][0] : null,
    capo:capos.size === 1 ? [...capos][0] : null,
    review:tempos.size > 1 || meters.size > 1,
    mark:tempos.get(bpm)?.box
  };
}

async function scanSheetMusic(file, signal, {chords=false,onStage=()=>{}}={}) {
  onStage("prepare");
  const bitmap = await createImageBitmap(file);
  const page = document.createElement("canvas");
  const ratio = Math.min(2,2300 / Math.max(bitmap.width,bitmap.height),1700 / bitmap.width);
  page.width = Math.max(1, Math.round(bitmap.width*ratio));
  page.height = Math.max(1, Math.round(bitmap.height*ratio));
  const ctx = page.getContext("2d",{willReadFrequently:true});
  ctx.fillStyle = "white";
  ctx.fillRect(0,0,page.width,page.height);
  ctx.drawImage(bitmap,0,0,page.width,page.height);
  bitmap.close();
  signal.throwIfAborted();
  const staff = detectSheetStaff(page);
  const header = document.createElement("canvas");
  header.width = page.width;
  header.height = Math.min(page.height,staff.top > 25 ? staff.top : Math.max(450,page.height*.5));
  const crop = header.getContext("2d");
  crop.drawImage(page,0,0);

  // The recognizer, WebAssembly and language data are all served by DOOME.
  onStage("load");
  const {default:ocr} = await import("./assets/sheet-ocr/tesseract.esm.min.js");
  const base = new URL("./assets/sheet-ocr/", document.baseURI).href;
  signal.throwIfAborted();
  const worker = await ocr.createWorker("eng",1,{
    workerPath:base+"worker.min.js",workerBlobURL:false,
    corePath:base+"tesseract-core-lstm.wasm.js",langPath:base,
    cacheMethod:"none",errorHandler:() => {}
  });
  // Keep a single collection per page so a retry cannot lose a printed
  // zero, overwrite a different fret, or disambiguate conflicting markings.
  const capos = new Set();
  async function read(mode) {
    const {data} = await worker.recognize(header,{tessedit_pageseg_mode:mode},{blocks:true,text:true});
    const lines = (data.blocks || []).flatMap(b=>b.paragraphs.flatMap(p=>p.lines));
    if (!lines.length && data.text) {
      for (const text of data.text.split(/\r?\n/)) collectSheetCapos(text,capos);
    }
    return parseSheetMarkings(lines,staff,capos);
  }
  const stop = () => worker.terminate();
  signal.addEventListener("abort",stop,{once:true});
  try {
    signal.throwIfAborted();
    onStage("rhythm");
    let marks = await read(ocr.PSM.SPARSE_TEXT);
    if (!marks.bpm && !marks.review && !signal.aborted) {
      const second = await read(ocr.PSM.SINGLE_BLOCK);
      if (!second.meter) second.meter = marks.meter;
      marks = second;
    }
    if (marks.mark) {
      marks.unit = markedBeatUnit(page,marks.mark);
      if (!marks.unit) marks.review = true;
    }
    if (chords) {
      signal.throwIfAborted();
      onStage("chords");
      marks.chords = await readSheetChords(page,staff,worker,ocr,signal);
    }
    return marks;
  } finally {
    signal.removeEventListener("abort",stop);
    stop();
  }
}
// Inspect the engraving left of '='. OCR can omit the note or return a digit.
function markedBeatUnit(canvas, bbox) {
  const {x0,y0,x1,y1} = bbox, h = y1-y0;
  if (h < 7) return null;
  const x = Math.max(0,Math.floor(x0 - 4*h)), y = Math.max(0,Math.floor(y0 - 1.5*h));
  const w = Math.min(canvas.width,Math.ceil(x1)) - x;
  const rows = Math.min(canvas.height,Math.ceil(y1 + .45*h)) - y;
  if (w <= 0 || rows <= 0 || w*rows > 3000000) return null;
  const px = canvas.getContext("2d").getImageData(x,y,w,rows).data;
  const ink = new Uint8Array(w*rows);
  for (let i=0; i<ink.length; i++) ink[i] = px[4*i+3] > 80 && px[4*i+1] < 198;
  // Connected ink components, including thin diagonal flags.
  const parts = [];
  for (let i=0; i<ink.length; i++) {
    if (ink[i] !== 1) continue;
    const q = [i];
    ink[i] = 2;
    let l=w, r=0, t=rows, b=0;
    for (let j=0; j<q.length; j++) {
      const p=q[j], u=p%w, v=Math.floor(p/w);
      l=Math.min(l,u); r=Math.max(r,u); t=Math.min(t,v); b=Math.max(b,v);
      for (let dy=-1; dy<=1; dy++) for (let dx=-1; dx<=1; dx++) {
        const k = p + dy*w + dx;
        if (u+dx>=0 && u+dx<w && ink[k] === 1) { ink[k]=2; q.push(k); }
      }
    }
    if (q.length >= 2) parts.push({l,r,t,b,W:r-l+1,H:b-t+1,area:q.length});
  }
  const bars = parts.filter(a=>a.W>.28*h && a.W<1.25*h && a.W>2.6*a.H && a.l+x>x0-1.8*h && a.t+y>=y0-.3*h && a.b+y<=y1+.15*h);
  for (const a of bars) {
    const s=a.W;
    if (!bars.some(b=>Math.abs(b.l-a.l)<.15*s && Math.abs(b.r-a.r)<.15*s && b.t-a.t>.19*s && b.t-a.t<.85*s)) continue;
    for (const n of parts) {
      if (n.H < 1.22*s || n.H > 3.45*s || n.W < .47*s || n.W>1.8*s ||
          n.r>=a.l || a.l-n.r>1.8*s || Math.abs(n.b+y-y1)>.38*h || !n.t) continue;
      // A continuous stem at the right of a solid, left-projecting head.
      let stem=0;
      for (let u=n.l; u<=n.r; u++) {
        let col=0;
        for (let v=n.t; v<=n.b; v++) if (ink[v*w+u]) col++;
        if (col>=.73*n.H) stem=u;
      }
      const span=stem-n.l;
      if (span<.42*s || span>1.2*s) continue;
      const filled=(u,v)=>ink[Math.round(v)*w+Math.round(u)]>0;
      if (!filled(stem-span*.5,n.b-span*.38) || filled(stem-span*.55,n.t+n.H*.38)) continue;
      const dot = parts.some(d=>d.l>n.r && d.r<a.l && d.W>.14*s && d.W<.65*s &&
        d.H>.14*s && d.H<.65*s && d.area>.45*d.W*d.H && d.t>n.t+n.H*.35 && d.b<=n.b);
      if (n.r-stem>.26*s) {
        // Keep ambiguous multiple flags and dotted eighths out of the result.
        if (dot || n.H<=1.8*s || n.r-stem>.8*span) return null;
        const flagX=stem+Math.max(2, Math.round((n.r-stem)*.48));
        let flags=0;
        for (let v=n.t; v<n.t+n.H*.65; v++) {
          if (filled(flagX,v) && !filled(flagX,v-1)) flags++;
        }
        return flags===1 ? "eighth" : null;
      }
      return dot ? "dotted-quarter" : "quarter";
    }
  }
  return null;
}
