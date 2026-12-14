"use strict";

// The path is rebuilt from this device's chord sequence and practice settings.
// Feedback and the lesson path are calculated on this device.
const songLearn = (() => {
  let scope, library, current, plan, lessons, chapter, session, scan, tapEnabled, storageWarning;
  const vi = () => language === "vi";
  const t = (en,vn) => vi() ? vn : en;
  const node = (tag,text,cls) => el(tag,{text,class:cls});
  const line = (text,cls) => node("p",text,cls);
  const row = (...children) => el("div",{class:"sl-row"},...children);
  const button = (id,text,onclick,cls) => el("button",{id,type:"button",text,onclick,class:cls});
  const panel = (...children) => el("article",{class:"sl-panel"},...children);
  const actions = (...children) => el("div",{class:"sl-actions"},...children);
  const icon = (name) => {
    const path = {
      library:"M4 4v16M9 4v16M14 5l4-1 3 15-4 1z",
      upload:"M12 16V3m-5 5 5-5 5 5M4 14v5q0 2 2 2h12q2 0 2-2v-5",
      back:"M20 12H4m7-7-7 7 7 7", arrow:"m9 6 6 6-6 6", check:"m4 12 5 5 11-11",
      lock:"M6 10h12v11H6zM8 10V7a4 4 0 0 1 8 0v3", mic:"M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 10v1a7 7 0 0 0 14 0v-1m-7 8v4",
      screen:"M3 4h18v13H3zM12 17v3m-4 0h8", play:"M6 4l13 8-13 8z", test:"M7 4h10v5c0 9-10 9-10 0zM7 6H3q0 6 5 6m9-6h4q0 6-5 6m-4 4v4m-4 1h8",
      trash:"M4 6h16m-12 0V3h8v3M6 6l1 15h10l1-15m-8 4v7m4-7v7"
    }[name];
    return el("span",{class:"sl-icon","aria-hidden":"true",html:'<svg viewBox="0 0 24 24"><path d="'+path+'"/></svg>'});
  };
  function action(id,text,onclick,sign,cls) {
    const b = button(id,text,onclick,cls);
    b.prepend(icon(sign));
    return b;
  }
  function stop(keepPreview=false) {
    if (!keepPreview) deviceChecks.bindLesson(null,null);
    stopSample();
    scan?.abort();
    scan = null;
    session?.stop();
    session = null;
    tapEnabled = false;
    if (context) hushAll();
  }
  let exampleInstrument;
  const home = () => welcome(null,exampleInstrument);
  const savedButton = () => action("study-library",t("Saved","Đã lưu")+" ("+library.length+")",songs,"library");
  function show(content, view) {
    const lessonView = view==="intro" || view==="playing";
    stop(lessonView);
    if (lessonView) deviceChecks.bindLesson(current.song,content.querySelector(".sl-row"));
    const root = $("learn-root");
    root.dataset.screen = view;
    root.classList.toggle("sl-course",lessonView || view==="map" || view==="result");
    const nav = $("learn-nav");
    nav.replaceChildren();
    if (view!=="welcome") nav.append(action("study-home",t("Examples","Bài mẫu"),home,"back"));
    else if (library.length) nav.append(savedButton());
    const filter = $("learn-profile");
    const editingPath = ["map","intro","result"].includes(view);
    filter.dataset.toolSettings = editingPath ? "path" : "learn";
    filter.title = editingPath ? t("Path settings","Cài đặt lộ trình") : t("Player profile","Hồ sơ người chơi");
    filter.setAttribute("aria-label",filter.title);
    $("learn-guide").disabled = filter.disabled = ["playing","calculate","scan"].includes(view);
    if (storageWarning && ["result","map","library"].includes(view))
      content.append(line(t("Your browser could not save this change. It will last only for this visit.",
        "Trình duyệt chưa lưu được thay đổi. Dữ liệu mới chỉ giữ trong lần truy cập này."),"sl-alert"));
    root.replaceChildren(content);
    $("learn").scrollTop = 0;
    if (activePage === "learn") {
      const title = root.querySelector("h2");
      title?.setAttribute("tabindex","-1");
      title?.focus({preventScroll:true});
    }
  }
  function store() {
    preferences.save(scope,library);
    try { storageWarning = localStorage.getItem("doome-focus-file:"+scope) !== JSON.stringify(library); }
    catch { storageWarning = true; }
  }
  const signedIn = () => Boolean(cloudSession?.user?.id && cloudSession.access_token && profileSpace!=="guest");
  const inTrial = i => i>=0 && i<2 && lessons[i]?.chapter===0;
  const available = i => signedIn() || inTrial(i);
  const isDone = i => available(i) && !!current?.passed[i];
  const completed = () => Object.keys(current.passed).filter(i=>available(+i)).length;
  const trialComplete = () => !signedIn() && isDone(0) && isDone(1);
  const trialKey = "doome-continue-lesson";
  let pendingTrial, resumePath;

  function trialAuth(mode) {
    if (!trialComplete() || scope!=="song-study:v1:guest") return render();
    current.pathId ??= crypto.randomUUID();
    store();
    pendingTrial=current.pathId;
    try { sessionStorage.setItem(trialKey,pendingTrial); } catch {}
    setAuthMode(mode);
    location.hash="#/"+mode;
  }
  function pendingId() {
    try { return sessionStorage.getItem(trialKey) || pendingTrial; } catch { return pendingTrial; }
  }
  function clearTrial() {
    pendingTrial=null;
    try { sessionStorage.removeItem(trialKey); } catch {}
  }
  // A sign-in from the offer continues just that path. Never bind the entire
  // guest library to an unrelated login or share mutable scores across profiles.
  function acceptTrial() {
    const id=pendingId();
    if (!id || !signedIn()) return false;
    clearTrial();
    const guest=preferences.read("song-study:v1:guest",[]).find(item=>item.pathId===id);
    if (!guest?.passed[0] || !guest.passed[1]) return false;
    const key="song-study:v1:"+profileSpace;
    const saved=preferences.read(key,[]);
    const existing=saved.find(item=>item.pathId===id);
    const copy=existing || JSON.parse(JSON.stringify(guest));
    if (existing) {
      for (const i of [0,1]) {
        if (!existing.passed[i] || guest.passed[i].score>existing.passed[i].score)
          existing.passed[i]={...guest.passed[i]};
      }
    }
    preferences.save(key,[copy,...saved.filter(item=>item!==existing)]);
    resumePath=id;
    return true;
  }
  function trialOffer() {
    return el("section",{class:"sl-trial","aria-labelledby":"trial-title"},
      el("div",{},node("strong",t("Two lessons complete!","Cậu đã hoàn thành hai bài!")),
        el("p",{id:"trial-title",text:t("Sign in to continue this path from lesson 3.",
          "Đăng nhập để học tiếp từ bài thứ ba trong lộ trình này.")})),
      actions(button("study-sign-in",t("Sign in","Đăng nhập"),()=>trialAuth("signin"),"sl-main"),
        button("study-create-account",t("Create an account","Tạo tài khoản"),()=>trialAuth("signup"))));
  }
  const chapterName = n => t("Chapter ","Chương ")+(n+1);
  const labelMode = (mic,l,pads) => pads ? t("On screen","Trên màn hình") :
    !mic ? t("Timing only","Chỉ nhịp") : l.mode==="pulse" ? t("Mic · timing","Mic · nhịp") : "Mic";
  function openSong(item,course) {
    current = item;
    library = [item, ...library.filter(entry=>entry !== item)];
    prepareSheetShapes(item.song.chords,item.song.instrument);
    plan = course || buildLearnPlan(item.song,vi());
    lessons = plan.flatMap((part,n)=>{
      part.start = n ? plan[n-1].start+plan[n-1].lessons.length : 0;
      return part.lessons.map((lesson,k)=>({...lesson,chapter:n,number:k+1}));
    });
    item.total = lessons.length;
    store();
    chapter = signedIn() ? lessons[Math.min(completed(),lessons.length-1)].chapter : 0;
    if (resumePath && signedIn() && item.pathId===resumePath) {
      resumePath=null;
      if (completed()<lessons.length) return intro(completed());
    }
    map();
  }
  function render() {
    scope = "song-study:v1:"+profileSpace;
    library = preferences.read(scope,[]);
    // Only the sign-in handoff resumes a specific path automatically.
    const continuation = resumePath && signedIn() && library.find(item=>item.pathId===resumePath);
    if (continuation) return openSong(continuation);
    resumePath = null;
    current = null;
    welcome();
  }

  // Previews use the same guitar and local sound engine as the Chords tool.
  let sample;
  function stopSample() {
    if (!sample) return;
    clearTimeout(sample.timer);
    sample.reset();
    sample=null;
    hushAll();
  }
  // Browsing another instrument here does not change the tuner or the saved profile.
  function selectExamples(instrument) {
    const list=$("sl-tracks");
    if (!list || list.dataset.instrument===instrument) return;
    stopSample();
    $("sl-preview-status").textContent="";
    const sets={
      classic:[
        [t("Acoustic pop","Pop mộc"),["C","G","Am","F"],"4/4",88],
        [t("Gentle waltz","Valse nhẹ nhàng"),["G","D","Em","C"],"3/4",96],
        [t("Jazz turnaround","Vòng jazz"),["Dm7","G7","Cmaj7","Am7"],"4/4",76],
        [t("Folk picking","Rải dây folk"),["C","Am","Dm","G"],"4/4",84,"picking"],
        [t("6/8 ballad","Ballad nhịp 6/8"),["Em","C","G","D"],"6/8",132,"picking"],
        [t("Country two-step","Country hai phách"),["D","G","D","A"],"2/4",108,"two-step"]
      ],
      electric:[
        [t("Power chords","Hợp âm power"),["E5","G5","D5","A5"],"4/4",100,"power"],
        [t("Indie rock","Rock indie"),["D","A","Bm","G"],"4/4",118],
        [t("Funk offbeats","Funk lệch phách"),["Em7","A7","Dmaj7","Bm7"],"4/4",96,"offbeat"],
        [t("Muted rock","Rock chặn dây"),["A5","C5","G5","D5"],"4/4",116,"muted"],
        [t("Clean arpeggio","Rải hợp âm clean"),["Am","F","C","G"],"4/4",80,"picking"],
        [t("Blues shuffle","Blues nhịp shuffle"),["E7","A7","B7","E7"],"4/4",72,"shuffle"]
      ],
      bass:[
        [t("Steady roots","Nốt gốc đều phách"),["E","G","A","B"],"4/4",80],
        [t("Octave groove","Groove quãng tám"),["Am","Dm","G","C"],"4/4",104,[0,0,12,0]],
        [t("Blues in A","Blues giọng La"),["A7","D7","E7","A7"],"4/4",92,[0,7,9,7]],
        [t("Root and fifth","Nốt gốc và quãng 5"),["C","G","Am","F"],"4/4",92,[0,7,0,7]],
        [t("Walking bass","Bass bước đều"),["Dm7","G7","Cmaj7","Am7"],"4/4",88,"walk"],
        [t("Rock eighths","Rock móc đơn"),["E5","C5","G5","D5"],"4/4",116,[0,0,0,0,0,0,0,0]]
      ]
    };
    for (const b of $("sl-instruments").children) b.setAttribute("aria-pressed",String(b.value===instrument));
    exampleInstrument = instrument;
    list.dataset.instrument=instrument;
    list.replaceChildren(...sets[instrument].map((row,index)=>progression(instrument,index,...row)));
  }

  function progression(instrument,index,title,chords,meter,bpm,pattern) {
    const bar=parseInt(meter,10), beat=60/bpm;
    const data={title,chords,meter,bpm,instrument,beatsPerChord:bar};
    const use=button("study-example-"+index,"",()=>review(data),"sl-use");
    const symbols=chords.map(chord=>node("span",chord));
    use.append(node("strong",title),el("span",{class:"sl-symbols"},...symbols),node("small",meter+" · "+bpm+" BPM"));
    const listen=button(null,"",toggle,"sl-listen");
    function display(playing) {
      const name=(playing?t("Stop preview","Dừng nghe thử"):t("Preview","Nghe thử"))+" · "+title;
      listen.title=name;
      listen.setAttribute("aria-label",name);
      listen.setAttribute("aria-pressed",String(playing));
      if (!playing) for (const s of symbols) s.classList.remove("sl-sounding");
    }
    function toggle() {
      const playing=sample?.listen===listen;
      stopSample();
      if (playing) return;
      const volume=volumeLevel();
      const notice=$("sl-preview-status");
      notice.textContent="";
      if (!volume) {
        notice.textContent=t("Turn up the volume in Settings to hear the preview.",
          "Tăng âm lượng trong Cài đặt để nghe thử nhé.");
        return;
      }
      const audio=soundContext(), at=audio.currentTime+.04;
      prepareSheetShapes(chords,instrument);
      sample={listen,reset:()=>display(false)};
      display(true);
      chords.forEach((name,i)=>previewBar(name,at+i*bar*beat,volume));
      function highlight(i) {
        if (i===symbols.length) return stopSample();
        symbols.forEach((s,k)=>s.classList.toggle("sl-sounding",i===k));
        sample.timer=setTimeout(()=>highlight(i+1),1000*(at+(i+1)*bar*beat-audio.currentTime));
      }
      highlight(0);
    }
    function previewBar(name,at,volume) {
      const tone=instrument==="classic" ? undefined : instrument;
      if (instrument==="bass") {
        const root=learnNotePosition(name,{instrument}).midi;
        // Walking bass spells the actual third and seventh of each chord.
        const intervals=pattern==="walk" ? [0,name.endsWith("m7") ? 3 : 4,7,name.endsWith("maj7") ? 11 : 10]
          : pattern || [0,0,0,0];
        const step=bar*beat/intervals.length;
        intervals.forEach((interval,n)=>playPluck(root+interval,at+n*step,volume*(n===0 ? .65 : .47),
          step*(intervals.includes(12) ? .5 : .85),tone));
        return;
      }
      if (pattern==="picking" || pattern==="two-step") {
        const notes=CHORD_INFO[name].frets.flatMap((fret,i)=>fret===null ? [] : [OPEN_STRINGS[i]+fret]);
        if (pattern==="two-step") {
          playPluck(notes[0],at,volume*.55,beat*.95);
          playChord(name,at+beat,volume*.19,beat*.65);
          return;
        }
        const order=bar===6 ? [0,-3,-2,-1,-2,-3] : [0,-3,-2,-1,1,-3,-2,-1];
        const step=bar*beat/order.length;
        order.forEach((string,n)=>playPluck(notes.at(string),at+n*step,volume*(n===0 ? .53 : .35),step*1.8,tone));
        return;
      }
      for (let n=0;n<bar;n++) {
        const when=at+n*beat;
        const strum=(offset,duration,gain)=>playChord(name,when+beat*offset,volume*gain,beat*duration,tone);
        if (pattern==="muted") { strum(0,.26,.18); strum(.5,.22,.12); }
        else if (pattern==="shuffle") { strum(0,.56,.18); strum(2/3,.23,.12); }
        else if (pattern==="offbeat") strum(.5,.32,n===0 ? .22 : .14);
        else if (instrument==="electric") strum(0,pattern==="power" ? .59 : .9,n===0 ? .22 : .14);
        else strum(0,.92,n===0 ? .23 : .13);
      }
    }
    display(false);
    return el("div",{class:"sl-track"},listen,use);
  }
  function welcome(message,instrument=playerProfile.read().instrument) {
    const file = el("input",{type:"file",id:"study-file",accept:"image/jpeg,image/png,image/webp",hidden:"",
      onchange:()=>readPages([...file.files]),multiple:""});
    const browse = action("study-upload",t("Upload music sheet","Tải bản nhạc lên"),()=>file.click(),"upload","sl-main");
    const hero=el("section",{class:"sl-start",
      ondragover:e=>{e.preventDefault();hero.classList.add("sl-drag");},
      ondragleave:e=>{if (!hero.contains(e.relatedTarget)) hero.classList.remove("sl-drag");},
      ondrop:e=>{e.preventDefault();hero.classList.remove("sl-drag");readPages([...e.dataTransfer.files]);}},
      node("h2",t("What do you want to play?","Cậu muốn chơi bài nào?")),
      line(t("Upload a chord sheet or enter chords. Pick your first skill, reading style and pace in eight short steps.",
        "Tải bản nhạc có ghi hợp âm hoặc tự nhập hợp âm. Chọn kỹ năng đầu tiên, cách đọc nhạc và tốc độ học trong 8 bước.")),
      el("div",{class:"sl-start-buttons"},file,browse,button("study-manual",t("Enter chords","Nhập hợp âm"),()=>review({}))),
      line(t("Drop JPG, PNG or WebP here · Up to 15 MB per page","Thả ảnh JPG, PNG hoặc WebP vào đây · Tối đa 15 MB mỗi trang"),"sl-sub"),
      chordPreset?.sheet ? button(null,t("Use scanned chords","Dùng hợp âm đã quét"),()=>review({chords:chordPreset.chords}),"sl-quiet") : null,
      message && line(message,"sl-alert"));
    const examples=el("section",{class:"sl-samples","aria-labelledby":"sample-title"},
      el("h2",{id:"sample-title",text:t("Try a chord progression","Thử một vòng hợp âm")}),
      el("div",{id:"sl-instruments",role:"group","aria-label":t("Try an instrument","Chọn đàn để nghe thử")},
        ...playerProfile.instruments().map(([value,text])=>el("button",{type:"button",value,text,
          "aria-controls":"sl-tracks",onclick:()=>selectExamples(value)}))),
      el("div",{id:"sl-tracks",class:"sl-tracks"}),
      el("p",{id:"sl-preview-status",class:"sl-alert",role:"status"}));
    show(el("article",{class:"sl-welcome"},examples,hero),"welcome");
    selectExamples(instrument);
  }
  async function readPages(pages) {
    if (!pages.length) return home();
    const status = line("");
    show(panel(node("h2",t("Reading your music","Đang đọc bản nhạc")),scanIllustration(),status,
      button("study-cancel",t("Cancel","Hủy"),home)),"scan");
    const controller = scan = new AbortController();
    const {signal} = controller;
    const data = {chords:[],title:pages[0].name.replace(/\.[^.]+$/,"").slice(0,80)};
    let partial = false;
    for (const [i,file] of pages.entries()) {
      try {
        if (!await validateSheetImage(file)) throw new Error("image");
        signal.throwIfAborted();
        const result = await scanSheetMusic(file,signal,{chords:true,onStage:stage=>{
          const text = stage === "chords" ? t("Finding chords","Tìm hợp âm") :
            stage === "rhythm" ? t("Reading tempo and meter","Đọc tốc độ và nhịp") : t("Preparing page","Đang chuẩn bị");
          status.textContent = text+" · "+(i+1)+"/"+pages.length;
        }});
        if (signal.aborted) return;
        if (!i) {
          data.meter = result.meter;
          data.sourceCapo = result.capo || 0;
          const pulse = {"dotted-quarter":3,quarter:2,eighth:1}[result.unit];
          const bpm = pulse ? result.bpm*pulse*Number((data.meter || "4/4").split("/")[1])/8 : result.bpm;
          if (Number.isInteger(bpm) && bpm >= 30 && bpm <= 300) data.bpm = bpm;
        }
        if (!result.chords?.length) partial = true;
        else data.chords.push(...result.chords);
      } catch {
        if (signal.aborted) return;
        partial = true;
      }
    }
    if (!signal.aborted) review(data, partial ? t("Some pages had no readable chord names. Check the sequence or enter it below.",
      "Có trang chưa đọc được hợp âm. Kiểm tra hoặc nhập thêm bên dưới.") :
      t("Check the scanned chords and opening tempo. Missing settings use suggested values.",
        "Kiểm tra hợp âm và tốc độ đầu bài. Các ô chưa đọc được dùng giá trị gợi ý."));
  }

  const handChoices = () => [
    ["right",t("Right hand","Tay phải"),t("Fret with your left hand.","Tay trái bấm dây.")],
    ["left",t("Left hand","Tay trái"),t("Fret with your right hand.","Tay phải bấm dây.")],
    ["both",t("I use both","Cả hai tay")],
    ["unsure",t("I’m not sure yet","Chưa biết nữa")]
  ];
  const focusChoices = singleNotes => [["song",t("Play through the song","Chơi trọn bài")],
    ["changes",singleNotes?t("Move between notes","Chuyển nốt mượt hơn"):t("Change chords smoothly","Chuyển hợp âm mượt hơn")],
    ["rhythm",t("Keep a steady beat","Giữ nhịp đều")]];
  const number = (id,value,min=30,max=300) => el("input",{type:"number",inputmode:"numeric",id,value,min,max,step:1,required:""});
  const shiftLabel = steps => steps ? (steps>0?"+":"")+steps+t(Math.abs(steps)===1?" semitone":" semitones"," nửa cung") : t("Original key","Tông gốc");
  const capoLabel = fret => fret ? t("Capo ","Capo ngăn ")+fret : t("No capo","Không capo");
  const roleLabel = song => song.role==="lead" ? "Lead" : "Rhythm";
  const arrangementLabel = song => [roleLabel(song),shiftLabel(song.semitones),capoLabel(song.capo)].join(" · ");
  const frets = () => Array.from({length:11},(_,i)=>new Option(capoLabel(i+1),i+1));

  const shifts = () => Array.from({length:23},(_,i)=>[i-11,shiftLabel(i-11)]);
  const capos = () => [
    ["none",t("I don’t have one","Mình không có capo")],
    ["auto",t("Suggest a fret","Gợi ý ngăn kẹp")],
    ...Array.from({length:11},(_,i)=>[String(i+1),capoLabel(i+1)])
  ];
  function keyControls(song,question,validate) {
    const shift = learnPreferences.select("study-semitones",t("Choose key","Chọn tông"),shifts(),song.semitones);
    const capo = learnPreferences.select("study-capo",t("Choose capo","Chọn capo"),capos(),song.capoChoice);
    const preview = el("div",{class:"sl-key-preview",id:"study-key-preview",role:"status","aria-live":"polite"});
    const refresh = ()=>{
      song.semitones = shift.value==="" ? undefined : Number(shift.value);
      song.capoChoice = capo.value || undefined;
      preview.hidden = song.semitones==null || !song.capoChoice;
      validate();
      if (preview.hidden) return;
      const arranged = learnArrangement(song);
      const fret = arranged.capo;
      const sample = list => list.slice(0,6).join("  ·  ")+(list.length>6?" …":"");
      const concert = arranged.chords.map(name=>learnShift(name,fret));
      const hint = fret ? t("Place the capo at fret "+fret+". Count the frets from the capo.",
        "Kẹp capo ở ngăn "+fret+". Đếm các ngăn từ capo.") :
        song.sourceCapo ? t("You can leave off the capo marked on the sheet. These chords keep your chosen key.",
          "Bản gốc có capo ngăn "+song.sourceCapo+". Dùng các hợp âm dưới đây để giữ tông đã chọn mà không cần capo.") :
        song.capoChoice==="auto" ? t("You can play this key without a capo.","Tông này có thể chơi ngay mà không cần capo.") :
        t("We’ll keep your chosen key without a capo.","DOOME sẽ giữ tông cậu chọn mà không cần capo.");
      const part = (text,value)=>row(node("small",text),node("strong",sample(value)));
      preview.replaceChildren(line(hint),
        part(t("On the sheet","Trên bản nhạc"),arranged.sourceChords),
        part(fret?t("Shapes","Thế bấm"):t("Play","Chơi"),arranged.chords));
      if (fret) {
        preview.append(part(t("Sounds like","Âm thực"),concert),
          button("study-no-capo",t("Show without capo","Đổi sang không capo"),()=>{
            capo.value="none"; refresh(); capo.focus();
          },"sl-quiet"));
      }
    };
    shift.onchange = capo.onchange = refresh;
    question.append(el("div",{class:"sl-key-fields"},
      el("label",{},t("Transpose","Dịch tông"),shift),el("label",{},t("Your capo","Capo của cậu"),capo)),preview);
    refresh();
  }

  function review(data,message) {
    const field = (text,input,cls) => el("label",{class:cls},text,input);
    const title = el("input",{id:"study-title",maxlength:80,value:data.title || "",placeholder:t("My song","Bài của tui")});
    const chords = el("textarea",{id:"study-chords",rows:2,placeholder:"C   G   Am   F",required:"",spellcheck:"false",text:(data.chords || []).join("  ")});
    const meters = [...new Set(["4/4","2/4","3/4","5/4","6/4","7/4","3/8","6/8","7/8","9/8","12/8",data.meter].filter(Boolean))];
    const meter = el("select",{id:"study-meter"},...meters.map(m=>new Option(m,m)));
    meter.value = data.meter || "4/4";
    const span = number("study-span",data.beatsPerChord || parseInt(meter.value),1,12);
    meter.onchange = () => span.value = parseInt(meter.value);
    const bpm = number("study-target",data.bpm || 96);
    const chartCapo = el("select",{id:"study-sheet-capo"},new Option(t("None","Không"),0),...frets());
    chartCapo.value = String(data.sourceCapo || 0);
    const alert = el("div",{role:"alert",class:"sl-alert"});
    const form = el("form",{class:"sl-grid"},
      field(t("Song title","Tên bài"),title,"sl-full"),
      field(t("Chords in playing order","Hợp âm theo thứ tự chơi"),chords,"sl-full"),
      field(t("Meter","Nhịp"),meter),field(t("Beats / chord","Phách / hợp âm"),span),
      field(t("Target BPM","BPM đích"),bpm),
      field(t("Capo on sheet","Capo ghi trên bản"),chartCapo),
      line(t("Keep repeats. Each chord gets the same number of beats. Check the timing against your sheet.",
        "Giữ các hợp âm lặp. Mỗi hợp âm sẽ dài cùng số phách, cậu nhớ đối chiếu với bản nhạc nhé."),"sl-full sl-sub"),
      alert,el("button",{type:"submit",class:"sl-main sl-full",id:"study-personalize",text:t("Personalize my path","Cá nhân hóa lộ trình")}));
    form.onsubmit = e => {
      e.preventDefault();
      const tokens = chords.value.split(/[\s,|;·]+/).filter(Boolean);
      const names = tokens.map(token=>matchSheetChord(token));
      const unsupported = tokens.filter((token,i)=>!names[i] || !/^[A-G]#?(?:m|5|7|m7|maj7|sus2|sus4|dim)?$/.test(names[i]));
      if (!names.length || unsupported.length) {
        alert.textContent = unsupported.length ? t("Check these chords","Kiểm tra các hợp âm này")+" · "+[...new Set(unsupported)].join(", ")+". "+
          t("Supported shapes include major, minor, 5, 7, m7, maj7, sus2, sus4 and dim.","Hỗ trợ trưởng, thứ, 5, 7, m7, maj7, sus2, sus4 và dim.") :
          t("Enter at least one chord.","Nhập ít nhất một hợp âm nhé.");
        chords.focus();
        return;
      }
      // The selected example and any edits made before going back take priority over the profile.
      const song = {...playerProfile.surveyAnswers(),...data,title:title.value.trim() || t("My song","Bài của tui"),chords:names,
        sourceChords:names,sourceCapo:+chartCapo.value,meter:meter.value,bpm:+bpm.value,beatsPerChord:+span.value};
      if (song.bpm !== data.bpm) delete song.startBpm;
      personalize(song);
    };
    show(panel(row(action(null,t("Back","Quay lại"),home,"back","sl-quiet"),node("h2",t("Check your music","Kiểm tra bản nhạc"))),
      message && line(message),form),"review");
  }

  function surveyQuestions(song) {
    return [
      ["ready",t("Do you have your instrument with you?","Cậu có đàn bên cạnh không?"),[
        ["yes",t("Yes, I’m ready to play","Có, mình sẵn sàng chơi"),
          t("You can play with a mic or tap on screen.","Có thể chơi với mic hoặc chạm trên màn hình.")],
        ["no",t("No instrument right now","Chưa có đàn bên cạnh"),
          t("You can take every test on screen.","Cậu vẫn có thể làm mọi bài kiểm tra trên màn hình.")]]],
      ["hand",t("Which hand do you strum or pick with?","Cậu dùng tay nào để gảy hoặc quạt dây?"),handChoices()],
      ["role",t("Which part do you want to play?","Cậu muốn chơi phần nào?"),[
        ["rhythm","Rhythm",song.instrument==="bass" ? t("Anchor the groove with bass notes.","Giữ nhịp bằng các nốt trầm.") :
          t("Play chords and keep a steady groove.","Đệm hợp âm và giữ nhịp.")],
        ["lead","Lead",t("Play single-note phrases built from the chords.","Chơi các câu nhạc từng nốt dựa trên hợp âm.")]]],
      ["level",t("What can you play comfortably?","Hiện cậu chơi được đến đâu?"),[
        ["beginner",t("I’m learning my first notes","Mới làm quen với các nốt")],
        ["intermediate",t("I can play simple songs","Đã chơi được những bài đơn giản")],
        ["advanced",t("I can play full songs at tempo","Chơi trọn bài đúng tốc độ")]]],
      ["familiar",t("How well do you know this song?","Cậu đã tập bản nhạc này chưa?"),[
        ["new",t("It’s my first time","Đây là lần đầu")],
        ["some",t("I know a few sections","Đã chơi được vài đoạn")],
        ["ready",t("I can play it all the way through","Đã chơi được từ đầu đến cuối")]]],
      ["focus",t("What would you like to improve?","Cậu muốn tập trung vào điều gì?"),focusChoices(song.instrument==="bass" || song.role==="lead")],
      ["key",t("Which key and capo setup?","Cậu muốn đổi tông và dùng capo thế nào?")],
      ["daily",t("How long can you practice each day?","Mỗi ngày cậu tập được bao lâu?"),
        [5,10,20,30].map(n=>[n,n+t(" minutes"," phút")])]
    ];
  }
  function personalize(song,step=0) {
    const questions = surveyQuestions(song);
    const [key,prompt,choices] = questions[step];
    const back = () => step ? personalize(song,step-1) : review(song);
    const question = el("div",{class:"sl-choices","data-question":key});
    const counter = (step+1)+" / "+questions.length;
    const last = step===questions.length-1;
    const next = el("button",{type:"submit",class:"sl-main",id:last?"study-create":"study-continue",
      text:last?t("Build my path","Tạo lộ trình"):t("Continue","Tiếp tục")});
    const extras = learnPreferences.extra(song,key,validate);
    function validate() {
      next.disabled = (choices && !choices.some(([value])=>song[key]===value)) || !extras.valid() ||
        !!question.querySelector("select:invalid, input:invalid");
    }
    if (choices) {
      for (const [value,text,detail] of choices) {
        const choice = el("button",{type:"button","data-choice":value,"aria-pressed":String(song[key]===value),
          onclick:()=>{
            if (song[key]!==value && ["level","familiar"].includes(key)) delete song.startBpm;
            song[key] = value;
            for (const b of question.querySelectorAll("[data-choice]")) b.setAttribute("aria-pressed",String(b===choice));
            validate();
          }},detail ? el("span",{class:"sl-role"},node("strong",text),node("small",detail)) : node("span",text));
        question.append(choice);
      }
    }
    if (key==="ready") learnPreferences.setup(song,question,validate);
    if (key==="key") keyControls(song,question,validate);
    if (key==="daily") {
      const fraction = {beginner:.55,intermediate:.7,advanced:.85}[song.level]+(song.familiar==="ready" ? .1 : 0);
      const suggested = Math.max(30,Math.round(song.bpm*fraction));
      const start = number("study-start",song.startBpm ?? "",30,song.bpm);
      start.placeholder = "BPM";
      start.oninput = ()=>{
        song.startBpm = start.value==="" ? undefined : +start.value;
        validate();
      };
      const use = button("study-suggest",t("Use ","Dùng ")+suggested+" BPM",()=>{
        start.value = suggested;
        start.oninput();
      });
      question.append(el("div",{class:"sl-inline"},
        el("label",{for:start.id,text:t("Starting tempo","Tốc độ bắt đầu")}),start,use,node("span","→ "+song.bpm+" BPM")));
    }
    validate();
    const form = el("form",{class:"sl-quiz"},question,...extras.sections,next);
    form.onsubmit = event=>{
      event.preventDefault();
      validate();
      if (next.disabled) return;
      if (last) {
        song.startBpm = +$("study-start").value;
        calculate(learnArrangement(song));
      } else personalize(song,step+1);
    };
    show(panel(row(action("study-back",t("Back","Quay lại"),back,"back","sl-quiet"),
      node("strong",counter)),el("progress",{max:questions.length,value:step+1,"aria-label":counter}),
      line(song.title,"sl-sub"),learnBuddy.bubble(prompt,"listening",{question:true}),form),"survey");
  }

  function editPath(host) {
    const original = current;
    learnPreferences.edit(host,original.song,surveyQuestions,shifts(),capos(),draft=>{
      if (activePage!=="learn" || current!==original || scope!=="song-study:v1:"+profileSpace) return;
      // Rebuild from the chart, never from already transposed shapes or old scores.
      const previous = library.filter(item=>item.song.title===original.song.title);
      const version = Math.max(1,...previous.map(item=>item.version || 1))+1;
      calculate(learnArrangement(draft),version);
    });
  }

  function calculate(song,version=1) {
    const title = node("h2",t("Building your path","Đang tạo lộ trình"));
    show(panel(title,scanIllustration(),line(song.title+" · "+song.bpm+" BPM"),
      line(t("Matching your starting skill, playing style and reading choices to this song.",
        "Đang chọn bài tập theo kỹ năng đầu tiên, cách chơi và cách đọc nhạc cậu đã chọn."),"sl-sub")),"calculate");
    // Yield to the browser to paint first. Cancel if the learner navigates away.
    const job = scan = new AbortController();
    requestAnimationFrame(()=>{
      if (job.signal.aborted) return;
      const course = buildLearnPlan(song,vi());
      const delay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 600;
      setTimeout(()=>{
        if (!job.signal.aborted && activePage==="learn" && scope==="song-study:v1:"+profileSpace)
          openSong({song,passed:{},version},course);
      },delay);
    });
  }

  const pathTitle = item => item.song.title+(item.version>1 ? " · v"+item.version : "");
  function songs() {
    if (!library.length) return home();
    const list = el("div",{class:"sl-list"});
    for (const item of library) {
      const remove = action(null,"",()=>{
        const question = row(node("strong",t("Remove this path?","Xóa lộ trình này?")),
          actions(button(null,t("Cancel","Hủy"),songs),button(null,t("Delete","Xóa"),()=>{
            library = library.filter(s=>s!==item);
            if (item === current) current = null;
            store();
            songs();
          },"sl-main")));
        question.classList.add("sl-delete-confirm");
        entry.replaceWith(question);
      },"trash","sl-quiet");
      remove.setAttribute("aria-label",t("Delete ","Xóa ")+pathTitle(item));
      const open = button(null,pathTitle(item),()=>openSong(item),"sl-entry");
      open.append(node("small",arrangementLabel(item.song)),node("small",Object.keys(item.passed).length+"/"+(item.total || 25)+" · "+item.song.bpm+" BPM"));
      const entry = row(open,remove);
      list.append(entry);
    }
    show(panel(node("h2",t("Saved paths","Lộ trình đã lưu")),list,
      line(t("Your songs and scores are saved in this browser for this profile.","Máy lưu bản nhạc và điểm theo từng hồ sơ trong trình duyệt này."),"sl-sub")),"library");
  }
  function map() {
    const song = current.song, count = completed();
    const nav = el("nav",{class:"sl-list","aria-label":t("Chapters","Các chương")});
    plan.forEach((part,n)=>{
      const locked = n > 0 && (!available(part.start) || !isDone(part.start-1));
      const marker = isDone(part.start+part.lessons.length-1) ? icon("check") : locked ? icon("lock") : node("strong",n+1);
      nav.append(el("button",{type:"button","data-chapter":n,class:"sl-entry","aria-pressed":String(n===chapter),
        disabled:locked?"":null,onclick:()=>{chapter=n;map();}},marker,node("span",part.title)));
    });
    const part = plan[chapter];
    const drills = el("section",{class:"sl-list sl-drills"},node("strong",chapterName(chapter)+" · "+part.title),line(part.description,"sl-sub"));
    part.lessons.forEach((lesson,n)=>{
      const i = part.start+n, best = isDone(i) && current.passed[i];
      const locked = !available(i) || (i>0 && !isDone(i-1));
      const marker = best ? icon("check") : locked ? icon("lock") : icon("arrow");
      const info = best ? best.score+"% · "+labelMode(best.mic,lesson,best.pads) : lesson.bpm+" BPM";
      drills.append(el("button",{"data-lesson":i,type:"button",disabled:locked?"":null,
        class:"sl-entry"+(!locked && i===count?" sl-current":""),
        onclick:()=>intro(i)},lesson.test ? icon("test") : node("b",n+1),
        node("span",(lesson.test?t("Test · ","Kiểm tra · "):"")+lesson.title),node("small",info),marker));
    });
    const difficulty = {easy:t("Easy","Dễ"),medium:t("Moderate","Vừa sức"),hard:t("Challenging","Thử thách")}[learnSongDifficulty(song)];
    const title = el("div",{class:"sl-name"},node("h2",pathTitle(current)),
      line([guitars[song.instrument].label,difficulty,song.meter,song.startBpm+" → "+song.bpm+" BPM"].join(" · "),"sl-sub"));
    const progress = row(el("progress",{max:lessons.length,value:count,"aria-label":t("Completed","Đã xong")}),
      node("strong",(count===lessons.length?t("Complete · ","Đã xong · "):"")+count+"/"+lessons.length));
    const bar = el("div",{class:"sl-song-bar"},title,progress,savedButton());
    const note = trialComplete() ? trialOffer() : !signedIn() ? learnBuddy.bubble(
        t("Try the first two lessons of Chapter 1. Sign in after that to continue.",
          "Cậu học thử hai bài đầu của chương 1 nhé. Sau đó đăng nhập để học tiếp."),"guitar") :
        count===lessons.length ? learnBuddy.line("complete","guitar") : learnBuddy.line("path");
    show(panel(bar,nav,drills,note),"map");
  }
  const lessonAt = i => lessons[i];
  const threshold = l => l.test ? 75 : 50;
  const label = l => chapterName(l.chapter)+" · "+(l.test?t("Test","Kiểm tra"):t("Exercise ","Bài tập ")+l.number);
  const pathButton = () => action("study-map",t("My path","Lộ trình"),map,"back","sl-quiet");
  const target = (l,n) => l.mode === "pulse" ? String(n % parseInt(current.song.meter)+1) : learnCoachTarget(l.events[n],l.mode);
  const writtenNotes = l => [...new Set(l.events.map((_,i)=>target(l,i)))];
  function playTarget(l,name) {
    const song=current.song, instrument=song.instrument==="classic" ? undefined : song.instrument;
    if (l.mode==="root") playNote(learnNotePosition(name,song).midi,instrument);
    else playLearnShape(name,song.capo || 0,instrument,song.strings);
  }
  function coachPreview(l,lefty) {
    if (l.mode==="pulse") {
      const beats = parseInt(current.song.meter);
      return el("div",{class:"sl-pulse"},...Array.from({length:beats},(_,i)=>node("span",i+1)));
    }
    const notes = writtenNotes(l);
    const shapes = el("div",{class:"sl-shapes"});
    for (const name of notes) {
      const root = l.mode==="root", pos = learnNotePosition(name,current.song);
      const capo = current.song.capo || 0;
      const b = button(null,"",()=>playTarget(l,name),"sl-shape");
      b.setAttribute("aria-label",t("Listen to ","Nghe ")+name);
      b.append(el("strong",{},icon("play"),name));
      if (root) b.append(node("small",(current.song.strings===12?t("Pair ","Cặp "):t("String ","Dây "))+pos.string+" · "+(pos.fret?t("Fret ","Ngăn ")+pos.fret:t("Open","Buông"))));
      else b.append(el("span",{class:"sl-diagram",html:learnChordPreview(name,current.song,lefty)}));
      if (capo) b.append(node("small",t("Sounds ","Âm thực ")+learnShift(name,capo)));
      shapes.append(b);
    }
    return shapes;
  }

  function handGuide(song) {
    if (song.hand==="left") return t("Pick with your left hand and fret with your right.","Tay trái gảy dây, tay phải bấm ngăn.");
    if (song.hand==="right") return t("Pick with your right hand and fret with your left.","Tay phải gảy dây, tay trái bấm ngăn.");
    return song.hand==="both" ? t("Use either hand to pick. Keep the other on the neck.","Chọn một tay gảy và giữ tay còn lại trên cần đàn.") :
      t("Try picking an open string. The other hand presses the frets.","Thử gảy một dây buông. Tay còn lại dùng để bấm ngăn.");
  }
  function testHint(l,format) {
    if (!format) return current.song.ready==="no"
      ? t("How would you like to take this test? You can use the screen without an instrument.",
          "Cậu chọn cách làm bài nhé. Chưa có đàn thì mình chạm trên màn hình nha!")
      : t("How would you like to take this test?","Cậu muốn làm bài kiểm tra theo cách nào?");
    if (format==="screen") return l.mode==="pulse"
      ? t("After four clicks, tap or press Space once per beat.","Sau 4 tiếng đếm, chạm hoặc bấm phím cách theo từng phách.")
      : t("After four clicks, tap the right button or press its shortcut on each beat.",
          "Sau 4 tiếng đếm, chạm đúng nút hoặc dùng phím tắt theo từng phách nhé!");
    return l.mode==="pulse"
      ? t("Use headphones. After four clicks, play one note per beat. Only timing counts.",
          "Đeo tai nghe, đợi 4 tiếng đếm rồi gảy một nốt mỗi phách. Bài này chỉ chấm nhịp.")
      : t("Put on headphones and play after four clicks. The mic checks pitch and timing.",
          "Đeo tai nghe và chơi sau 4 tiếng đếm. Mic sẽ chấm cao độ và nhịp.");
  }

  function testControls(i,l,format,choose) {
    const buddy = learnBuddy.bubble(testHint(l,format));
    const prompt = buddy.querySelector(".sl-buddy-text");
    prompt.id = "study-test-hint";
    if (!format) {
      const choices = el("div",{class:"sl-actions",role:"group","aria-labelledby":prompt.id},
        action("study-screen-format",t("On screen","Trên màn hình"),()=>choose("screen"),"screen"),
        action("study-mic-format",t("Instrument & mic","Đàn và mic"),()=>choose("mic"),"mic"));
      return [buddy,choices];
    }
    const mic = format==="mic";
    const start = action(mic ? "study-mic" : "study-tap-mode",
      mic ? t("Start with mic","Bắt đầu với mic") : t("Start on screen","Bắt đầu trên màn hình"),
      ()=>begin(i,mic),"play","sl-main");
    start.setAttribute("aria-describedby",prompt.id);
    prompt.after(button("study-change-format",t("Change format","Đổi cách làm bài"),()=>choose(null),"sl-quiet"));
    return [buddy,actions(start)];
  }

  function canStart(i) {
    return scope==="song-study:v1:"+profileSpace && !!lessons[i] && available(i) && (!i || isDone(i-1));
  }
  function intro(i,warning,format=null) {
    if (!canStart(i)) return render();
    chapter = lessonAt(i).chapter;
    const song = current.song, l = lessonAt(i), pulse = l.mode==="pulse";
    const lefty = song.hand==="left" || (song.hand!=="right" && (song.diagramLeft ?? opt.lefty));
    const flip = l.mode==="chord" && !["right","left"].includes(song.hand) ?
      button("study-flip",lefty ? t("Show right-handed shapes","Xem thế tay phải") : t("Show left-handed shapes","Xem thế tay trái"),()=>{
        song.diagramLeft = !lefty;
        store();
        intro(i,warning,format);
        $("study-flip").focus({preventScroll:true});
      },"sl-quiet") : null;
    const reading = learnNotation.render(l,song);
    const preview = coachPreview(l,lefty);
    const task = el("div",{class:"sl-task"},node("strong",label(l)),node("h2",l.title),
      line([song.meter,l.bpm+" BPM",l.events.length+t(" beats"," phách"),t("Pass at ","Cần đạt ")+threshold(l)+"%"].join("  ·  "),"sl-meta"));
    const example = el("div",{class:"sl-example"},reading || preview, !reading && flip);
    const chords = !reading && l.mode==="chord" ? writtenNotes(l) : [];
    const instruction = line("");
    const launch = el("div",{class:"sl-launch"});
    const practice = el("div",{class:"sl-practice"},
      instruction,reading && preview,reading && flip,
      chords.length>1 ? node("strong",chords.join("  ·  "),"sl-chord-names") : null,
      !pulse && song.strings===12 ? line(t("Read the six pairs as six strings. Press both strings in a pair together.",
        "Đọc 6 cặp dây như 6 dây đơn. Bấm cùng lúc cả hai dây trong mỗi cặp."),"sl-sub") : null,
      l.mode==="chord" && song.strings===7 ? line(t("Mute string 7, the low B, for these six-string shapes.",
        "Chặn dây 7 (Si trầm) khi chơi những thế bấm trên 6 dây còn lại."),"sl-sub") : null,
      launch);

    // Keep this attempt's choice separate from the survey and the score preview.
    function choose(next) {
      const previous = format;
      format = next;
      warning = null;
      renderLaunch();
      const focus = next ? ".sl-main" : previous==="mic" ? "#study-mic-format" : "#study-screen-format";
      const control = launch.querySelector(focus);
      control.focus({preventScroll:true});
      control.scrollIntoView({block:"nearest"});
    }
    function renderLaunch() {
      const withInstrument = !l.test || format==="mic";
      instruction.textContent = l.test && pulse ? t("Keep the beat from start to finish.","Giữ phách đều từ đầu đến cuối.") :
        format!=="screen" ? l.instruction :
        l.mode==="root" ? t("Follow the notes on screen.","Chọn nốt theo từng phách trên màn hình.") :
          t("Follow the chord changes on screen.","Chọn hợp âm theo từng phách trên màn hình.");
      launch.replaceChildren();
      if (withInstrument && song.capo && !pulse)
        launch.append(line(capoLabel(song.capo)+t(" · Count frets from the capo"," · Đếm ngăn từ capo"),"sl-meta"));
      if (withInstrument) launch.append(line((pulse ? "" : handGuide(song)+" ")+l.tip,"sl-sub"));
      if (warning) launch.append(el("p",{text:warning,class:"sl-alert",role:"alert"}));
      if (l.test) {
        launch.append(...testControls(i,l,format,choose));
      } else {
        launch.append(learnBuddy.bubble(pulse
          ? t("Tap or press Space once per beat after four clicks.","Sau 4 tiếng đếm, chạm hoặc bấm phím cách theo từng phách.")
          : t("Tap a note or chord to hear it. After four clicks, tap the beat or play with headphones and a mic.",
              "Chạm vào nốt hoặc hợp âm để nghe thử. Sau 4 tiếng đếm, gõ theo nhịp hoặc chơi đàn với tai nghe và mic.")),
          actions(button("study-tap-mode",pulse ? t("Start tapping","Bắt đầu gõ") : t("Timing only","Chỉ tập nhịp"),
              ()=>begin(i,false),pulse ? "sl-main":""),
            !pulse && action("study-mic",t("Play with mic","Chơi với mic"),()=>begin(i,true),"mic","sl-main")));
      }
    }
    renderLaunch();
    show(panel(row(pathButton(),task),example,practice),"intro");
  }

  // Keep each key in one place for the entire test, including the count-in.
  function testPads(l) {
    const notes = writtenNotes(l);
    const grid = el("div",{class:"sl-pads",role:"group","aria-label":t("Play on screen","Chơi trên màn hình")});
    grid.style.setProperty("--wide-pads",Math.min(notes.length,8));
    notes.forEach((name,n)=>{
      const key = "1234567890qwertyuiopasdghjklzxcvbnm"[n];
      let release;
      const play = ()=>{
        if (!session || !grid.isConnected) return;
        session.tap(name);
        clearTimeout(release);
        pad.classList.add("sl-struck");
        release = setTimeout(()=>pad.classList.remove("sl-struck"),120);
        playTarget(l,name);
      };
      const pad = button(null,name,e=>{if (!e.detail) play();});
      pad.dataset.pad = name;
      if (key) {
        pad.dataset.key = key;
        pad.setAttribute("aria-keyshortcuts",key);
        pad.append(el("kbd",{"aria-hidden":"true",text:key.toUpperCase()}));
      }
      pad.addEventListener("pointerdown",e=>{
        if (e.button===0) { e.preventDefault(); play(); }
      });
      grid.append(pad);
    });
    return grid;
  }

  function begin(i,mic) {
    if (!canStart(i)) return render();
    const l = lessonAt(i), total = l.events.length;
    const pads = !mic && l.test && l.mode!=="pulse";
    const status = node("strong",mic?t("Waiting for mic…","Đang chờ mic…"):t("Get ready","Chuẩn bị"));
    const cue = node("h2",target(l,0),"sl-cue");
    const strip = el("div",{class:"sl-sequence","aria-hidden":"true"});
    const feedback = el("p",{class:"sl-feedback",role:"status",text:t("Follow the four clicks.","Chờ 4 tiếng đếm.")});
    const progress = el("progress",{max:total,value:0,"aria-label":t("Beats","Số phách")});
    const tap = button("study-tap",t("Tap · Space","Gõ · Phím cách"),e=>{if (!e.detail) session?.tap();},"sl-main");
    tap.addEventListener("pointerdown", e=>{if (e.button===0) { e.preventDefault();session?.tap(); }});
    const sound = node("small","");
    const reading = learnNotation.render(l,current.song,{live:true});
    const hints = el("div",{class:"sl-live"},status,cue,current.song.capo && l.mode!=="pulse" ? sound : null,strip);
    const controls = el("div",{class:"sl-practice"},progress,feedback,pads && testPads(l),
      actions(button("study-stop",t("Stop","Dừng"),()=>intro(i)),mic || pads ? null : tap));
    show(panel(row(node("strong",label(l)),node("span",l.bpm+" BPM · "+labelMode(mic,l,pads))),
      hints,reading,controls),"playing");
    tapEnabled = !mic && !pads;
    const draw = n => {
      const base = Math.max(0,Math.min(n-2,total-5));
      strip.replaceChildren(...l.events.slice(base,base+5).map((_,k)=>
        node("span",target(l,k+base),k+base===n?"sl-now":k+base<n?"sl-past":"")));
    };
    draw(-1);
    const owner = scope;
    session = runLearnSession({lesson:l,capo:current.song.capo || 0,meter:current.song.meter,mic,pads,vi:vi(),
      onBeat:n=>{
        status.textContent = n<0 ? t("Get ready","Chuẩn bị") : t("Beat ","Phách ")+(n+1)+" / "+total;
        cue.textContent = n<0 ? String(-n) : target(l,n);
        if (n>=0 && current.song.capo && l.mode!=="pulse") {
          sound.textContent = capoLabel(current.song.capo)+t(" · Sounds "," · Âm thực ")+learnShift(target(l,n),current.song.capo);
        }
        hints.dataset.beat = String(Math.abs(n%2));
        if (n>=0) reading?.follow(n);
        draw(n);
      },
      onFeedback:(beat,n)=>{
        progress.value = n+1;
        feedback.dataset.kind = beat.kind;
        feedback.textContent = (n+1)+" · "+beat.tip;
      },
      onError:()=>intro(i,!mic ? t("Audio interrupted. Try again.","Âm thanh bị ngắt. Thử lại nhé.") :
        l.test ? t("Mic unavailable. Check permission or switch to On screen.","Chưa mở được mic. Kiểm tra quyền truy cập hoặc chọn Trên màn hình.") :
        t("Mic unavailable. Check permission or try timing only.","Chưa mở được mic. Kiểm tra quyền truy cập hoặc chọn tập nhịp.")),
      onFinish:result=>{
        if (owner !== "song-study:v1:"+profileSpace) return render();
        finish(i,mic,pads,result);
      }
    });
  }

  function finish(i,mic,pads,{results,score,seconds,focus,advice}) {
    const l = lessonAt(i), pass = score>=threshold(l);
    const previous = current.passed[i];
    const comment = learnBuddy.feedback(current,i,{
      mode:mic?"mic":pads?"pads":"tap",score,results,goal:threshold(l),test:l.test,final:i===lessons.length-1
    });
    if (pass && (!previous || (mic && !previous.mic) || (mic===previous.mic && score>previous.score))) {
      current.passed[i] = {score,mic,pads};
      if (!previous) recordDaily(record=>{record.lesson=(record.lesson||0)+1;});
    }
    current.seconds = (current.seconds || 0) + seconds;
    preferences.save(goalKey(),goalSeconds()+seconds);
    store();
    const scoreline = node("h2",score+"%","sl-score");
    const heading = pass ? (l.test?t("Chapter passed","Đã qua chương"):t("Exercise passed","Đã qua bài")) :
      t("Goal · ","Mục tiêu · ")+threshold(l)+"%";
    const next = i===lessons.length-1?t("Finish","Hoàn tất"):l.test?t("Next chapter","Chương sau"):t("Next exercise","Bài tiếp theo");
    const reviewBeats = el("details",{class:"sl-misses"},node("summary",t("Beats to revisit","Các phách cần tập lại")));
    const missed = el("ol");
    results.forEach((beat,n)=>{
      if (!beat.hit) missed.append(el("li",{value:n+1},(mic || pads) && l.mode!=="pulse" ? node("strong",target(l,n)+" · ") : null,beat.tip));
    });
    reviewBeats.append(missed);
    const tips=learnPracticeTips({lesson:l,results,input:mic?"mic":pads?"pads":"tap",vi:vi()});
    const buddy=learnBuddy.bubble(comment.text,"bong",{tips});
    show(panel(row(pathButton(),node("strong",label(l))),
      el("div",{class:"sl-result"},scoreline,el("div",{},node("strong",heading),
        comment.detail && node("strong",comment.detail,"sl-comparison"),
        line(comment.hits+"/"+results.length+t(" beats · "," phách · ")+labelMode(mic,l,pads),"sl-sub"))),
      el("div",{class:"sl-report"},node("strong",focus),line(advice),
        missed.childElementCount ? reviewBeats : null),
      buddy,
      pass && i===1 && trialComplete() ? trialOffer() : null,
      actions(button("study-retry",t("Try again","Tập lại"),()=>intro(i),pass?"":"sl-main"),
        pass && (signedIn() || available(i+1)) ? button("study-next",next,()=>i===lessons.length-1?map():intro(i+1),"sl-main") : null)),"result");
  }

  document.addEventListener("keydown",e=>{
    if (!session || e.isComposing || e.altKey || e.metaKey || e.ctrlKey ||
        e.target.closest?.("input,textarea,select,[contenteditable=true]")) return;
    if (e.key==="Escape") $("study-stop")?.click();
    if (!e.shiftKey && /^[a-z0-9]$/i.test(e.key)) {
      const pad = $("learn-root").querySelector('[data-pad][data-key="'+e.key.toLowerCase()+'"]');
      if (pad) {
        e.preventDefault();
        if (!e.repeat) pad.click();
      }
    }
    if (e.repeat && e.target.closest?.("[data-pad],#study-tap") && (e.key==="Enter" || e.code==="Space")) e.preventDefault();
    if (tapEnabled && e.code==="Space" && !e.target.closest?.("button:not(#study-tap),a")) {
      e.preventDefault();
      if (!e.repeat) session.tap();
    }
  });
  document.querySelector('.dock [data-page="learn"]').addEventListener("click",event=>{
    if (activePage!=="learn" || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    home();
  });
  function interrupt() {
    stopSample();
    if (session) $("study-stop")?.click();
    if (scan) {stop();welcome();}
  }
  document.addEventListener("visibilitychange",()=>{if(document.hidden) interrupt();});
  window.addEventListener("pagehide",interrupt);
  return {render,stop,editPath,selectExamples,acceptTrial,clearTrial,pendingId,stats:()=>scope==="song-study:v1:"+profileSpace ? {completed:current?completed():0,seconds:current?.seconds||0} : {completed:0,seconds:0}};
})();
