"use strict";

// Learning defaults belong to the active user. Individual songs keep their settings.
const playerProfile = (() => {
  const t = (en,vi) => language==="vi" ? vi : en;
  const key = () => profileKey("player-profile");
  const fields = () => [
    ["instrument",t("Instrument","Nhạc cụ"),[
      ["classic",t("Acoustic","Guitar thùng")],["electric",t("Electric","Guitar điện")],["bass","Bass"]]],
    ["level",t("Skill level","Trình độ"),[
      ["beginner",t("Beginner","Mới bắt đầu")],["intermediate",t("Intermediate","Trung cấp")],["advanced",t("Advanced","Nâng cao")]]],
    ["hand",t("Picking hand","Tay gảy đàn"),[
      ["right",t("Right","Tay phải")],["left",t("Left","Tay trái")],["both",t("Both","Cả hai")],["unsure",t("Not sure","Chưa rõ")]]]
  ];

  function validFields(source) {
    const profile = {};
    for (const [field,,choices] of fields()) {
      if (choices.some(([id])=>id===source?.[field])) profile[field] = source[field];
    }
    return profile;
  }
  function saved() {
    return validFields(preferences.read(key(),{}));
  }
  // A profile can be saved without granting permission to reuse it in Learn.
  const prefillKey = () => profileKey("survey-prefill");
  const prefillEnabled = () => preferences.read(prefillKey(),null)?.enabled === true;
  function surveyAnswers() {
    return prefillEnabled() ? saved() : {};
  }
  function togglePrefill() {
    preferences.save(prefillKey(),{enabled:!prefillEnabled(),updatedAt:Date.now()});
    render();
  }
  // A change in another tab must also apply to the next survey here.
  window.addEventListener("storage", event => {
    if (!event.key?.startsWith("doome-focus-file:") || !event.key.endsWith(":survey-prefill")) return;
    const changed = event.key.slice("doome-focus-file:".length);
    sessionPreferences.delete(changed);
    if (changed === prefillKey()) render();
  });
  // Device settings are fallbacks for the tools, never answers to a survey.
  function read() {
    return {instrument:guitar,hand:opt.defaultLefty ? "left" : "right",...saved()};
  }
  function applyHand() {
    const hand = read().hand;
    opt.lefty = hand==="left" || (hand!=="right" && opt.defaultLefty);
  }
  function save(field,value) {
    const profile = {...saved(),[field]:value,updatedAt:Date.now()};
    preferences.save(key(),profile);
    if (field==="hand") {
      applyHand();
      renderStrings();
    }
    for (const group of document.querySelectorAll("[data-player-fields] [data-field]")) {
      for (const b of group.children) b.setAttribute("aria-pressed",String(profile[group.dataset.field]===b.value));
    }
    if (field==="instrument" && activePage==="learn") songLearn.selectExamples(value);
  }
  function rows(profile,choose) {
    return fields().map(([field,label,choices])=>
      optRow(label,"",el("div",{class:"set-seg",role:"group","data-field":field,"aria-label":label},
        ...choices.map(([value,text])=>el("button",{type:"button",text,value,
          "aria-pressed":String(value===profile[field]),onclick:()=>choose(field,value)})))));
  }
  function render() {
    const profile = saved();
    const enabled = prefillEnabled();
    $("survey-prefill").setAttribute("aria-checked",String(enabled));
    $("survey-prefill-name").textContent = t("Autofill surveys from Profile","Tự điền khảo sát từ Hồ sơ");
    $("survey-prefill-hint").textContent = t(
      "Use your saved instrument, skill level and picking hand in new Learn surveys.",
      "Dùng nhạc cụ, trình độ và tay gảy đã lưu cho các khảo sát mới trong Học đàn.") +
      (account ? "" : t(" Applies only to guests in this browser."," Chỉ áp dụng cho khách trên trình duyệt này."));
    for (const host of document.querySelectorAll("[data-player-fields]")) {
      const hint = el("p",{class:"player-hint",text:enabled ? t(
        "New surveys use these answers. Examples use the instrument from their tab. You can change your answers for each song.",
        "Khảo sát mới sẽ điền sẵn các mục này. Với bài mẫu, nhạc cụ sẽ theo nhóm bài cậu chọn. Cậu có thể chỉnh lại cho từng bài.") : host.closest("#opt-player") ? t(
        "Autofill is off. You can turn it on below to use these answers in new surveys.",
        "Tự điền đang tắt. Cậu có thể bật bên dưới để dùng các câu trả lời này cho khảo sát mới.") : t(
        "Survey autofill is off. To use these answers for new songs, turn it on in Settings → Profile.",
        "Tự điền khảo sát đang tắt. Để dùng các câu trả lời này cho bài mới, hãy bật trong Cài đặt → Hồ sơ.")});
      host.replaceChildren(hint,...rows(profile,save));
    }
  }

  // Keep signup answers separate from the guest's profile until sign-in succeeds.
  let draft = {};
  function renderSignup(open) {
    const host = $("signup-profile");
    host.hidden = !open;
    if (!open) {
      draft = {};
      host.replaceChildren();
      return;
    }
    const hint = el("p",{class:"player-hint",text:t(
      "Optional. These answers are saved in Profile. To autofill new surveys, turn it on in Settings → Profile after signing in.",
      "Không bắt buộc. Câu trả lời sẽ được lưu vào Hồ sơ. Sau khi đăng nhập, cậu có thể bật tự điền khảo sát trong Cài đặt → Hồ sơ.")});
    host.replaceChildren(hint,...rows(draft,(field,value)=>{
      if (draft[field]===value) delete draft[field];
      else draft[field]=value;
      for (const b of host.querySelectorAll('[data-field="'+field+'"] button'))
        b.setAttribute("aria-pressed",String(draft[field]===b.value));
    }));
  }
  function seed(answers) {
    const profile = validFields(answers);
    if (!account || !Object.keys(profile).length || preferences.read(key(),null)) return;
    // These are initial answers only. A previous edit in cloud progress wins on a new device.
    preferences.save(key(),{...profile,updatedAt:1});
    refresh();
  }
  function refresh() {
    const before = opt.lefty;
    applyHand();
    if (before!==opt.lefty) renderStrings();
    render();
    if (activePage==="learn") songLearn.selectExamples(read().instrument);
  }
  return {read,saved,surveyAnswers,togglePrefill,applyHand,save,render,refresh,renderSignup,signupAnswers:()=>({...draft}),seed,instruments:()=>fields()[0][2]};
})();
