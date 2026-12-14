"use strict";

// Each full-height column is one string of the displayed voicing.
// Different octaves of the same chord tone are equally valid answers.
const chordPractice = (() => {
  const t = (en,vi) => language === "vi" ? vi : en;
  let round;

  function install() {
    const panel = $("chord-practice");
    const board = panel.querySelector(".drill-board");
    $("drill-diagram").setAttribute("role","group");
    $("drill-diagram").setAttribute("aria-describedby","cp-feedback");
    const sound = el("span",{"aria-hidden":"true",html:'<svg viewBox="0 0 24 24"><path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14"/></svg>'});
    const listen = el("button",{id:"cp-hear",type:"button"},sound,el("b",{id:"cp-pitch"}));
    board.prepend(el("div",{class:"cp-prompt"},el("strong",{id:"cp-task"}),listen));
    board.append(el("p",{id:"cp-feedback",role:"status","aria-live":"polite","aria-atomic":"true"}));
    panel.querySelector(".drill-heading").append($("drill-listen"));
    const next = el("button",{id:"cp-next",type:"button",class:"mode-primary"});
    panel.querySelector(".drill-actions").prepend($("drill-shape"),next);
    panel.querySelector(".drill-controls").append(el("div",{class:"cp-reference"},
      el("strong",{id:"cp-tuning"}),el("span",{id:"cp-key"}),$("drill-bass-tip")));
  }

  function toneName(name,pc) {
    // Preserve the chord library's enharmonic spellings such as B♭ in C7.
    const root = name.match(/^[A-G]#?/)[0];
    const interval = (pc - sbParseChord(name).root + 12) % 12;
    // A diminished fifth or a double sharp needs a spelling the library
    // does not have. Fall back to the actual sounding pitch in those cases.
    if (interval===6) return pitchLabel(pc);
    const label = spellTone(root,pc);
    if (opt.names!=="solfege" && sbParseChord(label)?.root!==pc) return pitchLabel(pc);
    return label;
  }

  function render(name,shape,visible) {
    if (!$("cp-hear")) install();
    const panel = $("drill-diagram");
    const open = guitar==="bass" ? BASS_LOW : OPEN_STRINGS;
    const strings = shape.frets.map((fret,i) => {
      const midi = fret===null ? null : open[i]+fret;
      return {midi,fret,number:open.length-i,finger:shape.fingers[i],
        tone:midi===null ? null : midi%12};
    });
    const notes = [...new Set(strings.map(s=>s.tone).filter(tone=>tone!==null))];
    const key = [guitar,name,chordPreset?.index ?? "",shape.frets.join()].join("/");
    if (round?.key!==key) round={key,turn:0};
    const target = notes[round.turn];
    const label = toneName(name,target);
    const matches = strings.filter(s=>s.tone===target);
    const feedback = $("cp-feedback");
    const position = s=>s.fret===null ? t("muted","không gảy") :
      s.fret===0 ? t("open","dây buông") : t("fret ","ngăn ")+s.fret;
    const stringName = s=>t("String ","Dây ")+s.number;
    const prompt = t("Tap a string that plays "+label+".","Chạm vào một dây phát ra nốt "+label+".");
    $("cp-task").textContent = t("Find the note","Tìm nốt");
    $("cp-pitch").textContent=label;
    $("cp-hear").setAttribute("aria-label",t("Hear ","Nghe nốt ")+label);
    $("cp-hear").onclick=()=>playNote(matches[0].midi);
    $("cp-next").textContent=t("Next note","Nốt tiếp theo");
    $("cp-next").disabled=notes.length===1;
    $("cp-next").onclick=()=>{
      round.turn=(round.turn+1)%notes.length;
      round.pick=null;
      render(name,shape,visible);
    };
    $("cp-tuning").textContent=t("Standard tuning","Lên dây chuẩn")+" · "+open.map(midi=>noteNames[midi%12]).join(" ");
    $("cp-key").textContent=t("○ Open   × Muted   ● Finger number","○ Dây buông   × Không gảy   ● Số ngón tay");
    panel.setAttribute("aria-label",name+" · "+prompt);
    const high=Math.max(...shape.frets);
    const first=high>4 ? Math.min(...shape.frets.filter(f=>f>0)) : 1;
    const rows=Math.max(4,high-first+1);
    panel.style.setProperty("--cp-rows",rows);
    panel.style.setProperty("--cp-count",strings.length);
    panel.classList.toggle("cp-nut",first===1);
    const ruler=el("div",{class:"cp-ruler","aria-hidden":"true"});
    for(let i=0;i<rows;i++) ruler.append(el("span",{text:first+i}));
    const ordered=opt.lefty ? [...strings].reverse() : strings;
    const buttons=ordered.map((s,i)=>{
      const attr = visible ? stringName(s)+" · "+position(s) : stringName(s);
      const neck=el("span",{class:"cp-neck"});
      const marker=el("span",{class:"cp-open"});
      if (visible) {
        if (s.fret===null) marker.textContent="×";
        else if (s.fret===0) marker.textContent="○";
        else {
          const dot=el("span",{class:"cp-finger",text:s.finger || "•"});
          dot.style.gridRow=s.fret-first+1;
          neck.append(dot);
        }
      }
      const number=el("span",{class:"cp-number",text:s.number});
      const button=el("button",{type:"button",class:"cp-string","data-string":s.number,"aria-label":attr,"aria-keyshortcuts":String(s.number),
        onclick:()=>{
          round.pick=s.number;
          showAnswer();
          if (s.midi!==null) playNote(s.midi);
          else if (context) hushAll();
        }},marker,neck,number);
      button.style.setProperty("--cp-width",(.9+.28*(s.number-1))+"px");
      if (!i) button.classList.add("cp-first");
      if (i===ordered.length-1) button.classList.add("cp-last");
      return button;
    });
    panel.replaceChildren(ruler,...buttons);
    function showAnswer() {
      const chosen=strings.find(s=>s.number===round.pick);
      const hit=chosen?.tone===target;
      buttons.forEach((button,i)=>{
        const s=ordered[i];
        const picked=s===chosen;
        const state=!chosen ? "" : picked ? (hit?"right":"wrong") : s.tone===target ? "hint" : "";
        button.dataset.result=state;
        const answer=state==="right"?"✓":state==="wrong"?"×":state==="hint"?"○":"";
        button.lastElementChild.textContent=answer ? answer+" "+s.number : s.number;
      });
      feedback.dataset.result=!chosen ? "" : hit ? "right" : "wrong";
      if (!chosen) { feedback.textContent=prompt;return; }
      const num=chosen.number;
      const where=position(chosen);
      if (hit) {
        const also=matches.filter(s=>s!==chosen).map(s=>s.number).join(", ");
        feedback.textContent=t("Yes! String "+num+" · "+where+" plays "+label+".",
          "Đúng rồi! Dây "+num+" · "+where+" là nốt "+label+".")+
          (also?t(" Also on "+(matches.length>2?"strings ":"string ")+also+"."," Còn có ở dây "+also+" nữa."):"");
      } else {
        const actual=chosen.midi===null ? t("String "+num+" is muted here.","Thế này không gảy dây "+num+".") :
          t("String "+num+" · "+where+" plays ","Dây "+num+" · "+where+" là nốt ")+toneName(name,chosen.tone)+".";
        const fix=matches[0];
        feedback.textContent=actual+" "+t("Try string "+fix.number+" · "+position(fix)+" for "+label+".",
          "Thử dây "+fix.number+" · "+position(fix)+" để lấy nốt "+label+" nhé.");
      }
    }
    showAnswer();
  }
  return {render};
})();
