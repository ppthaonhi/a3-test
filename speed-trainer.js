"use strict";

const speedPresets = {
  warm: {start:60, target:90, step:2, bars:4, countBy:"bars", subdivision:1},
  steady: {start:80, target:120, step:5, bars:4, countBy:"bars", subdivision:1},
  sixteenths: {start:70, target:130, step:4, bars:8, countBy:"bars", subdivision:4},
  minute: {start:90, target:140, step:5, seconds:60, countBy:"seconds", subdivision:1},
  quick: {start:100, target:160, step:10, bars:2, countBy:"bars", subdivision:1}
};
const speedDefaults = {...speedPresets.warm, seconds:60, targetAction:"keep", meter:4, countIn:true};
let speedConfig = speedDefaults;
let speedPlan = buildSpeedPlan(speedDefaults);
let speedRun = null;
let speedResult = null;

function speedTime(milliseconds) {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000));
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

function speedResultTime(ms) {
  return ms < 1000 ? (language === "en" ? "<1s" : "<1 giây") : speedTime(ms);
}

function speedElapsed(run, now = performance.now()) {
  return run.elapsed + (run.begunAt === null ? 0 : Math.max(0, now - run.begunAt));
}

function buildSpeedPlan(config) {
  let time = 0;
  const points = [{time, bpm:config.start}];
  for (let bpm = config.start; bpm < config.target;) {
    const beat = 60000 / bpm;
    const beats = config.countBy === "bars" ? config.bars * tempoAccents.count(config.meter) :
      Math.ceil(config.seconds * 1000 / beat - 1e-9);
    time += beats * beat;
    bpm = Math.min(bpm + config.step, config.target);
    points.push({time, bpm});
  }
  return points;
}

function currentSpeedBpm() {
  return speedRun?.bpm ?? speedResult?.bpm ?? speedConfig.start;
}

function setSpeedBpm(value) {
  const bpm = clampBpm(value);
  if (speedRun) {
    const next = Math.min(speedRun.config.target, bpm);
    if (speedRun.begunAt !== null && next !== speedRun.bpm) changeSpeedBpm(speedRun, next, performance.now());
    else renderSpeed();
  } else {
    if (speedResult && speedResult.bpm !== bpm) speedResult = null;
    updateSpeedPlan({start:bpm});
  }
}

// Keep the normal player and trainer in sync when the user picks a rhythm.
// Extra meters in Practice options remain specific to the trainer.
function updateSpeedPlan(patch) {
  const next = {...speedConfig, ...patch};
  next.target = Math.max(next.start, next.target);
  if (Object.keys(next).some(key => next[key] !== speedConfig[key])) {
    stopClickPreview();
    speedConfig = next;
    speedPlan = buildSpeedPlan(next);
    speedResult = null;
    preferences.save("speed-config", next);
    // Presets and Practice options can also change a shared rhythm.
    for (const setting of ["meter", "subdivision"]) {
      if (!Object.hasOwn(patch, setting)) continue;
      const field = $(setting);
      const value = String(next[setting]);
      if (field.value === value || ![...field.options].some(option => option.value === value)) continue;
      field.value = value;
      field.dispatchEvent(new Event("change", {bubbles:true}));
    }
    if (speedRun) {
      // A new rhythm starts a new bar. Don't count the interrupted bar as complete.
      tick = 0;
      speedRun.config = next;
      speedRun.barBpm = null;
      speedRun.heldInBar = true;
      if (speedRun.begunAt === null && next.countIn) speedRun.countInBeats = tempoAccents.count(next.meter);
      tempoAccents.highlight(-1, $("speed-beats"));
    }
    tempoAccents.render();
  }
  renderSpeed();
}

function syncQuickPlan(config) {
  const every = $("speed-every");
  every.name = config.countBy;
  every.min = 1;
  every.max = every.name === "bars" ? 32 : 600;
  every.setAttribute("aria-label", tr(every.name === "bars" ? "Số ô nhịp mỗi lần tăng" : "Số giây mỗi lần tăng"));
  $("speed-target").min = config.start;
  for (const input of $("speed-quick").elements) {
    const value = String(config[input.name]);
    if (input.value !== value) input.value = value;
  }
  $("speed-quick").disabled = Boolean(speedRun);
  const settings = $("speed-form").elements;
  // Rhythm can be changed mid-session. Start and finish rules apply to the whole run.
  settings.countIn.disabled = Boolean(speedRun);
  $("speed-target-options").disabled = Boolean(speedRun);
  settings.countIn.checked = config.countIn;
  settings.targetAction.value = config.targetAction;
  settings.meter.value = config.meter;
  for (const button of $("speed-subdivision-options").querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(Number(button.value) === config.subdivision));
  }
}

function speedGuideSteps() {
  const {start, target} = speedConfig;
  return [
    {
      target:"#speed .readout",
      vi:["Bắt nhịp", `Bắt đầu ở ${start} BPM (phách mỗi phút). Gảy một dây theo từng tiếng gõ. ${start < target ? "Máy sẽ tự tăng tốc dần." : "Bài này giữ nguyên tốc độ."}`],
      en:["Find the beat", `Start at ${start} BPM (beats per minute). Pick one string on each click. ${start < target ? "The clicks will gradually speed up." : "This plan keeps a steady tempo."}`]
    },
    {
      target:"#preset-toggle",
      vi:["Thử một bài có sẵn", "Khi máy dừng, mở Cài đặt sẵn và chọn Tăng nhẹ. Bài này đi từ 60 đến 90 BPM, tăng 2 BPM sau mỗi 4 ô nhịp."],
      en:["Try a preset", "When stopped, open Presets and pick Gentle climb. It starts at 60 BPM and adds 2 BPM every four bars until you reach 90."]
    },
    {
      target:"#speed-quick",
      vi:["Chỉnh bài ngay tại đây", `Nhập BPM đầu, đích, mức tăng và khoảng tăng theo ô nhịp hoặc giây. Đích hiện tại là ${target} BPM. Số lớn phía trên cũng chỉnh BPM đầu.`],
      en:["Edit your plan here", `Set the start, target, BPM step and interval in bars or seconds. Your target is ${target} BPM. The large BPM also sets the start.`]
    },
    {
      target:"#speed .speed-chart",
      vi:["Biểu đồ tốc độ", "Nét đứt là tốc độ dự kiến, nét liền là tốc độ máy đã phát. Chạm “Gõ theo nhịp” hoặc nhấn K theo tiếng đếm để tập giữ nhịp."],
      en:["Tempo chart", "The dashed line shows your plan. The solid line tracks the clicks. Select “Tap the rhythm” or press K on each beat to practice your timing."]
    },
    {
      target:"#speed-more",
      vi:["Chọn nhịp", "Bấm ⋯ để đổi số chỉ nhịp và chia phách. Thử 6/8, đếm MỘT hai ba, BỐN năm sáu. Trước khi tập, cậu cũng có thể chỉnh đếm vào và cách kết thúc bài ở đây."],
      en:["Choose a rhythm", "Open ⋯ for Time signature and Subdivision. Try 6/8 and count ONE two three, FOUR five six. Before starting, you can also set the count-in and what happens at your target."]
    },
    {
      target:"#speed-settings",
      vi:["Chỉnh tiếng gõ", "Chỉnh âm lượng và chọn tiếng gõ ở đây. Bật Nhấn phách để chọn các số cần nhấn. Tắt để dùng mẫu mặc định."],
      en:["Adjust the click", "Choose a sound and volume here. Turn on Beat accents to pick the numbered beats to stress. Turn it off for the default pattern."]
    },
    {
      target:"#speed .speed-transport",
      vi:["Bắt đầu tập", "BPM ngẫu nhiên đổi tốc độ bắt đầu và giữ nguyên đích. Bấm Bắt đầu để tập. Khi đang tập, bấm H để giữ tốc độ. Bấm H lần nữa để tiếp tục tăng."],
      en:["Start practicing", "Randomize BPM changes the start and keeps your target. Press Start to practice. Press H to hold a speed, then H again to keep climbing."]
    }
  ];
}

let speedTapFeedback;
// Compare actual taps with the nearest main click. A click by itself does not
// count as a player's hit, and the count-in is never scored.
function speedTap() {
  if (speedRun?.begunAt == null) return;
  const period = 60000 / speedRun.bpm;
  const now = performance.now();
  const nearest = now - beatTime > period / 2 ? beatTime + period : beatTime;
  speedRun.hits ??= 0;
  const matched = Math.abs(now - nearest) <= Math.min(120, period / 2) && nearest - countedBeat > period / 2;
  if (matched) {
    countedBeat = nearest;
    speedRun.hits++;
  }
  const button = $("speed-tap");
  button.dataset.hit = String(matched);
  button.textContent = language === "en" ? (matched ? "On beat" : "Try again") : (matched ? "Đúng phách" : "Thử lại");
  clearTimeout(speedTapFeedback);
  speedTapFeedback = setTimeout(resetSpeedTap, 480);
}

function resetSpeedTap() {
  clearTimeout(speedTapFeedback);
  const button = $("speed-tap");
  delete button.dataset.hit;
  button.textContent = tr("Gõ theo nhịp");
}

function renderSpeedState(estimate) {
  let state = "ready", text = tr("Sẵn sàng");
  if (speedRun) {
    const beats = tempoAccents.count(speedRun.config.meter);
    const count = Math.max(1, beats - speedRun.countInBeats);
    [state, text] = speedRun.begunAt === null ? ["count-in", tr("Đếm vào") + " " + count + "/" + beats] :
      speedRun.held ? ["hold", tr("Đang giữ tốc độ")] :
      speedRun.celebrated ? ["record", language === "en" ? "New best" : "Kỷ lục mới"] : ["playing", tr("Đang chạy")];
  } else if (speedResult) {
    state = speedResult.reached ? "reached" : "stopped";
    text = speedResult.reached ? tr("Đã tới đích") :
      (language === "en" ? "Peak " : "Cao nhất ") + speedResult.peak + " BPM";
  } else if (speedConfig.start !== speedConfig.target) {
    text = language === "en" ? `~${estimate} to target` : `~${estimate} đến đích`;
  }
  const label = $("speed-state");
  if (label.dataset.state !== state) label.dataset.state = state;
  if (label.textContent !== text) label.textContent = text;
  const score = $("speed-score");
  score.hidden = !speedResult;
  label.hidden = !score.hidden;
  if (!score.hidden) {
    const {best, newBest, previous} = speedResult;
    const en = language === "en";
    score.classList.toggle("record", newBest);
    const caption = newBest
      ? (previous ? (en ? "New best" : "Kỷ lục mới") : (en ? "First record" : "Mốc đầu")) + " · " + best + " BPM"
      : best ? (en ? "Best bar" : "Ô nhanh nhất") + " · " + best + " BPM" : (en ? "Under a bar" : "Chưa đủ một ô");
    const info = !best ? (en ? "Complete a full bar to set a record." : "Tập trọn một ô nhịp để lập kỷ lục.") :
      newBest && previous ? "+" + (best - previous) + " BPM" : "";
    score.querySelector("span").textContent = caption;
    score.title = [text, info, tr("Thống kê luyện tập")].filter(Boolean).join(" · ");
    score.setAttribute("aria-label", caption + " · " + score.title);
  }
}

function renderSpeed() {
  const config = speedConfig;
  const session = speedRun ?? speedResult;
  const current = currentSpeedBpm();
  const estimate = speedTime(speedPlan.at(-1).time);
  const playing = speedRun !== null;
  const started = playing && speedRun.begunAt !== null;

  renderSpeedState(estimate);
  syncQuickPlan(config);
  $("speed-clock").hidden = !session || (playing && !started);
  $("speed-clock").textContent = speedResult ? speedResultTime(speedResult.elapsed) : speedTime(speedRun ? speedElapsed(speedRun) : 0);
  const readout = $("speed-bpm"), slider = $("speed-bpm-slider");
  if (document.activeElement !== readout || !started) readout.value = current;
  readout.disabled = slider.disabled = playing && !started;
  readout.max = playing ? config.target : 300;
  slider.value = current;
  $("speed-play").classList.toggle("is-playing", playing);
  $("speed-play-label").textContent = tr(playing ? "Dừng" : speedResult ? "Tập tiếp" : "Bắt đầu");
  $("speed-random").hidden = playing;
  $("speed-random").disabled = config.target === 30;
  $("speed-hold").hidden = !playing;
  $("speed-hold").disabled = !started;
  $("speed-hold").setAttribute("aria-pressed", String(Boolean(speedRun?.held)));
  $("speed-hold").textContent = tr(speedRun?.held ? "Tiếp tục tăng" : "Giữ tốc độ");
  document.querySelectorAll("[data-speed-nudge]").forEach(button => {
    button.disabled = (playing && !started) || (Number(button.dataset.speedNudge) < 0 ? current <= 30 : current >= Number(readout.max));
  });

  const actionHelp = {
    keep:"Giữ BPM mục tiêu đến khi cậu bấm dừng.",
    stop:"Dừng ngay khi chạm BPM mục tiêu.",
    loop:"Tập thêm một lượt ở BPM mục tiêu rồi quay về BPM bắt đầu."
  };
  $("speed-target-help").textContent = tr(actionHelp[config.targetAction]);
  if ($("preset-panel").open && !$("speed-presets").hidden) updatePresetTitle();
  for (const button of $("speed-presets").children) {
    button.disabled = playing;
    const preset = speedPresets[button.dataset.speedPreset];
    const selected = Object.entries(preset).every(([key, value]) => config[key] === value);
    button.setAttribute("aria-pressed", String(selected));
    const interval = preset.countBy === "bars" ? preset.bars + " " + tr("ô nhịp") : preset.seconds + " s";
    button.querySelector("small").textContent = `${preset.start}–${preset.target} · +${preset.step} / ${interval}`;
  }
  const transfer = $("speed-open-metronome");
  transfer.hidden = !speedResult;
  if (speedResult) {
    transfer.textContent = `Tempo · ${speedResult.bpm} BPM`;
    transfer.title = language === "en" ? "Open in Tempo" : "Mở trong Tempo";
    transfer.setAttribute("aria-label", transfer.title + " · " + speedResult.bpm + " BPM");
  }
  $("speed-tap").hidden = !started;
  if (!started) resetSpeedTap();
  drawSpeedChart();
}

function startSpeed(resume = false) {
  const config = speedConfig;
  const previous = resume ? speedResult : null;
  const session = previous ?? {
    id:crypto.randomUUID?.() ?? Date.now() + "-" + Math.random(), best:0,
    config, bpm:config.start, peak:config.start, elapsed:0, barsAtTempo:0, msAtTempo:0,
    history:[{time:0, bpm:config.start}]
  };
  speedResult = null;
  startClickTrack({
    ...session, begunAt:null, stepAt:null, held:false, heldInBar:false, barBpm:null,
    recordToBeat:bestSpeedEntry(speedHistory())?.best || 0, celebrated:false, priorHits:session.hits || 0,
    countInBeats: !previous && config.countIn ? tempoAccents.count(config.meter) : 0
  });
}

function toggleSpeed() {
  if (speedRun) stopTempo({recordSession:true});
  else startSpeed(Boolean(speedResult));
}

function accumulateSpeedTime(run, now) {
  if (run.stepAt !== null && !run.held) run.msAtTempo += Math.max(0, now - run.stepAt);
  run.stepAt = now;
}

function changeSpeedBpm(run, bpm, now) {
  run.barBpm = null;
  run.bpm = bpm;
  run.peak = Math.max(run.peak, bpm);
  run.history.push({time:speedElapsed(run, now), bpm});
  run.barsAtTempo = 0;
  run.msAtTempo = 0;
  run.stepAt = now;
  run.heldInBar = run.held || tick % (tempoAccents.count(run.config.meter) * run.config.subdivision) !== 0;
  if (bpm === run.config.target && bpm > run.config.start && run.config.targetAction === "stop") {
    stopTempo({recordSession:true, reachedTarget:true});
    return false;
  }
  renderSpeed();
  return true;
}

function prepareSpeedBeat(position, now) {
  const run = speedRun;
  if (run.countInBeats > 0) {
    run.countInBeats--;
    renderSpeedState();
    return true;
  }
  if (run.begunAt === null) {
    run.begunAt = now;
    run.stepAt = now;
    renderSpeed();
    return true;
  }

  accumulateSpeedTime(run, now);
  if (position === 0) {
    // Only a full bar at an unchanged tempo qualifies. The target may stop before it sounds.
    if (run.barBpm === run.bpm && run.bpm > run.best) {
      run.best = run.bpm;
      if (!run.celebrated && run.best > run.recordToBeat) {
        run.celebrated = true;
        renderSpeedState();
        celebrateSpeedRecord();
      }
    }
    if (!run.heldInBar) run.barsAtTempo++;
    run.heldInBar = run.held;
  }
  const {config} = run;
  const stepDue = config.countBy === "bars" ?
    position === 0 && run.barsAtTempo >= config.bars : run.msAtTempo >= config.seconds * 1000;
  if (run.held || !stepDue) return true;
  if (run.bpm < config.target) return changeSpeedBpm(run, Math.min(config.target, run.bpm + config.step), now);
  if (config.targetAction === "loop" && config.start < config.target) return changeSpeedBpm(run, config.start, now);
  return true;
}

function finishSpeedRun(reached = false) {
  const run = speedRun;
  const now = performance.now();
  if (run.begunAt !== null) {
    accumulateSpeedTime(run, now);
    speedResult = {...run, elapsed:speedElapsed(run, now), begunAt:null, reached, logged:true};
    saveSpeedAttempt(speedResult);
  }
  speedRun = null;
  tempoAccents.highlight(-1, $("speed-beats"));
  renderSpeed();
}

function updateSpeedClock() {
  if (speedRun?.begunAt == null) return;
  const time = speedTime(speedElapsed(speedRun));
  if ($("speed-clock").textContent !== time) {
    $("speed-clock").textContent = time;
    drawSpeedChart();
  }
}

function drawSpeedChart() {
  const canvas = $("speed-chart");
  const {clientWidth:width, clientHeight:height} = canvas;
  if (!width || !height) return;
  const chart = canvas.getContext("2d");
  if (!chart) return;

  const ratio = devicePixelRatio || 1;
  const pixels = Math.round(width * ratio), rows = Math.round(height * ratio);
  if (canvas.width !== pixels || canvas.height !== rows) {
    canvas.width = pixels;
    canvas.height = rows;
  }
  chart.setTransform(ratio, 0, 0, ratio, 0, 0);
  chart.clearRect(0, 0, width, height);

  const config = speedConfig;
  const session = speedRun ?? speedResult;
  const played = session?.history ?? [];
  const elapsed = session ? speedElapsed(session) : 0;
  const duration = Math.max(1000, elapsed, speedPlan.at(-1).time);
  const range = played.reduce(([min, max], point) => [Math.min(min, point.bpm), Math.max(max, point.bpm)],
    [config.start, config.target]);
  // Show the actual BPM bounds. The edit row still labels them in short windows.
  const [low, high] = range;
  const showTimes = height >= 68, showScale = height >= 32;
  const left = showScale ? 31 : 5, right = width - 6;
  const top = showScale ? 8 : 5, bottom = height - (showTimes ? 23 : top);
  const x = time => left + time / duration * (right - left);
  const y = bpm => high === low ? (top + bottom) / 2 : bottom - (bpm - low) / (high - low) * (bottom - top);
  const style = getComputedStyle(canvas);
  const playedColor = style.getPropertyValue("--mauve-deep").trim();
  chart.font = "600 12px " + style.fontFamily;
  chart.textBaseline = "middle";
  chart.fillStyle = style.color;
  if (showTimes) {
    chart.textAlign = "right";
    chart.fillText(speedTime(duration), right, height - 7);
    chart.textAlign = "left";
    chart.fillText("0:00", left, height - 7);
  }
  const levels = [low];
  if (high - low > 1 && height >= 100) levels.push(Math.round((high + low) / 2));
  if (high !== low) levels.push(high);
  chart.textAlign = "right";
  for (const bpm of levels) {
    const target = bpm === config.target;
    if (showScale) chart.fillText(bpm, left - 7, y(bpm));
    chart.setLineDash(target ? [3,4] : []);
    chart.strokeStyle = target ? playedColor : style.getPropertyValue("--rim").trim();
    chart.lineWidth = 1;
    chart.beginPath();
    chart.moveTo(left, y(bpm));
    chart.lineTo(right, y(bpm));
    chart.stroke();
  }
  chart.setLineDash([]);

  const drawSteps = (points, end, color, dashed) => {
    if (!points.length) return;
    chart.strokeStyle = color;
    chart.lineWidth = 2;
    chart.setLineDash(dashed ? [5,4] : []);
    chart.beginPath();
    let previous = points[0];
    chart.moveTo(x(previous.time), y(previous.bpm));
    for (const point of points.slice(1)) {
      chart.lineTo(x(point.time), y(previous.bpm));
      chart.lineTo(x(point.time), y(point.bpm));
      previous = point;
    }
    chart.lineTo(x(end), y(previous.bpm));
    chart.stroke();
  };
  drawSteps(speedPlan, duration, style.getPropertyValue("--galaxy-blue").trim(), true);
  drawSteps(played, elapsed, playedColor, false);
  if (session) {
    chart.fillStyle = style.getPropertyValue("--moonlite-mauve").trim();
    chart.beginPath();
    chart.arc(x(elapsed), y(session.bpm), 4, 0, Math.PI * 2);
    chart.fill();
    chart.stroke();
  }
  const accessible = language === "en" ?
    `Planned tempo from ${config.start} to ${config.target} BPM. ${session ? `Played up to ${session.peak} BPM in ${speedTime(elapsed)}.` : ""}` :
    `Lộ trình dự kiến từ ${config.start} đến ${config.target} BPM. ${session ? `Đã tập đến ${session.peak} BPM trong ${speedTime(elapsed)}.` : ""}`;
  if (canvas.getAttribute("aria-label") !== accessible) canvas.setAttribute("aria-label", accessible);
}

function initSpeedTrainer() {
  $("speed-tap").onclick = speedTap;
  Object.assign(translations, {
    "Luyện tốc độ":"Speed Trainer",
    "Tuỳ chọn luyện tập":"Practice options",
    "Số chỉ nhịp, chia phách và tuỳ chọn luyện tập":"Time signature, subdivision and practice options",
    "Tập tiếp":"Resume",
    "Nghe một ô nhịp chỉ có phách chính để chuẩn bị. Chia phách bắt đầu khi vào bài.":
      "Hear one bar of main beats at your starting BPM. Subdivisions begin when practice starts.",
    "Đã tới đích":"Target reached",
    "Sau mỗi":"Every",
    "giây":"sec",
    "Xong rồi":"Done",
    "Thời gian tập":"Elapsed",
    "Biểu đồ tốc độ":"Tempo chart",
    "Cài đặt sẵn":"Presets",
    "Tăng nhẹ":"Gentle climb",
    "Tăng đều":"Standard ramp",
    "Luyện móc kép":"Sixteenth notes",
    "Tăng mỗi phút":"One-minute steps",
    "Tăng nhanh":"Quick burst",
    "Lộ trình tăng BPM":"Tempo ramp",
    "BPM bắt đầu":"Start BPM",
    "BPM mục tiêu":"Target BPM",
    "Tăng mỗi lần (BPM)":"Increase by (BPM)",
    "Số ô nhịp mỗi lần tăng":"Bars per step",
    "Số giây mỗi lần tăng":"Seconds per step",
    "Cách tính mỗi lần tăng":"Step interval",
    "Khi đạt BPM mục tiêu":"At target BPM",
    "Giữ ở đích":"Keep going",
    "Lặp lại":"Start over",
    "Đếm vào một ô nhịp":"One-bar count-in",
    "Sẵn sàng":"Ready",
    "Đếm vào":"Count-in",
    "Đang chạy":"Running",
    "Đang giữ tốc độ":"Holding tempo",
    "Mục tiêu":"Target",
    "ô nhịp":"bars",
    "Giữ tốc độ":"Hold tempo",
    "Tiếp tục tăng":"Release hold",
    "Giữ BPM mục tiêu đến khi cậu bấm dừng.":"Stay at the target tempo until you stop.",
    "Dừng ngay khi chạm BPM mục tiêu.":"Stop the moment you reach the target.",
    "Tập thêm một lượt ở BPM mục tiêu rồi quay về BPM bắt đầu.":"Play one interval at the target before returning to the start."
  });

  const settings = $("speed-form").elements;
  for (const option of $("meter").options) settings.meter.add(new Option(option.textContent, option.value));
  for (const n of [1,8,9,10,11,12]) settings.meter.add(new Option(tempoAccents.signature(n), n));
  const divisions = $("speed-subdivision-options").querySelector(".speed-options");
  for (const {value} of $("subdivision").options) {
    divisions.append(el("button", {
      type:"button", value, onclick:() => updateSpeedPlan({subdivision:Number(value)})
    }));
  }
  const quick = $("speed-quick");
  const stored = preferences.read("speed-config", {}) ?? {};
  const config = {...speedDefaults};
  for (const input of [$("speed-from"), $("speed-target"), $("speed-increase")]) {
    const value = stored[input.name];
    if (Number.isInteger(value) && value >= Number(input.min) && value <= Number(input.max)) config[input.name] = value;
  }
  for (const [name,max] of [["bars",32],["seconds",600],["subdivision",4]]) {
    if (Number.isInteger(stored[name]) && stored[name] >= 1 && stored[name] <= max) config[name] = stored[name];
  }
  if (stored.countBy === "seconds") config.countBy = "seconds";
  if (["stop","loop"].includes(stored.targetAction)) config.targetAction = stored.targetAction;
  if (typeof stored.countIn === "boolean") config.countIn = stored.countIn;
  settings.meter.value = String(stored.meter);
  config.meter = Number(settings.meter.value) || settings.meter.value || tempoAccents.key();
  if (stored.subdivision === undefined) config.subdivision = Number($("subdivision").value);
  config.target = Math.max(config.start, config.target);
  speedConfig = config;
  speedPlan = buildSpeedPlan(config);

  // All numeric edits affect the planned curve immediately. Commit bounded values on blur.
  quick.oninput = event => {
    const input = event.target;
    if (speedRun || !input.value || !input.validity.valid) return;
    updateSpeedPlan({[input.name]:input.type === "number" ? input.valueAsNumber : input.value});
  };
  quick.addEventListener("focusin", event => {
    if (event.target.type === "number") event.target.select();
  });
  quick.onkeydown = event => {
    if (event.target.type === "number" && event.key === "Enter") event.target.blur();
  };
  quick.addEventListener("focusout", event => {
    const input = event.target;
    if (input.type === "number" && input.value && !input.validity.valid && !speedRun) {
      updateSpeedPlan({[input.name]:Math.max(Number(input.min), Math.min(Number(input.max), Math.round(input.valueAsNumber)))});
    } else syncQuickPlan(speedConfig);
  });
  const readout = $("speed-bpm");
  bindBpmInput(readout, setSpeedBpm);
  readout.oninput = () => {
    if (readout.value && readout.validity.valid) $("speed-bpm-slider").value = readout.value;
  };
  readout.onblur = () => {
    readout.value = $("speed-bpm-slider").value = currentSpeedBpm();
  };
  $("speed-bpm-slider").oninput = event => setSpeedBpm(event.target.value);
  $("speed-random").onclick = () => {
    if (speedRun || speedConfig.target === 30) return;
    const high = Math.max(31, speedConfig.target - 1);
    setSpeedBpm(randomBpm(speedConfig.start, high));
  };
  for (const button of $("speed-presets").children) button.onclick = () => {
    if (speedRun) return;
    speedResult = null;
    updateSpeedPlan(speedPresets[button.dataset.speedPreset]);
    closePresetPanel();
  };
  $("speed-play").onclick = toggleSpeed;
  $("speed-more").onclick = () => $("speed-editor").showModal();
  $("speed-form").onchange = () => {
    updateSpeedPlan({
      countIn:settings.countIn.checked, targetAction:settings.targetAction.value,
      meter:Number(settings.meter.value) || settings.meter.value
    });
  };
  $("speed-hold").onclick = () => {
    if (speedRun?.begunAt == null) return;
    accumulateSpeedTime(speedRun, performance.now());
    speedRun.held = !speedRun.held;
    speedRun.heldInBar ||= speedRun.held;
    renderSpeed();
  };
  $("speed-score").onclick = () => openSettingsPane("stats");
  $("speed-open-metronome").onclick = () => {
    setBpm(speedResult.bpm);
    location.hash = "#/tempo";
  };

  const chartObserver = new ResizeObserver(drawSpeedChart);
  chartObserver.observe($("speed-chart"));
  tempoAccents.render();
  renderSpeed();
}
