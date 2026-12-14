"use strict";

// Each set lists English alternatives first, then their Vietnamese counterparts.
const buddyPhrases = (() => {
  const lines = {
    path: [
      "Let’s take it a chapter at a time. Score 75% on the test with your instrument or on screen to move on.",
      "Mình cứ tập từng chặng nha. Đạt 75% ở bài kiểm tra bằng đàn hoặc trên màn hình là qua chặng đó!"
    ],
    complete: [
      "We finished the whole path! Want to play a favorite part again?",
      "Tụi mình đi hết lộ trình rồi! Cậu muốn tập lại đoạn nào nhất?"
    ],
    early: [
      "You're a little ahead. Let's wait for the click together.",
      "Keep going! Give the next beat a little more room.",
      "Cậu vào hơi sớm xíu. Mình cùng chờ tiếng đếm nha!",
      "Cố lên nè! Chờ thêm một chút rồi mình vào phách nha."
    ],
    late: [
      "We're just behind the click. Let's get ready a beat sooner.",
      "Let's count together. Get ready just before the click.",
      "Hơi trễ một chút thôi. Mình chuẩn bị tay từ phách trước nha.",
      "Đếm cùng Bông nè. Mình chuẩn bị tay ngay trước tiếng đếm nha."
    ],
    choice: [
      "Let's find the next button before the beat. You've got this!",
      "Take your time. Find the button first, then tap on the click.",
      "Mình nhìn trước nút tiếp theo rồi bấm đúng phách nha. Cố lên!",
      "Cứ thong thả nha. Tìm nút trước rồi chờ tiếng đếm để bấm nè."
    ],
    unclear: [
      "That was hard to hear. Let's try a little closer to the mic.",
      "Let's give the mic a clearer sound. Try muting the extra strings.",
      "Bông nghe chưa rõ lắm. Mình thử đưa đàn gần mic hơn chút nha.",
      "Mình thử chặn mấy dây không dùng để Bông nghe rõ hơn nha."
    ],
    pitch: [
      "Keep going! Let's listen to the tricky part once before we play it.",
      "Let's play the tricky part slowly and match the sample together.",
      "Cố lên nè! Tụi mình nghe lại đoạn khó một lượt rồi hẵng chơi nha.",
      "Mình chơi chậm đoạn khó rồi so với tiếng đàn mẫu nha."
    ],
    final: [
      "You did it! We made it all the way through your song.",
      "What a finish! I'm so glad we practiced together.",
      "Cậu làm được rồi! Tụi mình đã đi hết lộ trình của bài này rồi đó!",
      "Mình về đích rồi! Bông vui lắm vì được tập cùng cậu."
    ],
    record: [
      "A new best! That practice is paying off.",
      "You beat your best! Let's celebrate that one.",
      "Kỷ lục mới nè! Công cậu tập có kết quả rồi đó!",
      "Cậu vừa phá kỷ lục của mình đó! Bông vỗ tay nè!"
    ],
    perfect: [
      "Every single beat! That was lovely.",
      "You got them all! Can we play that again sometime?",
      "Wow, right on every beat! Great job!",
      "Trọn từng phách luôn! Bông thích đoạn này ghê!",
      "Đúng hết rồi nè! Bữa sau mình chơi lại đoạn này nha.",
      "Oa, phách nào cũng trúng! Cậu giỏi ghê!"
    ],
    chapter: [
      "Great job! You made it through the chapter.",
      "That's a pass! Take a little bow.",
      "Qua chặng rồi nè! Bông biết cậu làm được mà!",
      "Cậu qua bài kiểm tra rồi! Bông vỗ tay cho cậu nè!"
    ],
    pass: [
      "Great job! Ready for the next little bit?",
      "You did it! Let's keep that groove going.",
      "Nice work! I'm glad we're playing together.",
      "Cậu làm tốt lắm! Mình thử đoạn tiếp theo nha?",
      "Được rồi đó! Mình giữ nhịp này tập tiếp nha.",
      "Hay quá! Tập cùng cậu vui ghê."
    ],
    improved: [
      "You caught more beats this time! Keep going.",
      "That's a step up! Let's try one more together.",
      "Lần này cậu bắt được nhiều phách hơn rồi! Cố lên nha!",
      "Tiến bộ rồi nè! Mình thử thêm một lượt cùng nhau nha."
    ],
    near: [
      "Just one more beat to go! I'm here with you.",
      "So close! One more beat and you're there.",
      "Chỉ cần thêm một phách nữa thôi. Có Bông tập cùng cậu nè!",
      "Sát nút rồi! Thêm một phách nữa là được đó cậu."
    ],
    zero: [
      "That's okay. Let's listen for the first beat together.",
      "Take a breath. We can start with just one beat.",
      "I'm right here. Let's count along before we try again.",
      "Không sao đâu. Mình cùng nghe phách đầu trước nha.",
      "Hít một hơi nào. Mình bắt đầu lại từ một phách thôi nha.",
      "Bông ở đây nè. Mình đếm theo một lượt rồi thử lại nha."
    ],
    retry: [
      "Keep going! Let's take it one beat at a time.",
      "We can take our time. Want to try again together?",
      "You found part of the groove. Let's build on that.",
      "Cố lên nha! Mình cứ tập từng phách một thôi.",
      "Không phải vội đâu. Mình thử lại cùng nhau nha?",
      "Cậu bắt được mấy phách rồi đó! Mình tập thêm chút nha."
    ],
  };
  return (event,vi) => {
    const options = lines[event];
    const half = options.length/2;
    return vi ? options.slice(half) : options.slice(0,half);
  };
})();
