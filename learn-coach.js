"use strict";

function learnCoachTarget(name, mode) {
  return mode === "root" ? String(name || "").match(/^[A-G][#b♯♭]?/)?.[0] : name;
}

// Timing is measured at the attack, before pitch analysis. Classify only one
// issue per beat so a late, indistinct note doesn't get counted twice.
function learnCoachBeat({name,prev,mode,delta,correct,heard,beatMs,sounding=name,pads=false,selected},vi=false) {
  const written = learnCoachTarget(name,mode);
  const target = learnCoachTarget(sounding,mode);
  const result = (kind,en,vn) => ({hit:kind === "hit",kind,tip:vi ? vn : en,delta,name,prev});
  if (!Number.isFinite(delta)) {
    if (pads) return result("missed",`Missed ${written}. Tap once per beat.`,`Bỏ lỡ ${written}. Bấm một lần mỗi phách.`);
    return result("missed","Keep going! Join the next click.","Không sao, mình vào lại ở phách sau nha!");
  }
  if (pads) {
    if (selected !== written) return result("choice",
      `You tapped ${selected}. Look for ${written}.`,`Cậu vừa bấm ${selected}. Chọn ${written} nhé.`);
  } else if (mode !== "pulse") {
    if (correct !== true && correct !== false) {
      return result("unclear","Unclear sound. Mute unused strings.","Âm chưa rõ. Chặn các dây không dùng.");
    }
    if (!correct) {
      const en = heard ? `Sounds like ${heard}. ` : "";
      const vn = heard ? `Nghe như ${heard}. ` : "";
      if (written !== target) {
        return mode === "root"
          ? result("pitch",en + `Pick ${written} relative to the capo for ${target}.`,vn + `Gảy nốt ${written} tính từ capo để nghe ${target}.`)
          : result("pitch",en + `Play the ${written} shape for ${target}.`,vn + `Bấm thế ${written} để nghe ${target}.`);
      }
      return mode === "root"
        ? result("pitch",en + `Play a single ${target}.`,vn + `Gảy riêng nốt ${target}.`)
        : result("pitch",en + `Check the ${target} shape.`,vn + `Kiểm tra thế bấm ${target}.`);
    }
  }
  const tolerance = Math.min(140,Math.max(55,(beatMs || 600) * .18));
  const ms = Math.round(Math.abs(delta));
  if (delta < -tolerance) return result("early",`${ms} ms early. Wait for the click.`,`Sớm ${ms} ms. Chờ tiếng đếm nhé.`);
  if (delta > tolerance) return result("late",`${ms} ms late. Prepare a little sooner.`,`Trễ ${ms} ms. Chuẩn bị sớm hơn một chút.`);
  if (pads) return result("hit",`Tapped ${written} on time.`,`Bấm đúng ${written}, đúng phách.`);
  return mode === "pulse"
    ? result("hit","Right on the beat! Keep it up.","Đúng phách rồi! Giữ đều nha.")
    : result("hit",`${target} matched on beat.`,`Đúng ${target}, đúng phách.`);
}

function learnCoachSummary(results,lesson,vi=false) {
  const {mode,bpm,pads} = lesson;
  const total = results.length;
  const errors = results.filter(beat=>!beat.hit);
  const score = total ? Math.round(100 * (total-errors.length)/total) : 0;
  const report = (focus,advice) => ({score,focus,advice});
  const slower = Math.max(30,Math.round(bpm * .85));
  if (!total) return report(vi ? "Chưa có kết quả" : "No beats scored",
    vi ? "Đếm theo bốn phách rồi thử lại." : "Count along for four beats, then try again.");
  if (!errors.length) {
    const spread = Math.round(Math.max(...results.map(beat=>Math.abs(beat.delta))));
    if (pads) return report(vi ? "Đúng nút, đúng phách" : "Every pad on time",vi
      ? `Cậu bấm đúng cả ${total} phách, lệch nhiều nhất ${spread} ms. Tiếp tục nhìn trước một phách nhé.`
      : `All ${total} taps matched the cues within ${spread} ms. Keep looking one beat ahead.`);
    return report(vi ? "Giữ nhịp tốt" : "Steady pulse",vi
      ? `Đạt ${total}/${total} phách, lệch nhiều nhất ${spread} ms. Tiếp tục đếm thầm khi tập.`
      : `You landed ${total}/${total} beats within ${spread} ms. Keep counting silently as you play.`);
  }
  const missed = errors.filter(b=>b.kind === "missed" || b.kind === "unclear").length;
  if (missed * 2 >= errors.length) {
    if (pads) return report(vi ? "Bấm từng phách" : "Tap once per beat",vi
      ? `Cậu bỏ lỡ ${missed}/${total} phách. Bấm lại mỗi phách kể cả khi ký hiệu lặp lại.`
      : `You missed ${missed} of ${total} beats. Tap again on each beat, even when the label repeats.`);
    const cue = mode === "pulse"
      ? (vi ? "Gõ một lần theo mỗi tiếng đếm." : "Tap once with each click.")
      : (vi ? "Thử dùng tai nghe và gảy rõ từng phách gần mic." : "Use headphones and play one clear attack per click near the mic.");
    return report(vi ? "Vào phách rõ hơn" : "Make each beat clear",
      (vi ? `Có ${missed}/${total} phách chưa ghi nhận rõ. ` : `Missed or unclear beats · ${missed}/${total}. `) + cue);
  }

  // A repeated transition is more useful to rehearse than a single outlier.
  if (mode !== "pulse") {
    const changes = new Map();
    for (const beat of results) {
      const from = learnCoachTarget(beat.prev,mode), to = learnCoachTarget(beat.name,mode);
      if (!from || from === to || ["missed","unclear"].includes(beat.kind)) continue;
      const pair = from + " → " + to;
      const stats = changes.get(pair) || {pair,attempts:0,errors:0};
      stats.attempts++;
      if (!beat.hit) stats.errors++;
      changes.set(pair,stats);
    }
    const trouble = [...changes.values()].filter(s=>s.errors >= 2 && s.errors * 2 >= s.attempts)
      .sort((a,b)=>b.errors-a.errors || a.attempts-b.attempts)[0];
    if (trouble && pads) return report(trouble.pair,vi
      ? `Chưa đạt ${trouble.errors}/${trouble.attempts} lần đổi nút. Bấm luân phiên hai nút ở ${slower} BPM.`
      : `You missed ${trouble.errors} of ${trouble.attempts} changes. Alternate these two pads at ${slower} BPM.`);
    if (trouble) return report(trouble.pair,vi
      ? `Chưa đạt ${trouble.errors}/${trouble.attempts} lần chuyển. Tập luân phiên ở ${slower} BPM, mỗi bên hai phách.`
      : `${trouble.errors} of ${trouble.attempts} changes missed. Alternate these two at ${slower} BPM for two beats each.`);
  }
  const mismatches = errors.filter(b=>b.kind === (pads ? "choice" : "pitch"));
  const timing = errors.filter(b=>b.kind === "early" || b.kind === "late");
  if (mismatches.length && mismatches.length >= timing.length) {
    const counts = new Map();
    for (const b of mismatches) {
      const key = learnCoachTarget(b.name,mode);
      counts.set(key,(counts.get(key) || 0) + 1);
    }
    const [target,count] = [...counts].sort((a,b)=>b[1]-a[1])[0];
    if (pads) return report(vi ? `Tìm nút ${target}` : `Find the ${target} pad`,vi
      ? `Cậu chọn nhầm nút ${count} lần khi thấy ${target}. Tìm nút đó trước một phách rồi bấm theo nhịp.`
      : `You tapped a different pad ${count === 1 ? "once" : count+" times"} when ${target} appeared. Find it one beat ahead and tap on the click.`);
    const cue = mode === "root"
      ? (vi ? "Gảy riêng nốt này bốn lần" : "Play this note alone four times")
      : (vi ? "Kiểm tra từng dây rồi quạt chậm" : "Check each string, then strum slowly");
    return report((vi ? "Ôn lại " : "Review ") + target,vi
      ? `Có ${count} lần âm chưa khớp với ${target}. ${cue} ở ${slower} BPM.`
      : `Unmatched attempts at ${target} · ${count}. ${cue} at ${slower} BPM.`);
  }
  const early = timing.filter(b=>b.kind === "early");
  const late = timing.filter(b=>b.kind === "late");
  const rushed = early.length > late.length;
  const main = rushed ? early : late;
  if (main.length < timing.length * .65) return report(vi ? "Giữ phách đều" : "Even out the pulse",vi
    ? `${early.length} phách sớm, ${late.length} phách trễ. Gõ đều tám phách ở ${slower} BPM rồi thử lại.`
    : `${early.length} early, ${late.length} late. Tap eight steady beats at ${slower} BPM before retrying.`);
  const avg = Math.round(main.reduce((sum,b)=>sum + Math.abs(b.delta),0)/main.length);
  const count = main.length === 1 ? "One beat was" : `${main.length} beats averaged`;
  if (pads && !rushed) return report(vi ? "Bấm trễ" : "Late taps",vi
    ? `${main.length} phách trễ, trung bình ${avg} ms. Tìm nút tiếp theo trước một phách ở ${slower} BPM.`
    : `${count} ${avg} ms late. Find the next pad one beat ahead at ${slower} BPM.`);
  return rushed
    ? report(vi ? "Vào sớm" : "Ahead of the beat",vi
      ? `${main.length} phách sớm, trung bình ${avg} ms. Chờ tiếng đếm rồi vào phách ở ${slower} BPM.`
      : `${count} ${avg} ms early. Wait for the click at ${slower} BPM.`)
    : report(vi ? "Vào trễ" : "Behind the beat",vi
      ? `${main.length} phách trễ, trung bình ${avg} ms. Chuẩn bị tay từ phách trước ở ${slower} BPM.`
      : `${count} ${avg} ms late. Prepare your hand one beat ahead at ${slower} BPM.`);
}

// Give one concrete correction and a short drill without leaving the result.
function learnPracticeTips({lesson,results,input,vi}) {
  const t = (en,vn)=>vi?vn:en;
  const mode = input==="tap" ? "pulse" : lesson.mode;
  const pads = input==="pads";
  const bpm = lesson.bpm;
  const counts = new Map();
  for (const beat of results) {
    if (!beat.hit) counts.set(beat.kind,1+(counts.get(beat.kind)||0));
  }
  const issue = [...counts].sort((a,b)=>b[1]-a[1])[0]?.[0];
  const first=results.findIndex(beat=>beat.kind===issue);
  const slower=Math.max(30,Math.round(bpm*.85));
  const what = pads ? t("tap the pad","bấm nút") : input==="mic" ? t("play","đánh") : t("tap","gõ");
  const spot = first>=0 ? t("Beat ","Phách ")+(first+1)+" · "+results[first].tip : "";
  const drills = {
    early:t("Let two clicks go by before joining in. Aim to line up with the next click instead of anticipating it.",
      "Nghe hai tiếng đếm trước đã. Tới tiếng thứ ba mình vào cùng tiếng đếm, đừng đón trước nha."),
    late:t("Get ready a beat ahead. Count aloud for four beats, then join in without breaking the count.",
      "Chuẩn bị từ phách trước nha. Đếm thành tiếng bốn phách rồi vào cùng nhịp, miệng vẫn đếm đều."),
    choice:t("Find the next pad as soon as you tap this one. Try four taps, even when the label repeats.",
      "Vừa bấm xong, cậu nhìn ngay nút kế tiếp. Thử bốn phách, nhớ bấm lại cả khi ký hiệu lặp nha."),
    pitch:mode==="root" ? t("Pick the target note on its own four times. Let the other strings rest.",
      "Cậu thử gảy riêng nốt cần tập bốn lần, chặn nhẹ những dây còn lại nha.") :
      t("Check the shape one string at a time. Then strum it softly twice, keeping the same shape.",
        "Thử gảy từng dây trong thế bấm, rồi giữ nguyên tay và quạt nhẹ hai lần nha."),
    unclear:t("Try headphones and play four distinct attacks near the mic. An unclear reading can be a recording issue.",
      "Mic chưa bắt rõ nên chưa biết cậu sai nốt hay không. Đeo tai nghe rồi đánh bốn tiếng tách nhau gần mic thử nha."),
    missed:input==="mic" ? t("The mic didn’t register an attack in time. Try four distinct sounds close to the mic with headphones on.",
      "Mic chưa bắt được tiếng đàn trong khoảng chấm. Cậu thử đeo tai nghe, đánh bốn tiếng thật tách bạch gần mic nhé.") :
      t("Count four clicks. Tap on every click, including repeated cues. If you miss one, rejoin on the next.",
        "Đếm bốn tiếng, bấm mỗi tiếng một lần dù ký hiệu lặp. Lỡ mất một phách thì vào lại ngay phách sau nha.")
  };
  const drill=issue ? t(`At ${slower} BPM, ${what} on four clicks, rest for four, then repeat twice. `,
      `Ở ${slower} BPM, cậu ${what} bốn phách, nghỉ bốn phách rồi lặp lại hai lượt. `)+drills[issue] :
    t(`Keep the same pattern at ${bpm} BPM, counting silently this time. When it feels easy, try it at ${bpm+3} BPM.`,
      `Mình lặp lại ở ${bpm} BPM, lần này chỉ đếm thầm. Khi thấy thoải mái, thử lên ${bpm+3} BPM nha.`);
  const tips=[{label:issue?t("Short drill","Bài tập ngắn"):t("Challenge me","Tăng thử thách"),text:drill}];
  if (issue) tips.unshift({label:t("Fix beat ","Gỡ phách ")+(first+1),text:spot+" "+drills[issue]});
  return tips;
}
