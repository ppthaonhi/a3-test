"use strict";

// Estimate the demands of playing the detected symbols on the selected
// instrument. A chord extension doesn't make a bass root more difficult.
function learnSongDifficulty(song) {
  const chords = song.chords.filter(Boolean);
  const lead = song.role === "lead";
  const bass = song.instrument === "bass" && !lead;
  const names = chords.map(name => bass ? name.match(/^[A-G][#b♯♭]?/)?.[0] || name : name);
  const unique = new Set(names);
  const speed = Number(song.bpm) || 90;
  const span = Number(song.beatsPerChord) || parseInt(song.meter,10) || 4;
  const common = /^(?:[ACDEG]|[ADE]m|[ABCDEFG]7)$/;
  const detailed = /(?:maj7|m7|dim|aug|sus|add|[69]|11|13|\/)/;
  let stretches = 0, extensions = 0;
  for (const name of unique) {
    if (lead || bass ? /^[A-G][#b♯♭]/.test(name) : !common.test(name)) stretches++;
    if (!bass && detailed.test(name)) extensions++;
  }
  const transitions = names.filter((name,i)=>i && name !== names[i-1]).length;
  const changesPerMinute = speed / span * transitions / Math.max(1,names.length-1);
  let points = unique.size > 7 ? 3 : unique.size > 4 ? 2 : 0;
  points += stretches >= 3 ? 2 : stretches ? 1 : 0;
  points += extensions >= 2 ? 2 : extensions ? 1 : 0;
  points += speed >= 155 ? 3 : speed >= 115 ? 1 : 0;
  points += changesPerMinute >= 85 ? 3 : changesPerMinute >= 50 ? 1 : 0;
  points += /^(5|7|11)\//.test(song.meter) ? 3 : /^(6|9|12)\/8$/.test(song.meter) ? 1 : 0;
  points += transitions >= 32 ? 2 : transitions >= 12 ? 1 : 0;
  return points >= 6 ? "hard" : points >= 3 ? "medium" : "easy";
}

// The score supplies ordered chord symbols. Durations are the player's chosen
// practice grid, since the scanner doesn't transcribe written note values.
function buildLearnPlan(song, vi = false) {
  const chords = song.chords.filter(Boolean);
  if (!chords.length) return [];
  const t = (en, vn) => vi ? vn : en;
  const bass = song.instrument === "bass";
  const rhythm = song.focus === "rhythm", changes = song.focus === "changes";
  const pulseMode = bass ? "root" : "pulse";
  const playMode = bass ? "root" : "chord";
  const root = name => name.match(/^[A-G][#b♯♭]?/)?.[0] || name;
  const label = name => bass ? root(name) : name;
  const bar = Math.max(1, Math.min(12, parseInt(song.meter, 10) || 4));
  const span = Math.max(1, Math.min(12, Math.round(song.beatsPerChord) || bar));
  const target = Math.min(300, Math.max(30, Math.round(song.bpm) || 90));
  const start = Math.min(target, Math.max(30, Math.round(song.startBpm) || 60));
  const total = span * chords.length;
  // Keep older saved courses in their original order for progress tracking.
  const lead = song.role === "lead";
  const tailored = Boolean(song.studyStyle);
  const adaptive = lead || Boolean(song.level) || tailored;
  const windowSize = adaptive ? ({5:16,10:24,20:32,30:48}[song.daily] || 24) *
    (song.studyStyle==="practice" ? 1.5 : song.studyStyle==="theory" ? .75 : 1) : 16;
  const phraseSize = 2 * windowSize;
  const timeTest = (rhythm ? 20 : 12) + (adaptive ? windowSize/2 - 8 : 0);
  const phraseMin = adaptive ? windowSize/2 : 8;
  const first = chords[0], last = chords[chords.length - 1];

  // Find a real, recurring change. Root exercises can use a different pair
  // from the chord exercises, for instance when C is followed by Cmaj7.
  function pairFor(identity) {
    const pairs = new Map();
    for (let i = 1; i < chords.length; i++) {
      const a = identity(chords[i-1]), b = identity(chords[i]);
      if (a === b) continue;
      const key = a + " " + b;
      if (!pairs.has(key)) pairs.set(key, {index:i-1, count:0});
      pairs.get(key).count++;
    }
    let best = null;
    for (const pair of pairs.values()) if (!best || pair.count > best.count) best = pair;
    if (!best) return {a:first, b:first, pos:0, moves:false};
    const pos = changes ? best.index : pairs.values().next().value.index;
    return {a:chords[pos], b:chords[pos+1], pos, moves:true};
  }
  const minutes = Math.max(1,Math.round((Number(song.daily) || 10) / 5));
  const finalLimit = adaptive ? 256 : 48;
  const full = total <= finalLimit;
  const step = (title, mode, events, instruction, tip) => ({title,mode,events,instruction,tip});
  const pickTip = song.pick==="pick"
    ? t("Hold the pick lightly and alternate down and up on one string.","Cầm miếng gảy nhẹ tay, gảy xuống rồi lên trên một dây.")
    : song.pick==="fingers"
    ? t("Alternate your index and middle fingers.","Luân phiên ngón trỏ và ngón giữa.")
    : song.pick==="both"
    ? t("Play the pattern with a pick, then try it again with your fingers.","Chơi bằng miếng gảy rồi thử lại bằng ngón tay.")
    : t("Try a pick or your index finger. Keep the movement small.","Thử miếng gảy hoặc ngón trỏ. Giữ chuyển động nhỏ.");
  if (lead) {
    const drills = learnLeadChapters({
      t,chords,bass,span,bar,target,windowSize,phraseSize,phraseMin,timeTest,full,finalLimit,
      changes,rhythm,minutes,pair:pairFor(name=>name),pickTip:tailored && pickTip
    });
    const course = selectCourse(drills);
    course[0].description = t("Practice a new lead line built from the song’s chord symbols. ",
      "Cậu sẽ tập một câu lead mới dựa trên các hợp âm của bài. ") + course[0].description;
    return withTempos(course);
  }

  const notes = pairFor(root), shapes = pairFor(label);
  const pair = label(shapes.a) + " → " + label(shapes.b);
  const hold = (name, n=6) => Array(n).fill(name);
  const alternate = ({a,b}, n) => [...hold(a,n), ...hold(b,n), ...hold(a,n), ...hold(b,n)];
  // Align excerpts to whole chord slots. Repeat very short phrases to give
  // the learner enough beats, but keep tests short even on a long score.
  function excerpt(offset, limit=windowSize, min=8, slots=chords.length) {
    const len = Math.min(slots, chords.length, Math.floor(limit / span));
    const from = Math.max(0, Math.min(offset, chords.length - len));
    const beats = len * span;
    const repeats = Math.ceil(min / beats);
    return Array.from({length:beats*repeats}, (_,i) => chords[from + Math.floor(i/span) % len]);
  }
  const beatRun = bars => hold(first, bar*Math.max(Math.ceil(4/bar), Math.min(bars, Math.floor(16/bar))));
  const segment = Math.min(Math.ceil(chords.length/2), Math.floor(windowSize/span));
  const intro = () => excerpt(0,windowSize,4,segment);
  const middle = () => excerpt(Math.floor((chords.length - segment)/2),windowSize,4,segment);
  const ending = () => excerpt(chords.length);
  const changeRun = () => alternate(shapes, 2);
  const palette = [...new Map(chords.map(name=>[label(name),name])).values()].slice(0,8);
  const shapeDrill = palette.length === 1 ? hold(first,8) : palette.flatMap(name=>[name,name]);
  const finalRun = excerpt(0,finalLimit);
  const group = ({"6/8":"3 + 3", "7/8":"3 + 2 + 2", "5/4":"3 + 2", "7/4":"4 + 3"})[song.meter];
  const attack = bass ? t("Pluck", "Gảy") : tailored && !song.strum ? t("Play","Đánh") : t("Strum", "Quạt");
  const pulse = bass ? t(`Pluck ${root(first)}`, `Gảy nốt ${root(first)}`) : t("Tap", "Gõ");
  const steady = t("Keep the gaps between attacks even.", "Giữ khoảng cách đều giữa các lần đánh.");
  const ahead = t("Look one beat ahead as you play.", "Nhìn trước một phách khi chơi.");
  const restart = t("If you miss a beat, rejoin on the next click.", "Nếu lỡ một phách, vào lại ở tiếng đếm tiếp theo.");
  const counts = t(`Count from 1 to ${bar} and start again.`, `Đếm từ 1 đến ${bar} rồi lặp lại.`);
  function positionHint(name) {
    if (tailored) {
      const {string,fret} = learnNotePosition(name,song);
      const label = song.strings===12 ? t("Pair ","Cặp dây ") : t("String ","Dây ");
      return label + string + (fret ? t(` · Fret ${fret}`,` · Ngăn ${fret}`) : t(" · Open"," · Dây buông"));
    }
    // Standard guitar and bass share E, A and D as their three lowest strings.
    const [letter,sign] = root(name);
    const accidental = ["#","♯"].includes(sign) ? 1 : ["b","♭"].includes(sign) ? -1 : 0;
    const distance = ({E:0,F:1,G:3,A:5,B:7,C:8,D:10}[letter]+accidental+12)%12;
    const string = (bass ? 4 : 6) - Math.floor(distance/5), fret = distance % 5;
    return fret ? t(`In standard tuning, try string ${string} at fret ${fret}.`,
      `Với dây chuẩn, thử bấm dây ${string} ở ngăn ${fret}.`)
      : t(`In standard tuning, play open string ${string}.`, `Với dây chuẩn, gảy dây ${string} buông.`);
  }
  const chapters = [];
  function chapter(title, description, ...lessons) {
    chapters.push({title,description,lessons});
  }
  function withTempos(course) {
    const length = course.reduce((n,c)=>n+c.lessons.length,0);
    let index = 0;
    for (const c of course) c.lessons.forEach((lesson,i)=>{
      const progress = Math.min(1,index++/(length-2));
      // Rhythm practice builds speed sooner. Switching drills leave more
      // time for the fretting hand before reaching target speed.
      const pace = changes ? progress**1.35 : rhythm ? Math.sqrt(progress) : progress;
      lesson.bpm = Math.round(start+(target-start)*pace);
      lesson.test = i === c.lessons.length-1;
    });
    return course;
  }

  chapter(t("Find the pulse", "Bắt nhịp"),
    t(`Feel the ${song.meter} count at a comfortable pace.`, `Làm quen với nhịp ${song.meter} ở tốc độ vừa sức.`),
    step(t("The first click", "Phách đầu tiên"),pulseMode,beatRun(2),
      t(`${pulse} once on every click.`, `${pulse} một lần theo từng tiếng đếm.`),counts),
    step(t("Count in groups", "Đếm theo nhóm"),pulseMode,beatRun(3),
      group ? t(`${pulse} on every beat. Count in groups of ${group}.`, `${pulse} mỗi phách. Đếm theo nhóm ${group}.`)
        : t(`${pulse} on each beat and count each bar aloud.`, `${pulse} từng phách và đếm thành tiếng từng ô nhịp.`),steady),
    step(t("A clear downbeat", "Nhấn phách đầu"),pulseMode,beatRun(2),
      t("Give beat one a little more weight and keep playing through the bar.",
        "Nhấn nhẹ phách đầu rồi tiếp tục đánh đều đến hết ô nhịp."),counts),
    step(t("Count silently", "Đếm thầm"),pulseMode,beatRun(4),
      t(`${pulse} to the click while counting silently.`, `${pulse} theo tiếng nhịp trong lúc đếm thầm.`),
      t("Keep your wrist loose as the tempo rises.", "Thả lỏng cổ tay khi tăng tốc.")),
    step(t("Steady time", "Giữ nhịp đều"),pulseMode,hold(first,bar*Math.ceil(timeTest/bar)),
      t(`${pulse} once per click from start to finish.`, `${pulse} đều mỗi phách từ đầu đến cuối.`),restart));

  chapter(t("Find the roots", "Tìm nốt gốc"),
    t("Hear the note each chord is built on.", "Nghe và tìm nốt gốc của từng hợp âm."),
    step(t(`Locate ${root(first)}`,`Tìm nốt ${root(first)}`),"root",hold(first),
      t(`Pick a single ${root(first)} on each click.`, `Gảy riêng nốt ${root(first)} ở mỗi phách.`),
      positionHint(first)),
    step(t("A clean release","Ngắt tiếng gọn"),"root",hold(notes.b,8),
      t(`Pluck ${root(notes.b)} and damp it just before the next beat.`,
        `Gảy nốt ${root(notes.b)} rồi chặn dây ngay trước phách tiếp theo.`),
      notes.moves ? positionHint(notes.b) : t("Touch the string lightly to stop the sound.", "Chạm nhẹ vào dây để dừng tiếng.")),
    step(notes.moves ? t("Two roots","Hai nốt gốc") : t("Two fingers","Hai ngón tay"),"root",alternate(notes,changes ? 2 : 3),
      notes.moves ? t(`Alternate ${root(notes.a)} and ${root(notes.b)} in the groups shown.`,
        `Luân phiên nốt ${root(notes.a)} và ${root(notes.b)} theo từng nhóm trên màn hình.`)
        : tailored ? pickTip : t("Pluck the same note with alternating fingers.", "Đổi ngón gảy sau mỗi lần đánh cùng một nốt."),ahead),
    step(t("Opening notes","Nốt gốc đầu bài"),"root",intro(),
      t("Play the opening roots once per beat.", "Gảy từng nốt gốc đầu bài theo phách."),steady),
    step(t("Follow the roots","Theo nốt gốc"),"root",excerpt(0,24),
      t("Play only the root on each click, including repeated notes.", "Gảy nốt gốc ở mỗi phách, kể cả khi nốt lặp lại."),ahead));

  chapter(bass ? t("Clean bass attacks","Tiếng bass rõ nét") : t("Build the shapes","Tập thế bấm"),
    shapes.moves ? t(`Work on the move from ${label(shapes.a)} to ${label(shapes.b)}.`,
      `Luyện chuyển từ ${label(shapes.a)} sang ${label(shapes.b)}.`)
      : t("Keep each attack clear as you repeat.", "Giữ tiếng đàn rõ mỗi lần đánh lại."),
    step(t(`Set up ${label(shapes.a)}`,`Chuẩn bị ${label(shapes.a)}`),playMode,hold(shapes.a),
      t(`${attack} ${label(shapes.a)} on each beat with a relaxed hand.`,
        `${attack} ${label(shapes.a)} ở mỗi phách và thả lỏng tay.`),
      t("Keep your fingertips close to the strings.", "Giữ các đầu ngón tay sát dây.")),
    step(t("Even volume","Âm lượng đều"),playMode,shapeDrill,
      t("Play each pair of beats at the same volume.",
        "Đánh từng cặp phách với âm lượng đều nhau."),
      tailored && bass ? pickTip : tailored && !song.strum
        ? t("Sound the notes together and let them ring.", "Đánh các nốt cùng lúc rồi để tiếng ngân.")
        : bass ? t("Alternate your index and middle fingers.", "Luân phiên ngón trỏ và ngón giữa.")
        : t("Use small, even downstrokes.", "Quạt xuống nhẹ và đều.")),
    step(shapes.moves ? pair : t("Short attacks","Tiếng ngắn"),playMode,alternate(shapes,4),
      shapes.moves ? t("Switch after four clicks. Keep playing on every beat.", "Đổi sau bốn phách và đánh đều ở mỗi phách.")
        : t("Play a short sound on each click.", "Đánh một tiếng ngắn ở mỗi phách."),ahead),
    step(t("Quick preparation","Chuẩn bị nhanh"),playMode,changeRun(),
      t("Prepare the next attack while the current sound rings.", "Chuẩn bị lần đánh tiếp theo khi tiếng trước còn ngân."),
      t("Keep the fretting hand close to the neck.", "Giữ tay bấm sát cần đàn.")),
    step(t("Continuous playing","Chơi liên tục"),playMode,changes ? alternate(shapes,3) : excerpt(shapes.pos,24),
      t("Follow the symbols without pausing between groups.", "Bám theo ký hiệu và chơi liền giữa các nhóm."),steady));

  chapter(t("Connect the phrases","Ghép từng đoạn"),
    t(`Play every pulse with ${span} clicks per chord symbol.`, `Đánh đều từng phách, mỗi ký hiệu hợp âm ứng với ${span} tiếng đếm.`),
    step(t("Opening phrase","Đoạn mở đầu"),playMode,intro(),
      t("Start on the first click and follow the opening pattern.", "Vào ngay phách đầu và chơi theo mẫu đầu bài."),ahead),
    step(t("Middle phrase","Đoạn giữa"),playMode,middle(),
      t("Play this excerpt with a light attack on every beat.", "Chơi đoạn này với lực nhẹ ở mỗi phách."),steady),
    step(t("Closing phrase","Đoạn kết"),playMode,excerpt(chords.length,windowSize,4,segment),
      t(`Finish on ${label(last)} and let the last sound ring.`, `Kết ở ${label(last)} và để tiếng cuối ngân vang.`),
      t("Keep counting through the last beat.", "Đếm đều đến hết phách cuối.")),
    step(t("Bridge the gap","Nối liền đoạn"),playMode,excerpt(changes ? shapes.pos-1 : Math.floor(chords.length/2)-1),
      t("Read the next symbol before the current group ends.", "Đọc ký hiệu kế tiếp trước khi hết nhóm đang chơi."),
      t("Keep the picking hand moving.", "Giữ tay gảy chuyển động đều.")),
    step(t("One continuous phrase","Chơi trọn đoạn"),playMode,excerpt(changes ? shapes.pos-1 : 0,phraseSize,phraseMin),
      t("Play the linked phrase on every beat, including repeated symbols.",
        "Đánh đều cả đoạn, kể cả khi ký hiệu lặp lại."),restart));

  chapter(t("Reach your tempo","Đạt tốc độ mục tiêu"),
    t(`Build up to ${target} BPM in ${song.meter}.`, `Tăng dần đến ${target} BPM ở nhịp ${song.meter}.`),
    step(t("Warm up","Khởi động"),playMode,excerpt(0),
      t(`${attack} the opening pattern with a small movement.`, `${attack} đoạn đầu với chuyển động nhỏ.`),steady),
    changes && shapes.moves ? step(t("Repeat the change","Lặp lại chỗ chuyển"),playMode,changeRun(),
      t("Prepare the next position one click early.", "Chuẩn bị thế tay tiếp theo sớm một phách."),ahead)
      : rhythm ? step(t("Keep the pulse","Bám sát phách"),playMode,middle(),
        t("Mark the start of each bar while playing every beat.", "Nhấn đầu ô nhịp và chơi đầy đủ từng phách."),counts)
      : step(t("Enter mid-song","Vào giữa bài"),playMode,middle(),
        t("Start from the first symbol shown and play through.", "Bắt đầu từ ký hiệu đang hiện rồi chơi liền đoạn."),ahead),
    step(t("Finish cleanly","Kết gọn"),playMode,ending(),
      t("Keep the same tempo through the final symbol.", "Giữ tốc độ đến ký hiệu cuối."),restart),
    step(t("Target speed","Đúng tốc độ"),playMode,intro(),
      t(`Play the opening at ${target} BPM.`, `Chơi phần mở đầu ở ${target} BPM.`),steady),
    step(full ? t("Play the progression","Chơi trọn vòng") : t("Opening performance","Trình diễn đoạn đầu"),
      playMode,finalRun,
      t(`Play all ${finalRun.length} beats at ${target} BPM.`, `Chơi đủ ${finalRun.length} phách ở ${target} BPM.`),restart));
  if (!adaptive) return withTempos(chapters);

  chapters[2].description += t(
    ` Spend ${minutes} min playing slowly before the test.`,
    ` Tập chậm ${minutes} phút trước khi kiểm tra.`);

  // Give each chapter one more targeted exercise to draw on, then keep
  // the most relevant drills for this player. Tests always remain last.
  // Keep the target-speed rehearsal immediately before the final test.
  const add = (i,lesson) => chapters[i].lessons.splice(i === 4 ? 3 : 4,0,lesson);
  const lateChange = Math.max(0,chords.findLastIndex((name,i)=>i && label(name)!==label(chords[i-1]))-1);
  const swap = {a:chords[lateChange], b:chords[lateChange+1] || first};
  const release = !shapes.moves;
  add(0,step(t("Subdivide the click","Chia nhỏ phách"),pulseMode,beatRun(4),
    t(`${pulse} once per click. Say “and” halfway between clicks.`,
      `${pulse} mỗi phách một lần. Đọc “và” ở giữa hai tiếng đếm.`),
    t("Only play on the numbers.", "Chỉ đánh khi đọc số.")));
  add(1,step(t("Roots at the end","Nốt gốc đoạn kết"),"root",ending(),
    t(`Say each root as you play it. End on ${root(last)}.`,`Đọc tên từng nốt gốc khi gảy. Kết ở ${root(last)}.`),
    positionHint(last)));
  add(2,step(release ? t("Long and short","Dài và ngắn") : t("Last change","Lần chuyển cuối"),
    playMode,alternate(swap,3),
    release ? t("Alternate a ringing attack and a damped one.", "Luân phiên một tiếng ngân và một tiếng ngắt.")
      : t(`Prepare ${label(swap.b)} during the third click on ${label(swap.a)}.`,
          `Chuẩn bị ${label(swap.b)} ở phách thứ ba của ${label(swap.a)}.`),
    bass ? t("Mute the previous string as the next note starts.", "Chặn dây cũ khi bắt đầu nốt mới.")
      : t("Move only the fingers that need to change strings or frets.", "Chỉ di chuyển ngón cần đổi dây hoặc ngăn.")));
  add(3,step(t("Cross the bar line","Qua vạch nhịp"),playMode,excerpt(0,windowSize,Math.max(4,bar+1)),
    t(`Count through ${bar} and lean into the next downbeat.`,`Đếm đến ${bar} và nhấn phách đầu ô tiếp theo.`),steady));
  add(4,step(t("Closing run","Chạy đoạn cuối"),playMode,excerpt(chords.length,phraseSize,phraseMin),
    t("Play the closing passage without looking down at your hand.", "Chơi đoạn kết và giữ mắt ở ký hiệu trên màn hình."),
    t("Let the final sound ring for a full beat.", "Để tiếng cuối ngân trọn một phách.")));

  const course = selectCourse(chapters);
  const final = course.at(-1).lessons.at(-1);
  if (!full) final.instruction = t(
    `Play the opening excerpt of ${finalRun.length} beats at ${target} BPM.`,
    `Chơi trích đoạn ${finalRun.length} phách đầu ở ${target} BPM.`);
  return withTempos(course);

  // Saved paths use lesson numbers as score keys. Only a fresh survey sets
  // studyStyle, so existing paths keep their exact exercises and test indices.
  function tailorChapters(parts,opening,start) {
    const moreTheory = song.studyStyle === "theory";
    const practice = song.studyStyle === "practice";
    const reading = ["tab","sheet","both"].includes(song.reading) && song.reading;
    const strum = !bass && song.strum;
    const single = bass || lead;
    const note = root(first);
    const [base, color, fifth] = learnTriad(first).map(i=>learnPitchNames[i]);
    const pattern = (events, length = practice ? 16 : moreTheory ? 8 : 12) =>
      Array.from({length},(_,i)=>events[i%events.length]);
    const second = pairFor(root).b;
    const nextNote = root(second) === note ? fifth : root(second);
    const readTitle = reading==="tab" ? t("Read TAB","Đọc TAB") : reading==="sheet"
      ? t("Read the staff","Đọc khuông nhạc") : t("TAB and staff","TAB và khuông nhạc");
    const readTip = reading==="tab"
      ? t("Follow the line for the string. A number tells you the fret. Zero means play the open string.",
        "Mỗi dòng là một dây. Số trên dòng là ngăn cần bấm, số 0 là dây buông.")
      : reading==="sheet"
      ? t("Read left to right. Higher notes sit higher on the staff. Each note here lasts one click.",
        "Đọc từ trái sang phải. Nốt càng cao thì càng nằm phía trên. Ở đây mỗi nốt kéo dài một tiếng đếm.")
      : t("The staff shows pitch. TAB gives the string and fret. Match each note to its number, then cover one part and read the other.",
        "Khuông nhạc cho biết cao độ, TAB chỉ dây và ngăn bấm. Ghép từng nốt với số ngăn rồi thử che một phần và đọc phần còn lại.");

    const locate = step(t(`Find ${note}`,`Tìm nốt ${note}`),"root",pattern([note]),
      t(`The root gives ${first} its name. Find ${note} and repeat it once per click.`,
        `Nốt gốc đặt tên cho hợp âm ${first}. Tìm ${note} rồi gảy một lần theo mỗi tiếng đếm.`),positionHint(first));
    const read = step(readTitle,"root",pattern([note,note,nextNote,nextNote]),
      t(`Read the first two notes before you start. Play ${note} twice, then ${nextNote} twice. Follow the rest on the chart.`,
        `Đọc trước hai nốt đầu. Gảy ${note} hai lần, rồi ${nextNote} hai lần. Đọc tiếp theo mẫu.`),readTip);
    const triad = step(t(`Inside ${first}`,`Bên trong ${first}`),"root",pattern([base,color,fifth,base]),
      t(`Play the notes of ${first} separately and return to ${base}. This is a broken chord.`,
        `Gảy lần lượt các nốt trong ${first} rồi trở về ${base}. Đó là cách rải hợp âm.`),
      color===fifth ? t("This power chord has only the root and fifth.", "Hợp âm power chỉ có nốt gốc và bậc năm.")
        : t(`Sing ${color} before you play it. Listen for it inside ${first}.`,`Hát nốt ${color} trước khi gảy. Tìm âm đó trong hợp âm ${first}.`));
    const shape = step(t(`Your first shape · ${first}`,`Thế bấm đầu · ${first}`),"chord",pattern([first]),
      t(`Build the shape for ${first}. Play all its sounding strings together on each click.`,
        `Đặt tay theo thế ${first}. Đánh cùng lúc các dây phát âm theo mỗi tiếng đếm.`),
      t("Circles above the diagram mean open strings. Skip the strings marked ×.",
        "Vòng tròn trên sơ đồ là dây buông. Bỏ qua những dây có dấu ×."));
    const technique = strum
      ? {...step(t("Down and up","Quạt xuống và lên"),"chord",pattern([first]),
          t(`Hold ${first}. Brush down on one click and back up on the next. Keep the wrist loose.`,
            `Giữ thế ${first}. Quạt xuống ở một phách rồi quạt lên ở phách kế tiếp. Thả lỏng cổ tay.`),
          song.pick==="pick" ? t("Relax your grip and use just the tip of the pick.", "Cầm lỏng tay, chỉ dùng đầu miếng gảy.")
            : song.pick==="fingers" ? t("Brush down with your index nail and up with your thumb.", "Dùng móng ngón trỏ quạt xuống, ngón cái quạt lên.")
            : song.pick==="both" ? t("Try a pick first, then repeat with your thumb and index finger.",
              "Thử quạt bằng miếng gảy, rồi dùng ngón cái và ngón trỏ để tập lại.")
            : t("Start on the lowest sounding string. Brush the thin strings lightly on the way up.",
              "Quạt xuống từ dây trầm nhất cần đánh. Khi quạt lên, lướt nhẹ qua các dây mảnh.")),strokes:["down","up"]}
      : step(t("An even attack","Gảy đều tay"),"root",pattern([note,note,nextNote,nextNote]),
          t("Play once per click and stop each note just before the next one.", "Gảy mỗi phách một lần, chặn tiếng ngay trước nốt tiếp theo."),pickTip);
    const unit = song.meter?.split("/")[1] || 4;
    const meter = step(t(`Count ${song.meter}`,`Đếm nhịp ${song.meter}`),single?"root":"pulse",
      pattern([first],bar*Math.max(2,Math.ceil((practice ? 16 : 6)/bar))),
      moreTheory ? t(`In ${song.meter}, the top number counts ${bar} units per bar. Each click lasts 1/${unit} of a whole note. Accent the first click.`,
        `Trong nhịp ${song.meter}, số trên cho biết mỗi ô có ${bar} đơn vị. Mỗi tiếng đếm dài bằng 1/${unit} nốt tròn. Nhấn tiếng đầu mỗi ô.`)
        : t(`Count from 1 to ${bar} with the clicks. Give the first beat of each bar a little more weight.`,
        `Đếm từ 1 đến ${bar} theo tiếng nhịp. Nhấn nhẹ phách đầu của mỗi ô nhịp.`),
      single ? t(`Play ${note} on each count.`,`Gảy ${note} ở mỗi phách.`)
        : t("Tap on every click, including the quieter beats.", "Gõ theo từng tiếng đếm, kể cả những phách nhẹ."));
    const group = chords.slice(0,Math.min(4,Math.floor(windowSize/span))).flatMap(name=>Array(span).fill(name));
    const symbols = Array(Math.ceil(4/group.length)).fill(group).flat();
    const songStart = {
      accompany: bass ? step(t("Lock in with the band","Giữ nhịp cùng ban nhạc"),"root",symbols,
        t("Play the roots with the click as if you were following a kick drum. Cut off each note just before the next beat.",
          "Bám tiếng đếm như khi chơi cùng trống bass. Gảy nốt gốc rồi ngắt tiếng ngay trước phách tiếp theo."),
        t("Mute the other strings to keep the bass line clear.","Chặn các dây còn lại để tiếng bass rõ và gọn."))
        : step(t("Support a singer","Đệm cho giọng hát"),single?"root":"chord",symbols,
        t("Play the opening softly and hum over it. Keep each change steady under the voice.",
          "Chơi nhẹ đoạn đầu rồi ngân nga theo. Giữ nhịp chuyển đều dưới giọng hát."),
        t("Bring out the first beat of each bar just enough for a singer to follow.", "Nhấn phách đầu vừa đủ để người hát bám nhịp.")),
      perform: step(t("One take","Chơi liền một lượt"),opening.mode,opening.events,
        t("Enter on cue and play the opening without stopping, even after a mistake.",
          "Vào đúng phách và chơi liền đoạn mở đầu, kể cả khi lỡ một nốt."),
        t("Plan where to rejoin before you start.", "Chọn trước chỗ để bắt lại nhịp nếu bị lỡ.")),
      improvise: step(t("Call and response","Câu hỏi và câu đáp"),"root",pattern([base,color,fifth,base,fifth,color,base,base],practice ? 16 : 8),
        t(`Hear the first four notes as a question over ${first}. Answer with the next four.`,
          `Nghe bốn nốt đầu như một câu hỏi trên hợp âm ${first}. Dùng bốn nốt tiếp theo để trả lời.`),
        t("After this drill, invent a new answer using the same notes.", "Sau bài tập, dùng chính những nốt này để nghĩ ra một câu đáp khác.")),
      enjoy: step(t("Your favorite sound","Tìm âm thanh mình thích"),opening.mode,[...opening.events,...opening.events],
        t("Play the opening gently. Try it again with a brighter touch.", "Chơi nhẹ đoạn mở đầu. Thử lại với tiếng đàn sáng hơn."),
        t("Move a little closer to the bridge for a brighter tone.", "Đưa tay gảy gần ngựa đàn hơn một chút để tiếng sáng hơn."))
    }[song.goal] || opening;
    const spacing = step(t("Read the changes","Đọc chỗ chuyển hợp âm"),single?"root":"chord",
      symbols,
      t(`Each chord symbol lasts ${span} clicks in this arrangement. Count its length before moving on.`,
        `Trong bản phối này, mỗi ký hiệu hợp âm kéo dài ${span} phách. Đếm đủ rồi chuyển tiếp.`),
      t("Adjacent symbols can be identical. Count a full group for each one.", "Hai ký hiệu liền nhau có thể giống nhau. Vẫn đếm đủ cho từng ký hiệu."));

    // Insert the chosen material ahead of the ranked drills, keeping each
    // chapter's assessment last and the performance chapter at the end.
    function openWith(index,title,description,starts) {
      const part = parts[index];
      if (title) part.title = title;
      if (description) part.description = description;
      const test = part.lessons.pop();
      // Replace introductory drills rather than repeating them straight away.
      const keep = Math.max(index===start ? 2 : 1,part.lessons.length)-starts.length;
      part.lessons = keep>0 ? [...starts,...part.lessons.slice(-keep)] : starts;
      part.lessons.push(test);
    }
    if (start===0 || moreTheory) openWith(0,null,null,[meter]);
    if (reading || start===1 || moreTheory) {
      const starts = reading ? song.startTopic==="notes" ? [locate,read] : [read,locate] : [locate];
      openWith(1,reading && song.startTopic!=="notes" ? readTitle : t("Find your notes","Tìm nốt trên đàn"),
        reading ? readTip : positionHint(first),starts);
      if (reading) {
        for (const lesson of parts[1].lessons) lesson.reading = reading;
        parts[1].lessons.at(-1).title = t("Read and play","Đọc và chơi");
      }
    }
    const learnShapes = song.startTopic==="chords";
    const shapeStudy = single ? triad : shape;
    const techniqueFirst = song.startTopic==="technique" || (strum && !learnShapes);
    const playing = techniqueFirst ? [technique,shapeStudy] : [shapeStudy,technique];
    if (moreTheory && !single) playing.push(triad);
    openWith(2,techniqueFirst ? technique.title : learnShapes ? shapeStudy.title : null,
      techniqueFirst ? technique.instruction : learnShapes ? shapeStudy.instruction : null,
      playing);
    if (strum && !lead) {
      const check = parts[2].lessons.at(-1);
      check.strokes = ["down","up"];
      check.title = t("Strum through changes","Quạt qua các thế bấm");
      check.instruction = t("Alternate down and up on each click as you follow the chord symbols.",
        "Quạt xuống và lên luân phiên theo từng phách khi chuyển hợp âm.");
    }
    openWith(3,songStart.title,songStart.tip,moreTheory ? [songStart,spacing] : [songStart]);
    const setup = song.pickup==="yes"
      ? t("When using an audio interface, start with the effects off.", "Nếu cắm đàn qua sound card, thử tiếng đàn trước khi bật hiệu ứng.")
      : song.pickup==="no" ? t("Aim the mic near the neck joint so individual notes are clear.", "Hướng mic về chỗ nối cần và thân đàn để nghe rõ từng nốt.")
      : t("Check your input level in Advanced before playing.", "Thử mức tín hiệu trong mục Nâng cao trước khi chơi.");
    parts[start].description += " "+setup;
    if (song.strings===12) parts[start].description += t(" Treat each pair as one string."," Tập mỗi cặp dây như một dây.");
    if (song.strings===7) parts[start].description += t(" Mute the low B during six-string shapes."," Chặn dây Si trầm khi dùng thế bấm sáu dây.");
  }

  function selectCourse(chapters) {
    const difficulty = learnSongDifficulty(song);
    const expert = song.level === "advanced";
    const base = {
      beginner:     {easy:25,medium:27,hard:29},
      intermediate: {easy:22,medium:23,hard:26},
      advanced:     {easy:10,medium:17,hard:22}
    };
    const familiar = song.familiar === "ready" ? -2 : song.familiar === "new" ? 1 : 0;
    const shortPath = expert && (difficulty === "easy" || (difficulty === "medium" && song.familiar !== "new"));
    const desired = Math.max(shortPath ? 8 : 20,(base[song.level] || base.beginner)[difficulty] + familiar);
    const keep = expert ? [
      ...(rhythm || !shortPath ? [0] : []),
      ...(bass && !rhythm && difficulty !== "easy" ? [1] : []), 2,3,4
    ] : [0,1,2,3,4];
    const start = {pulse:0,notes:1,reading:1,chords:2,technique:2,song:3}[song.startTopic] ?? 0;
    const opening = chapters[3].lessons[0];
    if (tailored) {
      if (song.reading && song.reading!=="none" && !keep.includes(1)) keep.unshift(1);
      if (keep.includes(start)) keep.splice(keep.indexOf(start),1);
      keep.unshift(start);
    }
    const priority = rhythm ? [0,3,4,2,1] : changes ? [2,3,1,4,0] : [4,3,2,1,0];
    const order = priority.filter(i=>keep.includes(i));
    const rankings = song.level === "beginner" ? [
      [0,1,2,3,4], [0,2,3,1,4], [0,2,3,1,4], [0,2,1,3,4], [4,1,2,0,3]
    ] : [
      [1,2,4,3,0], [2,3,4,1,0], [2,3,1,4,0], [3,0,2,1,4], [4,1,2,0,3]
    ];
    // Reserve at least one drill and one test for every included chapter.
    for (const index of keep) {
      const chapter = chapters[index], test = chapter.lessons.at(-1);
      const count = Math.min(5,Math.floor(desired / keep.length)-1 +
        (order.indexOf(index) < desired % keep.length ? 1 : 0));
      const selected = rankings[index].slice(0,tailored ? Math.max(1,count) : count);
      chapter.lessons = chapter.lessons.filter((_,i)=>selected.includes(i));
      chapter.lessons.push(test);
    }
    if (tailored) tailorChapters(chapters,opening,start);
    return keep.map(index=>chapters[index]);
  }
}

const learnPitchNames = ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];
function learnTriad(symbol) {
  const [,letter,accidental,quality] = /^([A-G])([#b♯♭]?)([^/]*)/.exec(symbol);
  const offset = ({b:-1,"♭":-1,"#":1,"♯":1})[accidental] || 0;
  const root = (learnPitchNames.indexOf(letter)+offset+12)%12;
  const fifth = /dim|°|b5|ø/.test(quality) ? 6 : /aug|#5|\+/.test(quality) ? 8 : 7;
  const minor = /^(?:m(?!aj)|dim|°|ø|-)/.test(quality);
  const color = quality === "5" ? fifth : quality.includes("sus2") ? 2
    : quality.includes("sus") ? 5 : minor ? 3 : 4;
  return [root,(root+color)%12,(root+fifth)%12];
}

// Build single-note studies from the fingering shapes. Only the player and
// pitch detector need to offset these notes for the physical capo.
function learnLeadChapters({t,chords,bass,span,bar,target,windowSize,phraseSize,phraseMin,timeTest,
    full,finalLimit,changes,rhythm,minutes,pair,pickTip}) {
  const names = learnPitchNames;
  const notes = chords.map(learnTriad);
  const [root,color,fifth] = notes[0];
  const [a,b] = [learnTriad(pair.a),learnTriad(pair.b)];
  const line = (pitches,n=8) => Array.from({length:n},(_,i)=>names[pitches[i%pitches.length]]);
  const step = (title,events,instruction,tip) => ({title,events,instruction,tip,mode:"root"});
  const chapter = (title,description,...lessons) => ({title,description,lessons});
  const steady = t("Play one clean note per click.", "Gảy một nốt rõ ở mỗi phách.");
  const ahead = t("Find the next note before you lift your finger.", "Tìm nốt kế tiếp trước khi nhấc ngón.");
  const mute = t("Silence the previous note as the new one starts.", "Chặn nốt cũ ngay khi nốt mới vang lên.");
  const attack = pickTip || (bass ? t("Alternate your index and middle fingers.", "Luân phiên ngón trỏ và ngón giữa.")
    : t("Use small alternating pick strokes.", "Gảy lên xuống luân phiên với chuyển động nhỏ."));
  const rejoin = t("Missed a note? Rejoin on the next click.", "Nếu lỡ một nốt, vào lại ở tiếng đếm tiếp theo.");
  const count = t(`Count from 1 to ${bar} as you play.`, `Đếm từ 1 đến ${bar} trong lúc chơi.`);
  const grouping = color === fifth ? t("This power chord uses just the root and fifth.", "Hợp âm này chỉ dùng nốt gốc và bậc năm.")
    : [3,4].includes((color-root+12)%12)
    ? t("Listen for the third. It gives the chord its major or minor sound.", "Nghe bậc ba để phân biệt màu trưởng và thứ.")
    : t("Hear the suspended note in place of a third.", "Lắng nghe nốt treo thay cho bậc ba.");

  // Each cell indexes root, third (or suspension), fifth. For fast changes,
  // spread the contour over successive symbols instead of replaying roots.
  const motif = [0,1,2,1], reply = [2,1,0,1];
  function phrase(start,limit,pattern,min=4,slots=notes.length) {
    const size = Math.min(notes.length,slots,Math.floor(limit/span));
    const from = Math.max(0,Math.min(start,notes.length-size));
    const length = size*span*Math.ceil(min/(size*span));
    return Array.from({length},(_,i)=>{
      const slot = from + Math.floor(i/span)%size, beat = i%span;
      const triad = notes[slot];
      const absolute = from*span + i;
      const finish = from+size === notes.length && i === length-1;
      let degree;
      if (pattern) degree = pattern[(span<3 ? i : beat)%pattern.length];
      else if (span === 1) degree = motif[absolute%4];
      else if (span === 2) degree = beat === 0 ? 0 : Math.floor(absolute/2)%2 ? 2 : 1;
      else degree = (slot%2 ? reply : motif)[beat%4];
      // A power chord has no third. Avoid repeating the fifth in its place.
      if (triad[1] === triad[2] && !pattern) degree = absolute%2;
      if (!pattern && finish) degree = 0;
      return names[triad[degree]];
    });
  }
  const slots = Math.min(Math.ceil(notes.length/2),Math.floor(windowSize/span));
  const center = Math.floor((notes.length-slots)/2);
  const pivot = changes ? pair.pos : center;
  const opening = phrase(0,windowSize,null,4,slots);
  const ending = phrase(notes.length,windowSize,null,4,slots);
  const distance = n => Math.min((n-b[0]+12)%12,(b[0]-n+12)%12);
  const approach = a.filter(n=>n!==b[0]).sort((x,y)=>distance(x)-distance(y))[0];
  const transition = line([a[0],a[1],a[2],approach,b[0],b[1],b[2],b[0]]);
  const run = phrase(0,finalLimit,null,8);
  const closing = full
    ? t(`Play this lead exercise over the progression at ${target} BPM.`,`Chơi câu lead theo vòng hợp âm ở ${target} BPM.`)
    : t(`Play the opening excerpt of ${run.length} beats at ${target} BPM.`,
        `Chơi trích đoạn ${run.length} phách đầu ở ${target} BPM.`);
  return [
    chapter(t("Single-note pulse","Giữ nhịp từng nốt"),
      t("Match the attack of each note to the click.", "Canh thời điểm gảy mỗi nốt theo tiếng đếm."),
      step(t("Anchor note","Nốt trụ"),line([root]),
        t(`Repeat ${names[root]} with an even touch.`,`Gảy đều nốt ${names[root]}.`),attack),
      step(t("Two-note pulse","Nhịp hai nốt"),line([root,fifth]),
        t("Alternate the root and fifth without a pause.", "Luân phiên nốt gốc và bậc năm liền mạch."),mute),
      step(t("Downbeat accents","Nhấn phách đầu"),line([root,root,fifth,fifth],bar*Math.ceil(8/bar)),
        t("Mark the first note of every bar a little louder.", "Gảy nốt đầu mỗi ô nhịp lớn hơn một chút."),count),
      step(t("Short releases","Ngắt tiếng ngắn"),line([root,fifth,fifth,root]),
        t("Damp each note halfway to the next click.", "Ngắt mỗi nốt ở giữa hai tiếng đếm."),attack),
      step(t("Inner count","Nhịp bên trong"),line([fifth,root,root,fifth],12),
        t("Count the halfway point silently while you play.", "Đếm thầm nửa phách trong lúc chơi."),steady),
      step(t("Pulse check","Kiểm tra giữ nhịp"),line([root,root,fifth,root],bar*Math.ceil(timeTest/bar)),
        t("Keep the same spacing through every jump.", "Giữ nhịp đều cả khi nhảy quãng."),rejoin)),

    chapter(t("Chord tones","Các nốt trong hợp âm"),
      t("Pick out the notes inside the chord, one at a time.", "Gảy riêng từng nốt cấu thành hợp âm."),
      step(t("Root and color","Nốt gốc và màu âm"),line([root,color]),
        t(`Listen to the space between ${names[root]} and ${names[color]}.`,`Nghe khoảng cách giữa ${names[root]} và ${names[color]}.`),grouping),
      step(t("Fifth and back","Đi tới bậc năm"),line([root,color,fifth,root]),
        t("Reach the fifth and come straight back to the root.", "Lên bậc năm rồi về ngay nốt gốc."),ahead),
      step(t("Broken chord","Rải hợp âm"),line([root,color,fifth,color],12),
        t("Pick the notes in an arch and repeat.", "Gảy theo đường nét đi lên rồi đi xuống và lặp lại."),grouping),
      step(t("New starting note","Đổi nốt bắt đầu"),line([b[2],b[1],b[0],b[1]]),
        t("Start on the fifth and work back to the root.", "Bắt đầu từ bậc năm rồi trở về nốt gốc."),mute),
      step(t("Follow the color","Theo màu hợp âm"),phrase(0,windowSize,[1,0]),
        t("Listen to how the color note changes over the passage.", "Nghe màu âm thay đổi theo từng hợp âm."),steady),
      step(t("Trace the tones","Đi theo hợp âm"),phrase(0,windowSize,motif,8),
        t("Follow the chord tones through the opening.", "Gảy theo các nốt hợp âm trong đoạn mở đầu."),rejoin)),

    chapter(t("Connect the notes","Nối các nốt"),
      t(`Spend ${minutes} min connecting notes without gaps or overlaps.`, `Dành ${minutes} phút tập chuyển nốt liền mạch và tránh chồng tiếng.`),
      step(t("Landing note","Nốt đích"),line([approach,b[0]]),
        t(`Aim for ${names[b[0]]} from ${names[approach]}.`,`Từ ${names[approach]}, nhắm tới nốt ${names[b[0]]}.`),ahead),
      step(t("Keep the shape","Giữ đường nét"),line([a[0],a[1],a[2],a[1],b[0],b[1],b[2],b[1]]),
        t("Play two matching four-note patterns.", "Gảy hai nhóm bốn nốt có cùng đường nét."),attack),
      step(t("Approach and resolve","Dẫn và về đích"),transition,
        t(`Use ${names[approach]} to lead into ${names[b[0]]} on the fifth click.`,
          `Dùng ${names[approach]} dẫn vào ${names[b[0]]} ở nốt thứ năm.`),mute),
      step(t("Tighter turns","Chuyển nốt nhanh"),line([a[1],a[2],b[1],b[2]]),
        t("Change direction after each pair of notes.", "Đổi hướng sau mỗi cặp nốt."),ahead),
      step(t("Stretch the line","Kéo dài câu"),phrase(pivot,windowSize,reply),
        t("Let each note ring right up to the following attack.", "Để từng nốt ngân tới khi gảy nốt tiếp theo."),mute),
      step(t("Connected lead","Câu lead liền mạch"),changes ? [...transition,...transition] : phrase(pivot,windowSize,null,8),
        t("Play across the changes without breaking the pulse.", "Chơi qua các chỗ chuyển nốt mà vẫn giữ đều nhịp."),rejoin)),

    chapter(t("Shape a phrase","Tạo câu nhạc"),
      t("Give each phrase a beginning, a peak and a release.", "Tạo điểm mở đầu, điểm nhấn và điểm kết cho mỗi câu."),
      step(t("Opening idea","Ý nhạc mở đầu"),opening,
        t("Begin softly and bring out the middle note.", "Bắt đầu nhẹ rồi nhấn nốt giữa câu."),steady),
      step(t("The answer","Câu đáp"),phrase(center,windowSize,reply,4,slots),
        t("Answer with a slightly softer attack.", "Đáp lại bằng lực gảy nhẹ hơn."),attack),
      step(t("Cadence","Kết câu"),ending,
        t("Relax into the final root and let it ring.", "Về nốt gốc cuối câu và để tiếng ngân."),ahead),
      step(t("Phrase boundary","Ranh giới câu"),phrase(center-1,windowSize,null,8),
        t("Soften the last note in each group without slowing down.", "Gảy nhẹ nốt cuối mỗi nhóm mà vẫn giữ tốc độ."),count),
      step(t("Two dynamics","Hai sắc thái"),[...opening,...opening],
        t("Repeat the phrase with a stronger second pass.", "Lặp lại câu và gảy mạnh hơn ở lần hai."),steady),
      step(t("Linked phrases","Ghép câu"),phrase(pivot-1,phraseSize,null,phraseMin),
        t("Connect the phrases in one unbroken take.", "Nối các câu nhạc trong một lượt chơi liên tục."),rejoin)),

    chapter(t("Lead at tempo","Câu lead đúng tốc độ"),
      t(`Bring the practice line up to ${target} BPM.`,`Tăng tốc câu luyện đến ${target} BPM.`),
      step(t("Light touch","Lực gảy nhẹ"),phrase(0,windowSize,motif),
        t("Keep your picking motion small at this speed.", "Gảy với biên độ nhỏ ở tốc độ này."),attack),
      step(changes ? t("Smooth crossings","Nối nốt êm") : rhythm ? t("Even attacks","Gảy đều") : t("Mid-song entry","Vào giữa bài"),
        phrase(pivot,windowSize,null,8),changes ? ahead : rhythm ? count : steady,mute),
      step(t("Last phrase","Câu cuối"),ending,
        t("Count through the last note before you relax.", "Đếm đủ trường độ nốt cuối rồi thả lỏng."),steady),
      step(t("Closing passage","Đoạn kết"),phrase(notes.length,phraseSize,null,phraseMin),
        t("Look ahead through the last group of notes.", "Nhìn trước từng nốt ở nhóm cuối."),mute),
      step(t("At full speed","Đủ tốc độ"),opening,
        t(`Play the opening phrase at ${target} BPM.`,`Chơi câu đầu ở ${target} BPM.`),ahead),
      step(full ? t("Perform the lead line","Chơi trọn câu lead") : t("Opening excerpt","Trích đoạn đầu"),
        run,closing,rejoin))
  ];
}
