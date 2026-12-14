"use strict";

// One lesson event = one click. Staff and TAB use the pitch and fret of the audio preview.
const learnNotation = (() => {
  const t = (en,vi) => language === "vi" ? vi : en;
  function svg(parent,tag,attrs,text) {
    const node = document.createElementNS("http://www.w3.org/2000/svg",tag);
    for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
    if (text != null) node.textContent = text;
    parent?.append(node);
    return node;
  }
  const path = (p,d,attrs={}) => svg(p,"path",{d,...attrs});
  const label = (p,x,y,text,size=14) => svg(p,"text",{x,y,"font-size":size,"text-anchor":"middle"},text);
  const line = (p,x,y,x2,y2,w=1) => svg(p,"line",{x1:x,y1:y,x2,y2,stroke:"currentColor","stroke-width":w});

  function stave(p,y,rows,gap,width) {
    const start = gap===10 ? 5 : 48;
    const grid = svg(p,"g",{opacity:".56"});
    for (let i=0;i<rows;i++) line(grid,start,y+i*gap,width-3,y+i*gap);
    for (const x of [start,width-3]) line(grid,x,y,x,y+(rows-1)*gap,1.4);
  }

  // Clefs are drawn here so the exercise also works without a music font.
  function clef(p,y,bass,bar,unit) {
    const g=svg(p,"g",{transform:"translate(5 "+y+")"});
    if (bass) {
      path(g,"M8 11C7 0 24 0 22 13Q21 24 5 31Q26 25 27 12C28 -4 6 -4 6 11Z");
      for (const [cx,cy,r] of [[10,11,4],[31,5,1.8],[31,15,1.8]]) svg(g,"circle",{cx,cy,r});
    } else {
      path(g,"M17 37C4 31 13 16 24 21C37 27 27 46 12 38C-8 26 36 7 21 -16C4 -3 32 44 20 52C16 55 11 53 11 50",
        {fill:"none",stroke:"currentColor","stroke-width":2.2});
      path(g,"M10 37C-8 20 29 7 21 -16C40 7 -5 23 10 37ZM17 37C9 25 22 21 28 28C26 15 5 21 17 37Z");
      svg(g,"circle",{cx:12,cy:49,r:3.6});
    }
    label(g,47,18,bar,21);
    label(g,47,38,unit,21);
  }

  // Guitar and bass are both written one octave above concert pitch.
  // Staff steps count from C0. Bottom lines are E4 (treble) and G2 (bass).
  function pitch(midi,bass,accidentals) {
    const pc=midi%12, octave=Math.floor(midi/12);
    const step=octave*7+[0,0,1,1,2,3,3,4,4,5,5,6][pc];
    const sharp=noteNames[pc].includes("♯");
    const sign=sharp !== (accidentals.get(step) || false) ? sharp ? "sharp" : "natural" : null;
    accidentals.set(step,sharp);
    return {y:40-(step-(bass?18:30))*5,sign};
  }

  function drawNote(g,x,top,{y,sign},unit) {
    const up=y>20, direction=up?-1:1;
    const cy=top+y, sx=x-direction*5.7, sy=cy+direction*30;
    for (let i=-10;i>=y;i-=10) line(g,x-10,top+i,x+10,top+i,1.4);
    for (let i=50;i<=y;i+=10) line(g,x-10,top+i,x+10,top+i,1.4);
    if (sign) {
      const a=svg(g,"g",{transform:"translate("+(x-15)+" "+cy+")"});
      line(a,-2,-10,-2,sign==="sharp"?10:5,1.25);
      line(a,2,sign==="sharp"?-11:-5,2,10,1.25);
      const w=sign==="sharp"?5:2;
      for (const h of [-3,3]) line(a,-w,h+1.4,w,h-1.4,2.6);
    }
    line(g,sx,cy,sx,sy,1.45);
    if (unit===8) path(g,"M0 0C0 8 15 9 7 23C11 10 1 12 0 7Z",
      {transform:"translate("+sx+" "+sy+") scale(1 "+(-direction)+")"});
    svg(g,"ellipse",{cx:x,cy,rx:5.7,ry:3.8,transform:"rotate(-22 "+x+" "+cy+")",
      stroke:"currentColor","stroke-width":unit===2?2.4:1.4,fill:unit===2?"var(--sl-card)":"currentColor"});
  }

  function render(lesson,song,{live=false}={}) {
    const {events,reading,strokes,mode}=lesson;
    const tab=mode==="root" && (reading==="tab" || reading==="both");
    const sheet=mode==="root" && (reading==="sheet" || reading==="both");
    const strum=mode==="chord" && strokes?.length;
    if (!events.length || (!tab && !sheet && !strum)) return null;
    const [bar,unit]=song.meter.split("/").map(Number);
    const bars=Math.ceil(events.length/bar), bass=song.instrument==="bass";
    const pairs=song.strings===12;
    const rows=pairs?6:song.strings || (bass?4:6);
    const title=sheet ? (tab ? t("Staff + TAB","Khuông nhạc + TAB") : t("Staff","Khuông nhạc")) :
      tab ? "TAB" : t("Strumming","Quạt dây");
    const viewport=el("div",{class:"sl-score-scroll"});
    const caption=el("strong",{class:"sl-score-cue"});
    const count=el("small",{"aria-live":live?"off":"polite"});
    const nav=(dir,name)=>el("button",{type:"button","aria-label":name,text:dir<0?"‹":"›",
      onclick:()=>follow((measure+dir)*bar)});
    const prev=nav(-1,t("Previous bar","Ô nhịp trước")),next=nav(1,t("Next bar","Ô nhịp sau"));
    const head=el("div",{class:"sl-score-head"},el("strong",{text:title}),
      !live && bars>1 && prev,count,!live && bars>1 && next);
    const box=el("section",{class:"sl-reading"+(live?" sl-reading-live":""),"aria-label":title},head,viewport,caption);
    // Use one layout for all measures so the controls below the score stay
    // under the player's fingers when the register changes or the last bar is short.
    const accidentals=new Map();
    const score=events.map((name,i)=>{
      if (strum) {
        const stroke=strokes[i%strokes.length];
        return {name,stroke,detail:name+" "+(stroke==="up"?t("up","lên"):t("down","xuống"))};
      }
      if (i%bar===0) accidentals.clear();
      const pos=learnNotePosition(name,song);
      const detail=noteNames[pos.midi%12]+" · "+(pairs?t("Pair ","Cặp dây "):t("String ","Dây "))+pos.string+
        " · "+(pos.fret?t("Fret ","Ngăn ")+pos.fret:t("Open","Buông"));
      return {name,pos,detail,...pitch(pos.midi,bass,accidentals)};
    });
    const left=sheet?66:tab?48:3;
    const step=Math.max(strum?Math.max(60,...events.map(n=>n.length*10+8)):48,(284-left)/bar);
    const firstY=strum?76:23;
    const staffY=sheet ? firstY-Math.min(-18,...score.map(b=>b.y-10)) : 0;
    const tabY=sheet ? staffY+Math.max(58,...score.map(b=>b.y+10))+10 : firstY+7;
    const height=tab ? tabY+14*(rows-1)+10 : sheet ? tabY-6 : firstY+2;
    let measure=-1,beats=[];
    function draw() {
      const offset=measure*bar;
      beats=score.slice(offset,offset+bar);
      count.textContent=t("Bar ","Ô nhịp ")+(measure+1)+" / "+bars;
      prev.disabled=!measure;
      next.disabled=measure===bars-1;
      const width=Math.ceil(left+step*Math.min(bar,score.length)+4);
      const chart=svg(null,"svg",{viewBox:"0 0 "+width+" "+height});
      chart.style.minWidth=Math.round(width*.86)+"px";
      // Scale the notation with the text setting, keeping short bars compact.
      chart.style.maxWidth=width/16+"rem";
      if (sheet) {
        stave(chart,staffY,5,10,width);
        clef(chart,staffY,bass,bar,unit);
      }
      if (tab) {
        stave(chart,tabY,rows,14,width);
        label(chart,16,tabY+7*(rows-1)+4,"TAB",12);
        for (let i=0;i<rows;i++) label(chart,38,tabY+14*i+4,i+1,12);
      }
      beats.forEach((beat,i)=>{
        const {name,stroke,pos,detail}=beat, x=left+(i+.5)*step;
        const accessible=t("Beat ","Phách ")+(i+1)+" · "+detail;
        const g=beat.node=svg(chart,"g",{class:"sl-score-beat","aria-label":accessible,role:live?"img":"button"});
        svg(g,"rect",{class:"sl-beat-hit",x:x-step/2+1.5,y:1,rx:8,width:step-3,height:height-2});
        label(g,x,16,i+1,14);
        if (stroke) {
          label(g,x,39,name,16);
          path(g,"M0 -10V10M-7 3L0 10L7 3",{transform:"translate("+x+" 59) scale(1 "+(stroke==="up"?-1:1)+")",
            fill:"none",stroke:"currentColor","stroke-width":2.8,"stroke-linecap":"round","stroke-linejoin":"round"});
        }
        if (sheet) drawNote(g,x,staffY,beat,unit);
        if (tab) {
          const cy=tabY+14*(pos.string-1);
          svg(g,"rect",{x:x-11,y:cy-8,rx:5,width:22,height:16,class:"sl-tab-fret"});
          label(g,x,cy+5,pos.fret,15);
        }
        if (!live) {
          g.setAttribute("tabindex","0");
          const play=()=>{
            follow(offset+i);
            if (stroke) playLearnShape(name,song.capo||0,song.instrument,song.strings,stroke);
            else playNote(pos.midi,song.instrument);
          };
          g.onclick=play;
          g.onkeydown=e=>{
            if (e.key!=="Enter" && e.key!==" ") return;
            e.preventDefault();
            if (!e.repeat) play();
          };
        }
      });
      viewport.replaceChildren(chart);
      viewport.scrollLeft=0;
    }
    function follow(index) {
      if (!Number.isInteger(index) || index<0 || index>=events.length) return;
      const page=Math.floor(index/bar);
      if (page!==measure) { measure=page; draw(); }
      const current=beats[index%bar];
      for (const beat of beats) {
        beat.node.classList.toggle("active",beat===current);
        beat.node.setAttribute("aria-current",beat===current?"step":"false");
      }
      caption.textContent=current.detail;
      if (viewport.scrollWidth>viewport.clientWidth) {
        const a=current.node.getBoundingClientRect(),b=viewport.getBoundingClientRect();
        if (a.left<b.left || a.right>b.right) viewport.scrollLeft+=(a.left+a.right-b.left-b.right)/2;
      }
    }
    box.follow=follow;
    follow(0);
    if (!live) {
      const tips=[t("Tap a beat to hear it.","Chạm phách để nghe.")];
      if (tab) tips.push(pairs?t("Each line is a pair, highest at the top.","Mỗi dòng là một cặp dây, cặp cao nhất ở trên.")
        :t("String 1 is on top. Numbers mark frets.","Dây 1 ở trên, số chỉ ngăn bấm."));
      if (tab && song.capo) tips.push(t("Fret 0 starts at the capo.","Ngăn 0 tính từ capo."));
      if (sheet) tips.push(t("DOOME writes this exercise one octave above the sound.",
        "Khuông nhạc do DOOME tạo, ghi cao hơn âm thực một quãng tám."));
      if (strum) tips.push(t("↓ Strum down. ↑ Strum up.","↓ Quạt xuống. ↑ Quạt lên."));
      box.append(el("small",{text:tips.join(" ")}));
    }
    return box;
  }
  return {render};
})();
