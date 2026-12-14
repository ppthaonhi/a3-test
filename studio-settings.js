"use strict";

// Tool dialogs leave the current route, microphone and practice controls in place.
// The drawer and the individual tools open the same dialogs, with one set of preferences.
const studio = (() => {
  const copy = (en, vi) => language === "vi" ? vi : en;
  const sheet = document.getElementById("settings");
  const quick = document.getElementById("tool-settings");
  let afterSignIn = "account", statsDays = 1;

  function init() {
    Object.assign(translations, {
      "Chung":"General", "Cài đặt chung":"General", "Ngôn ngữ hiển thị":"Display language",
      "Cài đặt khác":"Other settings",
      "Kiểm tra thiết bị":"Device checks", "Công cụ luyện tập":"Practice tools",
      "Micrô":"Microphone", "Mức âm đầu vào":"Input level", "Hình ảnh trực tiếp từ camera":"Live camera preview",
      "Âm thanh và hình ảnh chỉ dùng để kiểm tra trên thiết bị này. DOOME không ghi lại hay tải lên.":
        "DOOME checks audio and video on this device without recording or uploading them.",
      "Tiếng gõ, âm lượng và nhấn phách":"Click sound, volume and beat accents",
      "Số dây, cao độ chuẩn và độ nhạy mic":"Strings, reference pitch and mic sensitivity",
      "Nhạc cụ, hướng sơ đồ và tốc độ rải":"Instrument, diagram orientation and picking speed",
      "Hồ sơ":"Profile", "Hướng dẫn học đàn":"Learn guide",
      "Trợ giúp":"Support", "Phím tắt":"Keyboard shortcuts",
      "Tạo tài khoản":"Create an account",
      "Hướng dẫn Tuner":"Tuner guide", "Cài đặt Tuner":"Tuner settings",
      "Hướng dẫn Chords":"Chords guide", "Cài đặt Chords":"Chords settings",
      "Hướng dẫn Speed Trainer":"Speed Trainer guide", "Hướng dẫn Chord Practice":"Chord Practice guide", "Cài đặt Chord Practice":"Chord Practice settings",
      "Lật sơ đồ hợp âm và đầu đàn theo tay thuận.":"Mirror the chord diagrams and tuner headstock.",
      "Tốc độ rải":"Picking speed", "Tốc độ phát từng nốt khi nghe hợp âm.":"Choose how fast the individual notes play.",
      "Thống kê":"Stats", "Thống kê luyện tập":"Practice stats", "Chia sẻ":"Share", "Tài khoản":"Account",
      "Chia sẻ thiết lập":"Share your setup", "Tên thiết lập":"Setup name",
      "Tạo liên kết để bạn bè tập cùng nhịp với cậu.":"Create a link so friends can practise at your tempo.",
      "Ví dụ, khởi động buổi sáng":"Morning warm-up", "Chọn nội dung chia sẻ":"What to include",
      "Liên kết chỉ chứa tên thiết lập và các mục đã chọn. Tài khoản, bài hát và lịch sử luyện tập luôn được giữ riêng.":
        "Only the setup name and selected settings go into the link. Your account, songs and practice history stay private.",
      "Sao chép":"Copy", "Liên kết thiết lập":"Setup link", "Thiết lập được chia sẻ":"Shared setup",
      "Áp dụng thiết lập":"Apply setup", "Âm lượng tiếng gõ":"Click volume"
    });
    deviceChecks.init();
    for (const button of document.querySelectorAll("[data-tool-settings]")) {
      button.onclick = () => openTool(button);
    }
    for (const pop of document.querySelectorAll(".studio-pop")) {
      pop.querySelector(".studio-close").onclick = () => pop.close();
      pop.addEventListener("click", event => {
        if (event.target !== pop) return;
        const r = pop.getBoundingClientRect();
        if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) pop.close();
      });
    }
    quick.addEventListener("close", () => {
      stopMicTest();
      if (!quick.open) $("path-editor").replaceChildren();
    });
    // Settings are redrawn when switching a segment or toggle. Retain keyboard focus.
    quick.addEventListener("click", event => {
      const target = event.target.closest("button");
      if (!target || target.classList.contains("studio-close")) return;
      const index = [...quick.querySelectorAll("button")].indexOf(target);
      queueMicrotask(() => {
        if (quick.open && !target.isConnected) quick.querySelectorAll("button")[index]?.focus({preventScroll:true});
      });
    }, true);
    $("click-volume").oninput = event => {
      opt.clickLevel = Number(event.target.value);
      $("click-value").textContent = Math.round(opt.clickLevel * 100) + "%";
      preferences.save("options",opt);
    };
    $("survey-prefill").onclick = playerProfile.togglePrefill;
    $("auth-modes").onclick = event => {
      const mode = event.target.closest("[data-auth-mode]")?.dataset.authMode;
      if (mode && mode !== authMode) setAuthMode(mode);
    };
    $("setup-form").oninput = invalidateLink;
    $("setup-form").onsubmit = createLink;
    $("copy-setup").onclick = copyLink;
    $("setup-link").onclick = event => event.target.select();
    document.addEventListener("keydown", handleShortcut);
  }

  function handleShortcut(event) {
    if (event.defaultPrevented || event.isComposing || event.repeat || event.ctrlKey || event.metaKey || event.altKey ||
        event.target.isContentEditable || event.target.closest?.("input, textarea, select, [role=textbox]") ||
        document.querySelector("dialog[open]:not(#sheet-panel)")) return;

    const key = event.key.toLowerCase();
    const tempoPage = activePage === "tempo" || activePage === "speed";
    if (key === "?" || (key === "/" && event.shiftKey)) {
      if (activePage === "settings" && settingsTab === "support") closeSettings();
      else openSettingsPane("support");
    } else if (key === "f" && !event.shiftKey && !$("fullscreen").disabled) {
      $("fullscreen").click();
    } else if (activePage === "settings" || activePage === "account" || activePage === "learn") {
      return;
    } else if (tempoPage && (key === "arrowleft" || key === "arrowright")) {
      const delta = (key === "arrowleft" ? -1 : 1) * (event.shiftKey ? 5 : 1);
      const attr = activePage === "speed" ? "data-speed-nudge" : "data-bpm-delta";
      document.querySelector("[" + attr + "='" + delta + "']").click();
    } else if (event.shiftKey) {
      return;
    } else if (key === "p" && !practiceToggle.hidden) practiceToggle.click();
    else if (key === "s") openSettingsPane("stats");
    else if (["t","u","c"].includes(key)) {
      const page = {t:"tempo",u:"tuner",c:"chords"}[key];
      document.querySelector(".dock [data-page='" + page + "']").click();
    } else if (activePage === "speed" && key === "o") $("speed-more").click();
    else if (activePage === "speed" && key === "k" && speedRun) speedTap();
    else if (activePage === "speed" && key === "h" && speedRun) $("speed-hold").click();
    else if (activePage === "speed" && key === "r" && speedResult) {
      speedResult = null;
      renderSpeed();
    } else if (activePage === "ear-training" && key === "n") $("ear-next").click();
    else if (activePage === "ear-training" && key === " " && !event.target.closest("button,a,summary")) $("ear-listen").click();
    else if (activePage === "chord-practice" && key === "n") $("drill-next").click();
    else if (activePage === "chord-practice" && /^[1-6]$/.test(key)) {
      document.querySelector('#drill-diagram [data-string="'+key+'"]')?.click();
    } else if (activePage === "chord-practice" && key === "d") $("drill-shape").click();
    else if (activePage === "chord-practice" && key === " " && !event.target.closest("button,a,summary")) $("drill-listen").click();
    else return;
    event.preventDefault();
  }

  function renderShortcuts() {
    const cap = text => el("kbd", {text});
    const section = (title, rows) => el("section", {}, el("h3", {text:title}),
      ...rows.map(([keys, text, hint]) => el("div", {class:"shortcut-row"},
        el("span", {class:"shortcut-keys"}, ...keys.split(" ").map(k => k === "+" || k === "/" ? k : cap(k))),
        el("div", {}, text, hint && el("small", {text:hint})))));
    $("shortcut-intro").replaceChildren(
      copy("Shortcuts pause while you type. Press ", "Phím tắt tạm ngưng khi cậu nhập liệu. Nhấn "),
      cap("?"), copy(" to open this list again.", " để mở lại danh sách này."));
    const trainer = tr("Luyện tốc độ");
    $("shortcut-list").replaceChildren(
      section("Tempo & " + trainer, [
        ["Space", copy("Start or stop the click", "Bắt đầu hoặc dừng nhịp")],
        ["← / →", copy("Decrease or increase by 1 BPM", "Giảm hoặc tăng 1 BPM")],
        ["Shift + ← / →", copy("Adjust by 5 BPM", "Điều chỉnh 5 BPM")],
        ["O", copy("Open practice options", "Mở tuỳ chọn luyện tập"), trainer],
        ["K", copy("Tap on the beat", "Gõ theo nhịp"), trainer],
        ["H", copy("Hold or release the tempo", "Giữ tốc độ hoặc tiếp tục tăng"), trainer],
        ["R", copy("Return to the starting BPM", "Về BPM ban đầu"), trainer + copy(" · after stopping", " · sau khi dừng")]
      ]),
      section(copy("Navigation","Điều hướng"), [
        ["T",copy("Go to Tempo","Mở Tempo")], ["U",copy("Go to Tuner","Mở Lên dây")],
        ["C",copy("Go to Chords","Mở Hợp âm")], ["P",copy("Toggle Practice mode","Bật hoặc tắt chế độ luyện tập")],
        ["S",copy("View practice stats","Xem thống kê luyện tập")],
        ["F",copy("Enter or exit fullscreen","Bật hoặc thoát toàn màn hình")],
        ["?",copy("Show or close these shortcuts","Mở hoặc đóng danh sách phím tắt")],
        ["Esc",copy("Close a dialog or settings","Đóng hộp thoại hoặc cài đặt")]
      ]),
      section(tr("Luyện tai"), [
        ["Space",copy("Play or replay the question","Nghe hoặc nghe lại câu hỏi")],
        ["1–7",copy("Choose a string or pair by number","Chọn dây hoặc cặp dây theo số")],
        ["N",copy("Next question","Câu tiếp theo")]
      ]),
      section(tr("Luyện hợp âm"), [
        ["Space",tr("Nghe mẫu")], ["1–6",copy("Choose a string by number","Chọn dây theo số")],
        ["N",tr("Hợp âm sau")], ["D",copy("Show or hide the fingering","Hiện hoặc ẩn thế bấm")]
      ])
    );
  }

  function openTool(button) {
    if (activePage === "settings") deviceChecks.stop();
    const tool = button.dataset.toolSettings;
    $("tool-title").textContent = button.getAttribute("aria-label");
    for (const pane of quick.querySelectorAll("[data-tool-pane]")) pane.hidden = pane.dataset.toolPane !== tool;
    $("click-volume").value = opt.clickLevel;
    $("click-value").textContent = Math.round(opt.clickLevel * 100) + "%";
    $("chords-instrument").value = guitar;
    if (tool==="path") songLearn.editPath($("path-editor"));
    else renderOptions();
    quick.showModal();
    quick.querySelector(".tool-scroll").scrollTop = 0;
  }

  function accountLink(mode, backTo = "account", className = "") {
    const name = mode === "signin" ? copy("Sign in","Đăng nhập") : copy("Create an account","Tạo tài khoản");
    return el("button", {type:"button", class:className, text:name, onclick:() => {
      afterSignIn = backTo;
      setAuthMode(mode);
      showSettingsTab("account");
      $(mode === "signup" ? "auth-username" : "auth-email").focus({preventScroll:true});
    }});
  }

  function signInPrompt(tab) {
    return el("div", {class:"continue-prompt"},
      accountLink("signin", tab), copy(" or ", " hoặc "), accountLink("signup", tab), copy(" to continue.", " để tiếp tục."));
  }

  function updateUsername() {
    const name = displayUsername();
    const label = $("set-account").querySelector("b");
    if (label) label.textContent = name;
    $("drawer-account-title").textContent = name
      ? copy("Welcome back, ", "Chào mừng trở lại, ") + name
      : tr("Tài khoản");
  }

  function refreshAccount() {
    const side = $("set-account");
    if (account) {
      side.replaceChildren(el("b"), el("button", {
        type:"button", class:"sign-out", text:copy("Sign out","Đăng xuất"), onclick:signOut
      }));
    } else {
      side.replaceChildren(accountLink("signin", "account", "set-btn"), accountLink("signup", "account", "join-account"));
    }
    $("auth-modes").hidden = Boolean(account);
    for (const button of $("auth-modes").querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(button.dataset.authMode === authMode));
    }
    updateUsername();
    $("drawer-account-sub").textContent = account
      ? copy("Manage your profile and sign-in details.", "Quản lý hồ sơ và thông tin đăng nhập.")
      : copy("Keep your progress and share your setup.", "Lưu tiến độ học và chia sẻ thiết lập của cậu.");
  }

  // Use the same form, credentials and profile editor as Learn, including on direct links.
  function mountAccount(inside) {
    const host = inside ? $("account-mount") : $("account");
    if ($("auth-area").parentElement === host) return;
    host.append($("auth-area"), $("profile-editor"), $("auth-note"));
    if (!inside) host.querySelectorAll('input[type="password"]').forEach(input => { input.value = ""; });
  }
  function showTab(tab, keepScroll = false) {
    for (const child of sheet.parentElement.children) if (child !== sheet) child.inert = true;
    if (!keepScroll) sheet.querySelector(".set-main").scrollTop = 0;
    if (tab === "advanced") deviceChecks.refresh();
    else deviceChecks.stop();
    mountAccount(tab === "account");
    if (tab !== "account") afterSignIn = "account";
    if (tab === "account") renderAccount();
    else refreshAccount();
    if (tab === "learn") playerProfile.render();
    if (tab === "stats") renderStats();
    if (tab === "support") renderShortcuts();
    if (tab === "share") renderShare();
  }
  function afterAuth() {
    const next = afterSignIn;
    afterSignIn = "account";
    renderOptions();
    showSettingsTab(next);
    sheet.querySelector(".set-menu [aria-current]").focus({preventScroll:true});
  }
  function leaveSettings() {
    deviceChecks.stop();
    for (const child of sheet.parentElement.children) if (child !== sheet) child.inert = false;
    mountAccount(false);
    afterSignIn = "account";
    statsDays = 1;
    invalidateLink();
  }

  function activity(days) {
    const today = new Date();
    return Array.from({length:days}, (_, i) => {
      const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i - days + 1, 12);
      const record = preferences.read(todayKey(date), {});
      const lessonTime = Number(preferences.read(dayKey(date), 0));
      const live = i === days - 1 && timer !== undefined ? performance.now() - started : 0;
      const earMs = record.earMs || 0;
      const seconds = Math.floor(((record.tempoMs || 0) + earMs + live) / 1000) + lessonTime;
      return {date, seconds, earMs, sessions:record.tempoSessions || 0, lessons:record.lesson || 0, hits:record.beats || 0};
    });
  }
  function duration(seconds) {
    const minutes = Math.floor(seconds / 60);
    if (minutes >= 60) return Math.floor(minutes / 60) + copy("h ","g ") + minutes % 60 + copy("m","ph");
    return (minutes ? minutes + copy("m ","ph ") : "") + seconds % 60 + copy("s"," giây");
  }
  function updateTime() {
    const clock = $("studio-stats").querySelector(".studio-metrics strong");
    if (clock) clock.textContent = duration(activity(statsDays).reduce((s,day) => s + day.seconds,0));
  }

  function recordBadge() {
    return el("span", {class:"speed-medal",
      html:'<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#trophy-symbol"/></svg>'},
      copy("Personal best","Kỷ lục cá nhân"));
  }

  function speedStats(since) {
    const rows = speedHistory();
    const best = bestSpeedEntry(rows);
    const recent = rows.filter(row => row.at >= since).slice(0,3);
    const date = new Intl.DateTimeFormat(copy("en-GB","vi-VN"), {day:"numeric", month:"short"});
    const clock = new Intl.DateTimeFormat(copy("en-GB","vi-VN"), {hour:"2-digit", minute:"2-digit", hourCycle:"h23"});
    const title = el("div", {class:"speed-record-title"}, el("h3",{text:tr("Luyện tốc độ")}));
    const card = el("section", {class:"set-card speed-history"}, title);
    if (best) {
      title.append(recordBadge());
      card.append(el("div", {class:"speed-best"},
        el("strong", {text:best.best + " BPM"}),
        best.previous > 0 && el("span", {text:"+" + (best.best - best.previous) + " BPM"}),
        el("time", {text:date.format(best.at)})));
    }
    card.append(el("p", {class:"record-note", text:copy(
      "Your record is the fastest BPM held for a full bar. It tracks the metronome, so it can’t judge your playing.",
      "Kỷ lục là BPM cao nhất máy giữ trọn một ô nhịp. Máy chỉ đo tốc độ tập, chưa chấm độ chính xác của tiếng đàn.")}));
    if (recent.length) {
      card.append(el("h4",{text:copy("Recent sessions","Các lượt tập gần đây")}),
        ...recent.map(row => el("div", {class:"speed-history-row"},
          el("time", {text:(statsDays > 1 ? date.format(row.at) + " · " : "") + clock.format(row.at)}),
          el("span",{text:speedResultTime(row.ms)}),
          el("b",{text:row.best ? row.best + " BPM" : copy("Under a bar","Chưa đủ ô")}))));
    }
    if (!account) card.append(el("p",{class:"record-note",text:copy(
      "Guest results are saved in this browser.", "Kết quả của khách được lưu trong trình duyệt này.")}));
    return card;
  }

  function earStats(since, ms) {
    const {size, high, at, rounds, accuracy, recent} = earTrainer.stats(since);
    const locale = copy("en-GB","vi-VN");
    const date = new Intl.DateTimeFormat(locale, {day:"numeric", month:"short"});
    const clock = new Intl.DateTimeFormat(locale, {hour:"2-digit", minute:"2-digit", hourCycle:"h23"});
    const title = el("div", {class:"speed-record-title"}, el("h3",{text:tr("Luyện tai")}));
    const card = el("section", {class:"set-card speed-history ear-history"}, title);
    if (high !== null) {
      title.append(recordBadge());
      card.append(el("div", {class:"speed-best"},
        el("strong", {text:high + "/" + size}),
        at && el("time", {text:date.format(at)})));
    }
    const roundCount = rounds + copy(rounds === 1 ? " round" : " rounds", " lượt");
    const summary = [roundCount, accuracy !== null && accuracy + copy("% correct","% đúng"),
      duration(Math.floor(ms / 1000))].filter(Boolean).join(" · ");
    if (ms || rounds) card.append(el("p", {class:"record-note", text:summary}));
    if (!recent.length) {
      card.append(el("p", {class:"record-note", text:copy(
        "Finish a 10-question round to see it here.", "Hoàn thành một lượt 10 câu để xem kết quả ở đây.")}));
      return card;
    }
    card.append(el("h4",{text:copy("Recent rounds","Các lượt tập gần đây")}));
    for (const row of recent) {
      const drill = tr(row.mode === "pitch" ? "Cao hay thấp hơn" : "Nhận biết dây");
      const tuning = tuningFamily(row.instrument)[row.strings]?.find(([id]) => id === row.tuning);
      const setup = [HS_NAMES[row.instrument],stringLabel(row.strings),tuning && tr(tuning[1])].filter(Boolean).join(" · ");
      card.append(el("div", {class:"speed-history-row"},
        el("time", {text:(statsDays > 1 ? date.format(row.at) + " · " : "") + clock.format(row.at)}),
        el("span", {}, drill, el("small",{text:setup})),
        el("b",{text:row.score + "/" + size})));
    }
    return card;
  }

  function renderStats() {
    const host = $("studio-stats");
    const filters = el("div", {class:"stats-period"}, ...[
      [1, copy("Today","Hôm nay")], [7, copy("7 days","7 ngày")], [30, copy("30 days","30 ngày")]
    ].map(([days, label]) => el("button", {
      type:"button", text:label, "aria-pressed":String(days === statsDays),
      onclick:() => {
        statsDays = days;
        renderStats();
        host.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
      }
    })));
    host.replaceChildren(filters);
    if (!account && statsDays > 1) {
      host.append(el("div", {class:"set-card history-prompt"},
        el("h3", {text:copy("Practice history","Lịch sử luyện tập")}),
        el("p", {text:copy("Track your playing time and progress over several days.", "Theo dõi thời gian tập và tiến độ qua nhiều ngày.")}),
        signInPrompt("stats")));
      return;
    }
    const data = activity(statsDays);
    const sum = key => data.reduce((n, day) => n + day[key], 0);
    const metrics = [
      [copy("Practice time","Thời gian tập"), duration(sum("seconds"))],
      [copy("Tempo sessions","Lượt tập nhịp"), sum("sessions")],
      [copy("Lessons completed","Bài đã xong"), sum("lessons")],
      [copy("Beats on time","Phách đúng"), sum("hits")]
    ];
    host.append(el("div", {class:"studio-metrics"}, ...metrics.map(([label, value]) =>
      el("div", {}, el("span", {text:label}), el("strong", {text:value})))));
    host.append(el("p", {class:"stats-note",text:copy(
      "Time includes Tempo, Speed Trainer, Ear Training and lessons.",
      "Thời gian gồm tập nhịp, luyện tốc độ, luyện tai và học bài.")}));
    const since = new Date(data[0].date).setHours(0,0,0,0);
    host.append(speedStats(since), earStats(since, sum("earMs")));
    if (statsDays === 1) {
      const today = daily();
      const goals = [
        [copy("Complete a lesson","Hoàn thành một bài"),today.lesson,1],
        [copy("Listen to three strings","Nghe nốt mẫu của ba dây"),today.strings.length,3],
        [copy("Tap eight beats on time","Chạm đúng tám phách"),today.beats,8]
      ];
      host.append(el("div", {class:"set-card todays-goals"},
        el("h3", {text:copy("Today's tasks","Nhiệm vụ hôm nay")}),
        ...goals.map(([label,n,goal]) => el("label", {},label,el("span", {text:Math.min(n,goal) + " / " + goal}),
          el("progress", {max:goal,value:Math.min(n,goal)})))));
    } else {
      const peak = Math.max(1, ...data.map(day => day.seconds));
      const format = new Intl.DateTimeFormat(copy("en","vi"), {day:"numeric",month:"short"});
      const dateText = day => format.format(day.date);
      const bars = el("div", {class:"history-bars"}, ...data.map(day => {
        const caption = dateText(day) + " · " + duration(day.seconds);
        return el("span", {title:caption, role:"img","aria-label":caption},
          el("i", {style:"height:" + Math.round(100 * day.seconds / peak) + "%"}));
      }));
      host.append(el("div", {class:"set-card history-chart"},
        el("h3",{text:copy("Daily practice time","Thời gian tập mỗi ngày")}), bars,
        el("div",{}, dateText(data[0]), el("span", {text:dateText(data.at(-1))}))));
    }
    if (!account) host.append(el("p", {class:"stats-note",text:copy(
      "Sign in to view your 7-day and 30-day history.", "Đăng nhập để xem lịch sử 7 ngày và 30 ngày.")}));
  }

  // Only these settings may enter a link. Neither names from the profile nor device IDs are exported.
  const setupGroups = {
    tempo: {
      label:() => "Tempo",
      read:() => {
        const values = [clampBpm(bpm.value), tempoAccents.key(), Number($("subdivision").value)];
        const custom = tempoAccents.custom();
        if (custom) values.push(custom);
        return values;
      },
      valid:v => (tuple(v,3) || tuple(v,4)) && integer(v[0],30,300) &&
        (integer(v[1],2,7) || v[1] === "6/8" || v[1] === "7/8") && integer(v[2],1,4) &&
        (v.length === 3 || tempoAccents.validPattern(v[1],v[3])),
      describe:([speed,meter,sub,pattern]) => speed + " BPM · " + tempoAccents.signature(meter) + " · " +
        tempoAccents.divisions(meter)[sub-1][0] + (pattern ? " · " + tr("Nhấn phách") + " " + (pattern.join(", ") || tr("Tắt")) : ""),
      apply:([speed,meter,sub,pattern]) => {
        setBpm(speed);
        changeField("meter",meter);
        changeField("subdivision",sub);
        tempoAccents.apply(pattern);
      }
    },
    tuner: {
      label:() => tr("Lên dây"),
      read:() => [opt.a4, precisionWindow],
      valid:v => tuple(v,2) && integer(v[0],430,450) && [2,5].includes(v[1]),
      describe:([a4,window]) => "A4 · " + a4 + " Hz · ±" + window + " ¢",
      apply:([a4,window]) => { opt.a4 = a4; changeField("precision-window",window); }
    },
    chords: {
      label:() => tr("Hợp âm"),
      read:() => [guitar, opt.lefty, opt.arpRate],
      valid:v => tuple(v,3) && ["classic","electric","bass"].includes(v[0]) && typeof v[1] === "boolean" && [.75,1,1.5].includes(v[2]),
      describe:([instrument,left,rate]) => [guitars[instrument].label,tr(left?"Tay trái":"Tay phải"),rate*100+"%"].join(" · "),
      apply:([instrument,left,rate]) => { opt.lefty = left; opt.arpRate = rate; changeField("chords-instrument", instrument); }
    },
    click: {
      label:() => tr("Tiếng gõ"),
      read:() => [opt.click,opt.accent,opt.clickLevel],
      valid:v => tuple(v,3) && ["beep","wood","click"].includes(v[0]) && typeof v[1] === "boolean" && level(v[2]),
      describe:([tone,accent,volume]) => tr({beep:"Bíp",wood:"Gỗ",click:"Tách"}[tone]) + " · " + Math.round(volume*100) + "%" +
        (accent ? copy(" · Manual accents", " · Tự chọn phách") : copy(" · Auto accents", " · Nhấn tự động")),
      apply:([click,accent,clickLevel]) => Object.assign(opt,{click,accent,clickLevel})
    },
    volume: {
      label:() => tr("Âm lượng"),
      read:() => volumeLevel(), valid:level,
      describe:v => Math.round(v*100) + "%",
      apply:v => { $("volume").value = String(v); $("volume").dispatchEvent(new Event("input")); }
    }
  };
  function tuple(value, length) { return Array.isArray(value) && value.length === length; }
  function integer(n,min,max) { return Number.isInteger(n) && n >= min && n <= max; }
  function level(n) { return Number.isFinite(n) && n >= 0 && n <= 1; }
  function changeField(id,value) {
    $(id).value = String(value);
    $(id).dispatchEvent(new Event("change",{bubbles:true}));
  }
  function invalidateLink() {
    $("setup-link").value = "";
    $("setup-result").hidden = true;
    $("setup-status").textContent = "";
  }
  function renderShare() {
    const options = $("setup-options");
    const chosen = new Set([...options.querySelectorAll(":checked")].map(input => input.value));
    const first = !options.children.length;
    options.replaceChildren(...Object.entries(setupGroups).map(([key,group]) => {
      const field = el("input", {type:"checkbox",value:key});
      field.checked = first ? !["volume","chords"].includes(key) : chosen.has(key);
      return el("label", {}, field, el("span", {}, group.label(), el("small", {text:group.describe(group.read())})));
    }));
    invalidateLink();
    $("setup-action").replaceChildren(account ? el("button",{class:"set-btn",type:"submit",text:copy("Create link","Tạo liên kết")}) : signInPrompt("share"));
  }
  function createLink(event) {
    event.preventDefault();
    if (!account) return;
    const groups = {};
    for (const input of $("setup-options").querySelectorAll(":checked")) {
      groups[input.value] = setupGroups[input.value].read();
    }
    if (!Object.keys(groups).length) {
      $("setup-status").textContent = copy("Select at least one setting.", "Chọn ít nhất một mục.");
      return;
    }
    const payload = {v:1,name:$("setup-name").value.trim().slice(0,60),groups};
    const url = new URL(location.href);
    url.search = "";
    url.hash = "/tempo?setup=" + encodeURIComponent(JSON.stringify(payload));
    $("setup-link").value = url.href;
    $("setup-result").hidden = false;
    $("setup-status").textContent = copy("Anyone with access to this site can open the link.", "Ai có quyền truy cập DOOME đều có thể mở liên kết.");
    $("setup-link").select();
  }
  async function copyLink() {
    try {
      await navigator.clipboard.writeText($("setup-link").value);
      $("setup-status").textContent = copy("Link copied.", "Đã sao chép liên kết.");
    } catch {
      $("setup-link").focus();
      $("setup-link").select();
      $("setup-status").textContent = copy("Select Copy on your device.", "Chọn Sao chép trên thiết bị của cậu.");
    }
  }
  function preview(encoded) {
    const pop = $("setup-preview"), apply = $("apply-setup");
    history.replaceState(null,"","#/tempo");
    apply.hidden = true;
    apply.onclick = null;
    $("import-values").replaceChildren();
    let request;
    try {
      if (encoded.length > 4096) throw new Error();
      request = JSON.parse(decodeURIComponent(encoded));
      if (request.v !== 1 || typeof request.name !== "string" || request.name.length > 60) throw new Error();
      // Older setup links may still include a retired background.
      const entries = Object.entries(request.groups).filter(([key]) => key !== "theme");
      if (!entries.length && Object.hasOwn(request.groups,"theme")) {
        $("import-name").textContent = copy("This link only shared a background that is no longer available.", "Liên kết này chỉ chia sẻ một hình nền cũ đã được gỡ.");
        pop.showModal();
        return;
      }
      if (!entries.length || entries.some(([key,val]) => !Object.hasOwn(setupGroups,key) || !setupGroups[key].valid(val))) throw new Error();
      $("import-name").textContent = request.name || copy("Guitar practice","Luyện đàn");
      for (const [key,value] of entries) {
        const group = setupGroups[key];
        $("import-values").append(el("div",{class:"set-row"},group.label(),el("strong",{text:group.describe(value)})));
      }
      apply.hidden = false;
      apply.onclick = () => {
        for (const [key,value] of entries) setupGroups[key].apply(value);
        preferences.save("options",opt);
        applyOptions();
        pop.close();
      };
    } catch {
      $("import-name").textContent = copy("This setup link is invalid.", "Liên kết thiết lập không hợp lệ.");
    }
    pop.showModal();
  }

  return {init, showTab, afterAuth, leaveSettings, refreshAccount, updateUsername, preview, updateTime, renderStats};
})();
