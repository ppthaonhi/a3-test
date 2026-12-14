"use strict";

// Per-song preferences. The same labels are used by the survey and the saved path.
const learnPreferences = (() => {
  const t = (en,vi) => language === "vi" ? vi : en;
  function groups(song) {
    const bass = song.instrument === "bass";
    const single = bass || song.role === "lead";
    return {
      ready: [
        ["pickup", t("Does your instrument have a pickup?","Đàn của cậu có pickup không?"), [
          ["yes", t("Yes","Có")], ["no", t("No","Không")], ["unsure", t("Not sure","Chưa rõ")]
        ], t("A pickup sends the sound of your strings to an amp or audio interface.",
          "Pickup thu rung động của dây để đưa tín hiệu ra ampli hoặc sound card.")]
      ],
      hand: [
        ["pick", t("What do you play with?","Cậu thường gảy dây bằng gì?"), [
          ["pick",t("A pick","Miếng gảy")], ["fingers",t("Fingers","Ngón tay")],
          ["both",t("Both","Cả hai")], ["unsure",t("Still exploring","Đang thử")]
        ]]
      ],
      role: [
        ["goal", t("What would you like to play for?","Cậu muốn chơi đàn để làm gì?"), [
          ["enjoy",t("Play for myself","Giải trí")],
          ["accompany",bass ? t("Back up a band","Đệm cho ban nhạc") : t("Accompany singing","Đệm hát")],
          ["perform",t("Get ready to perform","Chuẩn bị biểu diễn")], ["improvise",t("Improvise","Chơi ngẫu hứng")]
        ]],
        ...bass ? [] : [["strum", t("Would you like to learn strumming?","Cậu có muốn học cách quạt dây?"), [
          [true,t("Yes, down and up","Có, quạt xuống và lên")],[false,t("Skip it for now","Để sau")]
        ]]]
      ],
      level: [
        ["studyStyle", t("How do you like to learn?","Cậu muốn học theo cách nào?"), [
          ["practice",t("More practice","Luyện nhiều"),t("Longer drills","Tập đoạn dài hơn")],
          ["balanced",t("A bit of both","Cân bằng"),t("Learn and play","Học rồi chơi")],
          ["theory",t("New concepts","Kiến thức mới"),t("Short studies","Tập từng ý nhỏ")]
        ]]
      ],
      familiar: [
        ["reading", t("What do you want to learn to read?","Cậu muốn học đọc kiểu nào?"), [
          ["tab",bass ? "Bass TAB" : "Guitar TAB",t("Strings and frets","Dây và ngăn bấm")],
          ["sheet",t("Sheet music","Khuông nhạc"),t("Notes on a staff","Nốt trên 5 dòng kẻ")],
          ["both",t("Both","Cả hai"),t("Match TAB to notes","Đối chiếu TAB với nốt")],
          ["none",t("Skip reading","Chưa tập đọc"),t("Play by ear and cues","Nghe và làm theo gợi ý")]
        ],t("DOOME builds practice phrases from the chords. The melody may differ from the original.",
          "DOOME tạo câu nhạc để tập đọc từ vòng hợp âm của bài. Giai điệu có thể khác bản gốc.")]
      ],
      focus: [
        ["startTopic",t("What should we start with?","Cậu muốn bắt đầu từ đâu?"),[
          ["pulse",t("Counting beats","Cách đếm phách")],["notes",t("Finding notes","Tìm nốt trên cần")],
          ...single ? [] : [["chords",t("Chord shapes","Thế bấm hợp âm")]],
          ...song.reading === "none" ? [] : [["reading",song.reading==="both" ? t("TAB and notation","TAB và khuông nhạc") :
            song.reading==="tab" ? t("Reading TAB","Đọc TAB") : t("Reading notes","Đọc nốt nhạc")]],
          ["technique",song.strum ? t("Strumming","Quạt dây") : t("Picking technique","Kỹ thuật gảy")],
          ["song",t("A phrase from the song","Một đoạn trong bài")]
        ], t("This sets your first lesson. We’ll keep your main goal in the rest of the path.",
          "Lựa chọn này quyết định bài đầu tiên. Những bài sau vẫn bám sát mục tiêu của cậu.")]
      ]
    };
  }

  const instruments = () => [
    ["classic",t("Acoustic / classical","Guitar thùng / cổ điển")],["electric",t("Electric guitar","Guitar điện")],["bass","Bass"]
  ];
  const stringsFor = type => type ? countsFor(type).map(n=>[n,n+t(" strings"," dây")]) : [];
  function select(id,placeholder,choices,value) {
    const empty = new Option(placeholder,"");
    empty.disabled = true;
    const field = el("select",{id,required:""},empty,...choices.map(([key,text])=>new Option(text,key)));
    field.value = choices.some(([key])=>key===value) ? String(value) : "";
    return field;
  }
  function setup(song, host, validate) {
    const instrument = select("study-instrument",t("Choose instrument","Chọn đàn"),instruments(),song.instrument);
    const strings = select("study-strings",t("Choose strings","Chọn số dây"),stringsFor(instrument.value),song.strings);
    strings.disabled = !instrument.value;
    instrument.onchange = ()=>{
      if (instrument.value===song.instrument) return;
      song.instrument = instrument.value;
      delete song.strings;
      if (song.instrument==="bass") delete song.strum;
      strings.length = 1;
      for (const [n,text] of stringsFor(song.instrument)) strings.add(new Option(text,n));
      strings.disabled = false;
      strings.value = "";
      validate();
    };
    strings.onchange = ()=>{
      song.strings = Number(strings.value);
      validate();
    };
    host.prepend(el("div",{class:"sl-key-fields sl-equipment"},
      el("label",{},t("Instrument","Loại đàn"),instrument),
      el("label",{},t("Number of strings","Số dây"),strings)));
  }

  function extra(song,step,update) {
    const fields = groups(song)[step] || [];
    const sections = fields.map(([key,question,choices,hint])=>{
      if (!choices.some(([value])=>value===song[key])) delete song[key];
      const label = el("strong",{text:question,id:"sl-label-"+key});
      const list = el("div",{class:"sl-answer-grid",role:"group","data-field":key,"aria-labelledby":label.id});
      for(const [value,text,detail] of choices) {
        const option = el("button",{type:"button","aria-pressed":String(song[key]===value),"data-answer":value,onclick:()=>{
          song[key]=value;
          for(const b of list.children) b.setAttribute("aria-pressed",String(b===option));
          update();
        }},el("span",{text}),detail && el("small",{text:detail}));
        list.append(option);
      }
      return el("div",{class:"sl-extra"},label,list,hint && el("small",{text:hint}));
    });
    return {sections,valid:()=>fields.every(([key])=>song[key]!=null)};
  }

  // Always edit a draft. Survey choices and their dependent options are shared
  // with the first-run flow, but the user's saved answers stay visible here.
  function edit(host, song, questions, shifts, capos, rebuild) {
    const dialog = host.closest("dialog");
    const draft = {...song};
    const form = el("form",{id:"study-settings"});
    const title = el("p",{class:"path-title",text:song.title});
    const submit = el("button",{class:"set-btn",id:"study-rebuild",type:"submit",
      text:t("Rebuild path","Tạo lại lộ trình")});
    const cancel = el("button",{type:"button",class:"path-secondary",text:t("Cancel","Hủy"),onclick:()=>dialog.close()});
    const status = el("small",{role:"status"});
    const fields = new Map();
    const sections = [
      [t("Instrument","Nhạc cụ"),[
        ["instrument",t("Instrument type","Loại đàn")],["strings",t("Strings","Số dây")],
        ["ready",t("Instrument at hand","Có đàn bên cạnh")],["pickup","Pickup"],
        ["hand",t("Picking hand","Tay gảy")],["pick",t("Play with","Cách gảy")],
        ["strum",t("Learn strumming","Học quạt dây")]
      ]],
      [t("Learning goals","Mục tiêu học"),[
        ["role",t("Part","Vai trò")],["goal",t("Purpose","Mục đích")],
        ["level",t("Skill level","Trình độ")],["familiar",t("Experience with this song","Độ quen thuộc với bài")],
        ["studyStyle",t("Learning style","Cách học")],["reading",t("Reading music","Cách đọc nhạc")],
        ["startTopic",t("Start with","Bắt đầu từ")]
      ]],
      [t("Practice","Luyện tập"),[
        ["focus",t("Focus","Trọng tâm")],["daily",t("Daily practice","Thời gian mỗi ngày")],
        ["semitones",t("Transpose","Dịch tông")],["capoChoice","Capo"],
        ["startBpm",t("Starting BPM","BPM bắt đầu")],["bpm",t("Target BPM","BPM đích")]
      ]]
    ];
    const tabs = el("div",{class:"path-switch",role:"group","aria-label":t("Settings sections","Nhóm cài đặt")});
    const columns = el("div",{class:"path-fields"});
    for (const [heading,items] of sections) {
      const id = "path-group-"+items[0][0];
      const group = el("section",{id},el("h3",{text:heading}));
      const button = el("button",{text:heading,type:"button","aria-controls":id,"aria-pressed":String(!tabs.children.length),
        onclick:()=>{
          for (const tab of tabs.children) tab.setAttribute("aria-pressed",String(button===tab));
          for (const section of columns.children) section.toggleAttribute("data-current",group===section);
        }});
      if (!tabs.children.length) group.toggleAttribute("data-current",true);
      tabs.append(button);
      for (const [key,label] of items) {
        const wrapper = el("label",{},label);
        fields.set(key,{host:wrapper,label});
        group.append(wrapper);
      }
      columns.append(group);
    }
    const foot = el("div",{class:"path-actions"},status,cancel,submit);
    form.append(title,tabs,columns,foot);
    host.replaceChildren(form);

    function update() {
      const changed = [...fields].filter(([key,item])=>!item.host.hidden && draft[key]!==song[key]);
      for (const [index,tab] of Array.from(tabs.children).entries()) {
        tab.toggleAttribute("data-incomplete",!!columns.children[index].querySelector(":invalid"));
      }
      const valid = !tabs.querySelector("[data-incomplete]");
      status.textContent = !valid ? t("Check the blank fields and tempo range.","Kiểm tra các ô trống và khoảng BPM.") :
        !changed.length ? t("Changes apply only to this song.","Các thay đổi chỉ áp dụng cho bài này.") :
        t("Your current path and scores will stay in Saved.","Lộ trình và điểm cũ vẫn nằm trong Đã lưu.");
      submit.disabled = !valid || !changed.length;
      return changed;
    }
    function renderFields(changedKey) {
      const options = Object.fromEntries([...questions(draft),...Object.values(groups(draft)).flat()]
        .map(([key,,choices])=>[key,choices]));
      Object.assign(options,{instrument:instruments(),strings:stringsFor(draft.instrument),semitones:shifts,capoChoice:capos});
      for (const [key,item] of fields) {
        const choices = options[key];
        const numeric = key==="startBpm" || key==="bpm";
        item.host.hidden = !numeric && !choices;
        if (item.host.hidden) {
          item.control?.remove();
          item.control = null;
          continue;
        }
        // Only these menus depend on the instrument, role or reading choice.
        if (item.control && (key===changedKey || !["strings","goal","reading","focus","startTopic"].includes(key))) continue;
        const control = numeric ?
          el("input",{type:"number",inputmode:"numeric",required:"",min:30,max:300,step:1,value:draft[key] ?? ""}) :
          select(null,t("Choose…","Chọn…"),choices,draft[key]);
        control.dataset.option = key;
        if (numeric) {
          control.oninput = ()=>{
            draft[key] = control.valueAsNumber;
            if (key==="bpm") fields.get("startBpm").control.max = control.value || "300";
            update();
          };
        } else {
          control.onchange = ()=>{
            draft[key] = choices.find(([value])=>String(value)===control.value)?.[0];
            if (key==="instrument") {
              delete draft.strings;
              if (draft.instrument==="bass") delete draft.strum;
            }
            if (["instrument","role","reading","strum"].includes(key)) renderFields(key);
            else update();
          };
        }
        item.control?.remove();
        item.control = control;
        item.host.append(control);
      }
      fields.get("startBpm").control.max = draft.bpm || 300;
      update();
    }
    renderFields();
    form.onsubmit = event=>{
      event.preventDefault();
      const changes = update();
      if (submit.disabled || form.hidden) return;
      const scroll = host.parentElement;
      const position = scroll.scrollTop;
      const back = el("button",{id:"study-cancel",class:"path-secondary",type:"button",text:t("Go back","Quay lại"),onclick:()=>{
        prompt.remove();
        form.hidden = false;
        scroll.scrollTop = position;
        submit.focus({preventScroll:true});
      }});
      const confirm = el("button",{id:"study-confirm",class:"set-btn",type:"button",text:t("Rebuild","Tạo lại"),onclick:()=>{
        confirm.disabled = true;
        if (draft.instrument==="bass") delete draft.strum;
        dialog.close();
        rebuild(draft);
      }});
      const prompt = el("section",{class:"path-confirm"},
        el("h3",{text:t("Rebuild this learning path?","Cậu muốn tạo lại lộ trình này chứ?")}),
        el("p",{text:song.title}),
        el("dl",{},...changes.flatMap(([,item])=>[
          el("dt",{text:item.label}),el("dd",{text:item.control.selectedOptions?.[0]?.text || item.control.value})
        ])),
        el("p",{text:t("The new version starts at lesson 1. You can still open your previous path and scores under Saved.",
          "Phiên bản mới bắt đầu từ bài 1. Cậu vẫn có thể mở lộ trình và xem điểm cũ trong Đã lưu.")}),
        el("div",{class:"path-actions"},back,confirm));
      form.hidden = true;
      host.append(prompt);
      scroll.scrollTop = 0;
      back.focus({preventScroll:true});
    };
  }
  return {setup,extra,select,edit};
})();
