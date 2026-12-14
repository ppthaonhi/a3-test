"use strict";

const learnBuddy = (() => {
  const t = (en,vn) => language === "vi" ? vn : en;
  const phrases = event => buddyPhrases(event,language==="vi");
  function line(event,mood="bong") {
    return bubble(phrases(event)[0],mood);
  }

  function bubble(text,mood="bong",{question=false,tips}={}) {
    const words = el(question?"h2":"p",{class:"sl-buddy-text",text});
    const panel = el("div",{class:"sl-bubble"},words);
    const card = el("div",{class:"sl-buddy","data-mood":mood},
      el("img",{src:"./assets/buddy/"+mood+".png",class:"sl-portrait",alt:"Bông",width:76,height:76}),panel);
    if (tips?.length) {
      const reply = el("p",{class:"sl-local-tip","aria-live":"polite"});
      const choices = el("div",{class:"sl-advice"});
      for (const tip of tips) {
        const option=el("button",{type:"button",text:tip.label,"aria-expanded":"false",onclick:()=>{
          const show=option.getAttribute("aria-expanded")==="false";
          for (const b of choices.children) b.setAttribute("aria-expanded",String(show && b===option));
          reply.textContent=show ? tip.text : "";
        }});
        choices.append(option);
      }
      panel.append(choices,reply);
    }
    return card;
  }

  function retryEvent(results,hits) {
    const errors = results.filter(beat=>!beat.hit);
    const main = ["early","late","choice","unclear","pitch"].find(kind=>
      errors.filter(beat=>beat.kind===kind).length > errors.length/2);
    return main || (hits===0 ? "zero" : "retry");
  }

  // Keep only the most recent score and best score for this exercise and
  // input method. A timing-only tap can't beat a mic or note-choice record.
  function feedback(item,i,{mode,score,results,goal,test,final}) {
    const total = results.length;
    const hits = results.filter(beat=>beat.hit).length;
    const history = item.practiceHistory ??= {};
    const key = i+"-"+mode;
    const earlier = history[key];
    const saved = item.passed[i];
    const comparable = saved && (saved.mic ? "mic" : saved.pads ? "pads" : "tap")===mode;
    const last = earlier?.last ?? (comparable ? saved.score : null);
    const best = earlier?.best ?? last;
    const passed = score>=goal;
    const record = best!=null && score>best;
    const improved = last!=null && score>last;
    const near = !passed && total>0 && Math.round(100*(hits+1)/total)>=goal;
    history[key] = {last:score,best:Math.max(score,best ?? 0)};
    let event;
    if (passed && final && !saved) event = "final";
    else if (passed && record) event = "record";
    else if (score===100) event = "perfect";
    else if (passed) event = test ? "chapter" : "pass";
    else if (improved) event = "improved";
    else if (near) event = "near";
    else event = retryEvent(results,hits);
    const lines = phrases(event);
    const choices = lines.filter(line=>line!==item.lastEncouragement);
    item.lastEncouragement = choices[Math.floor(Math.random()*choices.length)];
    const detail = last==null ? "" :
      (record ? t("New best","Kỷ lục mới") : t("Last try","Lần trước"))+" · "+
      (record ? best : last)+"% → "+score+"%";
    return {last,best,text:item.lastEncouragement,event,detail,hits};
  }

  return {bubble,line,feedback};
})();
