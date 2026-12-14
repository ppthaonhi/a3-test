"use strict";

// OCR can join tightly spaced changes into one word. Split only at a real
// inter-letter gap so a title like "ABBA" doesn't become four major chords.
function chordWordText(word,canvas) {
  const {text,symbols,bbox} = word;
  if (!symbols?.length || !bbox) return text;
  const height = bbox.y1 - bbox.y0;
  // Tesseract sometimes describes one open C as two letters, or merges a
  // repeated run of Cs. Count the separate printed glyphs in this case.
  if (/^[cC]+$/.test(text)) {
    const width = bbox.x1 - bbox.x0;
    if (width < height * 1.25) return "C";
    if (canvas && height > 0) {
      const pixels = canvas.getContext("2d").getImageData(bbox.x0,bbox.y0,width,height).data;
      let count = 0, end = -height;
      for (let x=0; x<width; x++) {
        let ink = 0;
        for (let y=0; y<height; y++) if (pixels[4*(y*width+x)+1] < 185) ink++;
        if (ink < height*.07) continue;
        if (x-end > height*.25) count++;
        end=x;
      }
      if (count) return Array(count).fill("C").join(" ");
    }
  }
  return symbols.map((symbol,index) => {
    const {bbox:box,text:char} = symbol;
    const gap = index && box.x0 - symbols[index-1].bbox.x1 > .38 * height;
    if (gap && /[A-G]/.test(char)) return " " + char;
    return char === "M" && box.y1 - box.y0 < .84 * height ? "m" : char;
  }).join("");
}

// Preserve both chord order and repetitions. A chord must match the whole
// token, and an ordinary line of lyrics isn't evidence of a chord change.
function chordSymbolsInLine(line,canvas) {
  const chord = /^([A-G][#b]?)((?:maj|min|dim|aug|sus|add|m|M|ø|°|\+|-)?(?:13|11|[2-79])?(?:(?:maj|add|sus|no|#|b)(?:13|11|[2-79]))*)(\/[A-G][#b]?)?$/;
  const parse = word => {
    const match = chord.exec(word);
    if (!match) return null;
    const [,root,modifier,bass=""] = match;
    const quality = modifier.replace(/^(min|-)/,"m").replace(/^M/,"maj")
      .replace(/^°/,"dim").replace(/^\+/,"aug").replace(/^ø7?$/,"m7b5");
    return root + (quality === "maj" ? "" : quality) + bass;
  };
  const raw = line.words?.length ? line.words.map(word=>chordWordText(word,canvas)).join(" ") : line.text;
  const text = raw.normalize("NFKC").replaceAll("♯","#").replaceAll("♭","b")
    .replace(/([A-G][#b]?)Maj/g,"$1maj").replace(/([A-G][#b]?)Min/g,"$1min")
    .replace(/\b\d{2,3}\s*bpm\b|\btempo\b|\b\d{1,2}\/[248]\b/gi," ")
    .replace(/[–—−]/g,"-").replace(/\b(?:intro|verse|chorus|outro|bridge|chords?|refrain|pre-chorus|solo)\b\s*\d*/ig,"")
    .replace(/\b([A-G])é(?=m|\d)/g,"$1#").replace(/\b([A-G])o(?=m)/g,"$1b")
    .replace(/\s*\/\s*/g,"/").replace(/([A-G][#b]?)\(([^)]+)\)/g,"$1$2").replace(/-\s*(?=[A-G])/g," ");
  const words = text.split(/[\s|:·•.,;→()[\]{}]+/).filter(word=>word && !/^(?:-|x\d+|\d+x|%)$/i.test(word));
  const hits = words.map(parse).filter(Boolean);
  if (hits.length === words.length || (hits.length >= 2 && hits.length >= words.length*.6)) return hits;
  // ChordPro notation embeds explicit [Am] changes in lyrics.
  return Array.from(text.matchAll(/\[([^\]]+)\]/g),match=>parse(match[1])).filter(Boolean);
}

// Blank the staves before OCR. Sparse-text mode skips isolated letters,
// so keep whole rows together and use the single-block recognizer instead.
function chordTextPage(page,staff) {
  if (!staff.spacing) return page;
  const w=page.width, h=page.height;
  const pixels=page.getContext("2d").getImageData(0,0,w,h);
  const data=pixels.data;
  const bands = [];
  let start = -1;
  for (let y=0; y<h; y++) {
    let total=0;
    for (let i=4*w*y+1; i<4*w*(y+1); i+=8) if (data[i]<206) total++;
    if (total > .15*w) {
      if (start < 0) start=y;
    } else if (start>=0) {
      bands.push((start+y-1)/2);
      start=-1;
    }
  }
  if (start>=0) bands.push((start+h-1)/2);
  // Erase stems and clefs connected to the top line without clipping
  // chord names set close to it. Ink is marked white as soon as it is queued.
  const clearStems = (top,space) => {
    const stack = [];
    const bottom = Math.max(0,Math.floor(top-.25*space));
    const low = Math.max(0,Math.floor(top-4*space))*w;
    const high = (bottom+1)*w;
    function erase(p) {
      if (p < low || p >= high || data[p*4+1] >= 234) return;
      data.fill(255,p*4,p*4+4);
      stack.push(p);
    }
    for (let x=0;x<w;x++) erase(bottom*w+x);
    while (stack.length) {
      const p=stack.pop();
      for(let dy=-w;dy<=w;dy+=w) {
        erase(p+dy);
        if (p%w) erase(p+dy-1);
        if (p%w < w-1) erase(p+dy+1);
      }
    }
    const end=Math.min(h,Math.ceil(top+5.8*space));
    data.fill(255,bottom*w*4,end*w*4);
  };
  for (let i=0;i+4<bands.length;i++) {
    const top=bands[i], space=(bands[i+4]-top)/4;
    if (Math.abs(space-staff.spacing)>staff.spacing*.25) continue;
    if (![1,2,3].every(n=>Math.abs(bands[i+n]-top-n*space)<.2*space)) continue;
    clearStems(top,space);
    i+=4;
  }
  const output=document.createElement("canvas");
  output.width=w;
  output.height=h;
  output.getContext("2d").putImageData(pixels,0,0);
  return output;
}

async function readSheetChords(page,staff,worker,ocr,signal) {
  signal.throwIfAborted();
  const canvas = chordTextPage(page,staff);
  const {data}=await worker.recognize(canvas,{tessedit_pageseg_mode:ocr.PSM.SINGLE_BLOCK},{text:true,blocks:true});
  signal.throwIfAborted();
  const lines=(data.blocks || []).flatMap(b=>b.paragraphs.flatMap(p=>p.lines));
  if (!lines.length) return (data.text || "").split(/\r?\n/).flatMap(text=>chordSymbolsInLine({text}));
  return lines.flatMap(line=>chordSymbolsInLine(line,canvas));
}
