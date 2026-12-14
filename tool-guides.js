"use strict";

// All seven tools use the same spotlight, including the two practice quizzes.
const tempoTour = document.getElementById("tempo-tour");
const toolGuides = (() => {
  const step = (target, title, text, viTitle, viText) =>
    ({target, en:[title,text], vi:[viTitle,viText]});

  function tempo() {
    return [
      step("#tempo .readout","Set a steady pulse","Type 60 BPM for one beat per second. Use − and + for small changes, or drag the slider to explore a faster pulse.",
        "Chọn tốc độ","Nhập 60 BPM để nghe một phách mỗi giây. Bấm − hoặc + để chỉnh từng chút, hoặc kéo thanh trượt để thử tốc độ khác."),
      step("#tempo-meter-options","Count a bar","Start with 4/4 and count to four. In 6/8, count six eighth notes in two groups of three and lean on 1 and 4.",
        "Đếm một ô nhịp","Thử nhịp 4/4 và đếm từ 1 đến 4. Với 6/8, đếm sáu nốt móc đơn thành hai nhóm ba, nhấn vào 1 và 4."),
      step("#tempo-subdivision-options","Hear the spaces between beats","Choose 1/8 for two clicks per beat. Count “one and two and” while tapping your foot only on the numbers. The BPM stays the same.",
        "Nghe các phần chia phách","Chọn 1/8 để nghe hai tiếng mỗi phách. Đếm “một và hai và”, chỉ gõ chân ở các số. BPM vẫn giữ nguyên."),
      step("#tempo-accents","Choose accents","The highlighted numbers mark stronger beats. If the pattern is locked, use the sliders icon to turn on Beat accents, then tap the numbers you want.",
        "Chọn phách nhấn","Các số được tô màu là phách nhấn. Nếu đang khóa, mở nút hai thanh chỉnh, bật Nhấn phách rồi chọn các số cậu muốn nhấn."),
      step("#play","Play along","Start the click and listen for one full bar before you join in. Press Space to start or stop. Randomize BPM gives you a new speed to try.",
        "Chơi cùng máy đếm nhịp","Bấm Bắt đầu và nghe trọn một ô nhịp rồi chơi theo. Phím cách dùng để bật hoặc dừng. Thử BPM ngẫu nhiên để đổi tốc độ."),
      step("#preset-toggle","Try a preset","Pick Andante for 90 BPM. For a gradual increase, switch to Practice to open Speed Trainer.",
        "Thử tốc độ có sẵn","Chọn Andante để tập ở 90 BPM. Nếu muốn tăng tốc từng bước, bấm Luyện tập để mở phần luyện tốc độ."),
      sheet(false),
      step("#tempo-theory","Look up a rhythm","Open the book for time signatures, subdivisions, accents and examples from different styles of music.",
        "Tra cứu nhịp điệu","Mở biểu tượng cuốn sách để xem số chỉ nhịp, cách chia phách, phách nhấn và ví dụ theo thể loại nhạc.")
    ];
  }

  function sheet(chords) {
    return chords
      ? step("#sheet-toggle","Practice your own chords","Upload a chord sheet. Check the chord symbols DOOME found before using them for practice.",
          "Tập hợp âm của bài mình thích","Tải lên ảnh có ghi hợp âm. Kiểm tra lại các ký hiệu DOOME đọc được rồi dùng chúng để luyện tập.")
      : step("#sheet-toggle","Use a music sheet","Upload a page or scan its settings without keeping it on screen. Review the detected tempo and meter before applying them.",
          "Dùng bản nhạc của cậu","Tải ảnh lên hoặc chỉ quét thông số nếu muốn ẩn bản nhạc. Kiểm tra BPM và số chỉ nhịp trước khi áp dụng.");
  }

  function tuner() {
    const count = tunerNotes().length;
    return [
      step("#tune-top .tune-pills","Start with your instrument","Pick Classic, Electric or Bass. Open the sliders to choose the number of strings and check your reference pitch, normally A4 at 440 Hz.",
        "Chọn đàn","Chọn guitar cổ điển, guitar điện hoặc bass. Bấm nút hai thanh chỉnh để chọn số dây và xem cao độ chuẩn, thường là La 4 ở 440 Hz."),
      step("#current-tuning","Find a tuning","Tap the tuning name or open Presets. Start with Standard unless your music calls for another tuning.",
        "Chọn kiểu lên dây","Bấm tên kiểu lên dây hoặc mở Cài đặt sẵn. Chọn kiểu chuẩn nếu bản nhạc không yêu cầu cách lên dây khác."),
      {...step("#hs-row .hs-inst.active","Listen to a string",count===12
        ? "Tap a note below to hear one of the six pairs, one string at a time. The octave number tells you which note is higher."
        : "Tap a note below to hear its pitch. On the headstock, tap the matching peg to select that string.",
        "Nghe từng dây",count===12
        ? "Chạm vào nốt bên dưới để nghe riêng từng dây trong sáu cặp. Số quãng tám càng lớn thì nốt càng cao."
        : "Chạm vào nốt bên dưới để nghe âm mẫu. Khi lên dây, chạm vào khóa tương ứng trên đầu đàn để chọn dây."), strings:true},
      step("#microphone","Tune with the microphone","Enable the mic, allow access and pluck one string at a time. Mute the other strings and let the note ring.",
        "Dùng micro","Bật mic và cho phép trình duyệt truy cập. Gảy một dây, để âm ngân và chặn các dây còn lại cho khỏi vang theo."),
      step("#tune-meter","Watch the center","Left of center (♭) means the string is flat. Tighten it a little. Right of center (♯) means it is sharp. Loosen it a little and pluck again.",
        "Nhìn vào giữa thước đo","Lệch trái (♭) là âm thấp, hãy căng dây thêm một chút. Lệch phải (♯) là âm cao, hãy nới dây một chút rồi gảy lại."),
      step("#tuner .tune-auto","Choose how to follow strings","AUTO follows the pitch you play. Turn it off to stay on one string. When two strings have the same pitch, select each peg separately.",
        "Chọn dây tự động hoặc thủ công","AUTO nhận dây theo âm cậu gảy. Tắt AUTO để tập trung vào một dây. Với hai dây cùng cao độ, chọn từng khóa riêng."),
      step("#tune-check","Check each string","AUTO marks a string once its pitch settles in tune. Tap any checkbox to correct it. Go back over the strings once more when you finish.",
        "Kiểm tra từng dây","AUTO đánh dấu khi âm đã ổn định và đúng cao độ. Chạm vào ô để sửa dấu tích. Khi xong, kiểm tra lại tất cả các dây một lượt."),
      step("#practice-toggle","Train your ear","Practice opens Ear Training. Learn the sound of each open string or compare two pitches without a microphone.",
        "Luyện tai","Bấm Luyện tập để nhớ âm từng dây buông hoặc so sánh hai cao độ. Phần luyện tai không cần mic.")
    ];
  }

  function chordBook(id) {
    return step("#"+id+"-theory","Explore chord theory","Open the book to compare chord tones, read a diagram or hear a progression.",
      "Lý thuyết hợp âm","Mở sách để so sánh các nốt trong hợp âm, xem cách đọc thế bấm hoặc nghe một vòng hợp âm.");
  }

  function chords() {
    const songs = chordTab==="songs";
    const first = step("#chords .chord-tabs","Choose a view","Chords shows finger positions. Songs lets you follow changes over the lyrics or add your own song.",
      "Chọn cách tập","Mục Hợp âm cho cậu xem thế bấm. Mục Bài hát cho cậu theo dõi hợp âm trên lời nhạc hoặc thêm bài riêng.");
    const instrument = step("#chords .chord-inst","Choose an instrument","Classic and Electric use six strings here. Bass shows four strings. For bass, start by playing the lowest note in each shape.",
      "Chọn đàn","Ở đây guitar cổ điển và guitar điện dùng sáu dây, bass dùng bốn dây. Với bass, thử chơi nốt thấp nhất của mỗi thế bấm trước.");
    const camera = step("#chords .chord-tabs button:last-child","Follow your hands","Select Camera and start the preview to see hand markers and an instrument that follows both hands.",
      "Theo dõi tay","Chọn Camera và bật xem trước để thấy các điểm trên tay và mô hình đàn di chuyển theo hai tay.");
    if (chordTab==="camera") return [
      first, instrument, step("#chords-camera-toggle","Start tracking","Allow camera access and keep both hands in view. Swap hands if the neck points the wrong way. The overlay is a visual guide.",
        "Bật theo dõi","Cho phép dùng camera và đưa cả hai tay vào khung hình. Nếu cần đàn quay sai phía, bấm Đổi tay. Mô hình chỉ dùng để quan sát.")
    ];
    if (songs && sbState.editing) return [
      step("#chords .sb-title-in","Name your song","Give your song a title so you can find it in the song list.",
        "Đặt tên bài hát","Đặt tên để cậu dễ tìm lại bài trong danh sách."),
      step("#chords .sb-area","Keep chords with the lyrics","Paste your lyrics and chord symbols here. Check the placement before saving. Closing this guide keeps your draft.",
        "Nhập lời và hợp âm","Dán lời bài hát cùng các ký hiệu hợp âm. Kiểm tra vị trí trước khi lưu. Đóng hướng dẫn vẫn giữ phần cậu đang nhập.")
    ];
    if (songs) return [
      first, chordBook("chords"), step("#chords .sb-list","Pick a song","Choose a sample or add your own lyrics and chords. Select a song to see its chord shapes.",
        "Chọn bài","Chọn một bài mẫu hoặc thêm lời và hợp âm của cậu. Mở bài để xem các thế bấm cần dùng."),
      instrument,
      step("#chords .sb-tools","Adjust key and capo","Change the key to suit your voice. Set Capo to the fret where you put your capo, or leave it at zero. The shapes update to match.",
        "Chỉnh tông và capo","Đổi tông cho vừa giọng. Chọn đúng ngăn đang kẹp capo hoặc để 0 nếu không dùng. Thế bấm sẽ đổi theo."),
      step("#chords .sb-run","Follow the changes","Set a comfortable BPM. Use Play or Space to start. The arrows move between chords.",
        "Tập chuyển hợp âm","Chọn BPM vừa sức. Bấm Phát hoặc phím cách để bắt đầu. Dùng mũi tên để chuyển giữa các hợp âm."),
      step("#chords .sb-sheet-wrap","Repeat a tricky part","Select the place in the lyrics where you want to pick up again. Follow the highlighted chord.",
        "Tập lại đoạn khó","Chạm vào vị trí muốn tập lại trên lời bài hát rồi theo dõi hợp âm được tô sáng."),
      step("#chords .sb-dias","Read the shapes","Use the diagrams to prepare your next chord. An open circle means play the string open. Skip strings marked ×.",
        "Xem thế bấm","Nhìn sơ đồ để chuẩn bị hợp âm kế tiếp. Vòng tròn rỗng là dây buông. Bỏ qua dây có dấu ×.")
    ];
    return [
      first, instrument, camera, chordBook("chords"),
      step("#chords .chord-side","Narrow the list","Pick a root and a chord type. Try E and minor to find Em. The arrows turn the page.",
        "Lọc hợp âm","Chọn nốt gốc và loại hợp âm. Thử Mi và thứ để tìm Em. Bấm mũi tên để chuyển trang."),
      step("#chords .chord-tile","Hear a shape","Tap the diagram to hear the chord. The music note plays each string separately. Numbers on the dots tell you which fingers to use.",
        "Nghe thế bấm","Chạm sơ đồ để nghe hợp âm. Bấm nốt nhạc để nghe rải từng dây. Số trên chấm tròn chỉ ngón tay dùng để bấm."),
      step("#chords .chord-easy","Try an easier shape","Use the easier fingering for a stretch that feels difficult. Tap the same button again for the standard shape.",
        "Thử thế dễ","Nếu ngón tay chưa với tới, thử thế bấm dễ hơn. Bấm lại để trở về thế chuẩn."),
      step("#chords-settings","Mirror the diagrams","The sliders let you change handedness and set the speed of individual notes when you listen to a chord.",
        "Lật sơ đồ","Bấm nút hai thanh chỉnh để chọn tay thuận và tốc độ rải từng nốt khi nghe hợp âm."),
      sheet(true),
      step("#practice-toggle","Find notes by ear and by sight","Switch on Practice to hear a target note and find a string that plays it in the chord.",
        "Tìm nốt trong hợp âm","Bấm Luyện tập để nghe nốt mẫu rồi tìm một dây phát ra nốt đó trong thế bấm.")
    ];
  }

  function drill() {
    return [
      step("#practice-guitar","Choose your instrument","Use the guitar or bass diagram that matches your instrument. The tuning is printed below the controls.",
        "Chọn đàn","Chọn sơ đồ guitar hoặc bass phù hợp với đàn của cậu. Xem thứ tự nốt dây buông ở dưới phần tùy chọn."),
      chordBook("chord-practice"),
      step("#drill-level","Choose a level","Start with Basic to learn familiar shapes. Switch to Intermediate or Advanced when you can find notes without looking at the fingering.",
        "Chọn mức luyện","Thử mức Cơ bản để quen thế bấm. Khi đã tìm được nốt mà không cần nhìn thế bấm, hãy tăng mức luyện."),
      step("#drill-modes","Choose your chords","Random picks from your level. Select lets you narrow the set to the chords you want to practice.",
        "Chọn hợp âm","Ngẫu nhiên lấy hợp âm theo mức luyện. Chọn Tự chọn nếu cậu chỉ muốn luyện vài hợp âm nhất định."),
      step("#drill-preset","Follow your selection","Next chord moves through this set. Use Presets to switch to a different set of chords.",
        "Luyện theo bộ hợp âm","Hợp âm sau đưa cậu qua từng hợp âm trong bộ này. Vào Cài đặt sẵn để chọn bộ khác."),
      step("#cp-hear","Listen for the target","Tap the speaker to hear just the requested note. Play sample lets you hear it in the whole chord.",
        "Nghe nốt cần tìm","Bấm loa để nghe riêng nốt cần tìm. Bấm Nghe mẫu để nghe nốt đó trong cả hợp âm."),
      step("#drill-diagram","Pick a string","Tap a string or press its number. ○ means open and × means muted. Numbers on the dots are fingers. More than one string can be correct.",
        "Chọn dây","Chạm một dây hoặc nhấn phím số tương ứng. ○ là dây buông, × là dây không gảy. Số trên chấm tròn chỉ ngón tay. Có thể có nhiều dây đúng."),
      step("#cp-feedback","Check your choice","If you miss, the hint names the note you chose and suggests a string and fret to try. Tap again to check your correction.",
        "Kiểm tra đáp án","Nếu chọn nhầm, xem nốt cậu vừa chọn và gợi ý dây, ngăn cần bấm. Chạm lại để kiểm tra."),
      step("#chord-practice .drill-actions","Practice from memory","Hide the shape and try the next note in the same chord. Next chord switches to another shape.",
        "Tập nhớ thế bấm","Ẩn thế bấm rồi tìm nốt tiếp theo trong cùng hợp âm. Chọn Hợp âm sau để chuyển sang thế khác."),
      sheet(true)
    ];
  }

  function learn() {
    const profile = step("#learn-profile","Player profile","Save your instrument, skill level and picking hand here. Settings → Profile lets you choose whether new surveys use these answers.",
      "Hồ sơ người chơi","Lưu nhạc cụ, trình độ và tay gảy đàn ở đây. Vào Cài đặt → Hồ sơ để bật hoặc tắt tự điền khảo sát từ Hồ sơ.");
    const path = step("#study-map","Return to your path","My path takes you back to the chapter list. Finish the test at the end of each chapter to move on.",
      "Trở về lộ trình","Chọn Lộ trình để xem lại các chặng. Vượt qua bài kiểm tra cuối mỗi chặng để học tiếp.");
    const examples = step("#study-home","Explore other songs","Go back to the six examples or choose another music sheet. You can reopen your paths under Saved.",
      "Chọn bài khác","Về trang có sáu bài mẫu hoặc tải bản nhạc khác. Các lộ trình đã tạo nằm trong mục Đã lưu.");
    const saved = step("#study-library","Continue learning","Open a saved path to continue with your scores and settings.",
      "Học tiếp","Mở lại lộ trình đã lưu để học tiếp với điểm số và các lựa chọn của cậu.");
    switch ($("learn-root").dataset.screen) {
      case "welcome": return [
        profile,saved,
        step("#sl-instruments","Explore the exercises","Choose Acoustic, Electric or Bass to see six exercises. When you select an example, its instrument fills in the survey. Your profile stays the same.",
          "Chọn nhóm bài tập","Chọn guitar thùng, guitar điện hoặc bass để xem sáu bài. Khi cậu chọn bài mẫu, khảo sát sẽ điền sẵn loại đàn của bài đó. Hồ sơ của cậu vẫn giữ nguyên."),
        step("#sl-tracks .sl-track","Listen or start learning","Tap the disc to preview the sound. Tap the song title to check its chords and tempo before building your path.",
          "Nghe thử hoặc bắt đầu học","Bấm đĩa nhạc để nghe thử. Bấm tên bài để kiểm tra hợp âm và tốc độ trước khi tạo lộ trình."),
        step("#study-upload","Use your own sheet","Upload a clear JPG, PNG or WebP with chord symbols. Review the scan, especially repeats and the tempo.",
          "Dùng bản nhạc riêng","Tải ảnh JPG, PNG hoặc WebP có ký hiệu hợp âm rõ nét. Xem lại kết quả quét, nhất là các chỗ lặp và tốc độ."),
        step("#study-manual","Enter chords by hand","Type chords in order, for example C G Am F. Eight short questions tailor the lessons to your goals. You can try the first two lessons before signing in.",
          "Tự nhập hợp âm","Nhập hợp âm theo thứ tự, ví dụ C G Am F. Trả lời tám câu hỏi để chọn lộ trình phù hợp. Cậu có thể thử hai bài đầu trước khi đăng nhập.")
      ];
      case "review": return [
        step("#study-chords","Check the order","Separate chords with spaces. Keep repeated chords so the practice pattern follows the music.",
          "Kiểm tra thứ tự","Ngăn cách hợp âm bằng khoảng trắng. Giữ cả các hợp âm lặp để bài tập theo đúng thứ tự."),
        step("#study-span","Set the length of each chord","Enter the number of beats per chord. If each chord lasts one bar in 4/4, enter 4. This applies to the whole sequence.",
          "Chọn độ dài hợp âm","Nhập số phách cho mỗi hợp âm. Nếu mỗi hợp âm dài một ô nhịp 4/4, nhập 4. Độ dài này áp dụng cho cả vòng."),
        step("#study-personalize","Build a path","Check the target BPM, then continue to the eight steps. You can choose a slower starting speed at the last step.",
          "Tạo lộ trình","Kiểm tra BPM đích rồi hoàn thành tám bước. Ở bước cuối cậu có thể chọn tốc độ bắt đầu chậm hơn.")
      ];
      case "survey": return [
        examples,
        step("#learn-root .sl-choices","Choose for this song","Select an answer in each group. Choose your strings, first skill and balance of new material and practice. Without an instrument, take tests on screen.",
          "Chọn theo bài đang học","Chọn một đáp án ở mỗi nhóm. Cậu có thể chọn số dây, kỹ năng đầu tiên và mức ưu tiên học hay luyện. Nếu chưa có đàn, hãy làm bài kiểm tra trên màn hình."),
        step("#study-back","Revisit an answer","Go back to change an earlier answer. Your choices for this song won’t overwrite the defaults in your profile.",
          "Sửa câu trả lời","Bấm Quay lại nếu cần đổi câu trả lời trước. Lựa chọn riêng của bài này vẫn tách biệt với hồ sơ của cậu.")
      ];
      case "map": return [
        examples,saved,
        step("#learn-root [data-chapter]","Choose a chapter","Select a chapter to see its exercises. The last exercise is a test. Your progress bar counts completed lessons and tests.",
          "Chọn chặng","Chọn một chặng để xem các bài tập. Bài cuối của mỗi chặng là bài kiểm tra. Thanh tiến độ tính cả bài tập và bài kiểm tra."),
        step("#learn-root [data-lesson]:not(:disabled)","Open a lesson","Choose an unlocked lesson to see the notes and target score. To continue after the first two trial lessons, sign in.",
          "Mở bài học","Chọn bài đã mở để xem nội dung và điểm cần đạt. Đăng nhập để học tiếp sau hai bài học thử."),
        step("#learn-profile","Adjust this path","Open the sliders to edit this song’s settings. Confirm to build a new version. Your old path and scores stay in Saved.",
          "Chỉnh lộ trình","Bấm nút hai thanh chỉnh để đổi lựa chọn cho bài này. Xác nhận để tạo phiên bản mới. Lộ trình và điểm cũ vẫn nằm trong Đã lưu.")
      ];
      case "intro": return [
        step("#learn-root .sl-reading","Read a measure","Select a beat to hear it. Use the arrows to turn the page. During practice the highlight follows the beat.",
          "Đọc từng ô nhịp","Chọn phách để nghe mẫu. Dùng mũi tên để chuyển ô nhịp. Lúc tập, phách hiện tại sẽ được tô sáng."),
        step("#learn-root .sl-shape","Listen before playing","Tap a note or chord to hear it. Check the string or fingering shown below the name.",
          "Nghe trước khi chơi","Chạm vào nốt hoặc hợp âm để nghe, rồi xem dây hay thế bấm bên dưới tên nốt."),
        step("#learn-camera-toggle","See your hands","Start the camera for a visual guide. It follows both hands during the exercise and does not affect your score.",
          "Quan sát tay","Bật camera để xem mô hình đàn theo chuyển động hai tay khi tập. Camera không tham gia chấm điểm."),
        $("study-test-hint") ?
        step("#learn-root .sl-actions","Choose how to take the test","Pick On screen or Instrument & mic. You can change the format before pressing Start. Listen for four clicks, then play or tap on the beat.",
          "Chọn cách làm bài","Chọn Trên màn hình hoặc Đàn và mic. Cậu có thể đổi cách làm bài trước khi bấm Bắt đầu. Đợi bốn tiếng đếm rồi chơi hoặc chạm theo phách.") :
        step("#learn-root .sl-actions","Wait for four clicks","Choose a practice option, listen to four clicks, then play or tap once per beat. Use headphones for microphone exercises.",
          "Đợi bốn tiếng đếm","Chọn cách tập, nghe hết bốn tiếng đếm rồi chơi hoặc chạm theo từng phách. Dùng tai nghe khi tập với mic."),path
      ];
      case "result": return [
        step("#learn-root .sl-result","Read your score","Check how many beats you hit. The advice below suggests what to focus on next.",
          "Xem điểm","Xem số phách cậu đã thực hiện đúng. Phần gợi ý bên dưới cho biết nên tập thêm điều gì."),
        step("#study-retry","Repeat the exercise","Try again to improve your timing. After a pass you can move on to the next lesson.",
          "Tập lại","Thử lại để giữ nhịp đều hơn. Khi đạt điểm yêu cầu, cậu có thể chuyển sang bài tiếp theo."),path
      ];
      case "library": return [
        step("#learn-root .sl-list","Continue a song","Select a song to reopen its lessons and see your progress.",
          "Học tiếp một bài","Chọn bản nhạc để xem tiến độ và học tiếp."),examples,profile
      ];
      default: return [profile];
    }
  }

  function speed() {
    return [...speedGuideSteps(),sheet(false)];
  }

  function init() {
    for (const [id,steps] of Object.entries({tempo,speed,tuner,chords,"chord-practice":drill,learn})) {
      $(id+"-guide").onclick = event => {
        if (id==="learn") songLearn.stop(true);
        if (id==="chords") sbStopTune();
        if (id==="tempo") stopTempo();
        startToolGuide(event.currentTarget,steps());
      };
    }
  }
  return {init};
})();

function startToolGuide(trigger, steps) {
  if (tempoTour.open) return;
  const page = activePage;
  const find = step => document.querySelector(step.target);
  // Some controls, such as the chord filters, are replaced when a preset is active.
  const available = steps.filter(step => {
    const node = find(step);
    return node && !node.closest("[hidden]") && getComputedStyle(node).display!=="none";
  });
  if (!available.length) return;
  const view = $(page), originalTop = view.scrollTop;
  const hole = $("tempo-tour-hole"), next = $("tempo-tour-next"), back = $("tempo-tour-prev");
  const samples = $("tour-samples");
  let index = 0;

  function position() {
    if (!tempoTour.open) return;
    const node = find(available[index]);
    const box = (node || trigger).getBoundingClientRect();
    const pad = 5, margin = 12, gap = 16;
    const clamp = (x, max) => Math.max(margin,Math.min(x,max-margin));
    const width = tempoTour.offsetWidth, height = tempoTour.offsetHeight;
    Object.assign(hole.style,{left:box.left-pad+"px",top:box.top-pad+"px",
      width:box.width+pad*2+"px",height:box.height+pad*2+"px"});
    let x = box.left+(box.width-width)/2, y = box.top+(box.height-height)/2;
    if (innerWidth-box.right >= width+gap+margin) x=box.right+gap;
    else if (box.left >= width+gap+margin) x=box.left-gap-width;
    else if (innerHeight-box.bottom >= height+gap+margin || innerHeight-box.bottom >= box.top) y=box.bottom+gap;
    else y=box.top-gap-height;
    tempoTour.style.left=clamp(x,innerWidth-width)+"px";
    tempoTour.style.top=clamp(y,innerHeight-height)+"px";
  }

  function show(i) {
    index=i;
    const step = available[i], last = i===available.length-1;
    const [title,text] = language==="vi" ? step.vi : step.en;
    $("tempo-tour-title").textContent=title;
    $("tempo-tour-text").textContent=text;
    $("tempo-tour-count").textContent=(i+1)+" / "+available.length;
    $("tempo-tour-progress").value=(i+1)/available.length;
    back.disabled=i===0;
    next.textContent=tr(last?"Xong":"Tiếp");
    if (samples.childElementCount) stopTunerNote();
    samples.replaceChildren();
    samples.hidden=!step.strings;
    if (step.strings) {
      const notes=tunerNotes();
      notes.forEach((note,k)=>{
        const number=notes.length-k;
        samples.append(el("button",{type:"button",text:number+" · "+enPitch(note),
          "aria-label":tr("Dây")+" "+number+", "+viPitch(note),onclick:()=>playTunerNote(k)}));
      });
    }
    tempoTour.scrollTop=0;
    find(step)?.scrollIntoView({block:"nearest", inline:"nearest", behavior:"instant"});
    position();
    next.focus({preventScroll:true});
  }

  const advance=()=>index===available.length-1 ? tempoTour.close() : show(index+1);
  const previous=()=>{if (index>0) show(index-1);};
  next.onclick=advance;
  back.onclick=previous;
  $("tempo-tour-close").onclick=()=>tempoTour.close();
  tempoTour.onclick=e=>{if(e.target===tempoTour) tempoTour.close();};
  tempoTour.onkeydown=e=>{
    e.stopPropagation();
    if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
    if (e.key==="ArrowLeft" || e.key==="ArrowRight") {
      e.preventDefault();
      if (e.key==="ArrowLeft") previous();
      else advance();
    }
  };
  const leave=()=>tempoTour.close();
  addEventListener("hashchange",leave);
  addEventListener("resize",position);
  addEventListener("scroll",position,true);
  tempoTour.addEventListener("close",()=>{
    removeEventListener("resize",position);
    removeEventListener("scroll",position,true);
    removeEventListener("hashchange",leave);
    if (samples.childElementCount) stopTunerNote();
    samples.replaceChildren();
    if (activePage===page) {
      view.scrollTop=originalTop;
      trigger.focus({preventScroll:true});
    }
  },{once:true});
  tempoTour.showModal();
  show(0);
}
