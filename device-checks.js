"use strict";

// Device previews are local and independent. A pending permission request may
// resolve after its panel has closed, or after the user has started another test.
const deviceChecks = (() => {
  const t = (en,vi) => language === "vi" ? vi : en;
  const tests = {mic:null, camera:null};
  const meter = document.getElementById("mic-check-level");
  const advanced = {
    page:"settings", video:document.getElementById("camera-check-preview"),
    host:document.getElementById("camera-check-host"), button:document.getElementById("test-camera"),
    status:document.getElementById("camera-check-status")
  };
  let lesson;
  const allowed = ui => !document.hidden && ui.page===activePage && ui.host.isConnected &&
    (ui.page!=="settings" || settingsTab==="advanced");

  function describe(kind, message, ui=advanced) {
    const label = kind==="mic" ? $("mic-check-status") : ui.status;
    if (label.textContent !== message) label.textContent = message;
  }
  function render(kind, message, ui=advanced) {
    const test = tests[kind];
    const mic = kind === "mic";
    const button = mic ? $("test-mic") : ui.button;
    const start = ui===advanced ? t("Test camera","Thử camera") : t("Start camera","Bật camera");
    button.textContent = !test ? (mic ? tr("Thử mic") : start)
      : test.ready ? (mic ? t("Stop mic","Tắt mic") : t("Stop camera","Tắt camera")) : t("Cancel","Hủy");
    button.dataset.active = String(!!test);
    if (!mic) {
      button.setAttribute("aria-pressed",String(!!test));
      if (ui.page==="learn") $("lesson-camera").hidden = !test && !message;
    }
    describe(kind, message || (mic ? t("Check the input level.","Kiểm tra mức âm đầu vào.") :
      t("Track both hands with a virtual instrument.","Theo dõi hai tay cùng mô hình đàn.")),ui);
  }
  function stopOne(kind, message) {
    const test = tests[kind];
    if (!test) return;
    tests[kind] = null;
    if (kind === "mic") {
      cancelAnimationFrame(test.frame);
      test.source?.disconnect();
      test.analyser?.disconnect();
      meter.hidden = true;
      meter.firstElementChild.style.width = "0%";
      meter.setAttribute("aria-valuenow","0");
    } else {
      test.tracker?.stop();
      test.ui.video.hidden = true;
      test.ui.video.srcObject = null;
    }
    test.stream?.getTracks().forEach(track => track.stop());
    render(kind,message,test.ui);
  }
  function stop() {
    stopOne("mic");
    stopOne("camera");
  }
  function listen(test, audio) {
    test.analyser = audio.createAnalyser();
    test.analyser.fftSize = 2048;
    test.source = micBoost(audio.createMediaStreamSource(test.stream));
    test.source.connect(test.analyser);
    const data = new Float32Array(test.analyser.fftSize);
    meter.hidden = false;
    test.ready = true;
    const prompt = t("Play a string or say something.","Gảy một dây hoặc nói thử nhé.");
    render("mic",prompt);
    let lastSound = -Infinity;
    function measure() {
      if (tests.mic !== test) return;
      const {percent,clear} = readMicLevel(test.analyser,data);
      const now = performance.now();
      if (clear) lastSound = now;
      meter.firstElementChild.style.width = percent + "%";
      meter.setAttribute("aria-valuenow",String(Math.round(percent)));
      describe("mic", now-lastSound < 1400 ? tr("Nghe rõ") : prompt);
      test.frame = requestAnimationFrame(measure);
    }
    measure();
  }
  function explain(error) {
    switch (error.name) {
      case "NotAllowedError": case "SecurityError":
        return t("Allow access in your browser’s site settings, then try again.",
          "Cho phép truy cập trong phần cài đặt trang web của trình duyệt rồi thử lại.");
      case "NotFoundError": case "OverconstrainedError":
        return t("Device not found. Check the connection or choose another input.",
          "Không tìm thấy thiết bị. Kiểm tra kết nối hoặc chọn đầu vào khác.");
      case "NotReadableError": case "AbortError":
        return t("Close other apps using this device and try again.",
          "Đóng ứng dụng khác đang dùng thiết bị rồi thử lại.");
      default:
        return t("Couldn’t start the test. Check the device and try again.",
          "Chưa thể bắt đầu. Kiểm tra thiết bị rồi thử lại nhé.");
    }
  }
  async function toggle(kind,ui=advanced) {
    if (tests[kind]) return stopOne(kind);
    if (!allowed(ui)) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      describe(kind,t("Use a browser that supports device access over HTTPS.",
        "Dùng trình duyệt hỗ trợ truy cập thiết bị qua HTTPS nhé."),ui);
      if (ui.page==="learn") $("lesson-camera").hidden=false;
      return;
    }
    const test = {ui};
    tests[kind] = test;
    render(kind,t("Waiting for permission…","Đang chờ cấp quyền…"),ui);
    try {
      const mic = kind === "mic";
      const audio = mic && soundContext();
      const media = await navigator.mediaDevices.getUserMedia(mic
        ? {...micConstraints(),video:false}
        : {audio:false,video:{facingMode:"user",width:{ideal:640},height:{ideal:480}}});
      if (tests[kind] !== test || !allowed(ui)) {
        media.getTracks().forEach(track => track.stop());
        if (tests[kind] === test) stopOne(kind);
        return;
      }
      test.stream = media;
      for (const track of media.getTracks()) {
        track.addEventListener("ended", () => {
          if (tests[kind] === test) stopOne(kind,t("Device disconnected.","Đã ngắt kết nối thiết bị."));
        }, {once:true});
      }
      if (mic) return listen(test,audio);
      const preview = ui.video;
      preview.muted = true;
      preview.srcObject = media;
      preview.hidden = false;
      await preview.play();
      if (tests.camera !== test) return;
      if (!allowed(ui)) return stopOne(kind);
      test.ready = true;
      const profile = playerProfile.read();
      const instrument = ui.song?.instrument || (ui===advanced ? profile.instrument : guitar);
      const strings = ui.song?.strings || (ui.song ? (instrument==="bass" ? 4 : 6) : stringCount(instrument));
      const hand = ui.song?.hand || profile.hand;
      const rig = [guitars[instrument].label, strings+t(" strings"," dây")].join(" · ");
      render("camera", rig+" · "+t("Keep both hands in view.","Giữ hai tay trong khung hình nhé."),ui);
      test.tracker = handTracking.attach({video:preview,host:ui.host,instrument,strings,hand});
    } catch (error) {
      if (tests[kind] === test) stopOne(kind,explain(error));
    }
  }
  function stopPractice() {
    if (tests.camera && tests.camera.ui!==advanced) stopOne("camera");
  }
  function practice(page,card,song) {
    const video = el("video",{playsinline:"",autoplay:"",muted:"",hidden:"",
      "aria-label":t("Live camera preview","Hình ảnh trực tiếp từ camera")});
    const host = el("div",{class:"practice-view",id:page+"-preview"},video);
    const status = el("p",{class:"practice-status",role:"status",id:page+"-status"});
    const ui = {page,host,video,status,song,button:null};
    card.replaceChildren(status,host);
    return ui;
  }
  function cameraButton(ui) {
    const btn = el("button",{id:ui.page+"-camera-toggle",type:"button",class:"camera-trigger",
      "aria-controls":ui.host.id,"aria-describedby":ui.status.id,onclick:()=>toggle("camera",ui)});
    ui.button = btn;
    render("camera",tests.camera?.ui===ui ? ui.status.textContent : null,ui);
    return btn;
  }
  function chordCamera() {
    const card = el("section",{class:"practice-camera"});
    const ui = practice("chords",card);
    card.prepend(el("h2",{text:t("Hand tracking","Theo dõi bàn tay")}),cameraButton(ui));
    const poster = handTracking.preview(guitar,stringCount(),playerProfile.read().hand);
    if (poster) card.insertBefore(poster,ui.host);
    card.append(el("small",{text:t("Face the camera and bring both hands into view. Your video stays on this device.",
      "Đưa cả hai tay vào khung hình để đặt mô hình đàn. Hình ảnh chỉ được xử lý trên thiết bị này.")}));
    return card;
  }
  // Keep the video mounted during the transition from lesson preview to playing.
  function bindLesson(song,row) {
    const dock = $("lesson-camera");
    if (!row || lesson?.song!==song) {
      if (lesson && tests.camera?.ui===lesson) stopOne("camera");
      dock.hidden=true;
      dock.replaceChildren();
      lesson=null;
    }
    if (!row) return;
    lesson ||= practice("learn",dock,song);
    row.append(cameraButton(lesson));
  }
  function refresh() {
    for (const kind of Object.keys(tests)) if (!tests[kind]) render(kind);
  }
  function init() {
    for (const kind of Object.keys(tests)) $("test-"+kind).onclick = () => toggle(kind);
    document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
    addEventListener("pagehide",stop);
  }
  return {init,refresh,stop,stopPractice,chordCamera,bindLesson};
})();
