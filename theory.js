"use strict";

// The book is a sandbox. Only read the active exercise when the book opens.
function initTheory() {
  Object.assign(translations, {
    "Lý thuyết nhịp":"Tempo theory", "Lý thuyết lên dây":"Tuning theory",
    "Lý thuyết hợp âm":"Chord theory", "Cấu tạo":"Chord tones", "Thế bấm":"Diagrams",
    "Cao độ":"Pitch", "Dây đàn":"Strings"
  });
  const panel = $("theory-panel"), topics = $("theory-topics"), page = $("theory-page");
  const copy = (en, vi) => language === "en" ? en : vi;
  const para = text => el("p", {text});
  const title = text => el("h3", {text});
  const card = (...children) => el("section", {class:"book-card"}, ...children);
  const hint = text => el("p", {class:"book-hint", text});
  let tool, topic, key, division, accents, tuning, index, cents;
  let quality, shapeName, progression;
  let sources = [], timers = [];

  function silence() {
    timers.forEach(clearTimeout);
    sources.forEach(source => source.stop());
    timers = [];
    sources = [];
    panel.querySelectorAll(".sounding").forEach(node => node.classList.remove("sounding"));
    const btn = $("book-listen");
    if (btn) {
      btn.setAttribute("aria-pressed", "false");
      btn.lastChild.textContent = btn.dataset.label;
    }
  }

  // Play a short example without starting the transport or recording practice time.
  function listen(label, sounds) {
    const beat = tool === "tempo";
    const volume = volumeLevel() * (beat ? opt.clickLevel : 1);
    if (!volume) return hint(copy("Turn up the volume to hear the example.", "Tăng âm lượng để nghe ví dụ."));
    if (timer !== undefined) return hint(copy("Stop the metronome to hear this example.", "Dừng máy đếm nhịp để nghe ví dụ."));
    if (stream) return hint(copy("Turn off the tuner mic to hear the example.", "Tắt mic của Tuner để nghe ví dụ."));
    const btn = el("button", {id:"book-listen", type:"button", "data-label":label, "aria-pressed":"false"},
      el("span", {"aria-hidden":"true"}), el("span",{text:label}));
    btn.onclick = () => {
      if (sources.length) return silence();
      stopClickPreview();
      stopTunerNote();
      const now = soundContext().currentTime + .04;
      btn.setAttribute("aria-pressed", "true");
      btn.lastChild.textContent = copy("Stop", "Dừng");
      sounds.forEach(({at, main, strong, node, hz, notes}) => {
        if (notes) {
          notes.forEach((midi,i) => sources.push(playPluck(midi, now + at + .015*i, volume * .6 / notes.length, .74, guitar)));
        } else {
          sources.push(beat ? metroTick(main, strong, volume, now + at) : tone(hz, now + at, .84, volume * .29));
        }
        timers.push(setTimeout(() => {
          page.querySelectorAll(".sounding").forEach(other => other.classList.remove("sounding"));
          node?.classList.add("sounding");
        }, 40 + at * 1000));
      });
      timers.push(setTimeout(silence, (beat ? 380 : 950) + sounds.at(-1).at * 1000));
    };
    return btn;
  }

  function choices(label, rows, current, choose, style = "") {
    const group = el("div", {class:"book-choices " + style, role:"group", "aria-label":label});
    for (const [value, text] of rows) {
      group.append(el("button", {type:"button", text, "aria-pressed":String(value === current), onclick:() => {
        choose(value);
        render();
      }}));
    }
    return group;
  }

  // Common uses, including the extra bar lengths available in Speed Trainer.
  const examples = {
    "1/4":["A single beat can shorten a phrase in a film score or a progressive rock transition.",
      "Một ô chỉ có một phách, đôi khi dùng để chuyển đoạn trong nhạc phim hoặc progressive rock."],
    "2/4":["Marches and polkas often use two clear steps. Count ONE two, ONE two and clap on ONE.",
      "Hành khúc và polka thường có hai bước rõ ràng. Đếm MỘT hai, MỘT hai và vỗ tay vào MỘT."],
    "3/4":["In a waltz or mazurka, feel three beats to a bar. Try a low bass note on one and a light chord on two and three.",
      "Điệu valse và mazurka thường có ba phách. Gảy nốt trầm ở phách 1 và quạt hợp âm nhẹ ở phách 2, 3."],
    "4/4":["Common in pop, rock and hip-hop. Count four steady beats. Try clapping on two and four for a backbeat.",
      "Rất phổ biến trong pop, rock và hip-hop. Đếm đều bốn phách. Thử vỗ tay ở phách 2 và 4 để cảm nhận nhịp trống snare."],
    "5/4":["Jazz and progressive rock often group five beats as three plus two. Count ONE two three, FOUR five.",
      "Jazz và progressive rock hay chia năm phách thành nhóm ba rồi nhóm hai. Đếm MỘT hai ba, BỐN năm."],
    "6/4":["In a ballad or a film score, feel two groups of three quarter notes. Let the bass land on one and four.",
      "Trong ballad hoặc nhạc phim, thử đếm hai nhóm ba nốt đen. Gảy nốt trầm ở phách 1 và 4."],
    "7/4":["Some jazz and progressive rock riffs use four beats followed by three. Try tapping four times, then three.",
      "Một số đoạn riff jazz và progressive rock có bốn phách đi cùng ba phách. Thử gõ bốn tiếng rồi ba tiếng."],
    "8/4":["A long phrase in a film score or progressive rock can span two groups of four quarter notes.",
      "Một câu nhạc dài trong nhạc phim hoặc progressive rock có thể gồm hai nhóm bốn nốt đen."],
    "9/4":["Try three groups of three in a long jazz or progressive rock phrase. Keep each quarter note equally long.",
      "Thử ba nhóm ba phách trong một câu jazz hoặc progressive rock dài. Giữ các nốt đen dài bằng nhau."],
    "10/4":["Progressive rock and jazz fusion sometimes stretch a riff over ten beats. Here each group of five splits into three and two.",
      "Progressive rock và jazz fusion đôi khi dùng riff dài mười phách. Ở đây mỗi nhóm năm chia thành ba rồi hai."],
    "11/4":["An odd-length jazz fusion or progressive metal riff can end with a shorter group of two after three groups of three.",
      "Một đoạn riff jazz fusion hoặc progressive metal có thể kết bằng nhóm hai phách sau ba nhóm ba phách."],
    "12/4":["A long jazz or orchestral phrase can use four groups of three quarter notes. Try a low note at the start of each group.",
      "Câu nhạc dài trong jazz hoặc nhạc giao hưởng có thể chia thành bốn nhóm ba nốt đen. Gảy nốt trầm đầu mỗi nhóm."],
    "6/8":["Irish jigs and many slow ballads have two big beats, each with three eighth notes. Count ONE two three, FOUR five six.",
      "Điệu jig Ireland và nhiều bản ballad chậm có hai phách lớn, mỗi phách gồm ba nốt móc đơn. Đếm MỘT hai ba, BỐN năm sáu."],
    "7/8":["In Balkan folk dances and progressive rock, try one long group and two short ones. Count ONE two three, FOUR five, SIX seven.",
      "Trong dân ca Balkan và progressive rock, thử một nhóm dài rồi hai nhóm ngắn. Đếm MỘT hai ba, BỐN năm, SÁU bảy."]
  };

  function pickMeter(value) {
    key = value;
    accents = tempoAccents.defaultBeats(key);
  }

  function rhythm() {
    const signature = tempoAccents.signature(key), eighths = signature.endsWith("/8");
    const n = tempoAccents.count(key), bpm = eighths ? 144 : 84;
    const dividing = topic === 1, editing = topic === 2;
    const count = dividing ? 2 : n, parts = dividing ? division : 1;
    const patternBeats = editing ? accents : tempoAccents.defaultBeats(key);
    const row = el("div", {class:"book-count"});
    const sounds = [];
    for (let i = 0; i < count; i++) {
      const strong = dividing ? i === 0 : patternBeats.includes(i + 1);
      const group = el("div",{class:"book-group"});
      for (let j = 0; j < parts; j++) {
        const text = j === 0 ? String(i+1) : ["","","&",copy("trip let","ta ta"),"e & a"][parts].split(" ")[j-1];
        const node = el(editing ? "button" : "span", {text, class:strong && !j ? "strong" : j ? "inner" : ""});
        if (editing) {
          node.type = "button";
          node.setAttribute("aria-label", copy("Accent beat ","Nhấn phách ") + (i+1));
          node.setAttribute("aria-pressed", String(strong));
          node.onclick = () => {
            accents = strong ? accents.filter(b => b !== i+1) : [...accents,i+1];
            render();
          };
        }
        sounds.push({node, at:(i + j/parts) * 60/bpm, main:!j, strong});
        group.append(node);
      }
      row.append(group);
    }
    const example = card();
    if (topic === 0) {
      page.append(title(copy("How to read a time signature", "Cách đọc số chỉ nhịp")),
        para(copy("A time signature tells you how to count each bar. The top number tells you how many units to count. The bottom number gives the note value. A bar of 2/4 lasts two quarter notes, while 6/8 lasts six eighth notes.",
          "Số chỉ nhịp cho biết độ dài mỗi ô nhịp. Số trên cho biết cần đếm bao nhiêu đơn vị, số dưới cho biết loại nốt dùng để đếm. Một ô nhịp 2/4 dài bằng hai nốt đen, còn 6/8 dài bằng sáu nốt móc đơn.")));
      const meters = [...$(activePage === "speed" ? "speed-meter" : "meter").options].map(o => [o.value, o.textContent]);
      page.append(choices(tr("Số chỉ nhịp"), meters, String(key), pickMeter, "book-meters"));
      const pattern = patternBeats.map((start, i) => (patternBeats[i+1] ?? n+1) - start).join(" + ");
      const rhythmTitle = signature + (patternBeats.length > 1 ? copy(" · Grouping "," · Chia nhóm ") + pattern : "");
      example.append(title(rhythmTitle), para(copy(...examples[signature])));
    } else if (dividing) {
      page.append(title(copy("Between the clicks", "Giữa hai tiếng gõ")),
        para(copy("Subdivision splits each pulse into equal parts. BPM measures pulses per minute. Adding clicks between pulses keeps the tempo steady.",
          "Chia phách là chia đều khoảng cách giữa hai lần gõ chính. BPM cho biết số lần gõ chính mỗi phút. Thêm tiếng gõ phụ vẫn giữ nguyên tốc độ.")));
      const options = tempoAccents.divisions(key);
      page.append(choices(tr("Chia phách"), options.map(([label], i) => [i+1,label]), division, v => division = v));
      const patterns = [
        ["Tap once per pulse. Start here to find a steady beat.", "Gõ một lần mỗi phách để giữ nhịp đều."],
        ["Count “one and two and”. Try alternating downstrokes and upstrokes.", "Đếm “một và hai và”. Thử quạt xuống ở các số và quạt lên ở “và”."],
        ["Count “one trip let, two trip let” in equal thirds. Try it with a blues shuffle.", "Đếm “một ta ta, hai ta ta”, chia đều làm ba. Thử với điệu blues shuffle."],
        ["Say “one e and a, two e and a”. Try four even strokes per pulse for a funk groove.", "Đếm “một e và a, hai e và a”. Thử quạt đều bốn lần mỗi phách như trong nhạc funk."]
      ];
      example.append(title(options[division-1][0] + " · " + tr(options[division-1][1])), para(copy(...patterns[division-1])));
    } else {
      page.append(title(copy("Give a beat more weight", "Làm nổi bật một phách")),
        para(copy("Accents make certain clicks stand out. They help you hear where a group begins. Try moving the accents while keeping the same speed.",
          "Phách nhấn vang rõ hơn, giúp cậu nghe được điểm bắt đầu mỗi nhóm. Thử đổi vị trí nhấn và giữ nguyên tốc độ.")));
      example.append(title(signature + copy(" · Try a pattern", " · Thử mẫu nhấn")),
        para(copy("Tap numbers to switch accents on or off. Pink marks a stronger click. Your practice pattern stays the same.",
          "Bấm vào số để thêm hoặc bỏ nhấn. Phách màu hồng sẽ vang rõ hơn. Mẫu nhấn trong bài tập vẫn giữ nguyên.")));
    }
    example.append(row, listen(copy("Listen","Nghe thử") + " · " + bpm + " BPM", sounds));
    page.append(example);
    if (editing) page.append(hint(copy("In Tempo settings, turn on Beat accents to edit your practice pattern. Turn it off to use automatic accents.",
      "Trong cài đặt Tempo, bật Nhấn phách để chỉnh mẫu trong bài tập. Tắt để dùng mẫu tự động.")));
    else if (eighths) page.append(hint(copy("For this meter, DOOME counts eighth notes at the displayed BPM.",
      "Ở nhịp này, DOOME đếm nốt móc đơn theo BPM đang hiển thị.")));
  }

  const note = midi => noteNames[midi % 12] + (Math.floor(midi / 12) - 1);
  const frequency = hz => hz.toFixed(1).replace(/\.0$/, "") + " Hz";
  function pitch() {
    const a = opt.a4, hz = a * 2 ** (cents / 1200);
    page.append(title(copy("How high is the note?", "Âm cao đến đâu?")),
      para(copy("Pitch rises with frequency. Your reference is A4 at " + a + " Hz. A cent is one hundredth of a semitone. The tuning needle aims for 0 cents.",
        "Tần số càng lớn, âm càng cao. Nốt chuẩn hiện tại là La4 ở " + a + " Hz. Một nửa cung bằng 100 cent. Khi lên dây, đưa kim về 0 cent.")));
    const names = [[-30,copy("♭ Flat", "♭ Thấp")],[0,copy("In tune","Đúng cao độ")],[30,copy("♯ Sharp","♯ Cao")]];
    const meter = el("div", {class:"book-meter", "aria-hidden":"true"}, el("i",{style:"left:" + (50+cents) + "%"}));
    page.append(card(choices(copy("Compare pitches","So sánh cao độ"), names, cents, v => cents = v),
      meter, el("strong", {class:"book-value", text:(cents>0?"+":"") + cents + " cent" + (language==="en" ? "s" : "") + " · " + frequency(hz)}),
      para(cents < 0 ? copy("The second tone is lower. To raise a flat string, gently increase its tension.", "Âm thứ hai thấp hơn. Muốn nâng cao độ, tăng nhẹ độ căng của dây.")
        : cents > 0 ? copy("The second tone is higher. Loosen a sharp string slightly, then check it again.", "Âm thứ hai cao hơn. Nới dây một chút rồi gảy lại để kiểm tra.")
        : copy("Both tones match. Try Flat or Sharp and listen for the change in the second tone.", "Hai âm trùng nhau. Chọn Thấp hoặc Cao và lắng nghe sự thay đổi ở âm thứ hai.")),
      listen(copy("Compare two tones", "Nghe hai âm"), [{at:0,hz:a},{at:1,hz}])));
    page.append(hint(copy("A4 is usually 440 Hz. Change it only when matching a different reference.",
      "La4 thường là 440 Hz. Chỉ đổi khi cần khớp với một tần số chuẩn khác.")));
  }

  function strings() {
    const [,name,notes] = tuningNow();
    const n = notes.length, pairs = n === 12, midi = notes[index];
    const rows = notes.map((value,i) => [i, (n-i) + " · " + note(value)]);
    const root = HS_NAMES[guitar] + " · " + stringLabel(n) + " · " + tr(name);
    const description = pairs
      ? copy("The twelve strings form six pairs. In the first four pairs shown here the two notes are an octave apart. Each of the last two pairs plays in unison.",
        "Đàn 12 dây gồm sáu cặp. Trong bốn cặp đầu ở đây, hai dây cách nhau một quãng tám. Ở hai cặp cuối, hai dây của mỗi cặp có cùng cao độ.")
      : copy("An open string rings without pressing a fret. String 1 is the thinnest. The number after a note names its octave. An octave up doubles the frequency.",
        "Dây buông là dây được gảy khi tay không bấm phím. Dây 1 mảnh nhất. Số sau tên nốt chỉ quãng tám. Lên một quãng tám thì tần số tăng gấp đôi.");
    const sample = el("strong", {class:"book-value", text:copy("String ","Dây ") + (n-index) + " · " + note(midi) + " · " + frequency(hertz(midi))});
    page.append(title(copy("Open strings", "Dây buông")), para(description),
      card(title(root), choices(copy("Choose a string", "Chọn dây"),rows,index,v => index = v,"book-strings"), sample,
        listen(copy("Hear the note","Nghe nốt mẫu"), [{at:0,hz:hertz(midi),node:sample}])),
      hint(copy("Pluck one string at a time and mute its neighbors so the tuner hears a single pitch.",
        "Gảy từng dây và chặn các dây bên cạnh để máy nghe rõ một cao độ.")));
  }

  function tunings() {
    const list = tuningSet(), [, , standard] = list[0];
    const [, , notes] = list[tuning];
    const id = list[tuning][0];
    const desc = {
      standard:copy("Standard tuning is common in pop, rock and classical music. It’s a good starting point for reading chord diagrams.",
        "Kiểu chuẩn phổ biến trong pop, rock và nhạc cổ điển. Đây là điểm bắt đầu phù hợp để đọc sơ đồ hợp âm."),
      dropd:copy("Drop D lowers the low E to D. Try alternating the two D strings for a rock riff with a deep bass line.",
        "Drop D hạ dây Mi trầm xuống Rê. Thử gảy luân phiên hai dây Rê để tạo đoạn riff rock có tiếng bass trầm."),
      dropa:copy("Drop A lowers the low B to A. The low A adds depth to heavy metal riffs.",
        "Drop A hạ dây Si trầm xuống La. Nốt La trầm thường tạo độ dày cho các đoạn riff heavy metal."),
      half:copy("Lower every string by a semitone. Chord shapes stay the same, but the whole song sounds lower.",
        "Hạ tất cả dây nửa cung. Thế bấm giữ nguyên, cả bài sẽ nghe trầm hơn."),
      whole:copy("Lower every string by a whole tone for a deeper sound. You can keep your usual fingerings.",
        "Hạ tất cả dây một cung để có âm trầm hơn. Cậu vẫn dùng được các thế bấm quen thuộc."),
      openg:copy("The open strings form a G major chord. Try it for slide guitar or blues.",
        "Gảy các dây buông sẽ tạo hợp âm Sol trưởng. Thường gặp trong blues và kỹ thuật slide."),
      opend:copy("The open strings form a D major chord. This tuning is common in folk and slide guitar.",
        "Các dây buông tạo hợp âm Rê trưởng. Thường gặp trong nhạc folk và kỹ thuật slide."),
      dadgad:copy("These open strings form Dsus4. The ringing D and A notes suit Celtic folk fingerpicking.",
        "Các dây buông tạo hợp âm Dsus4. Tiếng Rê và La ngân dài hợp với kiểu gảy ngón trong nhạc Celtic."),
      doubled:copy("Both outer E strings drop to D. Let the two D notes ring through a folk accompaniment.",
        "Hai dây Mi ngoài cùng hạ xuống Rê. Thử để hai nốt Rê ngân khi đệm nhạc folk.")
    };
    const choose = el("select", {"aria-label":tr("Kiểu lên dây"),onchange:event => { tuning = Number(event.target.value); render(); }},
      ...list.map(([,name],i) => el("option",{value:i,text:tr(name)})));
    choose.value = String(tuning);
    const line = values => values.map(note).join("  ");
    page.append(title(copy("Why change tunings?", "Vì sao đổi kiểu lên dây?")),
      para(copy("A tuning sets the pitch of every open string. Compare a preset with standard tuning for your instrument.",
        "Mỗi kiểu lên dây quy định cao độ của từng dây buông. Thử so sánh với kiểu chuẩn của đàn cậu.")),
      card(el("label",{class:"book-select"},el("b",{text:HS_NAMES[guitar] + " · " + stringLabel(notes.length)}), choose),
        tuning !== 0 && hint(tr("Chuẩn") + " · " + line(standard)),
        el("strong",{class:"book-value",text:line(notes)}),
        para(desc[id] || copy("Drop tunings lower the bass end for a heavier sound in rock and metal. Listen to how the low notes change.",
          "Kiểu Drop hạ các nốt trầm, thường gặp trong rock và metal. Nghe thử sự thay đổi của các nốt thấp.")),
        listen(copy("Hear the strings","Nghe các dây"),notes.map((midi,i) => ({at:i*.47,hz:hertz(midi)})))),
      hint(copy("This example leaves your tuner unchanged. Open Presets to apply a tuning.",
        "Ví dụ này giữ nguyên cài đặt của đàn. Mở Cài đặt sẵn để áp dụng kiểu lên dây.")));
  }

  // Use the same root for every example so the changed note is easy to hear.
  function chordTones() {
    const kinds = {
      C: [[0,4,7], "1 3 5", copy("The root names the chord. Add a major third and a perfect fifth to make a major triad.",
        "Nốt gốc đặt tên cho hợp âm. Thêm quãng ba trưởng và quãng năm đúng để tạo hợp âm trưởng.")],
      Cm: [[0,3,7], "1 ♭3 5", copy("Lower the third of C by one semitone. Listen for E moving down to E♭ while C and G stay put.",
        "Hạ bậc ba của Đô trưởng nửa cung. Nghe Mi chuyển xuống Mi giáng trong khi Đô và Sol giữ nguyên.")],
      C7: [[0,4,7,10], "1 3 5 ♭7", copy("Add a minor seventh to C major. The tension between E and B♭ makes the change to F sound natural.",
        "Thêm quãng bảy thứ vào Đô trưởng. Hai nốt Mi và Si giáng tạo sức căng khiến tai mình muốn nghe tiếp hợp âm Fa trưởng.")],
      Cmaj7: [[0,4,7,11], "1 3 5 7", copy("Raise the B♭ of C7 to B. This major seventh sits just one semitone below the next C.",
        "Nâng Si giáng trong C7 lên Si. Nốt bảy trưởng này chỉ cách nốt Đô tiếp theo nửa cung.")],
      Csus4: [[0,5,7], "1 4 5", copy("The fourth replaces the third. Switch back to C and listen for F resolving down to E.",
        "Bậc bốn thay cho bậc ba. Chọn lại C để nghe nốt Fa trở về Mi.")],
      C5: [[0,7], "1 5", copy("A power chord uses just the root and fifth, often doubled an octave higher. Without a third it can fit major or minor riffs.",
        "Power chord chỉ dùng nốt gốc và bậc năm, thường lặp lại ở quãng tám trên. Vì thiếu bậc ba nên dùng được cho cả đoạn riff trưởng lẫn thứ.")]
    };
    const [steps, formula, explanation] = kinds[quality];
    const degrees = formula.split(" ");
    const notes = steps.map(step => (guitar === "bass" ? 48 : 60) + step);
    const row = el("div", {class:"book-tones"});
    const sounds = steps.map((step,i) => {
      const node = tile(spellTone("C",step),degrees[i]);
      row.append(node);
      return {at:i*.58,notes:[notes[i]],node};
    });
    sounds.push({at:steps.length*.58+.32, notes, node:row});
    page.append(title(copy("What’s in a chord?","Hợp âm gồm những nốt nào?")),
      para(copy("The numbers show degrees of the major scale. Compare C with Cm and listen for the one note that changes.",
        "Các số chỉ bậc trong âm giai trưởng. Thử nghe C rồi Cm để tìm nốt duy nhất thay đổi.")),
      choices(copy("Chord type","Loại hợp âm"),Object.keys(kinds).map(k => [k,k]),quality,k => quality=k,"book-kinds"),
      card(title(chordLongName(quality)), row, para(explanation),
        listen(copy("Hear notes, then chord","Nghe từng nốt rồi cả hợp âm"),sounds)));
  }

  function tile(name, label) {
    return el("span",{},el("strong",{text:name}),el("small",{text:label}));
  }

  function diagrams() {
    const bass = guitar === "bass", open = bass ? BASS_LOW : OPEN_STRINGS;
    const shape = bass ? bassShape(shapeName) : CHORD_INFO[shapeName];
    const svg = bass ? bassDiagram(shapeName) : chordDiagram(shapeName);
    const row = el("div",{class:"book-tones"});
    const sounds = [];
    shape.frets.forEach((fret,i) => {
      if (fret === null) return;
      const midi = open[i]+fret;
      const node = tile(spellTone(shapeName,midi%12),copy("String ","Dây ")+(open.length-i));
      row.append(node);
      sounds.push({at:sounds.length*.49,notes:[midi],node});
    });
    if (opt.lefty) row.replaceChildren(...Array.from(row.children).reverse());
    page.append(title(copy("Read a chord diagram","Cách đọc sơ đồ hợp âm")),
      para(copy("Vertical lines are strings. The spaces between horizontal lines are frets. Play ○ open and skip ×.",
        "Đường dọc là dây đàn. Khoảng giữa hai đường ngang là một ngăn. Gảy dây buông ở dấu ○ và bỏ qua dây có dấu ×.")),
      choices(copy("Example shape","Thế bấm mẫu"),["C","Em","G","Am","D"].map(k => [k,k]),shapeName,k => shapeName=k),
      card(title(chordLongName(shapeName)+" · "+guitars[guitar].label),
        el("div",{class:"book-shape",html:svg,role:"img","aria-label":shape.frets.map((fret,i) =>
          copy("String ","Dây ")+(open.length-i)+" "+(fret===null ? copy("muted","không gảy") : fret===0 ? copy("open","buông") :
            copy("fret ","ngăn ")+fret+copy(" finger "," ngón ")+shape.fingers[i])).join(", ")}),
        hint(copy("Dots show your fingers, from 1 (index) to 4 (little finger). Numbers below the diagram identify the strings.",
          "Số trong chấm chỉ ngón bấm, từ 1 (trỏ) đến 4 (út). Số dưới sơ đồ chỉ dây đàn.")),
        row, listen(copy("Hear each string","Nghe từng dây"),sounds)));
  }

  function bassRoot(name) {
    const {frets} = bassShape(name);
    const lowest = frets.findIndex(f => f !== null);
    return BASS_LOW[lowest]+frets[lowest];
  }

  function progressions() {
    const bass = guitar === "bass";
    const examples = [["Vòng pop","Pop"],["Vòng thập niên 50",copy("’50s","Thập niên 50")],["Vòng ballad","Ballad"]];
    const degrees = {C:"I", G:"V", Am:"vi", F:"IV"};
    const chords = PROGRESSIONS[progression];
    const row = el("div",{class:"book-tones"});
    const sounds = chords.map((name,i) => {
      const node = tile(name,degrees[name]);
      row.append(node);
      const notes = bass ? [bassRoot(name)] : chordPitches(name);
      return {at:i,notes,node};
    });
    page.append(title(copy("Four chords, three orders","Bốn hợp âm, ba thứ tự")),
      para(copy("A progression is a sequence of chords. In C major, I starts on C, IV on F and V on G. Lowercase vi means A minor.",
        "Vòng hợp âm là chuỗi hợp âm nối tiếp nhau. Trong giọng Đô trưởng, I bắt đầu từ Đô, IV từ Fa và V từ Sol. Chữ thường vi chỉ La thứ.")),
      choices(tr("Vòng hợp âm"),examples,progression,name => progression=name),
      card(row, para(bass ? copy("Play the root of each chord on bass. Notice how starting on A changes the feel of the same four notes.",
        "Trên bass, chơi nốt gốc của từng hợp âm. Thử bắt đầu từ La để nghe bốn nốt quen thuộc đổi sắc thái.") :
        copy("Strum once per beat at 60 BPM. Compare the last chord of each pattern as it leads back to the first.",
          "Quạt mỗi phách một lần ở 60 BPM. Nghe xem hợp âm cuối của từng vòng dẫn về hợp âm đầu ra sao.")),
        listen(bass ? copy("Hear the roots","Nghe các nốt gốc") : copy("Hear the progression","Nghe vòng hợp âm"), sounds)));
  }

  function render() {
    silence();
    const previous = [...page.querySelectorAll("button,select")].indexOf(document.activeElement);
    [...topics.children].forEach((button,i) => button.setAttribute("aria-pressed", String(i === topic)));
    page.replaceChildren();
    if (tool === "tempo") rhythm();
    else if (tool === "chords") [chordTones, diagrams, progressions][topic]();
    else [pitch, strings, tunings][topic]();
    if (previous >= 0) page.querySelectorAll("button,select")[previous]?.focus({preventScroll:true});
    else page.scrollTop = 0;
  }

  function open(button) {
    tool = button.dataset.theory;
    topic = cents = 0;
    const tempo = tool === "tempo", speed = activePage === "speed";
    const labels = tempo ? ["Số chỉ nhịp","Chia phách","Nhấn phách"] :
      tool === "chords" ? ["Cấu tạo","Thế bấm","Vòng hợp âm"] : ["Cao độ","Dây đàn","Kiểu lên dây"];
    if (tempo) {
      pickMeter(speed ? speedConfig.meter : tempoAccents.key());
      division = speed ? speedConfig.subdivision : Number($("subdivision").value);
    } else if (tool === "chords") {
      quality = shapeName = "C";
      progression = "Vòng pop";
      if (activePage === "chords" && chordTab === "songs") sbLeave();
      hushAll();
    } else {
      index = activePage === "ear-training" ? 0 : selectedString;
      tuning = tuningSet().indexOf(tuningNow());
      if (activePage === "ear-training") earTrainer.pauseForGuide(panel);
    }
    $("sheet-panel").close();
    $("theory-title").textContent = button.title;
    topics.replaceChildren(...labels.map((label,i) => el("button", {
      type:"button", text:tr(label), onclick:() => { topic = i; render(); }
    })));
    render();
    panel.showModal();
    panel.addEventListener("close", () => {
      silence();
      button.focus({preventScroll:true});
    },{once:true});
  }

  for (const button of document.querySelectorAll("[data-theory]")) button.onclick = () => open(button);
}
