"use strict";

// The moving playhead shows activity. The caption tracks actual scanner stages.
function scanIllustration() {
  return el("div",{class:"sheet-loading","aria-hidden":"true",html:`
    <svg viewBox="0 0 248 90" focusable="false">
      <path class="score-corners" d="M5 21V13Q5 7 11 7H24 M224 7H237Q243 7 243 13V21 M5 69V77Q5 83 11 83H24 M224 83H237Q243 83 243 77V69"/>
      <path class="score-staff" d="M18 29H230 M18 38H230 M18 47H230 M18 56H230 M18 65H230 M20 29V65 M126 29V65 M225 29V65 M230 29V65"/>
      <g class="score-notes">
        <path d="M44 54V26L74 21V50 M105 45V16 M155 50V22L186 27V55 M201 42V72"/>
        <path class="note-beams" d="M44 28L74 23 M155 24L186 29"/>
        <ellipse cx="39" cy="56" rx="6.5" ry="4.4" transform="rotate(-20 39 56)"/>
        <ellipse cx="69" cy="51.5" rx="6.5" ry="4.4" transform="rotate(-20 69 51.5)"/>
        <ellipse cx="100" cy="47" rx="6.5" ry="4.4" transform="rotate(-20 100 47)"/>
        <ellipse cx="150" cy="51.5" rx="6.5" ry="4.4" transform="rotate(-20 150 51.5)"/>
        <ellipse cx="181" cy="56" rx="6.5" ry="4.4" transform="rotate(-20 181 56)"/>
        <ellipse cx="206" cy="42.5" rx="6.5" ry="4.4" transform="rotate(-20 206 42.5)"/>
      </g>
      <g class="score-reader">
        <rect x="1" y="14" width="32" height="62" rx="9"/>
        <path d="M17 12V78"/>
        <circle cx="17" cy="12" r="3"/><circle cx="17" cy="78" r="3"/>
      </g>
    </svg>`});
}

// A normal upload is saved by the viewer and always asks before applying.
// A one-off scan stays in memory and uses only unambiguous readings.
function initSheetImport({panel,copy,validate,instrument,activePageFile}) {
  const card = el("section",{id:"sheet-import",hidden:"","aria-labelledby":"sheet-prompt"});
  const file = el("input",{type:"file",id:"scan-file",accept:"image/jpeg,image/png,image/webp",hidden:""});
  const body = el("div",{class:"scan-body"});
  card.append(file,body);

  let controller;
  const forChords = () => toolForRoute(activePage) === "chords";
  const hint = () => forChords() ? copy("Read printed chord symbols without saving or displaying the image.",
    "Đọc tên hợp âm in trên bản nhạc mà không lưu hay hiển thị ảnh.") : copy("Set BPM and meter without saving or displaying the image.",
    "Đặt BPM và số chỉ nhịp mà không lưu hay hiển thị ảnh.");
  const pick = () => file.click();
  const speed = () => activePage === "speed";
  const target = () => speed() ? copy("Speed Trainer","Luyện tốc độ") : "Tempo";
  const summary = values => [values.bpm && values.bpm + " BPM", values.meter].filter(Boolean).join(" · ");
  const caption = text => el("p",{text});
  const action = (id,text,onclick,primary=false) => el("button",{
    id,type:"button",class:primary ? "set-btn" : "sheet-secondary",text,onclick
  });
  const actions = (...buttons) => el("div",{class:"scan-actions"},...buttons);
  function reset() {
    controller?.abort();
    controller = null;
    card.hidden = true;
    body.replaceChildren();
    panel.classList.remove("scan-open");
  }
  function show(title,...content) {
    card.hidden = false;
    panel.classList.add("scan-open");
    const heading = el("h3",{id:"sheet-prompt",text:title,tabindex:"-1"});
    body.replaceChildren(heading,...content);
    card.scrollTop = 0;
    heading.focus({preventScroll:true});
  }
  function back() {
    reset();
    const scan = $("sheet-scan");
    (scan.hidden ? $("sheet-choose") : scan).focus({preventScroll:true});
  }
  function options() {
    show(forChords() ? copy("Scan chords","Quét hợp âm") : copy("Scan tempo and meter","Quét tốc độ và số chỉ nhịp"),
      action("scan-current",copy("Scan this page","Quét trang này"),()=>scanPage(false),true),
      action("scan-another",forChords() ? copy("Scan another image","Quét ảnh khác") :
        copy("Scan & apply another image","Quét và áp dụng từ ảnh khác"),pick),
      caption(hint()),action("scan-back",copy("Back","Quay lại"),back));
  }
  function undoSnapshot() {
    const plan = {...speedConfig}, previous = speedResult;
    const original = {bpm:clampBpm(bpm.value),meter:tempoAccents.signature()};
    return () => {
      if (sheetSettingsLocked()) return false;
      if (tempoAccents.signature() !== original.meter) {
        $("meter").value = original.meter.replace(/\/4$/,"");
        $("meter").dispatchEvent(new Event("change",{bubbles:true}));
      }
      if (speed()) {
        updateSpeedPlan({start:plan.start,target:plan.target,meter:plan.meter});
        speedResult = previous;
        renderSpeed();
      } else {
        setBpm(original.bpm);
        if (speedConfig.meter !== plan.meter) updateSpeedPlan({meter:plan.meter});
      }
      return true;
    };
  }
  function apply(values,description,quick) {
    const undo = undoSnapshot();
    if (!applySheetSettings(values)) return false;
    if (!quick) {
      back();
      return true;
    }
    const result = caption(description);
    const done = action("scan-done",copy("Done","Xong"),()=>panel.close(),true);
    const revert = action("scan-undo",copy("Undo","Hoàn tác"),()=>{
      if (undo()) {
        show(copy("Previous settings restored","Đã khôi phục cài đặt cũ"),done);
      } else result.textContent = lockedHint();
    });
    show(copy("Applied to ","Đã áp dụng cho ")+target(),
      el("strong",{class:"scan-summary",text:summary(values)}),result,actions(revert,done));
    return true;
  }
  const lockedHint = () => copy("Stop Speed Trainer before applying settings.","Dừng bài luyện tốc độ trước khi áp dụng.");
  function reviewChords(marks,quick,initial,details) {
    const chosen = instrument.value;
    const sequence = el("textarea",{id:"scan-chords",rows:2,spellcheck:"false",autocapitalize:"off",
      autocomplete:"off",placeholder:"C   G   Am   F","aria-describedby":"scan-chord-status"});
    sequence.value = marks.chords.join("  ");
    const decline = action("scan-skip",quick ? copy("Cancel","Hủy") : copy("View only","Chỉ xem"),back);
    const include = el("input",{id:"scan-include-tempo",type:"checkbox"});
    const tempo = summary(initial);
    const rhythm = tempo && el("label",{class:"scan-include"},include,copy("Use in Tempo","Dùng cho Tempo")+" · "+tempo);
    const feedback = el("p",{id:"scan-chord-status",role:"status"});
    const count = el("span",{});
    const field = el("label",{class:"scan-sequence"},
      el("span",{},copy("Chord sequence","Chuỗi hợp âm"),count),sequence);
    let names = [];
    const skipUnsupported = el("input",{type:"checkbox",id:"scan-skip-unsupported"});
    const skipLabel = el("label",{class:"scan-include"},skipUnsupported,
      copy("Skip unsupported chords","Bỏ qua hợp âm chưa hỗ trợ"));
    const accept = action("scan-apply",copy("Apply","Áp dụng"),()=>{
      if (include.checked && !applySheetSettings(initial)) {
        feedback.textContent = lockedHint();
        return;
      }
      if (names.length && !applySheetChords(names,chosen)) {
        feedback.textContent = copy("Check the chord names and try again.","Kiểm tra lại tên hợp âm rồi thử lại nhé.");
        return;
      }
      if (quick) {
        panel.close();
        $("sheet-toggle").focus({preventScroll:true});
      } else back();
    },true);
    function update() {
      const tokens = sequence.value.trim().split(/[\s,|·;]+/).filter(Boolean);
      const matched = tokens.map(name=>matchSheetChord(name,chosen));
      const missing = [...new Set(tokens.filter((_,i)=>!matched[i]))];
      names = matched.filter(Boolean);
      skipLabel.hidden = !missing.length || !names.length;
      count.textContent = tokens.length || "";
      feedback.textContent = missing.length ? copy("Edit or remove unsupported chords","Sửa hoặc bỏ hợp âm chưa hỗ trợ") +
        " · " + missing.join(", ") : "";
      accept.disabled = (missing.length > 0 && (skipLabel.hidden || !skipUnsupported.checked)) ||
        (!names.length && !include.checked);
    }
    sequence.oninput = () => { skipUnsupported.checked = false; update(); };
    skipUnsupported.onchange = include.onchange = update;
    update();
    const title = marks.chords.length ? copy("Chords for ","Hợp âm cho ")+HS_NAMES[chosen] :
      copy("No chord symbols found","Chưa tìm thấy tên hợp âm");
    const prompt = marks.chords.length ? copy("Check the order and edit any misread chords.",
      "Kiểm tra thứ tự và sửa các hợp âm bị đọc nhầm.") :
      copy("Use a page with printed chords like Am and G7, or type them below.",
        "Chọn ảnh có ghi tên hợp âm như Am, G7 hoặc nhập bên dưới.");
    show(title,caption(prompt),field,feedback,skipLabel,rhythm,caption(details.join(" ")),actions(decline,accept));
  }
  function review(marks,quick,multiple) {
    const meters = sheetMeterOptions();
    const meter = meters.includes(marks.meter) ? marks.meter : null;
    const unsupported = !!marks.meter && !meter;
    const details = [];
    if (multiple) details.push(copy("Scanned the first page.","Đã quét trang đầu tiên."));
    let detected = marks.bpm;
    // DOOME counts individual eighth notes for /8 meters. Convert only
    // when the printed metronome beat unit is actually identifiable.
    if (marks.unit && detected) {
      const denominator = (meter || (speed() ? tempoAccents.signature(speedConfig.meter) : tempoAccents.signature())).split("/")[1];
      const pulse = {"dotted-quarter":3,quarter:2,eighth:1}[marks.unit];
      const scaled = detected * pulse * Number(denominator)/8;
      if (scaled !== detected) {
        const note = {"dotted-quarter":"♩.",quarter:"♩",eighth:"♪"}[marks.unit];
        const label = note + " = " + detected;
        detected = scaled >= 30 && scaled <= 300 && Number.isInteger(scaled) ? scaled : null;
        details.push(label + (detected ? copy(" counted in "," tính theo ") + "1/" + denominator + "." :
          copy(" can’t be represented exactly here."," không thể quy đổi chính xác ở đây.")));
      }
    }
    if (unsupported) details.push(marks.meter+copy(" isn’t available in "," chưa được hỗ trợ ở ")+target()+".");
    const initial = {bpm:detected,meter};
    if (marks.chords) {
      if (marks.review && (detected || meter)) details.push(copy("Check the tempo and meter before applying.",
        "Kiểm tra lại tốc độ và số chỉ nhịp trước khi áp dụng."));
      return reviewChords(marks,quick,initial,details);
    }
    if (!detected && !meter) details.push(copy("Try a clear crop of the first staff, or fill in the values below.",
      "Thử ảnh rõ phần đầu khuông nhạc hoặc điền thông số bên dưới."));
    else if (!detected) details.push(copy("BPM stays unchanged.","Giữ nguyên BPM."));
    else if (!meter) details.push(copy("The meter stays unchanged.","Giữ nguyên số chỉ nhịp."));
    if (speed()) details.push(copy("BPM sets the starting speed.","BPM là tốc độ bắt đầu."));
    if (marks.review) details.push(copy("Please check the reading.","Kiểm tra lại kết quả quét nhé."));
    if (quick && !marks.review && !unsupported && (detected || meter) && apply(initial,details.join(" "),true)) return;

    const keep = copy("Keep current","Giữ nguyên");
    const bpmField = el("input",{id:"scan-bpm",type:"number",inputmode:"numeric",min:bpm.min,max:bpm.max,
      placeholder:keep,value:detected ?? ""});
    const meterField = el("select",{id:"scan-meter"},new Option(keep,""),...meters.map(key=>new Option(key,key)));
    meterField.value = meter || "";
    const fields = el("div",{class:"scan-fields"},el("label",{}, "BPM",bpmField),
      el("label",{},copy("Time signature","Số chỉ nhịp"),meterField));
    const feedback = caption(sheetSettingsLocked() ? lockedHint() : "");
    feedback.setAttribute("role","status");
    const accept = action("scan-apply",copy("Apply","Áp dụng"),()=>{
      if (!bpmField.reportValidity()) return;
      if (!apply({bpm:bpmField.value ? Number(bpmField.value) : null,meter:meterField.value || null},"",quick))
        feedback.textContent = lockedHint();
    },true);
    const update = () => { accept.disabled = !bpmField.value && !meterField.value; };
    bpmField.oninput = meterField.onchange = update;
    update();
    const decline = action("scan-skip",quick ? copy("Cancel","Hủy") : copy("View only","Chỉ xem"),back);
    const title = detected || meter ? copy("Use these settings in ","Dùng thông số này cho ")+target()+"?" :
      copy("No clear markings found","Chưa đọc được thông số");
    show(title,caption(details.join(" ")),fields,feedback,actions(decline,accept));
  }

  async function run(input,quick,multiple=false) {
    reset();
    const task = new AbortController();
    controller = task;
    const cancel = action("scan-cancel",quick ? copy("Cancel","Hủy") : copy("View only","Chỉ xem"),back);
    const chords = forChords();
    const phase = el("p",{role:"status"});
    const stages = {
      prepare:copy("Preparing the image…","Đang chuẩn bị ảnh…"),
      load:copy("Loading the scanner…","Đang tải bộ đọc bản nhạc…"),
      rhythm:copy("Reading tempo and meter…","Đang đọc tốc độ và số chỉ nhịp…"),
      chords:copy("Reading chord symbols…","Đang đọc tên hợp âm…")
    };
    const onStage = stage => { phase.textContent = stages[stage]; };
    onStage("prepare");
    show(copy("Scanning your music","Đang quét bản nhạc"),scanIllustration(),phase,cancel);
    const current = () => panel.open && controller === task;
    let timeout;
    try {
      if (quick && !await validate(input)) {
        if (current()) show(copy("Choose another image","Chọn ảnh khác"),
          caption(copy("Use a JPG, PNG or WebP up to 15 MB.","Dùng ảnh JPG, PNG hoặc WebP tối đa 15 MB.")),cancel);
        return;
      }
      if (!current()) return;
      const limit = new Promise((resolve,reject) => {
        timeout = setTimeout(()=>reject(new Error("scan-timeout")),30000);
        task.signal.addEventListener("abort",()=>reject(task.signal.reason),{once:true});
      });
      const result = await Promise.race([scanSheetMusic(input,task.signal,{chords,onStage}),limit]);
      if (current()) review(result,quick,multiple);
    } catch {
      if (!current()) return;
      task.abort();
      show(copy("Couldn’t scan this image","Không quét được ảnh này"),
        caption(copy("Settings haven’t changed. Check your connection and try again.",
          "Cài đặt vẫn giữ nguyên. Hãy kiểm tra kết nối và thử lại.")),
        actions(cancel,action("scan-retry",copy("Try again","Thử lại"),()=>run(input,quick,multiple),true)));
    } finally { clearTimeout(timeout); }
  }
  function scanPage(multiple) {
    const current = activePageFile();
    if (current) run(current,false,multiple);
  }
  file.onchange = () => {
    const selected = file.files[0];
    file.value = "";
    if (selected && panel.open) run(selected,true);
  };
  return {card,options,pick,hint,reset,scanPage};
}
