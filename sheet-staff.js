"use strict";

// Read the opening staff locally. Geometry is useful for the tempo crop even
// when the image has no numeric time signature or the digits are ambiguous.
function detectSheetStaff(canvas) {
  const empty = {meter:null, top:null, spacing:null};
  const {width:w, height:h} = canvas;
  if (w < 60 || h < 20) return empty;
  const rgba = canvas.getContext("2d").getImageData(0,0,w,h).data;
  const ink = new Uint8Array(w*h), rows = new Float32Array(h);
  for (let y = 0, p = 0; y < h; y++) {
    let total = 0, run = 0, longest = 0;
    for (let x = 0; x < w; x++, p++) {
      const j = p*4;
      const gray = (rgba[j]+2*rgba[j+1]+rgba[j+2])/4;
      ink[p] = Math.max(0,230-gray)*rgba[j+3]/255;
      total += Math.min(ink[p],125);
      run = ink[p] > 24 ? run+1 : 0;
      if (run > longest) longest = run;
    }
    // Reject short ledger lines even if many occur at the same height.
    rows[y] = longest > .22*w ? total/(125*w) : 0;
  }

  // Evenly spaced narrow bands of horizontal ink are staff lines.
  const bands = [];
  for (let y = 0; y < h; y++) {
    if (rows[y] < .30) continue;
    const start = y;
    let mass = 0, moment = 0;
    while (y < h && rows[y] >= .30) {
      mass += rows[y];
      moment += y*rows[y];
      y++;
    }
    bands.push({y:moment/mass, thickness:y-start});
  }
  for (let i = 0; i+4 < bands.length; i++) {
    const top = bands[i].y, spacing = (bands[i+4].y-top)/4;
    if (spacing < 4 || spacing > w/9) continue;
    const onGrid = k => Math.abs(bands[i+k].y-top-k*spacing) < Math.max(1,spacing*.13);
    if (!bands.slice(i,i+5).every((b,k) => onGrid(k) && b.thickness < spacing*.48)) continue;
    // Ignore ruled paper, table grids and six-line tablature.
    if ((i && onGrid(-1)) || (i+5 < bands.length && onGrid(5))) continue;
    return {top, spacing, meter:spacing < 6 ? null : readMeter(top,spacing)};
  }
  return empty;

  function readMeter(y0,space) {
    function normalize(a) {
      const mean = a.reduce((sum,n)=>sum+n,0)/a.length;
      const centered = a.map(v=>v-mean);
      const length = Math.hypot(...centered) || 1;
      return centered.map(n=>n/length);
    }
    // Average ink density per cell of a 6×7 grid for the numbers 2–12,
    // measured on Bravura, Gonville, Leland and Petaluma samples.
    const profiles = [
      "155751 682374 451474 004741 165102 588765 623761",
      "366763 672395 241673 026871 241276 772386 376751",
      "017720 028520 066360 273772 644873 112771 014773",
      "356674 457640 445520 322683 351196 783485 376740",
      "026571 284374 681131 875584 774178 483187 057661",
      "556426 657785 301462 001550 005730 028620 047510",
      "166651 660054 676363 289994 631378 720066 266651",
      "166740 770274 771387 276678 131186 572482 275620",
      "270452 382626 383518 284518 183518 181616 382452",
      "183184 384375 374375 184175 084074 084074 286276",
      "271562 483635 381535 180152 180521 182876 375363"
    ].map(s => normalize(Array.from(s.replaceAll(" ",""),Number)));
    // Require a clear correlation peak, with plausible width for one or two digits.
    function classify(samples,ratio) {
      const input = normalize(samples);
      const matches = profiles.map((profile,i) => {
        const score = profile.reduce((sum,n,k)=>sum+input[k]*n,0);
        return {digit:i+2,score};
      }).filter(m=>m.digit<10 ? ratio<2.4 : ratio>1.95).sort((a,b)=>b.score-a.score);
      const [a,b] = matches;
      return a.score > .59 && a.score-b.score > .10 ? a : null;
    }

    const rowsPerDigit = 28;
    // Skip lines by borrowing the ink immediately above and below each line.
    function glyphs(y) {
      const scan = [];
      for (let k = 0; k < rowsPerDigit; k++) {
        const u = 2*(k+.5)/rowsPerDigit;
        const near = Math.round(u);
        const dir = near === 0 || (near === 1 && u > 1) ? 1 : -1;
        let r = Math.round(y + (Math.abs(u-near) < .10 ? near+dir*.10 : u)*space);
        for (let n = 0; n < space*.22 && rows[r] > .27; n++) r += dir;
        scan.push(r*w);
      }
      const limit = Math.min(w, Math.round(w*.45+4*space));
      const glyphs = [];
      let start = -1, end = -1;
      for (let x = 0; x <= limit; x++) {
        let mass = 0;
        for (const row of scan) mass += ink[row+x];
        if (mass > rowsPerDigit*12 && x < limit) {
          if (start < 0) start = x;
          end = x+1;
          continue;
        }
        if (start < 0 || x-end < space*.32) continue;
        const width = end-start;
        if (width > .75*space && width < space*3.9) {
          const cells = new Array(42).fill(0);
          for (let k = 0; k < rowsPerDigit; k++) {
            for (let a = 0; a < 24; a++) {
              const offset = Math.floor((a+.5)*width/24);
              cells[6*Math.floor(k/4)+Math.floor(a/4)] += ink[scan[k]+start+offset];
            }
          }
          const match = classify(cells,width/space);
          if (match) glyphs.push({...match,center:start+width/2});
        }
        start = -1;
      }
      return glyphs;
    }
    const upper = glyphs(y0), lower = glyphs(y0+2*space);
    for (const den of lower) {
      if (![2,4,8].includes(den.digit)) continue;
      const num = upper.find(item => Math.abs(item.center-den.center)<space*.32);
      if (num && num.score+den.score > 1.29) return num.digit+"/"+den.digit;
    }
    return null;
  }
}
