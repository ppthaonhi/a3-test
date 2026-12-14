// Tuner practice uses the same open strings, sound and tuning as the tuner.
const earTrainer = (() => {
  const size = 10;
  const copy = (en, vi) => language === "en" ? en : vi;
  let mode = "string", key, questions, number, best, score, chosen, heard, playing, courses;
  let listeningSince = null, roundMs = 0;
  const current = () => questions[number];
  const finished = () => number === size - 1 && chosen !== null;

  // Time starts with playback and stops on an answer, a replay or leaving
  // this question. Don't count a long idle tab as active listening.
  function pauseClock() {
    if (listeningSince === null) return;
    const ms = Math.min(60000, Math.round(performance.now() - listeningSince));
    listeningSince = null;
    if (ms <= 0 || !key?.startsWith(profileKey("tuner:best:"))) return;
    roundMs += ms;
    recordDaily(day => { day.earMs = (day.earMs || 0) + ms; });
  }

  function resumeClock() {
    if (activePage === "ear-training" && !document.hidden && !tempoTour.open && !$("theory-panel").open && chosen === null &&
        (playing || heard) && listeningSince === null) listeningSince = performance.now();
  }

  function bestKey(type, count, id, drill) {
    // The first release used unnumbered keys for six-string guitar and four-string bass.
    const instrument = count === guitars[type].notes.length ? type : type + ":" + count;
    return profileKey(["tuner", "best", instrument, id, drill].join(":"));
  }

  function mergeHistory(...lists) {
    const byId = new Map();
    for (const list of lists) {
      if (!Array.isArray(list)) continue;
      for (const row of list) {
        if (!row?.id || !Number.isFinite(row.at) || !Number.isInteger(row.score) ||
            row.score < 0 || row.score > size) continue;
        byId.set(row.id, row);
      }
    }
    return [...byId.values()].sort((a,b) => b.at - a.at);
  }

  function stats(since) {
    const rows = mergeHistory(preferences.read(profileKey("ear-history"), []));
    const recent = rows.filter(row => row.at >= since);
    const record = rows.reduce((top,row) => !top || row.score >= top.score ? row : top, null);
    // Older releases stored only the highest score for each setup, without a date.
    let high = record?.score ?? null;
    for (const type of HS_ORDER) for (const count of countsFor(type)) {
      for (const [id] of tuningFamily(type)[count]) for (const drill of ["string", "pitch"]) {
        const saved = preferences.read(bestKey(type, count, id, drill), null);
        if (Number.isInteger(saved) && (high === null || saved > high)) high = saved;
      }
    }
    const hits = recent.reduce((sum,row) => sum + row.score, 0);
    return {size, high, at:record?.score === high ? record.at : null, rounds:recent.length,
      accuracy:recent.length ? Math.round(100 * hits / (size * recent.length)) : null, recent:recent.slice(0,3)};
  }

  function saveRound() {
    const [tuning,,notes] = tuningNow();
    const at = Date.now();
    const row = {id:crypto.randomUUID?.() ?? at + "-" + Math.random(), at, mode, score, ms:roundMs,
      instrument:guitar, strings:notes.length, tuning};
    const historyKey = profileKey("ear-history");
    preferences.save(historyKey, mergeHistory([row], preferences.read(historyKey, [])));
    best = Math.max(score, preferences.read(key, 0));
    preferences.save(key, best);
  }

  function newRound() {
    stop();
    questions = [];
    while (questions.length < size) {
      const order = shuffle(courses.map((_, i) => i));
      if (order[0] === questions.at(-1)?.index) order.push(order.shift());
      for (const index of order) {
        questions.push({index, answer:mode === "string" ? index : pick([-1, 1])});
        if (questions.length === size) break;
      }
    }
    score = number = roundMs = 0;
    chosen = null;
    heard = false;
  }

  function stop() {
    pauseClock();
    if (playing) hushAll();
    playing = false;
    $("ear-listen").classList.remove("playing");
  }

  function listen() {
    stop();
    if (!volumeLevel()) {
      $("ear-feedback").textContent = copy("Turn up the volume in Ear Training settings.", "Tăng âm lượng trong cài đặt luyện tai nhé.");
      return;
    }
    const now = soundContext().currentTime + .025;
    const {index, answer} = current();
    // In a 12-string course the second string carries the main pitch.
    const strings = courses[index].strings;
    const main = strings.at(-1);
    const notes = mode === "string"
      ? strings.map(i => playStringVoice(i, now, 1.05, 0, 1 / strings.length))
      : [playStringVoice(main, now, .58), playStringVoice(main, now + .87, .7, answer * 50)];
    playing = true;
    resumeClock();
    $("ear-listen").classList.add("playing");
    for (const voice of notes) {
      liveVoices.add(voice);
      voice.source.onended = () => {
        if (!liveVoices.delete(voice) || voice !== notes.at(-1)) return;
        playing = false;
        heard = true;
        $("ear-listen").classList.remove("playing");
        update();
      };
    }
    if (!heard) recordStringPractice(main);
    if (mode === "string") heard = true;
    update();
  }

  function answerWith(value) {
    if (!heard || chosen !== null) return;
    pauseClock();
    chosen = value;
    if (value === current().answer) score++;
    if (finished()) saveRound();
    update();
    $("ear-next").focus({preventScroll:true});
  }

  function next() {
    if (chosen === null) return;
    if (finished()) newRound();
    else {
      number++;
      chosen = null;
      heard = false;
    }
    $("ear-listen").focus({preventScroll:true});
    listen();
  }

  // Open-string names stay hidden until the learner chooses a string.
  function buildBoard() {
    const board=$("ear-board"), answers=$("ear-answers"), pitch=mode==="pitch";
    const neck=el("div",{class:"ear-neck"});
    if(pitch) {
      document.querySelector("#ear-training .ear-listening").append(answers);
      answers.replaceChildren(choice(-1,copy("Lower","Thấp hơn"),"♭ Flat"),choice(1,copy("Higher","Cao hơn"),"♯ Sharp"));
    }
    const lanes=pitch?el("div",{"aria-hidden":"true",class:"ear-reference"}):answers;
    lanes.replaceChildren(...courses.map(({strings,label},i)=>{
      const number=courses.length-i;
      const attrs=pitch?{}:{type:"button","data-answer":i,"aria-label":label,
        "aria-keyshortcuts":number,onclick:()=>answerWith(i)};
      const gauge=(guitar==="bass"?4.8:3.6)-i*.34;
      return el(pitch?"div":"button",{...attrs,class:"ear-lane",
        style:"--gauge:"+gauge+"px;grid-column:"+(opt.lefty?number:i+1)},
        ...strings.map(()=>el("i",{"aria-hidden":"true"})), el("b",{text:number}),
        el("small"), el("span",{"aria-hidden":"true"}));
    }));
    neck.style.setProperty("--courses",courses.length);
    neck.append(lanes);
    board.replaceChildren(neck);
  }

  function updateBoard() {
    const graded=chosen!==null, pitch=mode==="pitch";
    const board=$("ear-board");
    const reference=pitch && (heard || playing || graded);
    const show=graded || reference;
    board.querySelectorAll(".ear-lane").forEach((lane,i)=>{
      const answer=graded ? current().answer : null;
      const result=pitch ? (reference && i===current().index ? "source":"") :
        i===answer?"right":i===chosen?"wrong":"";
      lane.dataset.mark=result;
      lane.querySelector("small").textContent=show ? courses[i].pitch.replace("/", "\n") : "";
      if (!pitch) {
        lane.setAttribute("aria-label",courses[i].label+(show?" · "+courses[i].pitch:""));
      }
    });
  }

  function feedback() {
    if (chosen === null) {
      if (!heard && !playing) return copy("Press play to start.", "Bấm nghe để bắt đầu.");
      if (!heard) return copy("Listen for the second note…", "Nghe kỹ âm thứ hai nhé…");
      if(mode==="string") return courses[0].strings.length===2 ?
        copy("Choose a numbered pair.", "Chọn một cặp dây theo số nhé.") :
        copy("Choose a numbered string.", "Chọn một dây theo số nhé.");
      return copy("Listen again as often as you like.", "Cậu có thể nghe lại bao nhiêu lần tuỳ thích.");
    }
    const {index, answer} = current();
    const correct = answer === chosen;
    const result = mode === "string"
      ? courses[index].label + " · " + courses[index].pitch
      : (answer > 0 ? copy("Sharp · higher", "Cao hơn âm chuẩn") : copy("Flat · lower", "Thấp hơn âm chuẩn"));
    if (!correct && mode==="string") {
      const picked=courses[chosen], target=courses[index];
      return copy("You chose ","Cậu chọn ")+picked.label.toLowerCase()+" ("+picked.pitch+"). "+
        copy("You heard ","Âm mẫu là ")+target.label.toLowerCase()+" ("+target.pitch+").";
    }
    return (correct ? copy("Correct! ", "Đúng rồi! ") : copy("Answer · ", "Đáp án · ")) + result;
  }

  function update() {
    const graded = chosen !== null;
    $("ear-count").textContent = (number + 1) + " / " + size;
    [...$("ear-steps").children].forEach((step, i) => {
      step.classList.toggle("current", i === number && !graded);
      if (i === number && graded) step.dataset.result = chosen === current().answer ? "right" : "wrong";
      else if (i >= number) delete step.dataset.result;
    });
    $("ear-listen").dataset.replay = String(heard || playing);
    $("ear-play-label").textContent = heard || playing ? copy("Listen again", "Nghe lại") :
      mode === "pitch" ? copy("Play both notes", "Nghe hai âm") :
      courses[0].strings.length === 2 ? copy("Play pair", "Nghe cặp dây") : copy("Play note", "Nghe nốt");
    for (const button of $("ear-answers").children) {
      const value = Number(button.dataset.answer);
      button.disabled = !heard || graded;
      const result = !graded ? "" : value === current().answer ? "right" : value === chosen ? "wrong" : "";
      button.dataset.result = result;
      button.lastChild.textContent = result === "right" ? "✓" : result === "wrong" ? "×" : "";
    }
    updateBoard();
    $("ear-feedback").textContent = feedback();
    $("ear-score").textContent = (finished() ? copy("Final score", "Kết quả") : copy("Score", "Điểm")) + " " + score + "/" + size;
    $("ear-best").textContent = copy("Best", "Kỷ lục") + " " + (best === null ? "—" : best + "/" + size);
    $("ear-next").disabled = !graded;
    $("ear-next").textContent = finished() ? copy("Play again", "Chơi lại") : copy("Next", "Câu tiếp");
  }

  function choice(value, title, hint) {
    return el("button", {type:"button", "data-answer":value, onclick:() => answerWith(value)},
      el("strong", {text:title}), el("small", {text:hint}), el("span", {"aria-hidden":"true"}));
  }

  function render() {
    const [id, name, notes] = tuningNow();
    const paired = notes.length === 12;
    const count = paired ? 6 : notes.length;
    courses = Array.from({length:count}, (_, i) => {
      const strings = paired ? [i * 2, i * 2 + 1] : [i];
      const pitch = strings.map(index => tunerName(notes[index])).join("/");
      const label = (paired ? copy("Pair ", "Cặp ") : copy("String ", "Dây ")) + (count - i);
      return {strings, pitch, label};
    });
    const nextKey = bestKey(guitar, notes.length, id, mode);
    if (key !== nextKey) {
      newRound();
      key = nextKey;
    }
    best = preferences.read(key, null);
    resumeClock();
    $("ear-guitar").value = guitar;
    syncStringSelectors();
    $("ear-tuning").replaceChildren(...tuningSet().map(([id, name]) => el("option", {value:id, text:tr(name)})));
    $("ear-tuning").value = id;
    syncVolume();
    $("ear-instrument").textContent = HS_NAMES[guitar] + " · " + stringLabel(notes.length) + " · " + tr(name);
    for (const button of $("ear-modes").children) button.setAttribute("aria-pressed", String(button.dataset.drill === mode));
    $("ear-question").textContent = mode === "pitch"
      ? copy("Is the second note higher or lower?", "Âm thứ hai cao hay thấp hơn?")
      : paired ? copy("Which pair did you hear?", "Cậu vừa nghe cặp dây nào?")
      : copy("Which string did you hear?", "Cậu vừa nghe dây nào?");
    buildBoard();
    update();
  }

  function guideSteps() {
    const paired = courses[0].strings.length === 2;
    const pitch = mode === "pitch";
    const play = pitch ? {
      en:["Listen for the change", paired
        ? "You’ll hear the main string of a pair twice. The first note is in tune. Listen for a small change in the second."
        : "Play both notes. The first is in tune. Listen for a small change in the second. Replay as often as you like."],
      vi:["Nghe sự thay đổi", paired
        ? "Cậu sẽ nghe dây chính của một cặp vang hai lần. Âm đầu là âm chuẩn. Nghe kỹ xem âm thứ hai thay đổi thế nào nhé."
        : "Bấm Nghe hai âm. Âm đầu là âm chuẩn. Nghe kỹ sự thay đổi ở âm thứ hai. Cậu có thể nghe lại tuỳ thích."]
    } : paired ? {
      en:["Listen to a pair", "On a 12-string guitar, two strings sound together. They may play the same note or be an octave apart. Replay the pair as often as you like."],
      vi:["Nghe một cặp dây", "Đàn 12 dây có 6 cặp. Hai dây trong một cặp vang cùng lúc, có thể cùng cao độ hoặc cách nhau một quãng tám. Cậu cứ nghe lại tuỳ thích."]
    } : {
      en:["Play the note", "Press Play to hear one open string. Hum the note, then listen again as often as you like. You don’t need a microphone."],
      vi:["Nghe nốt mẫu", "Bấm Nghe nốt để nghe một dây buông. Thử ngân theo rồi nghe lại tuỳ thích. Cậu không cần bật mic."]
    };
    const answer = pitch ? {
      en:["Compare the two notes", "Wait for both notes to finish. Choose Lower (♭) if the second note goes down, or Higher (♯) if it goes up."],
      vi:["So sánh hai âm", "Nghe hết cả hai âm. Nếu âm thứ hai trầm hơn âm đầu, chọn Thấp hơn (♭). Nếu bổng hơn, chọn Cao hơn (♯)."]
    } : paired ? {
      en:["Pick the pair", "Tap a pair on the board or press 1–6. Both notes will appear after you choose."],
      vi:["Chọn cặp dây", "Chọn cặp dây trên bảng hoặc dùng phím 1–6. Sau khi chọn, cậu sẽ thấy tên cả hai nốt trong mỗi cặp."]
    } : {
      en:["Pick the string", "Tap a string on the board or press its number key. Try humming the note once before you choose."],
      vi:["Chọn dây", "Chạm vào dây trên bảng hoặc nhấn phím số của dây. Thử ngân theo nốt một lần trước khi chọn nhé."]
    };
    return [
      {
        target:"#ear-modes",
        en:["Choose an exercise", "In Open strings, identify the string you hear. In Sharp or flat, compare two notes. Switching exercises starts a new round."],
        vi:["Chọn bài luyện tai", "Ở bài Nhận biết dây, cậu đoán dây vừa nghe. Ở bài Cao hay thấp hơn, cậu so sánh hai âm. Đổi bài sẽ bắt đầu lượt mới."]
      },
      {
        target:"#ear-settings",
        en:["Set up your instrument", "Adjust the volume here. Presets opens your tuning library. Switching instruments, string counts or tunings starts a new round."],
        vi:["Chọn đàn và âm lượng", "Chỉnh âm lượng ở đây. Mở Cài đặt sẵn để xem thư viện lên dây. Đổi đàn, số dây hoặc kiểu lên dây sẽ bắt đầu lượt mới."]
      },
      {
        target:"#ear-board",
        en:["Read the fretboard", pitch
          ? "The highlighted string is your reference. Listen for how the pitch changes on that same string."
          : "The numbers match your strings. Pitch names stay hidden until you answer. Look for the check mark to see which one you heard."],
        vi:["Nhìn bảng dây đàn", pitch
          ? "Dây được tô sáng là dây mẫu. Nghe xem cao độ thay đổi thế nào trên cùng dây đó."
          : "Các số tương ứng với dây đàn. Tên nốt hiện ra sau khi cậu chọn. Dấu tích chỉ dây vừa nghe."]
      },
      {target:"#ear-listen", ...play},
      {target:"#ear-answers", ...answer},
      {
        target:"#ear-training .ear-result",
        en:["Check your score", "Check the answer, then press Next or N. Finish all " + size + " questions to save your score in Settings → Stats."],
        vi:["Xem kết quả", "Xem đáp án rồi bấm Câu tiếp hoặc phím N. Sau " + size + " câu, điểm của cậu tự lưu trong Cài đặt → Thống kê."]
      }
    ];
  }

  function syncVolume() {
    $("ear-volume").value = volumeLevel();
    $("ear-volume-value").textContent = Math.round(volumeLevel() * 100) + "%";
  }

  function pauseForGuide(dialog) {
    pauseClock();
    dialog.addEventListener("close", resumeClock, {once:true});
  }

  function init() {
    Object.assign(translations, {
      "Luyện tai":"Ear Training", "Hướng dẫn luyện tai":"Ear Training guide", "Cài đặt luyện tai":"Ear Training settings",
      "Nhận biết dây":"Open strings", "Cao hay thấp hơn":"Sharp or flat"
    });
    const board=el("div",{id:"ear-board"});
    document.querySelector("#ear-training .ear-listening").after(board);
    document.addEventListener("keydown",event=>{
      if (activePage!=="ear-training" || mode!=="string" || event.defaultPrevented || event.isComposing ||
          !heard || chosen!==null || event.repeat || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey ||
          !/^[1-7]$/.test(event.key) || event.target.closest?.("input,textarea,select,[contenteditable=true]") ||
          document.querySelector("dialog[open]")) return;
      const i=courses.length-Number(event.key);
      if (i<0) return;
      event.preventDefault();
      answerWith(i);
    });
    $("ear-steps").replaceChildren(...Array.from({length:size}, () => el("span")));
    for (const button of $("ear-modes").children) button.onclick = () => {
      if (mode === button.dataset.drill) return;
      mode = button.dataset.drill;
      render();
    };
    $("ear-tuning").onchange = event => selectTuning(event.target.value);
    $("ear-volume").oninput = event => {
      $("volume").value = event.target.value;
      $("volume").dispatchEvent(new Event("input"));
      syncVolume();
      update();
    };
    $("ear-guide").onclick = event => {
      pauseForGuide(tempoTour);
      startToolGuide(event.currentTarget, guideSteps());
    };
    $("ear-listen").onclick = listen;
    $("ear-next").onclick = next;
    document.addEventListener("visibilitychange", () => document.hidden ? pauseClock() : resumeClock());
    addEventListener("pagehide", pauseClock);
  }

  return {init, render, stop, stats, mergeHistory, pauseForGuide};
})();
