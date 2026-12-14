"use strict";
const $ = id => document.getElementById(id);
// Supabase public project configuration. Never place a service_role key in this file.
const SUPABASE_URL = "https://onrndsarexiohiviohhm.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_-u51ZIadM6nn7reHERxPjg_G47bxgu0";
const SUPABASE_SESSION_KEY = "doome-focus-cloud-session";
const cloudConfigured = () => /^https:\/\//.test(SUPABASE_URL) && Boolean(SUPABASE_ANON_KEY);
let cloudSyncTimer = null;
let cloudSyncReady = false;
const sessionPreferences = new Map();
const preferences = {
  read(key, fallback) { if (sessionPreferences.has(key)) return sessionPreferences.get(key) ?? fallback; try { return JSON.parse(localStorage.getItem("doome-focus-file:" + key)) ?? fallback; } catch { return fallback; } },
  save(key, value) {
    sessionPreferences.set(key, value);
    try { localStorage.setItem("doome-focus-file:" + key, JSON.stringify(value)); } catch {}
    if (typeof account !== "undefined" && account && key.startsWith(profileSpace + ":")) queueCloudProgressSync();
  }
};
const translations = {
  "Bài": "Lesson",
  "Mở Tempo": "Open Tempo",
  "Số chỉ nhịp": "Time signature",
  "Lưu": "Save",
  "Mật khẩu": "Password",
  "Đăng nhập": "Sign in",
  "Đăng xuất": "Sign out",
  "Nhịp độ BPM": "Tempo in BPM",
  "Chọn đàn": "Choose an instrument",
  "Giảm 5 BPM": "Decrease by 5 BPM",
  "Tăng 5 BPM": "Increase by 5 BPM",
  "Công cụ": "Practice tools",
  "Lên dây": "Tuner",
  "Học đàn": "Learn",
  "Cài đặt": "Settings",
  "Toàn màn hình": "Fullscreen",
  "Đóng": "Close",
  "Chọn dây": "Choose a string",
  "Nghe nốt mẫu": "Play reference note",
  "Bật mic": "Enable mic",
  "Tắt mic": "Disable mic",
  "Chia phách": "Subdivision",
  "Nốt đen": "Quarter notes",
  "Móc đơn": "Eighth notes",
  "Liên ba": "Triplets",
  "Móc kép": "Sixteenths",
  "Âm lượng": "Volume",
  "Ngôn ngữ": "Language",
  "Nốt đích": "Target note",
  "Đúng cao độ": "In tune",
  "Gảy dây": "Pluck string",
  "Chưa mở được mic. Kiểm tra quyền trình duyệt hoặc mở file qua localhost.": "Could not access the microphone. Check browser permissions or open the file through localhost.",
  "5 phút": "5 min",
  "10 phút": "10 min",
  "15 phút": "15 min",
  "Giao diện": "Appearance",
  "Âm thanh": "Sound",
  "Tài khoản": "Account",
  "Hiển thị": "Display",
  "Nốt nhạc và phát mẫu": "Notes and playback",
  "20 phút": "20 min",
  "Tên nốt": "Note names",
  "Cách gọi nốt trên nút bấm và lời nhắc.": "How notes are named on buttons and prompts.",
  "Theo ngôn ngữ": "Match language",
  "Đô Rê Mi": "Do Re Mi",
  "Cả hai": "Both",
  "Tay thuận": "Handedness",
  "Tay phải": "Right hand",
  "Tay trái": "Left hand",
  "Tốc độ phát mẫu": "Playback speed",
  "Phát nhạc mẫu và bài gõ nhịp chậm lại cho dễ theo.": "Slow down sample tunes and rhythm drills.",
  "Tiếng gõ": "Click sound",
  "Bíp": "Beep",
  "Gỗ": "Wood",
  "Tách": "Tick",
  "Nghe thử": "Preview",
  "Nhấn phách đầu": "Accent the first beat",
  "Hiệu ứng đúng/sai": "Right/wrong sounds",
  "Tiếng “ting” khi trả lời trong bài học.": "A short chime when you answer in lessons.",
  "Rung khi sai": "Vibrate on mistakes",
  "Chỉ có trên điện thoại hỗ trợ rung.": "Only on phones that support vibration.",
  "Giảm": "Lower",
  "Tăng": "Raise",
  "Về 440": "Reset to 440",
  "Tần số chuẩn (La 4)": "Reference pitch (A4)",
  "Mặc định 440 Hz. Chỉ đổi khi chơi cùng đàn khác đã chỉnh sẵn.": "440 Hz by default. Change it only to match another instrument.",
  "Báo khi dây đã chuẩn": "In-tune sound",
  "Kêu “ting” khi dây giữ đúng cao độ.": "Chimes once the string holds the right pitch.",
  "Cỡ chữ": "Text size",
  "Vừa": "Normal",
  "Lớn": "Large",
  "Rất lớn": "Extra large",
  "Hiệu ứng chuyển động": "Animations",
  "Tắt nếu bị chóng mặt hoặc máy chạy chậm.": "Turn off if motion bothers you or the device is slow.",
  "Bấm lần nữa để chắc chắn": "Press again to confirm",
  "Đổi": "Change",
  "phút": "min",
  "ngược chiều kim đồng hồ": "counter-clockwise",
  "thuận chiều kim đồng hồ": "clockwise",
  "Hơi cao, chùng nhẹ": "A bit sharp, loosen slightly",
  "Hơi thấp, căng nhẹ": "A bit flat, tighten slightly",
  "thấp hơn cả quãng tám": "a whole octave too low",
  "cần": "needs",
  "căng lên từ từ": "tighten slowly",
  "quá căng": "far too tight",
  "chùng xuống ngay, căng nữa dễ đứt dây": "loosen now, more tension can snap the string",
  "thấp hơn": "lower by",
  "cao hơn": "higher by",
  "nửa cung": "semitones",
  "căng lên": "tighten",
  "chùng xuống": "loosen",
  "Cách lên dây an toàn": "How to tune safely",
  "Dây": "String",
  "Vặn từng chút một và gảy thử liên tục. Căng quá tay là đứt dây.": "Turn a little at a time and keep plucking. Overtightening snaps strings.",
  "Mới chơi thì lần đầu nên nhờ thầy hoặc người có kinh nghiệm chỉnh cùng.": "If you're new, tune with a teacher or experienced player the first time.",
  "Khoá đàn của cậu": "Your tuning pegs",
  "Đàn của tớ vặn ngược lại (căng khi vặn thuận chiều kim)": "Mine is reversed (tightens clockwise)",
  "Căng dây": "To tighten string",
  "vặn": "turn",
  "Nhìn từ mặt trước đầu đàn.": "Looking at the front of the headstock.",
  "Căng từ từ, quá tay là đứt dây.": "Tighten slowly. Too far snaps the string.",
  "Khoá đàn": "Tuning pegs",
  "Đảo chiều vặn": "Reverse direction",
  "Bật nếu đàn của cậu căng dây khi vặn thuận chiều kim đồng hồ.": "Turn on if your guitar tightens clockwise.",
  "Kiểu lên dây": "Tuning",
  "Chuẩn": "Standard",
  "Hạ nửa cung": "Half step down",
  "Tự nhận dây đang gảy": "Detect the string you play",
  "Gảy một dây": "Play a string",
  "Chuẩn rồi!": "In tune!",
  "Căng lên": "Tune up",
  "Chùng xuống": "Tune down",
  "Xoay ngang điện thoại nhé": "Turn your phone sideways",
  "DOOME dùng màn hình ngang để đàn, dây và nút đủ to.": "DOOME uses landscape so the guitars, strings and buttons are big enough.",
  "Chuyển sang": "Switch to",
  "Thấp (giáng)": "Flat (too low)",
  "Cao (thăng)": "Sharp (too high)",
  "Checklist lên dây": "Tuning checklist",
  "Xong cả": "All done",
  "AUTO tự đánh dấu khi dây chuẩn. Cậu cũng có thể tự bấm.": "AUTO ticks a string when it's in tune. You can tick them yourself too.",
  "Chỉnh xong dây nào thì bấm vào dây đó để đánh dấu.": "Tap a string here once you've tuned it.",
  "đã chuẩn": "in tune",
  "Micro": "Microphone",
  "Chọn mic": "Microphone",
  "Dùng khi máy có nhiều mic (tai nghe, mic rời).": "When you have more than one (headset, external mic).",
  "Mic mặc định": "Default mic",
  "Mic": "Mic",
  "Tăng âm lượng mic": "Mic boost",
  "Máy thu nhỏ thì tăng lên. Lớn quá có thể nghe nhầm tiếng ồn.": "Raise it if your device records quietly. Too high may pick up noise.",
  "Độ nhạy": "Sensitivity",
  "Nhạy cao thì bắt được tiếng gảy nhỏ, nhưng dễ dính tiếng ồn xung quanh.": "Higher catches soft plucks but also room noise.",
  "Thấp": "Low",
  "Cao": "High",
  "Rất cao": "Very high",
  "Tự cân âm lượng (AGC)": "Auto gain (AGC)",
  "Trình duyệt tự khuếch đại mic. Bật nếu đã tăng mà vẫn nhỏ.": "Let the browser amplify the mic. Turn on if boost is not enough.",
  "Thử mic": "Test mic",
  "Dừng thử": "Stop test",
  "Gảy một dây: thanh xanh là máy nghe đủ rõ.": "Pluck a string: a green bar means it hears you clearly.",
  "Nghe rõ": "Loud and clear",
  "Nhỏ quá, gảy mạnh hơn hoặc tăng độ nhạy": "Too quiet: pluck harder or raise the sensitivity",
  "Thêm cài đặt mic": "More mic settings",
  "Thử mic và chỉnh độ nhạy": "Test the mic and adjust sensitivity",
  "Đang mở mic…": "Opening the mic…",
  "Bấm để chọn và nghe thử luôn.": "Tap one to pick it and hear it.",
  "Luyện tai": "Ear training",
  "Vòng hợp âm": "Progressions",
  "Hợp âm": "Chords",
  "Trước": "Previous",
  "Trang": "Page",
  "Bấm vào hợp âm để nghe quạt, 🎵 để nghe rải.": "Tap a chord to hear it strummed, 🎵 to hear it picked.",
  "Thế bấm gọn hơn cho tay nhỏ": "A smaller shape for small hands",
  "Thế chuẩn": "Full shape",
  "Thế dễ": "Easy shape",
  "Hợp âm có thế bấm chuẩn sẵn, chỉ cần đặt ngón đúng phím và đúng dây. Tay nhỏ khó với? Chọn 🤏 Thế dễ.": "Chords have standard shapes: just put each finger on the right fret and string. Small hands? Try 🤏 Easy shape.",
  "Dây đàn": "Strings",
  "Phóng to": "Zoom in",
  "Thu nhỏ": "Zoom out",
  "to": "thick",
  "Tất cả": "All",
  "Trưởng": "Major",
  "Thứ": "Minor",
  "Hợp âm 7": "7th chords",
  "Vòng pop": "Pop progression",
  "Vòng ballad": "Ballad progression",
  "Vòng Sol": "G progression",
  "Vòng thập niên 50": "50s progression",
  "Riff rock": "Rock riff",
  "Quạt": "Strum",
  "Rải": "Pick",
  "Không có hợp âm nào khớp bộ lọc.": "No chords match these filters.",
  "Tắt camera": "Turn off camera",
  "Mở rộng": "Expand",
  "Thu gọn": "Collapse",
  "Quay lại": "Back",
  "Tiếp": "Next",
  "Bắt đầu": "Start",
  "Nốt": "Note",
  "Đúng": "Correct:",
  "Nghe": "Listen",
  "Tiếp tục": "Continue",
  "Nghe lại": "Play again",
  "Điểm": "Points",
  "Chơi lại": "Play again",
  "Cao hơn": "Higher",
  "Gõ": "Tap",
  "Gõ theo nhịp": "Tap the rhythm",
  "La": "A",
  "Luyện tập": "Practice",
  "Lộ trình": "Path",
  "Mi": "E",
  "Nghe mẫu": "Listen first",
  "Nhịp": "Rhythm",
  "Si": "B",
  "Sol": "G",
  "Thấp hơn": "Lower",
  "Thử lại": "Try again",
  "Chưa có tài khoản? Tạo tài khoản": "Don't have an account? Sign up",
  "Hãy đăng nhập để đổi ảnh đại diện.": "Sign in to change your avatar.",
  "Không thể kết nối dịch vụ tài khoản. Kiểm tra cấu hình Supabase và thử lại.": "Could not connect to the account service. Check your Supabase configuration and try again.",
  "Không thể đổi mật khẩu. Vui lòng thử lại.": "Could not change the password. Please try again.",
  "Mật khẩu hiện tại": "Current password",
  "Mật khẩu hiện tại không đúng hoặc mật khẩu mới không hợp lệ.": "The current password is incorrect or the new password is invalid.",
  "Mật khẩu mới": "New password",
  "Mật khẩu mới cần ít nhất 8 ký tự.": "The new password must be at least 8 characters long.",
  "Mật khẩu xác nhận không khớp.": "The passwords do not match.",
  "Mật khẩu đã được đổi thành công.": "Password changed successfully.",
  "Ngẫu nhiên": "Random",
  "Nhập lại mật khẩu mới": "Confirm new password",
  "Tiếp tục với chế độ khách": "Continue as guest",
  "Đang tải ảnh lên...": "Uploading image…",
  "Đang xác minh mật khẩu...": "Verifying password…",
  "Đổi mật khẩu": "Change password",
  "Ảnh JPG, PNG hoặc WebP · tối đa 5 MB": "JPG, PNG, or WebP · 5 MB maximum",
  "Ảnh phải là JPG, PNG hoặc WebP và nhỏ hơn 5 MB.": "Image must be JPG, PNG, or WebP and smaller than 5 MB.",
  "Ảnh đại diện hồ sơ": "Profile avatar",
  "Ảnh đại diện đã được cập nhật.": "Avatar updated successfully.",
};
let language = preferences.read("language","en");
if (language !== "en") language = "vi";
Object.assign(translations, {
  "Nốt gốc": "Root note",
  "Loại hợp âm": "Chord type",
  "BPM ngẫu nhiên": "Randomize BPM"
});
Object.assign(translations, {
  "Giảm 1 BPM": "Decrease by 1 BPM",
  "Tăng 1 BPM": "Increase by 1 BPM",
  "Hướng dẫn Tempo": "Tempo guide",
  "Cài đặt Tempo": "Tempo settings",
  "Chào buổi sáng": "Good morning",
  "Chào buổi trưa": "Good afternoon",
  "Chào buổi chiều": "Good afternoon",
  "Chào buổi tối": "Good evening",
  "Tên hiển thị": "Display name",
  "Chọn tên ngẫu nhiên": "Randomize display name",
  "Tên của cậu": "Your name",
  "Hủy": "Cancel",
  "Tắt": "Off",
  "Hồ sơ người chơi": "Player profile",
  "Xong": "Done",
  "Chế độ sáng": "Light mode",
  "Chế độ tối": "Dark mode"
});
const tr = value => language === "en" ? translations[value] ?? value : value;
const volumeLevel = () => Number($("volume").value);
const OPEN_STRINGS = [40,45,50,55,59,64], BASS_LOW = [28,33,38,43];
const guitars = {
  classic: {label:"Classic", notes:OPEN_STRINGS},
  electric: {label:"Electric", notes:OPEN_STRINGS},
  bass: {label:"Bass", notes:BASS_LOW}
};
let cloudSession = (() => {
  try { return JSON.parse(localStorage.getItem(SUPABASE_SESSION_KEY) || "null"); }
  catch { return null; }
})();
let account = profileName(cloudSession?.user);
let profileSpace;
profileSpace = profileNamespace(cloudSession?.user);
let avatarUrl = cloudSession?.user?.user_metadata?.avatar_url || "";
let authMode = "signin";
let userMode = account ? "account" : preferences.read("mode", "guest");
let beatTime = -Infinity, countedBeat = -Infinity;
const profileKey = name => profileSpace + ":" + name;
function todayKey(now = new Date()) {
  return profileKey("tasks:" + [now.getFullYear(), now.getMonth()+1, now.getDate()].join("-"));
}
const daily = () => preferences.read(todayKey(), {lesson:0, strings:[], beats:0});
function recordDaily(change) {
  const record = daily();
  change(record);
  preferences.save(todayKey(), record);
}
function persistCloudSession(session) {
  const previousId = cloudSession?.user?.id;
  cloudSession = session ? {
    ...session,
    expires_at_ms: session.expires_at_ms || (() => {
      const expiry = Number(session.expires_at || 0);
      if (expiry) return expiry > 1e12 ? expiry : expiry * 1000;
      return Date.now() + Number(session.expires_in || 3600) * 1000;
    })()
  } : null;
  try {
    if (cloudSession) localStorage.setItem(SUPABASE_SESSION_KEY, JSON.stringify(cloudSession));
    else localStorage.removeItem(SUPABASE_SESSION_KEY);
  } catch {}
  if (previousId !== cloudSession?.user?.id) {
    $("sheet-panel").close();
    clearTimeout(cloudSyncTimer);
    cloudSyncReady = false;
    speedResult = null;
  }
  account = profileName(cloudSession?.user);
  profileSpace = profileNamespace(cloudSession?.user);
  if (previousId !== cloudSession?.user?.id) playerProfile.refresh();
  avatarUrl = cloudSession?.user?.user_metadata?.avatar_url || "";
  userMode = account ? "account" : "guest";
  preferences.save("mode", userMode);
}
async function usernameEmail(username) {
  // Keep the original address format for existing accounts that used the old rules.
  const normalized = username.normalize("NFC").trim().toLowerCase();
  if (/^[a-z0-9._-]{3,20}$/.test(normalized)) {
    return normalized + "@accounts.doome.invalid";
  }
  // Arbitrary Unicode names are mapped to a stable, email-safe internal identifier.
  if (!globalThis.crypto?.subtle) throw new Error("secure-username-hash-unavailable");
  const bytes = new TextEncoder().encode(normalized);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  const hash = Array.from(digest.slice(0, 24), byte => byte.toString(16).padStart(2, "0")).join("");
  return "u" + hash + "@accounts.doome.invalid";
}
function queueCloudProgressSync() {
  if (!account || !cloudSession?.access_token || !cloudSyncReady) return;
  clearTimeout(cloudSyncTimer);
  cloudSyncTimer = setTimeout(() => syncCloudProgress().catch(error => console.warn("DOOME cloud progress sync failed:", error)), 900);
}
function collectAccountProgress() {
  const prefix = "doome-focus-file:" + profileSpace + ":";
  const data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key?.startsWith(prefix)) continue;
    try { data[key.slice(prefix.length)] = JSON.parse(localStorage.getItem(key)); } catch {}
  }
  return data;
}
// Daily totals usually grow. After a removal, an older, larger total is stale.
function mergePracticeTotals(merged, a, b) {
  if ("earMs" in a || "earMs" in b) merged.earMs = Math.max(a.earMs || 0,b.earMs || 0);
  const x = a.lastRemoval || 0, y = b.lastRemoval || 0;
  if (x || y) merged.lastRemoval = Math.max(x,y);
  for (const key of ["tempoMs","tempoSessions","beats"]) {
    if (!(key in a || key in b)) continue;
    merged[key] = x === y ? Math.max(a[key] || 0,b[key] || 0) : (x > y ? a[key] : b[key]) || 0;
  }
}
function migrateGuestProgressToAccount() {
  if (!account) return;
  const guestPrefix = "doome-focus-file:guest:";
  const accountPrefix = "doome-focus-file:" + profileSpace + ":";
  const keys = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key?.startsWith(guestPrefix)) keys.push(key);
  }
  for (const key of keys) {
    const suffix = key.slice(guestPrefix.length);
    // Transfer practice history without importing someone else's guest preferences.
    if (suffix === "log" || suffix === "player-profile" || suffix === "survey-prefill") continue;
    let guestValue, accountValue;
    try { guestValue = JSON.parse(localStorage.getItem(key)); } catch { continue; }
    try { accountValue = JSON.parse(localStorage.getItem(accountPrefix + suffix)); } catch {}
    let merged = accountValue ?? guestValue;
    if (suffix === "speed-history") {
      merged = mergeSpeedHistory(accountValue, guestValue);
    } else if (suffix === "ear-history") {
      merged = earTrainer.mergeHistory(accountValue, guestValue);
    } else if (suffix.startsWith("tuner:best:")) {
      merged = Math.max(accountValue || 0, guestValue || 0);
    } else if (Array.isArray(guestValue) && Array.isArray(accountValue)) {
      const seen = new Set();
      merged = [...accountValue, ...guestValue].filter(item => { const token = JSON.stringify(item); if (seen.has(token)) return false; seen.add(token); return true; });
    } else if (guestValue && accountValue && typeof guestValue === "object" && typeof accountValue === "object" && !Array.isArray(guestValue) && !Array.isArray(accountValue)) {
      merged = { ...guestValue, ...accountValue };
      mergePracticeTotals(merged,guestValue,accountValue);
      if (Number.isFinite(guestValue.lesson) || Number.isFinite(accountValue.lesson)) merged.lesson = Math.max(guestValue.lesson || 0, accountValue.lesson || 0);
      if (Array.isArray(guestValue.strings) || Array.isArray(accountValue.strings)) merged.strings = [...new Set([...(guestValue.strings || []), ...(accountValue.strings || [])])];
    }
    try { localStorage.setItem(accountPrefix + suffix, JSON.stringify(merged)); } catch {}
    sessionPreferences.set(profileKey(suffix), merged);
  }
  playerProfile.refresh();
  queueCloudProgressSync();
}
async function syncCloudProgress() {
  if (!account || !cloudSession?.user?.id || !cloudConfigured()) return;
  const data = collectAccountProgress();
  await cloudRequest("/rest/v1/user_progress?on_conflict=user_id", {
    method: "POST",
    headers: { "Prefer": "resolution=merge-duplicates,return=minimal" },
    body: { user_id: cloudSession.user.id, data, updated_at: new Date().toISOString() }
  });
}
async function restoreCloudProgress() {
  if (!account || !cloudSession?.user?.id || !cloudConfigured()) return;
  cloudSyncReady = false;
  const owner = cloudSession.user.id;
  try {
    const rows = await cloudRequest("/rest/v1/user_progress?select=data&user_id=eq." + encodeURIComponent(owner) + "&limit=1");
    if (owner !== cloudSession?.user?.id) return;
    const remote = rows?.[0]?.data || {};
    const local = collectAccountProgress();
    const merged = { ...remote, ...local };
    for (const key of new Set([...Object.keys(remote), ...Object.keys(local)])) {
      const a = remote[key], b = local[key];
      if (key === "player-profile" || key === "survey-prefill") {
        merged[key] = (a?.updatedAt || 0) > (b?.updatedAt || 0) ? a : b;
      } else if (key === "speed-history") {
        merged[key] = mergeSpeedHistory(b, a);
      } else if (key === "ear-history") {
        merged[key] = earTrainer.mergeHistory(b, a);
      } else if (key.startsWith("tuner:best:")) {
        merged[key] = Math.max(a || 0, b || 0);
      } else if (Array.isArray(a) && Array.isArray(b)) {
        const seen = new Set();
        merged[key] = [...b, ...a].filter(item => { const token = JSON.stringify(item); if (seen.has(token)) return false; seen.add(token); return true; });
      } else if (a && b && typeof a === "object" && typeof b === "object" && !Array.isArray(a) && !Array.isArray(b)) {
        merged[key] = { ...a, ...b };
        mergePracticeTotals(merged[key],a,b);
        if (Number.isFinite(a.lesson) || Number.isFinite(b.lesson)) merged[key].lesson = Math.max(a.lesson || 0, b.lesson || 0);
        if (Array.isArray(a.strings) || Array.isArray(b.strings)) merged[key].strings = [...new Set([...(a.strings || []), ...(b.strings || [])])];
      }
      try { localStorage.setItem("doome-focus-file:" + profileSpace + ":" + key, JSON.stringify(merged[key])); } catch {}
      sessionPreferences.set(profileKey(key), merged[key]);
    }
    playerProfile.refresh();
    if (activePage === "ear-training") earTrainer.render();
    if (activePage === "settings" && settingsTab === "stats") studio.renderStats();
    cloudSyncReady = true;
    await syncCloudProgress();
  } catch (error) {
    if (owner !== cloudSession?.user?.id) return;
    cloudSyncReady = false;
    console.warn("DOOME could not restore cloud progress. Check the user_progress table and RLS policies:", error);
  }
}
async function rawCloudRequest(path, options = {}) {
  if (!cloudConfigured()) throw new Error("cloud-not-configured");
  const { method = "GET", body, headers = {}, auth = true } = options;
  const requestHeaders = { apikey: SUPABASE_ANON_KEY, ...headers };
  if (auth && cloudSession?.access_token) requestHeaders.Authorization = "Bearer " + cloudSession.access_token;
  let payload = body;
  if (body !== undefined && !(body instanceof Blob) && !(body instanceof ArrayBuffer)) {
    requestHeaders["Content-Type"] ||= "application/json";
    payload = JSON.stringify(body);
  }
  const response = await fetch(SUPABASE_URL.replace(/\/$/, "") + path, { method, headers: requestHeaders, body: payload });
  const raw = await response.text();
  let data = null;
  try { data = raw ? JSON.parse(raw) : null; } catch { data = raw; }
  if (!response.ok) {
    const message = data?.msg || data?.message || data?.error_description || data?.error || "Request failed";
    const error = new Error(`${response.status}:${String(message)}`);
    error.status = response.status;
    error.code = data?.error_code || data?.code || data?.error || "";
    error.details = data?.details || "";
    error.retryAfter = response.headers.get("Retry-After") || "";
    error.endpoint = path;
    throw error;
  }
  return data;
}
let refreshingSession;
async function refreshCloudSession() {
  if (!cloudSession?.refresh_token) return;
  const session = cloudSession;
  if (refreshingSession?.session === session) return refreshingSession.promise;
  const promise = rawCloudRequest("/auth/v1/token?grant_type=refresh_token", {
    method: "POST", auth: false, body: { refresh_token: session.refresh_token }
  }).then(refreshed => {
    if (cloudSession !== session) return;
    persistCloudSession({ ...refreshed, user: refreshed.user || session.user });
  }).finally(() => {
    if (refreshingSession?.session === session) refreshingSession = null;
  });
  refreshingSession = {session, promise};
  return promise;
}
async function cloudRequest(path, options = {}) {
  if (options.auth !== false && cloudSession?.refresh_token && cloudSession.expires_at_ms < Date.now() + 60000) {
    const owner = cloudSession.user.id;
    await refreshCloudSession();
    if (cloudSession?.user?.id !== owner) throw new Error("session-changed");
  }
  return rawCloudRequest(path, options);
}
async function restoreCloudUser() {
  if (!cloudConfigured() || !cloudSession?.access_token) return;
  let session = cloudSession;
  try {
    if (session.expires_at_ms < Date.now() + 60000) await refreshCloudSession();
    if (session.user.id !== cloudSession?.user?.id) return;
    session = cloudSession;
    const user = await rawCloudRequest("/auth/v1/user");
    if (user?.id !== session.user.id || cloudSession?.user?.id !== session.user.id) return;
    if (cloudSession === session) {
      persistCloudSession({ ...session, user });
      renderAccount();
    }
    await restoreCloudProgress();
  } catch (error) {
    // Keep local progress and the cached profile available while offline.
    if (cloudSession === session && (error.status === 401 ||
        ["refresh_token_not_found","session_not_found","user_not_found"].includes(error.code))) {
      persistCloudSession(null);
      renderAccount();
      if (activePage==="learn") songLearn.render();
    }
  }
}
function continueAsGuest() {
  if (account) return;
  userMode = "guest";
  preferences.save("mode", "guest");
  renderAccount();
  if (activePage==="account" && songLearn.pendingId()) location.hash="#/learn";
  else if (location.hash !== "#/tempo") location.hash = "#/tempo";
  else showPage();
}
async function signOut() {
  if (profileEdit.draft !== null) queueProfileSave(false);
  await profileEdit.queue;
  try { if (cloudSession?.access_token) { await syncCloudProgress(); await cloudRequest("/auth/v1/logout", { method: "POST" }); } }
  catch { /* Local session is still cleared if the network is unavailable. */ }
  persistCloudSession(null);
  authMode = "signin";
  $("auth-form").reset();
  renderAccount();
  location.hash = "#/tempo";
  showPage();
}
async function compressAvatar(file) {
  if (!file || !["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
    throw new Error("invalid-avatar");
  }
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 512 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  const blob = await new Promise((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error("image-compress-failed")), "image/jpeg", .82));
  return blob;
}
$("password-change-form").onsubmit = async event => {
  event.preventDefault();
  if (!account || !cloudSession?.access_token) return;
  const form = event.currentTarget;
  const currentPassword = form.elements.currentPassword.value;
  const newPassword = form.elements.newPassword.value;
  const confirmPassword = form.elements.confirmPassword.value;
  if (newPassword.length < 8) {
    $("password-note").textContent = tr("Mật khẩu mới cần ít nhất 8 ký tự.");
    return;
  }
  if (newPassword !== confirmPassword) {
    $("password-note").textContent = tr("Mật khẩu xác nhận không khớp.");
    return;
  }
  const button = $("password-save");
  button.disabled = true;
  button.textContent = "…";
  $("password-note").textContent = tr("Đang xác minh mật khẩu...");
  try {
    const user = cloudSession.user;
    const verified = await signInWithPassword(user.email || await usernameEmail(user.user_metadata.username), currentPassword);
    if (!verified?.access_token || verified.user?.id !== user.id || cloudSession?.user?.id !== user.id) throw new Error("current-password-invalid");
    persistCloudSession(verified);
    await cloudRequest("/auth/v1/user", { method: "PUT", body: { password: newPassword } });
    form.reset();
    $("password-note").textContent = tr("Mật khẩu đã được đổi thành công.");
  } catch (error) {
    console.error("DOOME password update failed", error);
    $("password-note").textContent = /current-password-invalid|invalid|credentials|password/i.test(String(error?.message || ""))
      ? tr("Mật khẩu hiện tại không đúng hoặc mật khẩu mới không hợp lệ.")
      : tr("Không thể đổi mật khẩu. Vui lòng thử lại.");
  } finally {
    button.disabled = false;
    button.textContent = tr("Đổi mật khẩu");
  }
};

$("avatar-file").onchange = async event => {
  const file = event.target.files?.[0];
  if (!file) return;
  if (!account || !cloudSession?.user?.id) {
    $("avatar-note").textContent = tr("Hãy đăng nhập để đổi ảnh đại diện.");
    return;
  }
  $("avatar-note").textContent = tr("Đang tải ảnh lên...");
  try {
    const blob = await compressAvatar(file);
    const uid = cloudSession.user.id;
    await cloudRequest(`/storage/v1/object/avatars/${uid}/avatar.jpg`, {
      method: "POST", headers: { "Content-Type": "image/jpeg", "x-upsert": "true" }, body: blob
    });
    const publicUrl = `${SUPABASE_URL.replace(/\/$/, "")}/storage/v1/object/public/avatars/${uid}/avatar.jpg?v=${Date.now()}`;
    const updated = await cloudRequest("/auth/v1/user", { method: "PUT", body: { data: { avatar_url: publicUrl } } });
    await cloudRequest(`/rest/v1/profiles?id=eq.${encodeURIComponent(uid)}`, {
      method: "PATCH", headers: { "Prefer": "return=minimal" }, body: { avatar_url: publicUrl }
    });
    persistCloudSession({ ...cloudSession, user: updated });
    renderAccount();
    $("avatar-note").textContent = tr("Ảnh đại diện đã được cập nhật.");
  } catch (error) {
    $("avatar-note").textContent = String(error?.message) === "invalid-avatar" ? tr("Ảnh phải là JPG, PNG hoặc WebP và nhỏ hơn 5 MB.") : tr("Không thể kết nối dịch vụ tài khoản. Kiểm tra cấu hình Supabase và thử lại.");
  } finally {
    event.target.value = "";
  }
};
let guitar = preferences.read("guitar", "classic");
if (!Object.hasOwn(guitars, guitar)) guitar = "classic";
let context, timer, tick = 0, nextBeat = 0, started = 0, tempoRunId = 0;
const bpm = $("bpm");
const views = [...document.querySelectorAll("[data-view]")];
let activePage;
function soundContext() {
  context ??= new (window.AudioContext || window.webkitAudioContext)();
  if (context.state === "suspended") context.resume().catch(() => {});
  return context;
}
function tone(frequency, at, duration, volume) {
  const oscillator = context.createOscillator(), envelope = context.createGain();
  oscillator.frequency.value = frequency;
  envelope.gain.setValueAtTime(0, at);
  envelope.gain.linearRampToValueAtTime(volume, at + .009);
  envelope.gain.exponentialRampToValueAtTime(.0001, at + duration);
  oscillator.connect(envelope).connect(context.destination);
  oscillator.start(at);
  oscillator.stop(at + duration);
  return oscillator;
}
// A sound preview lasts one bar. Cancel pending clicks if the user changes it or starts playing.
const previewClicks = [];
function stopClickPreview() {
  for (const source of previewClicks) source.stop();
  previewClicks.length = 0;
}
$("tool-settings").addEventListener("close", stopClickPreview);
$("click-volume").addEventListener("input", stopClickPreview);
function previewClickSound() {
  stopClickPreview();
  const volume = volumeLevel() * opt.clickLevel;
  if (timer !== undefined || !volume) return;
  const now = soundContext().currentTime + .03;
  const key = activePage === "speed" ? speedConfig.meter : tempoAccents.key();
  for (let i = 0; i < tempoAccents.count(key); i++) {
    const accent = tempoAccents.accented(i+1, key);
    previewClicks.push(metroTick(true, accent, volume, now + i * .32));
  }
}
function clampBpm(value) {
  const raw = typeof value === "string" ? value.trim() : value;
  const parsed = raw === "" ? NaN : Number(raw);
  const safe = Number.isFinite(parsed) ? parsed : 60;
  return Math.max(Number(bpm.min), Math.min(Number(bpm.max), Math.round(safe)));
}
function syncBpmControls() {
  $("tempo-bpm-slider").value = String(clampBpm(bpm.value));
  syncTempoPresets();
}
function setBpm(value) {
  bpm.value = String(clampBpm(value));
  syncBpmControls();
}
function scheduleBeat(runId) {
  if (runId !== tempoRunId) return;
  // Use a bounded value for timing while allowing a focused input to finish editing.
  const subdivision = speedRun?.config.subdivision ?? Number($("subdivision").value);
  const meter = tempoAccents.count(speedRun?.config.meter);
  const position = Math.floor(tick / subdivision) % meter;
  const main = tick % subdivision === 0;
  const now = performance.now();
  if (speedRun && main) {
    if (!prepareSpeedBeat(position, now)) return;
    if (position === 0 && speedRun.begunAt !== null) speedRun.barBpm = speedRun.bpm;
  }
  const tempoBpm = speedRun?.bpm ?? clampBpm(bpm.value);
  if (!speedRun && document.activeElement !== bpm && Number(bpm.value) !== tempoBpm) setBpm(tempoBpm);
  if (main) {
    beatTime = now;
    tempoAccents.highlight(position, speedRun ? $("speed-beats") : $("beats"));
  }
  if (!speedRun || speedRun.begunAt !== null || main) {
    const accent = main && tempoAccents.accented(position + 1, speedRun?.config.meter);
    metroTick(main, accent, volumeLevel() * opt.clickLevel);
  }
  tick++;
  const duration = 60000 / tempoBpm / subdivision;
  nextBeat += duration;
  if (nextBeat < performance.now()) nextBeat = performance.now() + duration;
  timer = setTimeout(() => scheduleBeat(runId), Math.max(0,nextBeat - performance.now()));
}
function stopTempo({recordSession = false, reachedTarget = false} = {}) {
  if (timer === undefined) return false;
  clearTimeout(timer);
  timer = undefined;
  tempoRunId++;
  // Count-ins are preparation. A resumed attempt adds practice time only once per segment.
  const elapsed = speedRun ? (speedRun.begunAt === null ? 0 : performance.now() - speedRun.begunAt) : performance.now() - started;
  if (speedRun) recordSession = speedRun.begunAt !== null && !speedRun.logged;
  if (elapsed > 0) recordDaily(day => {
    day.tempoMs = (day.tempoMs || 0) + Math.round(elapsed);
    if (speedRun?.hits) day.beats = (day.beats || 0) + speedRun.hits - speedRun.priorHits;
    if (recordSession) day.tempoSessions = (day.tempoSessions || 0) + 1;
  });
  started = 0;
  if (speedRun) {
    finishSpeedRun(reachedTarget);
    return true;
  }
  $("play").textContent = tr("Bắt đầu");
  $("play").classList.remove("is-playing");
  tempoAccents.highlight();
  return true;
}
function toggleTempo() {
  if (!stopTempo({recordSession:true})) startClickTrack();
}
function startClickTrack(run = null) {
  if (timer !== undefined) stopTempo();
  stopClickPreview();
  soundContext();
  speedRun = run;
  const runId = ++tempoRunId;
  started = nextBeat = performance.now(); tick = 0; countedBeat = -Infinity;
  if (speedRun) {
    renderSpeed();
  } else {
    setBpm(bpm.value);
    $("play").textContent = tr("Dừng");
    $("play").classList.add("is-playing");
  }
  scheduleBeat(runId);
}
$("play").onclick = toggleTempo;
$("subdivision").onchange = () => { tick = 0; };
document.addEventListener("keydown", event => {
  if (event.code !== "Space" || event.repeat || event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey ||
      !["tempo", "speed"].includes(activePage) || document.querySelector("dialog[open]:not(#sheet-panel)") ||
      event.target.closest("a,button,input,select,textarea,summary,[contenteditable]")) return;
  event.preventDefault();
  if (activePage === "speed") toggleSpeed();
  else toggleTempo();
});
const noteNames = ["C","C♯","D","D♯","E","F","F♯","G","G♯","A","A♯","B"];
const hertz = note => opt.a4 * 2 ** ((note - 69) / 12);
let selectedString = 0, stream, source, analyser, animation, micGeneration = 0;
function renderStrings() {
  const notes = tunerNotes();
  const half = Math.ceil(notes.length / 2);
  const model = $("strings");
  model.classList.add("headstock");
  model.classList.toggle("lefty", opt.lefty);
  const wood = document.createElement("span");
  wood.className = "headstock-wood";
  wood.setAttribute("aria-hidden", "true");
  const wires = document.createElement("span");
  wires.className = "headstock-wires";
  wires.setAttribute("aria-hidden", "true");
  const pegs = notes.map((note, index) => {
    const active = index === selectedString;
    const number = notes.length - index;
    const left = (index < half) !== opt.lefty;
    const row = index < half ? half - 1 - index : index - half;
    const wire = document.createElement("span");
    wire.className = "headstock-wire";
    wire.classList.toggle("selected", active);
    wire.style.setProperty("--gauge", (3.4 - index * 2.15 / (notes.length - 1)) + "px");
    wires.append(wire);
    const peg = document.createElement("button");
    peg.type = "button";
    peg.className = "headstock-peg " + (left ? "peg-left" : "peg-right");
    peg.style.top = (18 + row * 64 / half) + "%";
    const pitch = tunerName(note);
    peg.append(pitch.slice(0,-1));
    const octave = document.createElement("sub");
    octave.textContent = pitch.slice(-1);
    const marker = document.createElement("small");
    marker.textContent = number;
    peg.append(octave, marker);
    peg.setAttribute("aria-label", (language === "en" ? "String " : "Dây ") + number + " · " + pitch);
    peg.setAttribute("aria-pressed", String(active));
    peg.onclick = () => {
      selectedString = index; tuneArmed = true; tuneHits = 0;
      renderStrings();
      playTunerNote(index);
      model.querySelectorAll("button")[index].focus({preventScroll:true});
    };
    return peg;
  });
  model.replaceChildren(wood, wires, ...pegs);
  $("pitch").textContent = (language === "en" ? "String " : "Dây ") +
    (notes.length - selectedString) + " · " + bothPitch(notes[selectedString]);
  renderTunerHelp();
  renderPrecision();
}
$("reference").onclick = () => {
  soundContext();
  if (volumeLevel()) {
    playTunerNote(selectedString);
    recordStringPractice(selectedString);
  }
};
function recordStringPractice(index) {
  recordDaily(record => {
    const string = guitar + ":" + index;
    if (!record.strings.includes(string) && record.strings.length < 3) record.strings.push(string);
  });
}
function findPitch(samples, rate, minHz = 35) {
  const rms = Math.sqrt(samples.reduce((sum,value) => sum + value * value,0) / samples.length);
  if (rms < micThreshold()) return 0;
  const half = samples.length >> 1;
  // Only accept peaks bracketed by two measured neighbours. At low bass
  // frequencies the first lag is already highly correlated but still falling.
  let candidate = 0, previous = NaN, previousPrevious = NaN;
  const limit = Math.min(half, Math.ceil(rate / minHz));
  for (let lag = Math.floor(rate / 450) - 1; lag < limit; lag++) {
    let cross = 0, left = 0, right = 0;
    for (let i = 0; i < half; i++) {
      const a = samples[i], b = samples[i + lag];
      cross += a * b; left += a * a; right += b * b;
    }
    const correlation = cross / Math.sqrt(left * right);
    if (previous > .86 && previous > previousPrevious && previous >= correlation) {
      const curvature = previousPrevious - 2 * previous + correlation;
      const offset = curvature ? .5 * (previousPrevious - correlation) / curvature : 0;
      candidate = lag - 1 + offset;
      break;
    }
    previousPrevious = previous;
    previous = correlation;
  }
  return candidate ? rate / candidate : 0;
}
// Average groups of samples before correlation to keep the longer bass window
// inexpensive on high sample rate devices. G0 in Drop G is about 24.5 Hz.
function tunerPitchReader(size, rate) {
  const stride = Math.max(1, Math.floor(rate / 12000));
  const reduced = new Float32Array(Math.floor(size / stride));
  return samples => {
    for (let i = 0, j = 0; i < reduced.length; i++) {
      let sum = 0;
      for (let k = 0; k < stride; k++) sum += samples[j++];
      reduced[i] = sum / stride;
    }
    return findPitch(reduced, rate / stride, 22);
  };
}
function listenPitch() {
  const samples = new Float32Array(analyser.fftSize);
  const readPitch = tunerPitchReader(samples.length, context.sampleRate);
  let lastRead = -Infinity;
  function poll(now) {
    if (now - lastRead >= 95) {
      lastRead = now;
      analyser.getFloatTimeDomainData(samples);
      const hz = readPitch(samples);
      if (hz && opt.tuneAuto) autoString(hz);
      const target = tunerNotes()[selectedString];
      tunerMeter(hz, target);
      if (hz) {
        const cents = 1200 * Math.log2(hz / hertz(target));
        tuneCheck(cents);
        $("pitch").textContent = tunerReadout(hz, target, cents);
      } else {
        tuneHits = 0;
        $("pitch").textContent = tr("Gảy dây") + " " + bothPitch(target);
      }
    }
    animation = requestAnimationFrame(poll);
  }
  animation = requestAnimationFrame(poll);
}
function stopMic() {
  micGeneration++;
  cancelAnimationFrame(animation);
  source?.disconnect(); source = undefined;
  stream?.getTracks().forEach(track => track.stop()); stream = undefined;
  $("microphone").textContent = tr("Bật mic");
  tunerMeter(0, tunerNotes()[selectedString]);
}
$("microphone").onclick = async () => {
  if (stream) { stopMic(); renderStrings(); return; }
  const request = ++micGeneration;
  $("mic-status").textContent = "";
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("Microphone unavailable");
    soundContext();
    const input = await navigator.mediaDevices.getUserMedia(micConstraints());
    if (request !== micGeneration) { input.getTracks().forEach(track => track.stop()); return; }
    stream = input;
    analyser = context.createAnalyser();
    // Keep at least two periods of the low G0 on extended basses at high sample rates.
    analyser.fftSize = Math.min(32768, Math.max(4096, 2 ** Math.ceil(Math.log2(context.sampleRate / 11))));
    source = micBoost(context.createMediaStreamSource(stream)); source.connect(analyser);
    $("microphone").textContent = tr("Tắt mic"); listenPitch();
  } catch {
    if (request === micGeneration) $("mic-status").textContent = tr("Chưa mở được mic. Kiểm tra quyền trình duyệt hoặc mở file qua localhost.");
  }
};
function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === null) continue;
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    else if (key === "html") node.innerHTML = value;
    else if (key.startsWith("on")) node[key] = value;
    else node.setAttribute(key, value);
  }
  node.append(...children.filter(child => child !== null && child !== undefined && child !== false && child !== ""));
  return node;
}

// A plucked-string (Karplus–Strong) voice
const pluckCache = new Map();
function pluckBuffer(midi) {
  const rate = context.sampleRate, key = midi + ":" + rate;
  if (pluckCache.has(key)) return pluckCache.get(key);
  const length = Math.floor(rate * 2.2), period = Math.round(rate / hertz(midi));
  const buffer = context.createBuffer(1, length, rate), data = buffer.getChannelData(0);
  for (let i = 0; i < period; i++) data[i] = Math.random() * 2 - 1;
  for (let i = 1; i < period; i++) data[i] = (data[i] + data[i - 1]) / 2;
  for (let i = period; i < length; i++) data[i] = .996 * .5 * (data[i - period] + (i - period - 1 >= 0 ? data[i - period - 1] : 0));
  let peak = 0;
  for (let i = 0; i < length; i++) peak = Math.max(peak, Math.abs(data[i]));
  if (peak) for (let i = 0; i < length; i++) data[i] *= .8 / peak;
  pluckCache.set(key, buffer);
  return buffer;
}
// Every note that is still ringing, so it can be faded out before the next sound
const liveVoices = new Set();
function playPluck(midi, at, volume, length, instrument) {
  const source = context.createBufferSource(), gain = context.createGain();
  source.buffer = instrument ? tunerPluckBuffer(midi, instrument) : pluckBuffer(midi);
  gain.gain.setValueAtTime(volume, at);
  if (length) gain.gain.setTargetAtTime(0, at + length, .03);
  source.connect(gain).connect(context.destination);
  source.start(at);
  source.stop(at + (length ? length + .3 : 2.2));
  const voice = {source, gain};
  liveVoices.add(voice);
  source.onended = () => liveVoices.delete(voice);
  return source;
}
function hushAll() {
  if (!liveVoices.size) return;
  const now = context.currentTime;
  for (const voice of liveVoices) {
    try {
      voice.gain.gain.cancelScheduledValues(now);
      voice.gain.gain.setTargetAtTime(0, now, .015);
      voice.source.stop(now + .1);
    } catch {}
  }
  liveVoices.clear();
}

const CHORD_INFO = {
  Em:{frets:[0, 2, 2, 0, 0, 0], fingers:[0, 2, 3, 0, 0, 0], color:"#4f9fc4"},
  Am:{frets:[null, 0, 2, 2, 1, 0], fingers:[0, 0, 2, 3, 1, 0], color:"#e0707a"},
  C:{frets:[null, 3, 2, 0, 1, 0], fingers:[0, 3, 2, 0, 1, 0], color:"#d9a52e"},
  G:{frets:[3, 2, 0, 0, 0, 3], fingers:[2, 1, 0, 0, 0, 3], color:"#58a86b"}
};
Object.assign(CHORD_INFO, {
  D:{frets:[null, null, 0, 2, 3, 2], fingers:[0, 0, 0, 1, 3, 2], color:"#d9782e"},
  E:{frets:[0, 2, 2, 1, 0, 0], fingers:[0, 2, 3, 1, 0, 0], color:"#3d8fb0"},
  Dm:{frets:[null, null, 0, 2, 3, 1], fingers:[0, 0, 0, 2, 3, 1], color:"#a0505e"},
  E5:{frets:[0, 2, 2, null, null, null], fingers:[0, 1, 2, 0, 0, 0], color:"#d9573a"},
  A5:{frets:[null, 0, 2, 2, null, null], fingers:[0, 0, 1, 2, 0, 0], color:"#7a5fc4"},
  D5:{frets:[null, null, 0, 2, 3, null], fingers:[0, 0, 0, 1, 2, 0], color:"#2f9a6f"}
});
Object.assign(CHORD_INFO, {
  G5:{frets:[3, 5, 5, null, null, null], fingers:[1, 3, 4, 0, 0, 0], color:"#c9852b"},
  C5:{frets:[null, 3, 5, 5, null, null], fingers:[0, 1, 3, 4, 0, 0], color:"#b2508a"}
});
function chordDiagram(name, neutral = false, lefty = opt.lefty, muteLowB = false) {
  const shape = CHORD_INFO[name], high = Math.max(...shape.frets) > 4;
  const base = high ? Math.min(...shape.frets.filter(f => f)) - 1 : 0;
  const frets = shape.frets.map(f => f ? f - base : f);
  const fingers = muteLowB ? [0,...shape.fingers] : shape.fingers;
  if (muteLowB) frets.unshift(null);
  const sx = 22, sy = 24, ox = high ? 34 : 16, oy = 26, span = sx * (frets.length - 1);
  const w = ox + 16 + span, h = oy + sy * 4 + 22;
  let svg = '<svg class="duo-chord" viewBox="0 0 ' + w + " " + h + '" aria-hidden="true">' + (high ? '<text x="2" y="' + (oy + sy * .5 + 4) + '" font-size="11" font-weight="700" fill="#6b5240">' + (base + 1) + 'fr</text>' : '<rect x="' + (ox - 1) + '" y="' + (oy - 4) + '" width="' + (span + 2) + '" height="5" rx="1" fill="#6b5240"/>');
  for (let f = 1; f <= 4; f++) svg += '<line x1="' + ox + '" x2="' + (ox + span) + '" y1="' + (oy + f * sy) + '" y2="' + (oy + f * sy) + '" stroke="#b9a68b" stroke-width="2"/>';
  frets.forEach((fret, i) => {
    const x = ox + (lefty ? frets.length - 1 - i : i) * sx;
    svg += '<line x1="' + x + '" x2="' + x + '" y1="' + oy + '" y2="' + (oy + 4 * sy) + '" stroke="#7d6a55" stroke-width="' + (2.2 - i * .25) + '"/>';
    if (fret === null) svg += '<text x="' + x + '" y="' + (oy - 10) + '" text-anchor="middle" font-size="13" font-weight="700" fill="#a0505e">×</text>';
    else if (fret === 0) svg += '<circle cx="' + x + '" cy="' + (oy - 14) + '" r="5" fill="none" stroke="#2f7463" stroke-width="2"/>';
    else svg += '<circle cx="' + x + '" cy="' + (oy + (fret - .5) * sy) + '" r="9" fill="' + (neutral ? "#2f7463" : shape.color) + '"/><text x="' + x + '" y="' + (oy + (fret - .5) * sy + 4.5) + '" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">' + fingers[i] + "</text>";
    svg += '<text x="' + x + '" y="' + (h - 4) + '" text-anchor="middle" font-size="10" fill="#7a8b84">' + (frets.length - i) + "</text>";
  });
  return svg + "</svg>";
}
function playChord(name, at, volume, length, instrument) {
  return CHORD_INFO[name].frets.map((fret, i) => [fret, i]).filter(([fret]) => fret !== null)
    .map(([fret, i], k) => playPluck(OPEN_STRINGS[i] + fret, at + k * .018, volume, length, instrument));
}
function playItem(item) {
  soundContext();
  hushAll();
  if (volumeLevel()) playChord(item, context.currentTime + .03, .22 * volumeLevel(), 1.4);
}
function playNote(midi, instrument) {
  soundContext();
  hushAll();
  if (volumeLevel()) playPluck(midi, context.currentTime + .03, .75 * volumeLevel(), 1, instrument);
}
const shuffle = list => list.map(item => [Math.random(), item]).sort((a, b) => a[0] - b[0]).map(pair => pair[1]);
const pick = list => list[Math.floor(Math.random() * list.length)];

let settingsReturn = "tempo", settingsTab = "account";
function openSettingsPane(tab) {
  if (activePage === "settings") {
    showSettingsTab(tab);
    document.querySelector("#settings .set-menu [aria-current]").focus();
  } else {
    settingsTab = tab;
    location.hash = "#/settings";
  }
}
function showSettingsTab(tab) {
  if (speedRun && tab !== "support") stopTempo();
  settingsTab = tab;
  document.querySelectorAll("#settings .set-menu button").forEach(button => {
    if (button.dataset.tab === tab) button.setAttribute("aria-current", "true"); else button.removeAttribute("aria-current");
  });
  document.querySelectorAll("#settings .set-pane").forEach(pane => pane.hidden = pane.dataset.pane !== tab);
  studio.showTab(tab);
}
function renderSettings() {
  for (const clock of $("theme-options").querySelectorAll("b")) clock.textContent = $("clock").textContent;
}
function closeSettings() { location.hash = "#/" + (settingsReturn || "tempo"); }
$("set-close").onclick = closeSettings;
$("set-scrim").onclick = closeSettings;
document.querySelector("#settings .set-side").onclick = event => {
  const tab = event.target.closest("button[data-tab]")?.dataset.tab;
  if (tab) showSettingsTab(tab);
};
addEventListener("keydown", event => {
  if (event.key === "Escape" && activePage === "settings" && !document.querySelector("dialog[open]")) closeSettings();
});
setInterval(() => { if (activePage === "settings") renderSettings(); }, 15000);

// ===== User options =====
const OPT_DEFAULTS = {theme:"light", names:"auto", lefty:false, speed:1,
  sfx:true, haptic:true, click:"beep", accent:true, clickLevel:1, arpRate:1, a4:440, tuneBeep:true, pegs:"same", pegFlip:false, tuneAuto:true, micGain:1, micSens:"normal", micAgc:false, micDevice:"", text:"md", motion:true};
const opt = Object.assign({}, OPT_DEFAULTS, preferences.read("options", {}));
// Keep the device setting as a fallback when switching player profiles.
opt.defaultLefty ??= opt.lefty;
playerProfile.applyHand();
function saveOpt(key, value) {
  if (key==="lefty") playerProfile.save("hand",value ? "left" : "right");
  else opt[key] = value;
  preferences.save("options", opt);
  applyOptions();
}
$("theme-options").onchange = event => saveOpt("theme", event.target.value);
function applyOptions(initial = false) {
  const root = document.documentElement;
  const theme = opt.theme === "dark" ? "dark" : "light";
  if (initial || root.dataset.theme !== theme) {
    root.dataset.theme = theme;
    $("theme-options").querySelector('input[value="' + theme + '"]').checked = true;
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).backgroundColor;
    if (!initial) drawSpeedChart();
  }
  root.dataset.text = opt.text;
  root.dataset.motion = opt.motion ? "on" : "reduce";
  if (initial) return;
  $("precision-a4").value = String(opt.a4);
  if (activePage === "learn") songLearn.render();
  renderStrings();
  renderOptions();
  if (activePage === "tuner") renderPrecision();
  if (activePage === "chords" && chordTab !== "songs") renderChords();
  if (activePage === "chord-practice") renderChordPractice();
}
applyOptions(true);
// The two players have their own meters and share beat patterns by time signature.
tempoAccents.init();
$("subdivision").value = String(preferences.read("subdivision", 1));
$("subdivision").addEventListener("change", () => preferences.save("subdivision", Number($("subdivision").value)));

const SOLF = {vi:["Đô","Đô♯","Rê","Rê♯","Mi","Fa","Fa♯","Sol","Sol♯","La","La♯","Si"], en:["Do","Do♯","Re","Re♯","Mi","Fa","Fa♯","Sol","Sol♯","La","La♯","Si"]};
const pitchLabel = pc => opt.names === "solfege" ? SOLF[language === "en" ? "en" : "vi"][pc] : noteNames[pc];

function metroTick(main, accent, volume, at = context.currentTime) {
  if (!volume) return;
  if (opt.click === "wood") {
    const length = Math.ceil(context.sampleRate * .06), buffer = context.createBuffer(1, length, context.sampleRate), data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (context.sampleRate * .007));
    const source = context.createBufferSource(), filter = context.createBiquadFilter(), gain = context.createGain();
    filter.type = "bandpass"; filter.frequency.value = main ? (accent ? 2500 : 1700) : 1150; filter.Q.value = 5;
    gain.gain.value = volume * (main ? (accent ? 2.2 : 1.6) : 1);
    source.buffer = buffer; source.connect(filter).connect(gain).connect(context.destination); source.start(at);
    return source;
  }
  if (opt.click === "click") {
    const osc = context.createOscillator(), gain = context.createGain();
    osc.type = "square"; osc.frequency.value = main ? (accent ? 2100 : 1500) : 1000;
    gain.gain.setValueAtTime(volume * (main ? .16 : .09), at); gain.gain.exponentialRampToValueAtTime(.0001, at + .025);
    osc.connect(gain).connect(context.destination); osc.start(at); osc.stop(at + .03);
    return osc;
  }
  return tone(main ? (accent ? 1250 : 900) : 550, at, .065, volume * .25);
}
let tuneHits = 0, tuneArmed = true;
function tuneCheck(cents) {
  if (Math.abs(cents) > 15) { tuneHits = 0; tuneArmed = true; return; }
  if (Math.abs(cents) > tuningWindow()) { tuneHits = 0; return; }
  tuneHits++;
  if (tuneHits >= 3 && tuneArmed) {
    tuneArmed = false; markTuned();
    if (opt.tuneBeep) inTuneChime();
  }
}

// Daily lesson time contributes to practice statistics.
const dayKey = date => profileKey("learn:goal:" + date.toDateString());
const goalKey = () => dayKey(new Date());
const goalSeconds = () => preferences.read(goalKey(), 0);
// Settings controls
function forget(key) { sessionPreferences.delete(key); try { localStorage.removeItem("doome-focus-file:" + key); } catch {} }
function optRow(label, hint, control) {
  return el("div", {class:"set-row"}, el("div", {class:"set-label"}, el("span", {text:tr(label)}), hint ? el("small", {text:tr(hint)}) : ""), control);
}
function optSeg(key, choices, label) {
  return el("div", {class:"set-seg", role:"radiogroup", "aria-label":tr(label)}, ...choices.map(([value, text]) =>
    el("button", {type:"button", role:"radio", "aria-checked":String(opt[key] === value), text:tr(text), onclick:() => saveOpt(key, value)})));
}
function optSwitch(key, label) {
  return el("button", {type:"button", class:"set-switch", role:"switch", "aria-checked":String(Boolean(opt[key])), "aria-label":tr(label), onclick:() => saveOpt(key, !opt[key])}, el("i"));
}
function renderOptions() {
  if (!$("opt-learn")) return;
  const row = (label, hint, key, choices) => optRow(label, hint, choices ? optSeg(key, choices, label) : optSwitch(key, label));
  playerProfile.render();
  $("opt-learn").replaceChildren(
    row("Tên nốt", "Cách gọi nốt trên nút bấm và lời nhắc.", "names", [["auto", "Theo ngôn ngữ"], ["solfege", "Đô Rê Mi"], ["letter", "C D E"], ["both", "Cả hai"]]),
    row("Tốc độ phát mẫu", "Phát nhạc mẫu và bài gõ nhịp chậm lại cho dễ theo.", "speed", [[.5, "50%"], [.75, "75%"], [1, "100%"]]));
  $("opt-tempo").replaceChildren(
    optRow("Tiếng gõ", "Bấm để chọn và nghe thử luôn.", el("div", {class:"set-seg", role:"radiogroup", "aria-label":tr("Tiếng gõ")},
      ...[["beep", "Bíp"], ["wood", "Gỗ"], ["click", "Tách"]].map(([value, text]) => el("button", {type:"button", role:"radio", "aria-checked":String(opt.click === value), text:tr(text),
        onclick:() => { saveOpt("click", value); previewClickSound(); }})))));
  tempoAccents.render();
  syncTempoPresets();
  $("opt-chords").replaceChildren(
    row("Tay thuận", "Lật sơ đồ hợp âm và đầu đàn theo tay thuận.", "lefty", [[false, "Tay phải"], [true, "Tay trái"]]),
    row("Tốc độ rải", "Tốc độ phát từng nốt khi nghe hợp âm.", "arpRate", [[.75, "75%"], [1, "100%"], [1.5, "150%"]]));
  $("opt-sound").replaceChildren(
    row("Hiệu ứng đúng/sai", "Tiếng “ting” khi trả lời trong bài học.", "sfx"),
    row("Rung khi sai", "Chỉ có trên điện thoại hỗ trợ rung.", "haptic"));
  const a4 = el("div", {class:"set-step"},
    el("button", {type:"button", "aria-label":tr("Giảm"), text:"−", onclick:() => saveOpt("a4", Math.max(430, opt.a4 - 1))}),
    el("output", {text:opt.a4 + " Hz"}),
    el("button", {type:"button", "aria-label":tr("Tăng"), text:"+", onclick:() => saveOpt("a4", Math.min(450, opt.a4 + 1))}),
    opt.a4 !== 440 ? el("button", {type:"button", class:"set-try", text:tr("Về 440"), onclick:() => saveOpt("a4", 440)}) : "");
  $("opt-tuner").replaceChildren(
    optRow("Tần số chuẩn (La 4)", "Mặc định 440 Hz. Chỉ đổi khi chơi cùng đàn khác đã chỉnh sẵn.", a4),
    row("Báo khi dây đã chuẩn", "Kêu “ting” khi dây giữ đúng cao độ.", "tuneBeep"),
    row("Khoá đàn", "Hai bên đầu đàn có thể vặn cùng chiều hoặc ngược chiều.", "pegs", [["same", "Cùng chiều"], ["split", "Ngược chiều"]]),
    row("Đảo chiều vặn", "Bật nếu đàn của cậu căng dây khi vặn thuận chiều kim đồng hồ.", "pegFlip"));
  const precise = !$("precision-controls").hidden;
  $("opt-tuner").append(...micSettingsRows(), el("a", {
    class:"set-btn", href:precise ? "#/tuner" : "#/precision-tuner",
    text:precise ? tr("Lên dây") : tr("Lên dây chính xác")
  }));
  $("opt-display").replaceChildren(
    row("Cỡ chữ", "", "text", [["md", "Vừa"], ["lg", "Lớn"], ["xl", "Rất lớn"]]),
    row("Hiệu ứng chuyển động", "Tắt nếu bị chóng mặt hoặc máy chạy chậm.", "motion"));
}
// sign in / sign up: close with ✕, a click outside the box or Escape
let authReturn = "tempo";
function closeAuth() { location.hash = "#/" + (authReturn && authReturn !== "account" ? authReturn : "tempo"); }
document.addEventListener("click", event => {
  if (activePage !== "account") return;
  if (event.target.closest("#auth-close") || !event.target.closest("#account, a, button, input, select, label, nav, header")) closeAuth();
});
document.addEventListener("keydown", event => { if (event.key === "Escape" && activePage === "account") closeAuth(); });
// ===== Tuner help: octave numbers, which way to turn the peg, and not snapping strings =====
// a string is named with its octave: string 6 on guitar is Mi 2 (E2). Mi 1 means too slack, Mi 3 means far too tight.
// sharps and flats drawn bigger wherever a note name is shown in the tuner
const accHtml = s => String(s).replace(/[&<>]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;"})[c]).replace(/([♯♭#b](?=\d|$|\s)|[♯♭])/g, m => m === "b" ? m : '<span class="acc">' + (m === "#" ? "♯" : m) + "</span>");
function viPitch(midi) { return SOLF[language === "en" ? "en" : "vi"][midi % 12] + " " + (Math.floor(midi / 12) - 1); }
function enPitch(midi) { return noteNames[midi % 12] + (Math.floor(midi / 12) - 1); }
// peg labels: Mi2, La2 … (letters only if the player picked letter names or English)
function tunerName(midi) { return (opt.names === "letter" || (language === "en" && opt.names !== "solfege") ? noteNames[midi % 12] : SOLF[language === "en" ? "en" : "vi"][midi % 12]) + (Math.floor(midi / 12) - 1); }
function bothPitch(midi) { return viPitch(midi) + " (" + enPitch(midi) + ")"; }
// default: tighten every peg counter-clockwise (looking at the front of the headstock);
// some guitars turn the bass side and the treble side opposite ways
function pegTurn(index, tighten) {
  const notes = tunerNotes();
  let ccw = tighten;
  if (opt.pegs === "split" && index >= notes.length / 2) ccw = !ccw;
  if (opt.pegFlip) ccw = !ccw;
  return ccw ? {sym:"↺", text:tr("ngược chiều kim đồng hồ")} : {sym:"↻", text:tr("thuận chiều kim đồng hồ")};
}
function tunerReadout(hz, target, cents) {
  const steps = 12 * Math.log2(hz / hertz(target)), heard = Math.round(69 + 12 * Math.log2(hz / opt.a4));
  const head = viPitch(heard) + " · ";
  if (Math.abs(steps) < .5) {
    if (Math.abs(cents) <= tuningWindow()) return head + "✓ " + tr("Đúng cao độ");
    const delta = Math.round(cents);
    const turn = pegTurn(selectedString, cents < 0);
    return head + (delta > 0 ? "+" : "") + delta + "¢ · " + tr(cents > 0 ? "Hơi cao, chùng nhẹ" : "Hơi thấp, căng nhẹ") + " " + turn.sym;
  }
  if (Math.abs(steps) >= 9 && stringCount() === 12) return head + (language === "en"
    ? "Check the selected peg. Mute its partner and pluck one string."
    : "Kiểm tra khoá đã chọn, chặn dây cùng cặp và chỉ gảy một dây.");
  const n = Math.round(Math.abs(steps)), turn = pegTurn(selectedString, steps < 0);
  if (steps <= -9) return head + tr("thấp hơn cả quãng tám") + " (" + tr("cần") + " " + viPitch(target) + ") · " + tr("căng lên từ từ") + " " + turn.sym;
  if (steps >= 9) return "⚠ " + head + tr("quá căng") + " (" + tr("cần") + " " + viPitch(target) + ") · " + tr("chùng xuống ngay, căng nữa dễ đứt dây") + " " + turn.sym;
  return head + tr(steps < 0 ? "thấp hơn" : "cao hơn") + " " + n + " " + tr("nửa cung") + " · " + tr(steps < 0 ? "căng lên" : "chùng xuống") + " " + turn.sym;
}
let tunerHelpOpen = false;
function renderTunerHelp() {
  refreshMicGain();
  renderTunerTop();
  ensureMicQuick();
  shapeHeadstock();
  let box = $("tuner-help");
  if (!box) { box = el("div", {id:"tuner-help"}); $("mic-status").after(box); }
  const notes = tunerNotes(), turn = pegTurn(selectedString, true), number = notes.length - selectedString;
  const seg = (key, choices) => el("div", {class:"set-seg"}, ...choices.map(([value, text]) =>
    el("button", {type:"button", "aria-pressed":String(opt[key] === value), text:tr(text), onclick:() => saveOpt(key, value)})));
  const details = el("details", {class:"tune-more"},
    el("summary", {"aria-label":tr("Cách lên dây an toàn"), title:tr("Cách lên dây an toàn"), class:"tune-warn-btn"}, el("span", {"aria-hidden":"true", html:'<svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 3.2 22 20.5H2z" fill="#f5b83d" stroke="#f5b83d" stroke-width="2" stroke-linejoin="round"/><path d="M12 9.5v5" stroke="#1b2228" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="17.6" r="1.35" fill="#1b2228"/></svg>'})),
    el("button", {type:"button", class:"tune-more-x", "aria-label":tr("Đóng"), text:"✕", onclick:e => { e.target.closest("details").open = false; }}),
    el("b", {class:"tune-more-title", text:tr("Cách lên dây an toàn")}),
    el("p", {class:"tune-warn", text:"⚠ " + tr("Căng từ từ, quá tay là đứt dây.") + " " + tr("Nhìn từ mặt trước đầu đàn.")}),
    el("p", {text:language === "en" ? "The number after each note is its octave. Check the exact pitch for each string before turning a peg." : "Số sau tên nốt là quãng tám. Kiểm tra đúng cao độ của từng dây trước khi vặn khoá."}),
    el("div", {class:"tune-table"}, ...notes.map((note, i) => el("span", {class:i === selectedString ? "on" : ""},
      el("small", {text:tr("Dây") + " " + (notes.length - i)}), el("b", {text:viPitch(note)}), el("i", {text:enPitch(note)})))),
    el("ul", {},
      el("li", {text:language === "en" ? "If the octave looks wrong, mute the other strings and check the selected peg before adjusting." : "Nếu quãng tám chưa khớp, chặn các dây khác rồi kiểm tra lại khoá đã chọn trước khi chỉnh."}),
      el("li", {text:tr("Vặn từng chút một và gảy thử liên tục. Căng quá tay là đứt dây.")}),
      el("li", {text:tr("Mới chơi thì lần đầu nên nhờ thầy hoặc người có kinh nghiệm chỉnh cùng.")})),
    el("div", {class:"tune-pegs"},
      el("b", {text:tr("Khoá đàn của cậu")}),
      seg("pegs", [["same", "Cùng chiều"], ["split", "Ngược chiều"]]),
      el("label", {class:"tune-flip"}, el("input", {type:"checkbox", checked:opt.pegFlip ? "" : null, onchange:e => saveOpt("pegFlip", e.target.checked)}),
        el("span", {text:tr("Đàn của tớ vặn ngược lại (căng khi vặn thuận chiều kim)")}))));
  details.open = tunerHelpOpen;
  details.addEventListener("toggle", () => { tunerHelpOpen = details.open; });
  box.replaceChildren(
    el("p", {class:"tune-turn"}, el("span", {class:"tune-sym", "aria-hidden":"true", text:turn.sym}),
      el("span", {text:tr("Căng dây") + " " + number + ": " + tr("vặn") + " " + turn.text})),
    details);
  fitTuner();
}
// The page grid sizes the tool panel. Fit only the guitar to the space it provides.
function fitTuner() {
  const panel = $("tuner"), row = $("hs-row");
  if (panel.hidden || !row) return;
  row.style.setProperty("--hh", "40px");
  const maxW = row.getBoundingClientRect().width;
  const ratio = HEADSTOCKS[guitar].w / HEADSTOCKS[guitar].h;
  if (getComputedStyle(panel).display !== "grid" && maxW > 0) {
    // A single-column tuner scrolls. Size the pegs for touch, independent of scroll position.
    const height = Math.min(250, (maxW - 12) / ratio);
    row.style.setProperty("--hh", height + "px");
    row.style.setProperty("--pf", Math.max(12, height * .062) + "px");
    return;
  }
  let h = (maxW - 8) / ratio;
  const pr = panel.getBoundingClientRect(), padB = parseFloat(getComputedStyle(panel).paddingBottom) || 0;
  row.style.setProperty("align-self", "start", "important");
  const topBox = $("tune-top"), tbr = topBox.getBoundingClientRect(), r0 = row.getBoundingClientRect();
  const rowTop = tbr.right > r0.left + 4 ? Math.max(r0.top, tbr.bottom + 10) : r0.top;
  row.style.removeProperty("align-self");
  h = Math.min(h, pr.bottom - padB - rowTop - 6);
  // side-by-side layout: the guitar sits at the bottom of its column and must stay clear of the tab rows
  if (getComputedStyle(panel).display === "grid") {
    const tb = $("tune-bottom").getBoundingClientRect(), mt = $("tune-meter").getBoundingClientRect(), tt = topBox.getBoundingClientRect(), rr = row.getBoundingClientRect();
    const sharesColumn = tt.right > rr.left + 4;   // only when the tab rows run above the guitar
    h = Math.min(h, Math.max(tb.bottom, mt.bottom) - (sharesColumn ? tt.bottom + 12 : pr.top + parseFloat(getComputedStyle(panel).paddingTop)));
  }
  row.style.setProperty("--hh", h + "px");
  const spill = panel.scrollHeight - panel.clientHeight;
  if (spill > 0) h = Math.max(90, h - spill - 4);
  row.style.setProperty("--hh", h + "px");
  row.style.setProperty("--pf", Math.max(11, Math.min(18, h * .062)) + "px");
}
function resizeTool() {
  if (activePage === "tuner") fitTuner();
  if (activePage === "chords") renderChords();
}
addEventListener("resize", resizeTool);

// strings that have held in tune this visit get a ✓ on their peg
const tunedStrings = new Set();
const tunedId = (index, type = guitar) => [type, stringCount(type), tuningNow(type)[0], opt.a4, tuningWindow(), index].join(":");
function markTuned() { tunedStrings.add(tunedId(selectedString)); paintPegs(); }
function paintPegs() {
  document.querySelectorAll("#hs-row .hs-inst").forEach(box => box.querySelectorAll(".headstock-peg").forEach((peg, i) =>
    peg.classList.toggle("tuned", tunedStrings.has(tunedId(i, box.dataset.shape)))));
  renderChecklist();
}
// checklist in the empty space: AUTO ticks strings itself, and anyone can tick a string by hand
function renderChecklist() {
  const box = $("tune-check");
  if (!box) return;
  const notes = tunerNotes(), n = notes.length, done = notes.filter((_, i) => tunedStrings.has(tunedId(i))).length;
  box.dataset.strings = String(n);
  const hint = n === 12
    ? (language === "en" ? "For identical notes, select each peg separately." : "Hai dây cùng nốt thì chọn từng khoá riêng.")
    : tr(opt.tuneAuto ? "AUTO tự đánh dấu khi dây chuẩn. Cậu cũng có thể tự bấm." : "Chỉnh xong dây nào thì bấm vào dây đó để đánh dấu.");
  box.replaceChildren(
    el("div", {class:"tc-head"},
      el("b", {text:tr("Checklist lên dây")}),
      el("span", {class:"tc-count" + (done === n ? " all" : ""), text:done === n ? "🎉 " + tr("Xong cả") + " " + n + "/" + n : done + "/" + n}),
      ""),
    el("small", {class:"tc-hint", text:hint}),
    el("div", {class:"tc-list"}, ...notes.map((note, i) => i).map(i => {
      const on = tunedStrings.has(tunedId(i)), name = tunerName(notes[i]);
      return el("button", {type:"button", class:"tc-item" + (on ? " on" : "") + (i === selectedString ? " sel" : ""), "aria-pressed":String(on),
        "aria-label":tr("Dây") + " " + (n - i) + " · " + name + (on ? " · " + tr("đã chuẩn") : ""),
        onclick:() => {
          const id = tunedId(i), was = tunedStrings.has(id);
          if (was) tunedStrings.delete(id); else tunedStrings.add(id);
          paintPegs();
          if (!was) {
            const all = notes.every((_, k) => tunedStrings.has(tunedId(k)));
            if (all && opt.tuneBeep) inTuneChime();
          }
        }},
        el("i", {"aria-hidden":"true", text:on ? "✓" : ""}),
        el("span", {class:"tc-n", text:String(n - i)}),
        el("b", {html:accHtml(name.replace(/\d+$/, ""))}), el("sub", {text:name.match(/\d+$/)?.[0] || ""}));
    })));
}
// auto mode: follow whichever string is being played
let autoPick = -1, autoVotes = 0;
function autoString(hz) {
  const notes = tunerNotes();
  let best = selectedString; // Prefer the chosen peg for unison pairs on a 12-string.
  notes.forEach((n, i) => { if (Math.abs(Math.log2(hz / hertz(n))) < Math.abs(Math.log2(hz / hertz(notes[best])))) best = i; });
  if (best === selectedString) { autoVotes = 0; return; }
  autoVotes = best === autoPick ? autoVotes + 1 : 1; autoPick = best;
  if (autoVotes >= 2) { selectedString = best; autoVotes = tuneHits = 0; tuneArmed = true; renderStrings(); }
}
// the meter: a sliding note bubble over a −50…+50 cent scale, green when in tune
let meterIdle;
function tunerMeter(hz, target) {
  const box = $("tune-meter");
  if (!box) return;
  renderPrecision(hz, target);
  const status = box.querySelector(".tm-status");
  if (!hz) {
    if (meterIdle === undefined && !box.classList.contains("idle")) {
      meterIdle = setTimeout(() => {
        meterIdle = undefined;
        box.classList.add("idle");
        status.textContent = tr("Gảy một dây");
      }, 600);
    }
    return;
  }
  clearTimeout(meterIdle);
  meterIdle = undefined;
  const cents = 1200 * Math.log2(hz / hertz(target)), heard = Math.round(69 + 12 * Math.log2(hz / opt.a4));
  const ok = Math.abs(cents) <= tuningWindow(), x = Math.max(-50, Math.min(50, cents));
  box.classList.remove("idle");
  box.classList.toggle("ok", ok);
  box.classList.toggle("far", Math.abs(cents) > 50);
  box.style.setProperty("--x", (50 + x) + "%");
  status.textContent = Math.abs(cents) >= 900 && stringCount() === 12
    ? (language === "en" ? "Check the string" : "Kiểm tra dây")
    : ok ? tr("Chuẩn rồi!") : cents < 0 ? "▲ " + tr("Căng lên") : "▼ " + tr("Chùng xuống");
  box.querySelector(".tm-note").innerHTML = accHtml(tunerName(heard).replace(/(\d+)$/, ""));
  box.querySelector(".tm-oct").textContent = String(Math.floor(heard / 12) - 1);
  box.querySelector(".tm-cents").textContent = ok ? "✓" : (cents > 0 ? "+" : "") + Math.round(Math.abs(cents) > 99 ? cents / 100 : cents) + (Math.abs(cents) > 99 ? " " + tr("nửa cung") : "¢");
}
function buildTunerTop() {
  const section = $("tuner");
  if (!section || $("tune-top")) return;
  const top = el("div", {id:"tune-top"});
  section.querySelector("label").after(top);
  const meter = el("div", {id:"tune-meter", class:"idle", "aria-hidden":"true"},
    el("div", {class:"tm-scale"}, ...Array.from({length:21}, (_, i) => el("i", {class:i === 10 ? "mid" : i % 5 === 0 ? "big" : ""}))),
    el("div", {class:"tm-status", text:tr("Gảy một dây")}),
    el("span", {class:"tm-flat", title:tr("Thấp (giáng)"), html:'<svg viewBox="0 0 22 40" aria-hidden="true"><path d="M5 2V37" stroke-width="3.2"/><path d="M5 36C15 30 19 22 13 19C10 17.5 7 18.8 5 21" stroke-width="3.2"/></svg>'}),
    el("span", {class:"tm-sharp", title:tr("Cao (thăng)"), html:'<svg viewBox="0 0 24 40" aria-hidden="true"><path d="M8.5 4V37M15.5 2V35" stroke-width="2.6"/><path d="M3 16.5L21 11.5M3 28L21 23" stroke-width="4.6"/></svg>'}),
    el("div", {class:"tm-bubble"}, el("b", {class:"tm-note", text:"–"}), el("sub", {class:"tm-oct"}), el("small", {class:"tm-cents"})));
  $("strings").before(meter);
  meter.after(el("div", {id:"hs-row"}));
  top.after(el("div", {id:"tune-check"}));
  // note line, buttons and the turning hint share one row at the bottom
  const bottom = el("div", {id:"tune-bottom"});
  section.append(bottom);
  bottom.append($("pitch"), $("reference").parentElement, $("mic-status"));
}
function renderTunerTop() {
  buildTunerTop();
  const top = $("tune-top");
  if (!top) return;
  const auto = el("button", {type:"button", class:"tune-auto", role:"switch", "aria-checked":String(opt.tuneAuto),
    title:tr("Tự nhận dây đang gảy"), onclick:event => {
      opt.tuneAuto = !opt.tuneAuto; preferences.save("options", opt);
      event.currentTarget.setAttribute("aria-checked", String(opt.tuneAuto));
      renderChecklist();
    }}, el("i"), el("span", {text:"AUTO"}));
  const tabs = el("div", {class:"tune-pills", role:"tablist", "aria-label":tr("Chọn đàn")},
    ...HS_ORDER.map(type => el("button", {type:"button", role:"tab", "aria-selected":String(type === guitar), "aria-checked":String(type === guitar),
      onclick:() => { if (type !== guitar) switchTunerInstrument(type); }}, el("span", {class:"tab-ico", html:TAB_ICONS[type]}), el("b", {text:HS_NAMES[type]}))));
  top.replaceChildren(el("div", {class:"tune-row"}, tabs, auto), tuningSummary());
  paintPegs();
}

// ----- reference sound: a plucked string with a pick position, a body and string-type tone -----
// nylon (classic) is warm, steel (electric) is bright, bass is deep; pitch is exact (buffer rate is tuned to the loop)
const tunerPluckCache = new Map();
const STRING_TONE = {
  classic:{pick:.18, smooth:3, t60:[2.4, 1.1]},
  electric:{pick:.11, smooth:1, t60:[2.8, 1.4]},
  bass:{pick:.2, smooth:4, t60:[3.2, 1.8]}
};
function tunerPluckBuffer(midi, instrument = guitar) {
  const f = 440 * 2 ** ((midi - 69) / 12) * (opt.a4 / 440), tone = STRING_TONE[instrument] || STRING_TONE.classic;
  const key = instrument + ":" + midi + ":" + opt.a4;
  if (tunerPluckCache.has(key)) return tunerPluckCache.get(key);
  const n = Math.max(2, Math.round(context.sampleRate / f - .5)), rate = Math.min(96000, Math.max(8000, (n + .5) * f));
  const length = Math.floor(rate * 1.8);
  const buffer = context.createBuffer(1, length, rate), data = buffer.getChannelData(0);
  // excitation: a noise burst, smoothed (finger/pick softness), then a pick-position comb
  const burst = new Float32Array(n);
  for (let i = 0; i < n; i++) burst[i] = Math.random() * 2 - 1;
  for (let pass = 0; pass < tone.smooth; pass++) for (let i = 1; i < n; i++) burst[i] = (burst[i] + burst[i - 1]) / 2;
  const p = Math.max(1, Math.round(n * tone.pick));
  for (let i = 0; i < n; i++) data[i] = burst[i] - (i >= p ? burst[i - p] : 0) * .9;
  let mean = 0; for (let i = 0; i < n; i++) mean += data[i]; mean /= n; for (let i = 0; i < n; i++) data[i] -= mean;
  // decay time shorter for higher notes, like a real string
  const span = Math.min(1, Math.max(0, (midi - 28) / 40)), t60 = tone.t60[0] + (tone.t60[1] - tone.t60[0]) * span;
  const loss = 10 ** (-3 / (t60 * f));
  for (let i = n; i < length; i++) data[i] = loss * .5 * (data[i - n] + (i - n - 1 >= 0 ? data[i - n - 1] : data[i - n]));
  let peak = 0;
  for (let i = 0; i < length; i++) peak = Math.max(peak, Math.abs(data[i]));
  if (peak) for (let i = 0; i < length; i++) data[i] *= .85 / peak;
  const fade = Math.floor(rate * .2);
  for (let i = 0; i < fade; i++) data[length - 1 - i] *= i / fade;
  tunerPluckCache.set(key, buffer);
  return buffer;
}
// a short made-up body response: a few wooden resonances (acoustic) or a pickup bump (electric)
const bodyCache = new Map();
function bodyImpulse(type) {
  if (bodyCache.has(type)) return bodyCache.get(type);
  const rate = context.sampleRate, len = Math.floor(rate * (type === "electric" ? .02 : .09)), ir = context.createBuffer(2, len, rate);
  const modes = type === "electric" ? [[2800, .5, 120]] : type === "bass" ? [[90, 1, 30], [180, .6, 40], [320, .3, 60]]
    : [[98, 1, 28], [196, .8, 34], [380, .6, 50], [560, .35, 70], [1100, .2, 110], [2400, .12, 160]];
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    d[0] = 1;
    for (let i = 1; i < len; i++) {
      const time = i / rate;
      let v = 0;
      for (const [hz, amp, damp] of modes) v += amp * Math.sin(2 * Math.PI * hz * time + ch * .3) * Math.exp(-damp * time);
      d[i] = v * .06 + (Math.random() * 2 - 1) * .004 * Math.exp(-60 * time);
    }
  }
  bodyCache.set(type, ir);
  return ir;
}
let tunerVoice = null;
function stopTunerNote() {
  if (!tunerVoice) return;
  const now = context.currentTime;
  tunerVoice.gain.gain.cancelScheduledValues(now);
  tunerVoice.gain.gain.setTargetAtTime(0, now, .015);
  tunerVoice.source.stop(now + .1);
  tunerVoice = null;
}
// Ear training uses the same instrument voice without highlighting the answer on the headstock.
function playStringVoice(index, now, hold = 1.05, cents = 0, levelScale = 1) {
  const source = context.createBufferSource(), body = context.createConvolver(), wet = context.createGain(), dry = context.createGain(),
    tone = context.createBiquadFilter(), gain = context.createGain();
  source.buffer = tunerPluckBuffer(tunerNotes()[index]);
  source.detune.value = cents;
  body.normalize = true; body.buffer = bodyImpulse(guitar);
  // the body adds warmth; the dry string keeps every instrument at the same loudness
  dry.gain.value = guitar === "electric" ? .75 : .55;
  wet.gain.value = {classic:2.6, electric:4, bass:3}[guitar] || 2.6;
  tone.type = "lowpass"; tone.Q.value = guitar === "electric" ? 1.4 : .7;
  tone.frequency.value = guitar === "electric" ? 3600 : guitar === "bass" ? 1600 : 3000;
  const level = .8 * volumeLevel() * levelScale;
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(level, now + .002);
  gain.gain.setValueAtTime(level, now + hold);
  gain.gain.setTargetAtTime(0, now + hold, hold < 1 ? .045 : .18);
  source.connect(dry).connect(tone);
  source.connect(body).connect(wet).connect(tone);
  tone.connect(gain).connect(context.destination);
  source.start(now);
  source.stop(now + hold + (hold < 1 ? .2 : .7));
  return {source, gain};
}
function playTunerNote(index) {
  soundContext();
  stopTunerNote();
  if (!volumeLevel()) return;
  tunerVoice = playStringVoice(index, context.currentTime);
  const {source} = tunerVoice;
  source.onended = () => { if (tunerVoice?.source === source) tunerVoice = null; };
  const peg = document.querySelectorAll('#hs-row .hs-inst[data-shape="' + guitar + '"] .headstock-peg')[index];
  peg?.classList.remove("ring"); void peg?.offsetWidth; peg?.classList.add("ring");
}
// ----- three headstocks drawn like GuitarTuna: acoustic 3+3, electric 6-in-line, bass 2+2 -----
const hsEdge = y => 150 + Math.max(0, y - 80) * 16 / 210;      // left edge of the electric headstock
const HEADSTOCKS = {
  classic:{w:420, h:450, nut:360, board:[170, 80], btn:[58, 362],
    body:"M168 360 C160 300 152 200 150 132 C149 114 146 106 138 100 C156 96 168 84 176 70 C192 48 228 48 244 70 C252 84 264 96 282 100 C274 106 271 114 270 132 C268 200 260 300 252 360 Z",
    posts:[[180, 266], [182, 198], [184, 130], [236, 130], [238, 198], [240, 266]], keys:"side", nutX:i => 178 + i * 12.8},
  electric:{w:420, h:480, nut:352, board:[184, 52], btn:[58],
    body:"M186 352 C186 318 172 306 166 290 L150 80 C148 62 160 52 174 46 L248 22 C272 14 296 30 294 56 C292 78 278 88 268 100 C256 116 252 140 252 172 C252 236 242 300 238 352 Z",
    posts:[0, 1, 2, 3, 4, 5].map(i => { const y = 300 - i * 46; return [hsEdge(y) + 17, y]; }), keys:"left", nutX:i => 192 + i * 7.2},
  bass:{w:420, h:450, nut:356, board:[170, 80], btn:[58, 362],
    body:"M172 356 L164 150 C162 104 176 76 210 72 C244 76 258 104 256 150 L248 356 Z",
    posts:[[186, 262], [184, 184], [236, 184], [234, 262]], keys:"side", nutX:i => 182 + i * 18.6}
};
// Keep the familiar standard shapes. Extra strings use the same neck and wood,
// with more posts on each side, or one more inline post on a seven-string electric.
function headstockFor(type, n) {
  const base = HEADSTOCKS[type];
  if (n === base.posts.length) return base;
  if (n === 12) {
    // Six courses, each with a smaller gap between its two individual strings.
    const posts = Array.from({length:n}, (_, i) => {
      const k = Math.min(i, n - 1 - i), x = 160 + k * 1.8;
      return [i < 6 ? x : base.w - x, 298 - k * 40];
    });
    return {...base, posts, keys:"side", btn:[44,376], nut:360, board:[160,100],
      nutX:i => 168 + Math.floor(i / 2) * 15.8 + i % 2 * 5,
      body:type === "electric" ? "M158 360 L139 86 Q138 66 163 58 L254 34 Q288 31 281 86 L262 360 Z"
        : "M158 360 L139 103 Q138 82 126 73 Q157 70 178 50 Q210 21 242 50 Q263 70 294 73 Q282 82 281 103 L262 360 Z"};
  }
  const inline = base.keys === "left", left = Math.ceil(n / 2);
  const posts = Array.from({length:n}, (_, i) => {
    if (inline) {
      const y = 300 - i * 230 / (n - 1);
      return [hsEdge(y) + 17, y];
    }
    const k = i < left ? i : n - 1 - i;
    const x = type === "bass" ? 183 + k : 178 + k * 2;
    return [i < left ? x : base.w - x, 274 - k * 144 / (left - 1)];
  });
  const [x,w] = base.board;
  return {...base, posts, nutX:i => x + 7 + i * (w - 14) / (n - 1)};
}
function headstockSvg(type, sel, S) {
  const n = S.posts.length, [bx, bw] = S.board;
  const wood = {classic:["#8a4a2a", "#6a3119", "#3e1a0c"], electric:["#f0c48c", "#e2ad72", "#c98f55"], bass:["#f2dcb4", "#e3c492", "#cfa772"]}[type];
  const id = "hs-" + type;
  let s = '<svg class="hs-svg" viewBox="0 0 ' + S.w + " " + S.h + '" aria-hidden="true"><defs>' +
    '<linearGradient id="' + id + '-w" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="' + wood[0] + '"/><stop offset=".55" stop-color="' + wood[1] + '"/><stop offset="1" stop-color="' + wood[2] + '"/></linearGradient>' +
    '<linearGradient id="' + id + '-fb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2519"/><stop offset=".55" stop-color="#2a1a11" stop-opacity=".85"/><stop offset="1" stop-color="#2a1a11" stop-opacity="0"/></linearGradient>' +
    '<linearGradient id="' + id + '-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset=".6" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
    '<mask id="' + id + '-m"><rect x="0" y="' + S.nut + '" width="' + S.w + '" height="' + (S.h - S.nut) + '" fill="url(#' + id + '-fade)"/><rect width="' + S.w + '" height="' + S.nut + '" fill="#fff"/></mask>' +
    '<radialGradient id="' + id + '-c" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#c9ced6"/><stop offset="1" stop-color="#5d6470"/></radialGradient>' +
    '<linearGradient id="' + id + '-k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fafbfd"/><stop offset=".35" stop-color="#dfe3e9"/><stop offset=".6" stop-color="#8f97a3"/><stop offset="1" stop-color="#e6e9ee"/></linearGradient>' +
    '<linearGradient id="' + id + '-kb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#55575e"/><stop offset=".45" stop-color="#1d1e22"/><stop offset="1" stop-color="#3a3c42"/></linearGradient>' +
    '<linearGradient id="' + id + '-sh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".3" stop-color="#fff" stop-opacity=".14"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
    '<filter id="' + id + '-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
    '</defs><g mask="url(#' + id + '-m)">';
  // fretboard with frets, fading out like the app
  s += '<rect x="' + bx + '" y="' + S.nut + '" width="' + bw + '" height="' + (S.h - S.nut) + '" fill="url(#' + id + '-fb)"/>';
  for (const f of [S.nut + 40, S.nut + 80]) s += '<rect x="' + bx + '" y="' + f + '" width="' + bw + '" height="2.5" fill="#d7dbe0" opacity=".8"/>';
  // tuner keys outside the face (drawn first so the face overlaps their shafts)
  S.posts.forEach(([px, py], i) => {
    if (S.keys === "left") {
      const ex = hsEdge(py);
      s += '<rect x="' + (ex - 22) + '" y="' + (py - 3) + '" width="22" height="6" fill="#9aa1ab"/>' +
        '<rect x="' + (ex - 34) + '" y="' + (py - 10) + '" width="16" height="20" rx="4" fill="url(#' + id + '-k)" stroke="#4b5160" stroke-width="1"/>';
    } else {
      const left = i < n / 2, ex = left ? px - 34 : px + 34, kw = type === "bass" ? 24 : 22, kh = type === "bass" ? 30 : 34;
      s += '<rect x="' + Math.min(px, ex) + '" y="' + (py - 3) + '" width="34" height="6" fill="#9aa1ab"/>' +
        '<rect x="' + (left ? ex - kw : ex) + '" y="' + (py - kh / 2) + '" width="' + kw + '" height="' + kh + '" rx="' + (type === "bass" ? 8 : 9) + '" fill="url(#' + id + (type === "bass" ? "-kb" : "-k") + ')" stroke="#3b404a" stroke-width="1"/>';
    }
  });
  // headstock face, binding and shine
  s += '<path d="' + S.body + '" fill="url(#' + id + '-w)"/>';
  if (type === "classic") s += '<path d="' + S.body + '" fill="none" stroke="#f3e6cc" stroke-width="4"/><path d="M210 300 C200 300 196 318 192 338 L228 338 C224 318 220 300 210 300 Z" fill="#1d0d07"/><circle cx="210" cy="312" r="2.2" fill="#b9a27a"/>';
  else s += '<path d="' + S.body + '" fill="none" stroke="#00000040" stroke-width="2"/>';
  s += '<path d="' + S.body + '" fill="url(#' + id + '-sh)"/>';
  if (S.keys === "left") s += '<rect x="206" y="176" width="14" height="9" rx="2" fill="url(#' + id + '-c)" stroke="#555" stroke-width=".8"/>';
  if (type === "bass") s += '<text x="210" y="112" text-anchor="middle" font-size="17" font-weight="800" fill="#5a3b1e" opacity=".55" font-family="Georgia,serif">DOOME</text>';
  // nut
  s += '<rect x="' + (bx - 2) + '" y="' + (S.nut - 5) + '" width="' + (bw + 4) + '" height="8" rx="2" fill="#f4eee2"/>';
  s += "</g>";
  // strings: dim, the chosen one lit up
  S.posts.forEach(([px, py], i) => {
    const gauge = n === 12 ? Math.floor(i / 2) : i * 5 / (n - 1);
    const pairedOctave = n === 12 && i < 8 && i % 2 === 0;
    const weight = type === "bass" ? 3.6 - gauge * .3 : type === "electric" ? 3 - gauge * .3 : 2.3 - gauge * .28;
    const x = S.nutX(i), w = (pairedOctave ? 1 : weight) * (i === sel ? 1.6 : 1);
    const d = "M" + x + " " + S.h + " L" + x + " " + S.nut + " L" + px + " " + py;
    if (i === sel) s += '<path class="hs-halo" d="' + d + '" stroke-width="' + (w * 4.5) + '" mask="url(#' + id + '-m)"/>';
    s += '<path class="hs-str' + (i === sel ? " on" : "") + '" d="' + d + '" stroke-width="' + w + '" mask="url(#' + id + '-m)"/>';
  });
  // posts on top of the strings
  S.posts.forEach(([px, py], i) => {
    s += '<circle cx="' + px + '" cy="' + py + '" r="' + (type === "bass" ? 9 : 8) + '" fill="url(#' + id + '-c)" stroke="#3b404a" stroke-width="1"/>' +
      '<circle cx="' + px + '" cy="' + py + '" r="3" fill="' + (i === sel ? "#fff" : "#6b7280") + '"/>';
  });
  return s + "</svg>";
}
// all three instruments side by side; tapping a peg picks that instrument and string
const TAB_ICONS = {
  classic:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 3l2 2-5.2 5.2"/><path d="M13.5 8.8c-2-1.4-4.6-1.1-6 .7-.6.8-.6 1.8-1.5 2.4-1.2.8-3 .9-3.6 2.3-.8 1.9.6 4.3 2.6 5.3 2 1 4.5.6 5.4-1.2.6-1.3.4-3 1.2-4.1.7-.9 1.7-.9 2.5-1.5 1.8-1.4 1.5-3.9-.6-5.9z"/><circle cx="9.5" cy="14.5" r="1.4"/></svg>',
  electric:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>',
  bass:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 2l2 2-6.5 6.5"/><path d="M14 9c-1.6-1.2-3.8-1-5 .4-.5.6-.4 1.6-1.2 2.1-1.3.9-3.3.6-4.3 2.2-1.1 1.8.2 4.6 2.4 5.6 2.2 1 4.8.2 5.5-1.8.4-1.2.1-2.7 1-3.6.7-.7 1.8-.6 2.5-1.2 1.5-1.3 1-3.3-.9-3.7z"/><path d="M7 17l2-2"/></svg>'};
const HS_ORDER = ["classic", "electric", "bass"], HS_NAMES = {classic:"Classic", electric:"Electric", bass:"Bass"};
function pickTunerString(type, index) {
  if (type !== guitar) { const select = $("tuner-guitar"); select.value = type; select.onchange?.(); }
  selectedString = index; tuneArmed = true; tuneHits = 0;
  renderStrings();
  playTunerNote(index);
}
// tapping anywhere on another guitar (its box or the guitar itself) switches to it
function switchTunerInstrument(type) {
  const keep = selectedString, select = $("tuner-guitar");
  select.value = type; select.onchange?.();
  selectedString = Math.min(keep, tunerNotes(type).length - 1);
  renderStrings();
}
function shapeHeadstock() {
  const row = $("hs-row");
  if (!row) return;
  row.replaceChildren(...[guitar].map(type => {
    const notes = tunerNotes(type), n = notes.length, S = headstockFor(type, n);
    const active = type === guitar, sel = active ? selectedString : -1;
    const rows = S.keys === "left" ? n : Math.ceil(n / 2);
    const box = el("div", {class:"headstock hs-inst" + (active ? " active" : ""), "data-shape":type,
      "data-strings":n, style:"aspect-ratio:" + S.w + " / " + S.h + ";--peg-rows:" + rows,
      role:active ? null : "button", tabindex:active ? null : "0", "aria-label":active ? null : tr("Chuyển sang") + " " + HS_NAMES[type],
      onclick:event => { if (!event.target.closest(".headstock-peg") && type !== guitar) switchTunerInstrument(type); },
      onkeydown:event => { if ((event.key === "Enter" || event.key === " ") && event.target === box && type !== guitar) { event.preventDefault(); switchTunerInstrument(type); } }});
    box.insertAdjacentHTML("afterbegin", headstockSvg(type, sel, S).replace(/id="hs-/g, 'id="hs' + type[0] + "-").replace(/url\(#hs-/g, "url(#hs" + type[0] + "-"));
    notes.forEach((note, i) => {
      const right = i >= rows, x = S.btn[right ? 1 : 0], pitch = tunerName(note);
      // Spread the touch targets out independently of the small metal posts.
      const k = right ? n - 1 - i : i;
      const y = rows >= 6 ? 100 * (1 - (k + .5) / rows) : 68 - k * (rows === 4 ? 19 : 22);
      box.append(el("button", {type:"button", class:"headstock-peg svg-peg", "aria-pressed":String(i === sel),
        "aria-label":HS_NAMES[type] + " · " + tr("Dây") + " " + (n - i) + " · " + pitch,
        style:`left:clamp(17px,${x / S.w * 100}%,100% - 17px);top:${y}%`, onclick:() => pickTunerString(type, i)},
        n === 12 && el("span", {class:"hs-number" + (right ? " right" : ""), "aria-hidden":"true", text:String(n - i)}),
        el("span", {html:accHtml(pitch.replace(/\d+$/, ""))}), el("sub", {text:pitch.match(/\d+$/)?.[0] || ""})));
    });
    if (active) box.append(el("span", {class:"hs-bubble", "aria-hidden":"true", style:"left:" + S.nutX(sel) / S.w * 100 + "%;top:" + (S.nut - 8) / S.h * 100 + "%",
      html:accHtml(tunerName(notes[sel]).replace(/\d+$/, ""))}));
    box.append(el("span", {class:"hs-name", text:HS_NAMES[type]}));
    return box;
  }));
  paintPegs();
}

// phones are used sideways: ask to turn the phone when it is held upright
(function rotateHint() {
  const box = el("div", {id:"rotate-hint", role:"alert"},
    el("div", {class:"rotate-phone", "aria-hidden":"true"}, el("i")),
    el("b", {id:"rotate-title", text:tr("Xoay ngang điện thoại nhé")}),
    el("small", {id:"rotate-sub", text:tr("DOOME dùng màn hình ngang để đàn, dây và nút đủ to.")}));
  document.body.append(box);
  const relabel = () => { $("rotate-title").textContent = tr("Xoay ngang điện thoại nhé"); $("rotate-sub").textContent = tr("DOOME dùng màn hình ngang để đàn, dây và nút đủ to."); };
  document.addEventListener("click", e => { if (e.target.closest("[data-lang], .set-lang, #lang")) setTimeout(relabel, 50); });
  addEventListener("orientationchange", () => setTimeout(resizeTool, 250));
})();

document.addEventListener("click", e => {
  const open = document.querySelector("#tuner-help .tune-more[open]");
  if (open && !e.composedPath().includes(open) && e.target.isConnected) open.open = false;
});
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  const open = document.querySelector("#tuner-help .tune-more[open]");
  if (open) open.open = false;
});

// a soft two-note chime when the string has held in tune (mic), plus a buzz on phones
function inTuneChime() {
  if (!volumeLevel()) return;
  soundContext();
  const now = context.currentTime;
  [[1318.5, 0], [1975.5, .11]].forEach(([hz, delay]) => {
    const osc = context.createOscillator(), over = context.createOscillator(), g = context.createGain();
    osc.type = "sine"; osc.frequency.value = hz; over.type = "sine"; over.frequency.value = hz * 2;
    const og = context.createGain(); og.gain.value = .25;
    g.gain.setValueAtTime(0, now + delay);
    g.gain.linearRampToValueAtTime(.18 * volumeLevel(), now + delay + .008);
    g.gain.exponentialRampToValueAtTime(.0005, now + delay + .55);
    osc.connect(g); over.connect(og).connect(g); g.connect(context.destination);
    osc.start(now + delay); over.start(now + delay); osc.stop(now + delay + .6); over.stop(now + delay + .6);
  });
  if (opt.haptic && navigator.vibrate) navigator.vibrate([30, 40, 30]);
  const meter = $("tune-meter");
  if (meter) { meter.classList.remove("chime"); void meter.offsetWidth; meter.classList.add("chime"); }
}

// ----- microphone settings: some phones and laptops record very quietly -----
const MIC_SENS = {low:.02, normal:.012, high:.006, max:.003};
// bass strings sound about 3× quieter into a phone/laptop mic than an acoustic, so bass gets extra boost
const INSTRUMENT_BOOST = {classic:1, electric:1, bass:1};   // same for every instrument; use Settings → Micro to boost
const effectiveMicGain = () => (opt.micGain || 1) * (INSTRUMENT_BOOST[guitar] || 1);
function micThreshold() { return MIC_SENS[opt.micSens] ?? .012; }
// Use the same scale for the tuner, its quick panel and the device check.
function readMicLevel(analyser, data) {
  analyser.getFloatTimeDomainData(data);
  let sum = 0;
  for (const value of data) sum += value * value;
  const rms = Math.sqrt(sum / data.length);
  return {percent:Math.min(100, rms / .12 * 100), clear:rms >= micThreshold()};
}
function refreshMicGain() { if (typeof context !== "undefined" && context) micGainNodes.forEach(g => g.gain.setTargetAtTime(effectiveMicGain(), context.currentTime, .05)); }
function micConstraints() {
  const audio = {autoGainControl:!!opt.micAgc, echoCancellation:false, noiseSuppression:false};
  if (opt.micDevice) audio.deviceId = {exact:opt.micDevice};
  return {audio};
}
// boost node sits between the microphone and the analyser; returns something with connect/disconnect
let micGainNodes = new Set();
function micBoost(source) {
  const gain = context.createGain();
  gain.gain.value = effectiveMicGain();
  source.connect(gain);
  micGainNodes.add(gain);
  return {connect:node => gain.connect(node), disconnect:() => { try { source.disconnect(); gain.disconnect(); } catch {} micGainNodes.delete(gain); }};
}
function setMicGain(value) {
  opt.micGain = value; preferences.save("options", opt);
  refreshMicGain();
}
function restartTunerMic() {
  if (typeof stream !== "undefined" && stream) { stopMic(); setTimeout(() => $("microphone").click(), 80); }
}
let micTest = null;
function stopMicTest() {
  if (!micTest) return;
  cancelAnimationFrame(micTest.raf);
  micTest.source.disconnect(); micTest.stream.getTracks().forEach(t => t.stop());
  micTest = null;
}
async function startMicTest(bar, label, button) {
  if (micTest) { stopMicTest(); bar.style.width = "0%"; label.textContent = ""; button.textContent = tr("Thử mic"); return; }
  try {
    soundContext();
    const s = await navigator.mediaDevices.getUserMedia(micConstraints());
    if (!$("tool-settings").open || !bar.isConnected || micTest) {
      s.getTracks().forEach(track => track.stop());
      return;
    }
    const analyser = context.createAnalyser(); analyser.fftSize = 2048;
    const source = micBoost(context.createMediaStreamSource(s)); source.connect(analyser);
    micTest = {stream:s, source, analyser, raf:0, bar, label, button};
    button.textContent = tr("Dừng thử");
    const data = new Float32Array(analyser.fftSize);
    const tick = () => {
      if (!micTest) return;
      const {percent,clear} = readMicLevel(analyser, data);
      micTest.bar.style.width = percent + "%";
      micTest.bar.classList.toggle("ok", clear);
      micTest.label.textContent = clear ? tr("Nghe rõ") : tr("Nhỏ quá, gảy mạnh hơn hoặc tăng độ nhạy");
      micTest.raf = requestAnimationFrame(tick);
    };
    tick();
    // fill in device names once permission is given
    renderMicDevices();
  } catch { label.textContent = tr("Chưa mở được mic. Kiểm tra quyền trình duyệt hoặc mở file qua localhost."); }
}
async function renderMicDevices() {
  const select = $("mic-device");
  if (!select || !navigator.mediaDevices?.enumerateDevices) return;
  const devices = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === "audioinput");
  select.replaceChildren(el("option", {value:"", text:tr("Mic mặc định")}),
    ...devices.filter(d => d.deviceId && d.deviceId !== "default").map((d, i) => el("option", {value:d.deviceId, selected:d.deviceId === opt.micDevice ? "" : null, text:d.label || tr("Mic") + " " + (i + 1)})));
}
function micSettingsRows() {
  const seg = (key, choices, onPick) => el("div", {class:"set-seg", role:"radiogroup"}, ...choices.map(([value, text]) =>
    el("button", {type:"button", role:"radio", "aria-checked":String(opt[key] === value), text:tr(text), onclick:() => onPick(value)})));
  const bar = el("i"), label = el("small", {class:"mic-test-label"}), testBtn = el("button", {type:"button", class:"set-try", text:tr(micTest ? "Dừng thử" : "Thử mic")});
  testBtn.onclick = () => startMicTest(bar, label, testBtn);
  if (micTest) Object.assign(micTest, {bar, label, button:testBtn});   // the pane was redrawn: keep the live test on the new bar
  const device = el("select", {id:"mic-device", "aria-label":tr("Chọn mic"), onchange:e => { opt.micDevice = e.target.value; preferences.save("options", opt); stopMicTest(); restartTunerMic(); }},
    el("option", {value:"", text:tr("Mic mặc định")}));
  setTimeout(renderMicDevices, 0);
  return [
    el("h3", {class:"set-sub", text:"🎙 " + tr("Micro")}),
    optRow("Chọn mic", "Dùng khi máy có nhiều mic (tai nghe, mic rời).", device),
    optRow("Tăng âm lượng mic", "Máy thu nhỏ thì tăng lên. Lớn quá có thể nghe nhầm tiếng ồn.",
      seg("micGain", [[1, "×1"], [2, "×2"], [3, "×3"], [4, "×4"]], v => { setMicGain(v); renderOptions(); })),
    optRow("Độ nhạy", "Nhạy cao thì bắt được tiếng gảy nhỏ, nhưng dễ dính tiếng ồn xung quanh.",
      seg("micSens", [["low", "Thấp"], ["normal", "Vừa"], ["high", "Cao"], ["max", "Rất cao"]], v => { opt.micSens = v; preferences.save("options", opt); renderOptions(); })),
    optRow("Tự cân âm lượng (AGC)", "Trình duyệt tự khuếch đại mic. Bật nếu đã tăng mà vẫn nhỏ.",
      el("button", {type:"button", class:"set-switch", role:"switch", "aria-checked":String(!!opt.micAgc), "aria-label":tr("Tự cân âm lượng (AGC)"),
        onclick:() => { opt.micAgc = !opt.micAgc; preferences.save("options", opt); stopMicTest(); restartTunerMic(); renderOptions(); }}, el("i"))),
    optRow("Thử mic", "Gảy một dây: thanh xanh là máy nghe đủ rõ.", el("div", {class:"mic-test"},
      el("div", {class:"mic-meter"}, el("span", {class:"mic-bar"}, bar), label), testBtn))];
}
addEventListener("hashchange", () => { if (activePage !== "settings") stopMicTest(); });

// quick mic settings right in the tuner, with a live level bar
let micQuickRaf = 0;
function micQuickPanel() {
  const seg = (key, choices, pick) => el("div", {class:"set-seg mq-seg", role:"radiogroup"}, ...choices.map(([value, text]) =>
    el("button", {type:"button", role:"radio", "aria-checked":String(opt[key] === value), text:tr(text), onclick:() => { pick(value); renderMicQuick(); }})));
  const bar = el("i"), state = el("small", {class:"mq-state"});
  const box = el("div", {class:"mq-body"},
    el("button", {type:"button", class:"mq-x", "aria-label":tr("Đóng"), text:"✕", onclick:e => { e.target.closest("details").open = false; }}),
    el("b", {class:"mq-title", text:"🎙 " + tr("Micro")}),
    el("div", {class:"mq-row"}, el("span", {text:tr("Tăng âm lượng mic")}),
      seg("micGain", [[1, "×1"], [2, "×2"], [3, "×3"], [4, "×4"]], v => setMicGain(v))),
    el("div", {class:"mq-row"}, el("span", {text:tr("Độ nhạy")}),
      seg("micSens", [["low", "Thấp"], ["normal", "Vừa"], ["high", "Cao"], ["max", "Rất cao"]], v => { opt.micSens = v; preferences.save("options", opt); })),
    el("div", {class:"mq-level"}, el("span", {class:"mic-bar"}, bar), state),
    el("button", {class:"mq-more", type:"button", onclick:() => {
      const quick = box.closest("details");
      quick.open = false;
      $("tuner-settings").click();
    }, text:tr("Thêm cài đặt mic") + " →"}));
  cancelAnimationFrame(micQuickRaf);
  const data = new Float32Array(2048);
  const tick = () => {
    if (!box.isConnected) return;
    const live = typeof stream !== "undefined" && stream && analyser ? analyser : micTest?.analyser;
    if (live) {
      const {percent,clear} = readMicLevel(live, data);
      bar.style.width = percent + "%";
      bar.classList.toggle("ok", clear);
      state.textContent = clear ? tr("Nghe rõ") : tr("Nhỏ quá, gảy mạnh hơn hoặc tăng độ nhạy");
    } else { bar.style.width = "0%"; state.textContent = tr("Đang mở mic…"); }
    micQuickRaf = requestAnimationFrame(tick);
  };
  micQuickRaf = requestAnimationFrame(tick);   // start once the panel is on the page
  return box;
}
function renderMicQuick() {
  const sheet = document.querySelector("#tuner .mic-quick");
  if (sheet) sheet.querySelector(".mq-body")?.replaceWith(micQuickPanel());
}
function ensureMicQuick() {
  const actions = $("reference")?.parentElement;
  if (!actions || actions.querySelector(".mic-quick")) return;
  const sheet = el("details", {class:"mic-quick"},
    el("summary", {class:"mq-btn", title:tr("Thử mic và chỉnh độ nhạy")},
      el("span", {class:"mq-ico", html:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>'}), el("b", {text:tr("Thử mic")})),
    el("div", {class:"mq-body"}));
  sheet.addEventListener("toggle", async () => {
    if (sheet.open) {
      renderMicQuick();
      const tunerOn = typeof stream !== "undefined" && stream;
      if (!tunerOn && !micTest) {
        try {
          soundContext();
          const s = await navigator.mediaDevices.getUserMedia(micConstraints());
          if (!sheet.open) { s.getTracks().forEach(tr => tr.stop()); return; }
          const a = context.createAnalyser(); a.fftSize = 2048;
          const src = micBoost(context.createMediaStreamSource(s)); src.connect(a);
          micTest = {stream:s, source:src, analyser:a, raf:0, bar:el("i"), label:el("small"), button:el("button")};
        } catch { const st = sheet.querySelector(".mq-state"); if (st) st.textContent = tr("Chưa mở được mic. Kiểm tra quyền trình duyệt hoặc mở file qua localhost."); }
      }
    } else { cancelAnimationFrame(micQuickRaf); stopMicTest(); }
  });
  actions.append(sheet);
}
document.addEventListener("click", e => {
  const open = document.querySelector("#tuner .mic-quick[open]");
  // composedPath still holds the panel even when the clicked button was just redrawn
  if (open && !e.composedPath().includes(open) && e.target.isConnected && !e.target.closest("#microphone, #reference")) open.open = false;
});

// Tempo and Speed Trainer share press-and-hold controls.
(function holdToRepeat() {
  for (const button of document.querySelectorAll("#tempo-controls [data-bpm-delta], #speed [data-speed-nudge]")) {
    const step = Number(button.dataset.bpmDelta ?? button.dataset.speedNudge);
    const adjust = () => {
      if (button.disabled) return;
      if (button.hasAttribute("data-speed-nudge")) setSpeedBpm(currentSpeedBpm() + step);
      else setBpm(clampBpm(bpm.value) + step);
    };
    let delay = 0, repeat = 0, held = false;
    const stop = () => { clearTimeout(delay); clearTimeout(repeat); };
    button.onclick = event => {
      if (!held || event.detail === 0) adjust();
      held = false;
    };
    button.addEventListener("pointerdown", event => {
      if (event.button !== 0 || !event.isPrimary) return;
      stop(); held = false;
      delay = setTimeout(() => {
        held = true;
        let ticks = 0;
        const run = () => {
          adjust();
          if (button.disabled) return;
          ticks++;
          repeat = setTimeout(run, ticks <= 6 ? 160 : ticks <= 16 ? 90 : 55);
        };
        run();
      }, 380);
    });
    for (const type of ["pointerup", "pointerleave", "pointercancel", "blur"]) button.addEventListener(type, stop);
    window.addEventListener("blur", stop);
    window.addEventListener("hashchange", stop);
    button.addEventListener("contextmenu", event => event.preventDefault());
  }
})();

// ===== Chord page: a chord handbook for every guitarist, plus the hand-tracking camera =====
const CHORD_BOOK = {
  C:[[null, 3, 2, 0, 1, 0], [0, 3, 2, 0, 1, 0]], D:[[null, null, 0, 2, 3, 2], [0, 0, 0, 1, 3, 2]], E:[[0, 2, 2, 1, 0, 0], [0, 2, 3, 1, 0, 0]],
  F:[[null, null, 3, 2, 1, 1], [0, 0, 3, 2, 1, 1]], G:[[3, 2, 0, 0, 0, 3], [2, 1, 0, 0, 0, 3]], A:[[null, 0, 2, 2, 2, 0], [0, 0, 1, 2, 3, 0]],
  Am:[[null, 0, 2, 2, 1, 0], [0, 0, 2, 3, 1, 0]], Dm:[[null, null, 0, 2, 3, 1], [0, 0, 0, 2, 3, 1]], Em:[[0, 2, 2, 0, 0, 0], [0, 2, 3, 0, 0, 0]],
  Bm:[[null, 2, 4, 4, 3, 2], [0, 1, 3, 4, 2, 1]], "F#m":[[2, 4, 4, 2, 2, 2], [1, 3, 4, 1, 1, 1]],
  C7:[[null, 3, 2, 3, 1, 0], [0, 3, 2, 4, 1, 0]], D7:[[null, null, 0, 2, 1, 2], [0, 0, 0, 2, 1, 3]], E7:[[0, 2, 0, 1, 0, 0], [0, 2, 0, 1, 0, 0]],
  G7:[[3, 2, 0, 0, 0, 1], [3, 2, 0, 0, 0, 1]], A7:[[null, 0, 2, 0, 2, 0], [0, 0, 2, 0, 3, 0]], B7:[[null, 2, 1, 2, 0, 2], [0, 2, 1, 3, 0, 4]],
  Am7:[[null, 0, 2, 0, 1, 0], [0, 0, 2, 0, 1, 0]], Em7:[[0, 2, 0, 0, 0, 0], [0, 2, 0, 0, 0, 0]], Dm7:[[null, null, 0, 2, 1, 1], [0, 0, 0, 2, 1, 1]],
  Cmaj7:[[null, 3, 2, 0, 0, 0], [0, 3, 2, 0, 0, 0]], Fmaj7:[[null, null, 3, 2, 1, 0], [0, 0, 3, 2, 1, 0]],
  Dsus2:[[null, null, 0, 2, 3, 0], [0, 0, 0, 1, 3, 0]], Dsus4:[[null, null, 0, 2, 3, 3], [0, 0, 0, 1, 3, 4]],
  Asus2:[[null, 0, 2, 2, 0, 0], [0, 0, 1, 2, 0, 0]], Asus4:[[null, 0, 2, 2, 3, 0], [0, 0, 1, 2, 4, 0]], Esus4:[[0, 2, 2, 2, 0, 0], [0, 2, 3, 4, 0, 0]],
  F5:[[1, 3, 3, null, null, null], [1, 3, 4, 0, 0, 0]], B5:[[null, 2, 4, 4, null, null], [0, 1, 3, 4, 0, 0]]
};
// smaller shapes for chords that need a barre or a big stretch
const EASY_SHAPES = {Bm:{frets:[null, null, 4, 4, 3, 2], fingers:[0, 0, 3, 4, 2, 1]}, "F#m":{frets:[null, null, 4, 2, 2, 2], fingers:[0, 0, 3, 1, 1, 1]},
  G:{frets:[null, null, 0, 0, 0, 3], fingers:[0, 0, 0, 0, 0, 3]}, C:{frets:[null, null, 2, 0, 1, 0], fingers:[0, 0, 2, 0, 1, 0]},
  B7:{frets:[null, 2, 1, 2, null, null], fingers:[0, 2, 1, 3, 0, 0]}, F5:{frets:[1, 3, null, null, null, null], fingers:[1, 3, 0, 0, 0, 0]}};
const easyOn = new Set();
function withShape(name, fn) {
  const full = CHORD_INFO[name];
  if (easyOn.has(name) && EASY_SHAPES[name]) CHORD_INFO[name] = {...full, ...EASY_SHAPES[name]};
  try { return fn(); } finally { CHORD_INFO[name] = full; }
}
const ROOT_COLORS = {C:"#c85a66", D:"#d9a52e", E:"#2f9a8f", F:"#b0604a", G:"#c46aa8", A:"#d0763a", B:"#4f76c6"};
for (const [name, [frets, fingers]] of Object.entries(CHORD_BOOK)) if (!CHORD_INFO[name]) CHORD_INFO[name] = {frets, fingers, color:ROOT_COLORS[name[0]]};
const CHORD_TYPES = [["all", "Tất cả"], ["major", "Trưởng"], ["minor", "Thứ"], ["seven", "Hợp âm 7"], ["sus", "Sus"], ["power", "Power chord"]];
const chordType = name => { const q = name.replace(/^[A-G]#?/, ""); return q === "" ? "major" : q === "m" ? "minor" : q === "5" ? "power" : q.startsWith("sus") ? "sus" : q.includes("7") ? "seven" : "other"; };
const ROOT_VI = {C:"Đô", D:"Rê", E:"Mi", F:"Fa", G:"Sol", A:"La", B:"Si"};
function chordLongName(name) {
  const root = name.match(/^[A-G]#?/)[0], q = name.slice(root.length), en = language === "en";
  const r = en ? root.replace("#", "♯") : ROOT_VI[root[0]] + (root[1] ? " thăng" : "");
  const quality = en ? {"":"major", m:"minor", 7:"dominant 7", m7:"minor 7", maj7:"major 7", sus2:"sus2", sus4:"sus4", dim:"diminished", 5:"power chord"}[q]
    : {"":"trưởng", m:"thứ", 7:"bảy", m7:"thứ bảy", maj7:"trưởng bảy", sus2:"sus2", sus4:"sus4", dim:"giảm", 5:"(power chord)"}[q];
  return r + " " + quality;
}
const chordPitches = name => withShape(name, () => CHORD_INFO[name].frets.map((f, i) => f === null ? null : OPEN_STRINGS[i] + f).filter(p => p !== null));
// spell each chord tone from the root (C7 has B♭, not A♯; E has G♯)
const LETTERS = "CDEFGAB", NATURAL = {C:0, D:2, E:4, F:5, G:7, A:9, B:11};
function spellTone(rootName, pc) {
  const r = rootName[0], rootPc = (NATURAL[r] + (rootName[1] === "#" ? 1 : 0)) % 12, interval = (pc - rootPc + 12) % 12;
  const steps = {0:0, 2:1, 3:2, 4:2, 5:3, 7:4, 9:5, 10:6, 11:6}[interval] ?? 0, letter = LETTERS[(LETTERS.indexOf(r) + steps) % 7];
  let acc = (pc - NATURAL[letter] + 12) % 12; if (acc > 6) acc -= 12;
  const sign = acc === 1 ? "♯" : acc === -1 ? "♭" : "";
  if (opt.names === "solfege") return (language === "en" ? {C:"Do", D:"Re", E:"Mi", F:"Fa", G:"Sol", A:"La", B:"Si"}[letter] : ROOT_VI[letter]) + sign;
  return letter + sign;
}
function chordNoteNames(name) {
  const root = name.match(/^[A-G]#?/)[0], seen = [];
  for (const p of chordPitches(name)) { const label = spellTone(root, p % 12); if (!seen.includes(label)) seen.push(label); }
  return seen.join(" · ");
}
const PROGRESSIONS = {
  "Vòng pop": ["C", "G", "Am", "F"],
  "Vòng ballad": ["Am", "F", "C", "G"],
  "Vòng Sol": ["G", "D", "Em", "C"],
  "Vòng thập niên 50": ["C", "Am", "F", "G"],
  "Riff rock": ["E5", "G5", "A5", "C5"]
};
const CHORD_PAGE = 9;
let chordRoot = "all", chordKind = "all", chordTab = "chords", chordIdx = 0;
function chordList() {
  return Object.keys(CHORD_INFO).filter(name => !CHORD_INFO[name].gen && (chordRoot === "all" || name[0] === chordRoot) && (chordKind === "all" || chordType(name) === chordKind))
    .sort((a, b) => "CDEFGAB".indexOf(a[0]) - "CDEFGAB".indexOf(b[0]) || a.length - b.length || a.localeCompare(b));
}
function strumChord(name) { if (guitar === "bass") { bassPlay(name); return; } soundContext(); withShape(name, () => playItem(name)); }
function arpChord(name) {
  if (guitar === "bass") { bassPlay(name, true); return; }
  soundContext();
  hushAll();
  const volume = volumeLevel(), step = 30 / (110 * opt.arpRate * opt.speed);
  let at = context.currentTime + .15;
  if (!volume) return;
  for (const midi of chordPitches(name)) {
    playPluck(midi, at, .7 * volume, step * .9);
    at += step;
  }
}
function chordStep(dir) {
  if (chordPreset?.sheet && chordTab === "chords") return stepSheetChordPage(dir);
  if (chordPreset && chordTab === "chords") return;
  if (chordTab === "chords") { const n = Math.ceil(chordList().length / CHORD_PAGE); if (n) chordIdx = (chordIdx + dir + n) % n; }
  else return;
  renderChords(dir);
}
function pageFlipper(body, count, index) {
  let x0 = null;
  const stage = el("div", {class:"flip-grid"}, body);
  stage.addEventListener("pointerdown", e => { x0 = e.clientX; });
  stage.addEventListener("pointerup", e => { if (x0 !== null && Math.abs(e.clientX - x0) > 50) chordStep(e.clientX < x0 ? 1 : -1); x0 = null; });
  return el("div", {class:"flip"}, el("div", {class:"flip-nav"}, el("p", {class:"chord-hint", text:tr("Bấm vào hợp âm để nghe quạt, 🎵 để nghe rải.")}),
    el("button", {type:"button", class:"flip-arrow prev", "aria-label":tr("Trước"), text:"‹", disabled:count < 2 ? "" : null, onclick:() => chordStep(-1)}),
    el("p", {class:"flip-count", "aria-live":"polite", text:tr("Trang") + " " + (index + 1) + " / " + count}),
    el("button", {type:"button", class:"flip-arrow next", "aria-label":tr("Tiếp"), text:"›", disabled:count < 2 ? "" : null, onclick:() => chordStep(1)})), stage);
}
// bigger marks for the chord page: ×, ○, finger numbers and string numbers
const bigMarks = svg => svg.replace(/font-size="13"/g, 'font-size="17"').replace(/font-size="12"/g, 'font-size="14"').replace(/font-size="10"/g, 'font-size="12.5"')
  .replace(/font-size="11"/g, 'font-size="13"').replace(/r="9"/g, 'r="10"').replace(/r="5" fill="none" stroke="#2f7463" stroke-width="2"/g, 'r="6" fill="none" stroke="#2f7463" stroke-width="2.4"');
function chordTile(name) {
  const easy = EASY_SHAPES[name], on = easyOn.has(name);
  return el("div", {class:"chord-tile" + (on ? " easy" : ""), style:"--c:" + CHORD_INFO[name].color},
    el("div", {class:"chord-tile-head"}, el("b", {text:name}),
      easy || guitar === "bass" ? el("button", {type:"button", class:"chord-easy", "aria-pressed":String(on), title:tr(on ? "Thế chuẩn" : "Thế dễ") + " · " + tr("Thế bấm gọn hơn cho tay nhỏ"),
        "aria-label":tr(on ? "Thế chuẩn" : "Thế dễ") + " " + name, text:"🤏", onclick:() => { on ? easyOn.delete(name) : easyOn.add(name); renderChords(); }}) : "",
      el("button", {type:"button", class:"chord-tile-arp", "aria-label":tr("Rải") + " " + name, title:tr("Rải"), text:"🎵", onclick:() => arpChord(name)})),
    el("button", {type:"button", class:"chord-tile-main", title:chordLongName(name) + " · " + chordNoteNames(name), "aria-label":tr("Quạt") + " " + name + ", " + chordLongName(name), onclick:() => strumChord(name)},
      el("span", {class:"chord-tile-dia", html:bigMarks(guitar === "bass" ? bassDiagram(name, on) : withShape(name, () => chordDiagram(name)))})));
}
// ===== Songbook: paste or photograph a song with chords, then read it with chords over the lyrics =====
// Songs pasted by the player stay in this browser only. The built-in samples are public-domain songs.
const SB_NOTES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
const SB_PC = {C:0, D:2, E:4, F:5, G:7, A:9, B:11};
const SB_CHORD_RE = /^([A-G])([#b♯♭]?)((?:maj|min|m|M|dim|aug|sus|add|°|\+)?[0-9]*(?:sus[24]?|add[0-9]+|maj[0-9]+|[b#♭♯][0-9]+|\([^)]*\))*)(?:\/([A-G])([#b♯♭]?))?$/;
function sbParseChord(token) {
  const m = String(token).trim().match(SB_CHORD_RE);
  if (!m) return null;
  const acc = s => s === "#" || s === "♯" ? 1 : s === "b" || s === "♭" ? -1 : 0;
  return {root:(SB_PC[m[1]] + acc(m[2]) + 12) % 12, suffix:m[3].replace(/^min/, "m").replace(/^M(?=aj|$)/, "maj"),
    bass:m[4] ? (SB_PC[m[4]] + acc(m[5]) + 12) % 12 : null};
}
const sbIsChord = token => !!sbParseChord(token);
function sbName(pc, minorish) {
  // black keys: sharps for minor chords (C#m, F#m, G#m), flats otherwise (Bb, Eb, Ab), F# stays F#
  const sharp = {1:"C#", 3:minorish ? "D#" : "Eb", 6:"F#", 8:minorish ? "G#" : "Ab", 10:minorish ? "A#" : "Bb"};
  return sharp[pc] || SB_NOTES[pc];
}
function sbChordName(c, shift = 0) {
  const root = (c.root + shift + 120) % 12, minor = /^m(?!aj)/.test(c.suffix);
  return sbName(root, minor) + c.suffix + (c.bass === null ? "" : "/" + sbName((c.bass + shift + 120) % 12, false));
}
// simplify: drop slash basses and colour tones a beginner does not need
function sbSimplify(name) {
  const c = sbParseChord(name);
  if (!c) return name;
  let s = c.suffix;
  if (/^m(?!aj)/.test(s)) s = /^m7$/.test(s) ? "m7" : "m";
  else if (/^(maj7|7|sus2|sus4|5|dim|aug)$/.test(s)) s = s;
  else if (/^(9|11|13)/.test(s)) s = "7";
  else s = "";
  const out = sbName(c.root, s.startsWith("m") && !s.startsWith("maj")) + s;
  return CHORD_INFO[out] || sbShapeFor(out) ? out : sbName(c.root, s.startsWith("m")) + (s.startsWith("m") && !s.startsWith("maj") ? "m" : "");
}

// any chord the library lacks gets a movable barre shape (E shape or A shape)
const SB_SHAPES = {
  E:{"":[[0,2,2,1,0,0],[1,3,4,2,1,1]], m:[[0,2,2,0,0,0],[1,3,4,1,1,1]], 7:[[0,2,0,1,0,0],[1,3,1,2,1,1]], m7:[[0,2,0,0,0,0],[1,3,1,1,1,1]],
     maj7:[[0,null,1,1,0,null],[1,0,3,4,2,0]], 5:[[0,2,2,null,null,null],[1,3,4,0,0,0]], sus4:[[0,2,2,2,0,0],[1,2,3,4,1,1]]},
  A:{"":[[null,0,2,2,2,0],[0,1,2,3,4,1]], m:[[null,0,2,2,1,0],[0,1,3,4,2,1]], 7:[[null,0,2,0,2,0],[0,1,3,1,4,1]], m7:[[null,0,2,0,1,0],[0,1,3,1,2,1]],
     maj7:[[null,0,2,1,2,0],[0,1,3,2,4,1]], 5:[[null,0,2,2,null,null],[0,1,3,4,0,0]], sus4:[[null,0,2,2,3,0],[0,1,2,3,4,1]], sus2:[[null,0,2,2,0,0],[0,1,3,4,1,1]],
     dim:[[null,0,1,2,1,null],[0,1,2,4,3,0]]}
};
function sbShapeFor(name) {
  const c = sbParseChord(name);
  if (!c) return null;
  const kind = c.suffix === "min" ? "m" : c.suffix;
  let best = null;
  for (const [string, open] of [["E", 4], ["A", 9]]) {
    const shape = SB_SHAPES[string][kind];
    if (!shape) continue;
    let fret = (c.root - open + 12) % 12;
    if (fret === 0) fret = 12;
    if (!best || fret < best.fret) best = {fret, frets:shape[0].map(f => f === null ? null : f + fret), fingers:shape[1]};
  }
  return best;
}
// the name the chord library knows: exact, the other spelling (A# = Bb), or a generated barre shape
function sbLibraryName(name) {
  if (CHORD_INFO[name]) return name;
  const c = sbParseChord(name);
  if (!c) return null;
  const minor = /^m(?!aj)/.test(c.suffix);
  for (const spelling of [sbName(c.root, minor) + c.suffix, sbName(c.root, !minor) + c.suffix, SB_NOTES[c.root] + c.suffix])
    if (CHORD_INFO[spelling]) return spelling;
  const plain = c.bass === null ? name : sbName(c.root, minor) + c.suffix;
  if (CHORD_INFO[plain]) return plain;
  const shape = sbShapeFor(plain);
  if (shape) { CHORD_INFO[plain] = {frets:shape.frets, fingers:shape.fingers, color:ROOT_COLORS[plain[0]] || "#6b4cf5", gen:true}; return plain; }
  const triad = sbName(c.root, minor) + (minor ? "m" : "");
  return CHORD_INFO[triad] ? triad : sbLibraryName(triad) ;
}

// ----- parsing: two common ways people write chords -----
// 1) chords on their own line above the lyrics (Ultimate Guitar)   2) chords inline in brackets: [C]Hôm nay (Hợp Âm Chuẩn)
const sbIsChordLine = line => { const t = line.trim().split(/\s+/).filter(Boolean); return t.length > 0 && t.every(w => sbIsChord(w.replace(/[|.,]/g, "")) || /^[|/.\-x×%]+$/.test(w)) && t.some(w => sbIsChord(w.replace(/[|.,]/g, ""))); };
const sbIsHeading = line => /^\s*\[?\s*(intro|verse|chorus|bridge|outro|pre[- ]?chorus|interlude|solo|điệp khúc|đk|phiên khúc|pk|đoạn \d+|lời \d+|ending|kết)\s*\d*\s*\]?\s*:?\s*$/i.test(line);
function sbParse(text) {
  const lines = String(text).replace(/\r/g, "").replace(/\t/g, "    ").split("\n");
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].replace(/\s+$/, "");
    if (!line.trim()) { if (out.length && out[out.length - 1].type !== "gap") out.push({type:"gap"}); continue; }
    if (sbIsHeading(line)) { out.push({type:"head", text:line.trim().replace(/^\[|\]?:?$/g, "").replace(/\]$/, "")}); continue; }
    if (/\[[^\]]+\]/.test(line) && [...line.matchAll(/\[([^\]]+)\]/g)].some(m => sbIsChord(m[1]))) {
      const segs = [];
      let rest = line, m;
      const first = rest.indexOf("[");
      if (first > 0) segs.push({chord:"", text:rest.slice(0, first)}), rest = rest.slice(first);
      const re = /\[([^\]]+)\]([^\[]*)/g;
      while ((m = re.exec(rest))) {
        if (sbIsChord(m[1])) segs.push({chord:m[1].trim(), text:m[2]});
        else if (segs.length) segs[segs.length - 1].text += "[" + m[1] + "]" + m[2];
        else segs.push({chord:"", text:"[" + m[1] + "]" + m[2]});
      }
      out.push({type:"line", segs});
      continue;
    }
    if (sbIsChordLine(line)) {
      const chords = [...line.matchAll(/\S+/g)].map(m => ({col:m.index, name:m[0].replace(/[|,]/g, "")})).filter(c => sbIsChord(c.name));
      const next = lines[i + 1];
      if (next !== undefined && next.trim() && !sbIsChordLine(next) && !sbIsHeading(next)) {
        let lyric = next.replace(/\s+$/, "");
        const width = Math.max(lyric.length, chords[chords.length - 1].col + 1);
        lyric = lyric.padEnd(width, " ");
        const segs = [];
        if (chords[0].col > 0) segs.push({chord:"", text:lyric.slice(0, chords[0].col)});
        chords.forEach((c, k) => segs.push({chord:c.name, text:lyric.slice(c.col, k + 1 < chords.length ? chords[k + 1].col : undefined)}));
        segs.forEach(s => { s.text = s.text.replace(/ +$/, " "); });
        out.push({type:"line", segs});
        i++;
      } else out.push({type:"line", segs:chords.map(c => ({chord:c.name, text:""})), chordsOnly:true});
      continue;
    }
    out.push({type:"line", segs:[{chord:"", text:line}]});
  }
  while (out.length && out[out.length - 1].type === "gap") out.pop();
  return out;
}
const sbChordsIn = parsed => [...new Set(parsed.flatMap(l => l.segs ? l.segs.map(s => s.chord).filter(Boolean) : []))];

// ----- capo: find the fret that turns the song into easy open shapes -----
const SB_EASY = new Set(["C", "F", "D", "E", "G", "A", "Am", "Em", "Dm", "C7", "D7", "E7", "G7", "A7", "B7", "Am7", "Em7", "Dm7", "Cmaj7", "Fmaj7", "Dsus2", "Dsus4", "Asus2", "Asus4", "Esus4", "E5", "A5", "D5"]);
function sbCapoAdvice(chords, shift) {
  const score = capo => chords.reduce((sum, name) => { const c = sbParseChord(name); return sum + (c && SB_EASY.has(sbSimplify(sbChordName(c, shift - capo)).replace(/\/.*/, "")) ? 1 : 0); }, 0);
  let best = 0, bestScore = score(0);
  for (let capo = 1; capo <= 7; capo++) { const s = score(capo); if (s > bestScore) { best = capo; bestScore = s; } }
  return {capo:best, easy:bestScore, total:chords.length, now:score(0)};
}


// ----- an easier shape for every chord: fewest fingers, frets 0–4, on 2–4 neighbouring strings, root at the bottom -----
(function sbMakeEasyShapes() {
  for (const [name, info] of Object.entries(CHORD_INFO)) {
    if (EASY_SHAPES[name] || info.gen || !info.frets) continue;
    const c = sbParseChord(name);
    if (!c) continue;
    const pcs = new Set(info.frets.map((f, i) => f === null ? null : (OPEN_STRINGS[i] + f) % 12).filter(x => x !== null));
    const fifth = (c.root + 7) % 12, need = [...pcs].filter(p => pcs.size < 3 || p !== fifth);
    const stdFretted = info.frets.filter(f => f > 0).length;
    const fing = (info.fingers || []).filter(f => f > 0), stdHard = new Set(fing).size < fing.length || info.frets.some(f => f > 4);
    const minLen = pcs.size < 3 ? 2 : 3;
    let best = null;
    for (let lo = 0; lo <= 4; lo++) for (let hi = lo + minLen - 1; hi <= Math.min(5, lo + 3); hi++) {
      const len = hi - lo + 1, combo = new Array(len).fill(0);
      for (let n = 0; n < 5 ** len; n++) {
        let x = n; for (let k = 0; k < len; k++) { combo[k] = x % 5; x = Math.floor(x / 5); }
        const notes = combo.map((f, k) => (OPEN_STRINGS[lo + k] + f) % 12);
        if (notes[0] !== c.root || notes.some(p => !pcs.has(p)) || need.some(p => !notes.includes(p))) continue;
        const fretted = combo.filter(f => f > 0);
        if (fretted.length && Math.max(...fretted) - Math.min(...fretted) > 2) continue;
        const score = fretted.length * 10 + (fretted.length ? Math.max(...fretted) : 0) - len * 2;
        if (!best || score < best.score) best = {score, lo, frets:[...combo], fretted:fretted.length};
      }
    }
    if (!best || !(best.fretted < stdFretted || (stdHard && best.fretted <= stdFretted))) continue;
    const frets = [null, null, null, null, null, null];
    best.frets.forEach((f, k) => { frets[best.lo + k] = f; });
    if (frets.every((f, i) => f === info.frets[i])) continue;
    const order = [...new Set(frets.filter(f => f > 0))].sort((a, b) => a - b);
    EASY_SHAPES[name] = {frets, fingers:frets.map(f => f > 0 ? order.indexOf(f) + 1 : 0)};
  }
})();

// open chords that already need few fingers: a one- or two-finger version (× strings are muted lightly with a finger)
Object.entries({
  Cmaj7:[[null, 3, null, 0, 0, 0], [0, 3, 0, 0, 0, 0]], D:[[null, null, 0, 2, 3, null], [0, 0, 0, 1, 2, 0]], D7:[[null, null, 0, 2, 1, null], [0, 0, 0, 2, 1, 0]],
  Dm:[[null, null, 0, 2, null, 1], [0, 0, 0, 2, 0, 1]], Dm7:[[null, null, 0, null, 1, 1], [0, 0, 0, 0, 1, 1]], Dsus2:[[null, null, 0, 2, null, 0], [0, 0, 0, 1, 0, 0]],
  E7:[[0, null, 0, 1, 0, 0], [0, 0, 0, 1, 0, 0]], Em7:[[0, null, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]], A7:[[null, 0, null, 0, 2, 0], [0, 0, 0, 0, 2, 0]],
  Am7:[[null, 0, null, 0, 1, 0], [0, 0, 0, 0, 1, 0]]
}).forEach(([name, [frets, fingers]]) => { if (CHORD_INFO[name] && !EASY_SHAPES[name]) EASY_SHAPES[name] = {frets, fingers}; });

// ----- built-in samples (all public domain). Each song is written once as phrases (chords + melody)
// and verses (the words for each chord), so the sheet, the sample tune and the step-through always line up.
// notes: "midi:beats" (beats default 1, midi 0 = rest), written one octave below where they sound.
const sbNotes = str => (str || "").trim().split(/\s+/).filter(Boolean).map(t => { const [m, b] = t.split(":"); return [+m, b === undefined ? 1 : +b]; });
function sbBuild(spec) {
  const text = [], sched = [];
  for (const [head, lines] of spec.sections) {
    text.push(head);
    for (const [key, ...words] of lines) {
      const p = spec.phrases[key], pick = p.pick ? sbNotes(p.pick) : [], off = p.pick ? 1 : 0;
      const parts = (p.pick ? [words[0]] : []).concat(p.segs.map(([chord], i) => "[" + chord + "]" + (words[i + off] || "")));
      text.push(parts.join(" ").replace(/- \[/g, "[").replace(/\s+$/, ""));
      let t = pick.reduce((sum, [, b]) => sum + b, 0);
      const chords = [], tune = [...pick];
      for (const [chord, notes] of p.segs) { const n = sbNotes(notes), len = n.reduce((sum, [, b]) => sum + b, 0); chords.push([chord, t, len]); tune.push(...n); t += len; }
      sched.push({chords, tune, len:t});
    }
    text.push("");
  }
  return {text:text.join("\n").trim(), sched};
}
const SB_SPECS = [
  {id:"s-twinkle", title:"Twinkle, Twinkle, Little Star", note:"Jane Taylor, 1806 · dân gian · public domain", bpm:96,
    phrases:{I:{segs:[["C", "0:2"], ["F", "0:2"], ["C", "0:2"], ["G", "0:2"]]},
      A:{segs:[["C", "60 60 67 67"], ["F", "69 69"], ["C", "67:2"]]},
      B:{segs:[["F", "65 65"], ["C", "64 64"], ["G", "62 62"], ["C", "60:2"]]},
      C:{segs:[["C", "67 67"], ["F", "65 65"], ["C", "64 64"], ["G", "62:2"]]}},
    sections:[
      ...[
        [["Twinkle, twinkle,", "little", "star,"], ["How I", "wonder", "what you", "are!"], ["Up a-", "bove the", "world so", "high,"], ["Like a", "diamond", "in the", "sky."]],
        [["When the blazing", "sun is", "gone,"], ["When he", "nothing", "shines up-", "on,"], ["Then you", "show your", "little", "light,"], ["Twinkle,", "twinkle,", "all the", "night."]],
        [["Then the traveller", "in the", "dark"], ["Thanks you", "for your", "tiny", "spark;"], ["He could", "not see", "which way to", "go,"], ["If you", "did not", "twinkle", "so."]],
        [["In the dark blue", "sky you", "keep,"], ["And often", "through my", "curtains", "peep,"], ["For you", "never", "shut your", "eye"], ["Till the", "sun is", "in the", "sky."]],
        [["As your bright and", "tiny", "spark"], ["Lights the", "traveller", "in the", "dark,"], ["Though I", "know not", "what you", "are,"], ["Twinkle,", "twinkle,", "little", "star."]]
      ].map((v, i) => ["Verse " + (i + 1), [["A", ...v[0]], ["B", ...v[1]], ["C", ...v[2]], ["C", ...v[3]], ["A", "Twinkle, twinkle,", "little", "star,"], ["B", "How I", "wonder", "what you", "are!"]]]),
      ["Outro", [["B", "How I", "wonder", "what you", "are!"]]]]},
  {id:"s-jingle", title:"Jingle Bells", note:"James Lord Pierpont, 1857 · public domain", bpm:116,
    phrases:{I:{segs:[["C", "0:4"], ["F", "0:4"], ["G7", "0:4"], ["C", "0:4"]]},
      V1:{segs:[["C", "55 64 62 60 55:3 55:.5 55:.5 55 64 62 60"], ["F", "57:4 57 65 64 62"]]},
      V2:{segs:[["G", "59:4 67 67 65 62"], ["C", "64:4"]]},
      V3:{segs:[["C", "55 64 62 60 55:4 55 64 62 60"], ["F", "57:3 57 57 65 64 62"]]},
      V4:{segs:[["C", "67 67 67 67"], ["G7", "69 67 65 62"], ["C", "60:4"]]},
      K1:{segs:[["C", "64 64 64:2 64 64 64:2 64 67 60:1.5 62:.5 64:4"]]},
      K2:{segs:[["F", "65 65 65:1.5 65:.5"], ["C", "65 64 64 64:.5 64:.5"], ["D7", "64 62 62 64"], ["G", "62:2 67:2"]]},
      K4:{segs:[["F", "65 65 65:1.5 65:.5"], ["C", "65 64 64 64:.5 64:.5"], ["G7", "67 67 65 62"], ["C", "60:4"]]}},
    sections:(() => {
      const chorus = ["Chorus", [["K1", "Jingle bells, jingle bells, jingle all the way!"], ["K2", "Oh, what fun it", "is to ride in a", "one-horse open", "sleigh, hey!"],
        ["K1", "Jingle bells, jingle bells, jingle all the way!"], ["K4", "Oh, what fun it", "is to ride in a", "one-horse open", "sleigh!"]]];
      return [
        ["Verse 1", [["V1", "Dashing through the snow, in a one-horse open", "sleigh, o'er the fields we"], ["V2", "go, laughing all the", "way;"],
          ["V3", "Bells on bobtail ring, making spirits", "bright, what fun it is to"], ["V4", "ride and sing a", "sleighing song to-", "night!"]]],
        chorus,
        ["Verse 2", [["V1", "A day or two ago, I thought I'd take a", "ride, and soon Miss Fanny"], ["V2", "Bright was seated by my", "side;"],
          ["V3", "The horse was lean and lank, misfortune seemed his", "lot, he got into a"], ["V4", "drifted bank, and", "we, we got up-", "sot!"]]],
        chorus];
    })()},
  {id:"s-silent", title:"Silent Night", note:"Franz Gruber, 1818 · lời Anh J. F. Young, 1859 · public domain", bpm:80,
    phrases:{I:{segs:[["C", "0:6"], ["G7", "0:3"], ["C", "0:3"]]},
      P1:{segs:[["C", "55:1.5 57:.5 55 52:3 55:1.5 57:.5 55 52:3"]]},
      P2:{segs:[["G7", "62:2 62 59:3"], ["C", "60:2 60 55:3"]]},
      P3:{segs:[["F", "57:2 57 60:1.5 59:.5 57"], ["C", "55:1.5 57:.5 55 52:3"]]},
      P5:{segs:[["G7", "62:2 62 65:1.5 62:.5 59"], ["C", "60:3 64:3"]]},
      P6:{segs:[["C", "60:1.5 55:.5 52"], ["G7", "55:1.5 53:.5 50"], ["C", "48:6"]]}},
    sections:[
      ["Verse 1", [["P1", "Silent night, holy night,"], ["P2", "All is calm,", "all is bright,"], ["P3", "'Round yon Virgin", "mother and child,"],
        ["P3", "Holy infant so", "tender and mild,"], ["P5", "Sleep in heavenly", "peace,"], ["P6", "Sleep in hea-", "venly", "peace."]]],
      ["Verse 2", [["P1", "Silent night, holy night,"], ["P2", "Shepherds quake", "at the sight;"], ["P3", "Glories stream from", "heaven afar,"],
        ["P3", "Heav'nly hosts sing Al-", "leluia!"], ["P5", "Christ the Saviour is", "born!"], ["P6", "Christ the Sa-", "viour is", "born!"]]],
      ["Verse 3", [["P1", "Silent night, holy night,"], ["P2", "Son of God,", "love's pure light;"], ["P3", "Radiant beams from", "Thy holy face,"],
        ["P3", "With the dawn of re-", "deeming grace,"], ["P5", "Jesus, Lord, at Thy", "birth,"], ["P6", "Jesus,", "Lord, at Thy", "birth."]]]]},
  {id:"s-mary", title:"Mary Had a Little Lamb", note:"Sarah Josepha Hale, 1830 · public domain", bpm:104,
    phrases:{I:{segs:[["C", "0:4"], ["G", "0:4"], ["C", "0:4"]]},
      M1:{segs:[["C", "64 62 60 62 64 64 64:2"], ["G", "62 62 62:2"], ["C", "64 67 67:2"]]},
      M2:{segs:[["C", "64 62 60 62 64 64 64 64"], ["G", "62 62 64 62"], ["C", "60:4"]]}},
    sections:[
      ...[["Mary had a little lamb,", "little lamb,", "little lamb,", "Mary had a little lamb, its", "fleece was white as", "snow."],
        ["Everywhere that Mary went,", "Mary went,", "Mary went,", "Everywhere that Mary went, the", "lamb was sure to", "go."],
        ["It followed her to school one day,", "school one day,", "school one day,", "It followed her to school one day, which", "was against the", "rule."],
        ["It made the children laugh and play,", "laugh and play,", "laugh and play,", "It made the children laugh and play, to", "see a lamb at", "school."]
      ].map((w, i) => ["Verse " + (i + 1), [["M1", w[0], w[1], w[2]], ["M2", w[3], w[4], w[5]]]])]},
  {id:"s-birthday", title:"Happy Birthday to You", note:"Mildred & Patty Hill, 1893 · public domain", bpm:100,
    phrases:{I:{segs:[["C", "0:3"], ["G7", "0:3"], ["C", "0:3"]]},
      H1:{pick:"55:.75 55:.25", segs:[["C", "57 55 60"], ["G7", "59:2 55:.75 55:.25 57 55 62"], ["C", "60:2"]]},
      H2:{pick:"55:.75 55:.25", segs:[["C", "67 64 60"], ["F", "59 57 65:.75 65:.25"], ["C", "64 60"], ["G7", "62"], ["C", "60:3"]]}},
    sections:[
      ["Verse 1", [["H1", "Happy", "birthday to", "you, happy birthday to", "you,"], ["H2", "Happy", "birthday dear", "friend, happy", "birthday", "to", "you!"]]],
      ["Verse 2", [["H1", "Happy", "birthday to", "you, happy birthday to", "you,"], ["H2", "Happy", "birthday dear", "DOOME, happy", "birthday", "to", "you!"]]]]},
  {id:"s-rowboat", title:"Row, Row, Row Your Boat", note:"Eliphalet Oram Lyte, 1881 · public domain", bpm:72,
    phrases:{R1:{segs:[["C", "60 60 60:.667 62:.333 64 64:.667 62:.333 64:.667 65:.333 67:2"]]},
      R2:{segs:[["C", "72:.333 72:.333 72:.334 67:.333 67:.333 67:.334 64:.333 64:.333 64:.334 60:.333 60:.333 60:.334"], ["G7", "67:.667 65:.333 64:.667 62:.333"], ["C", "60:2"]]}},
    sections:[1, 2, 3].map(n => ["Verse " + n, [["R1", "Row, row, row your boat, gently down the stream,"], ["R2", "Merrily, merrily, merrily, merrily,", "life is but a", "dream."]]])},
  {id:"s-sleeping", title:"Are You Sleeping (Frère Jacques)", note:"dân ca Pháp · public domain", bpm:100,
    phrases:{A1:{segs:[["C", "60 62 64 60 60 62 64 60"]]}, A2:{segs:[["C", "64 65 67:2 64 65 67:2"]]},
      A3:{segs:[["C", "67:.5 69:.5 67:.5 65:.5 64 60 67:.5 69:.5 67:.5 65:.5 64 60"]]},
      A4:{segs:[["C", "60"], ["G7", "55"], ["C", "60:2"], ["C", "60"], ["G7", "55"], ["C", "60:2"]]}},
    sections:[1, 2, 3].map(n => ["Verse " + n, [["A1", "Are you sleeping, are you sleeping,"], ["A2", "Brother John, Brother John?"],
      ["A3", "Morning bells are ringing, morning bells are ringing,"], ["A4", "ding,", "dang,", "dong,", "ding,", "dang,", "dong."]]])},
  {id:"s-london", title:"London Bridge Is Falling Down", note:"dân ca Anh · public domain", bpm:104,
    phrases:{L1:{segs:[["C", "67:1.5 69:.5 67 65 64 65 67:2"], ["G7", "62 64 65:2"], ["C", "64 65 67:2"]]},
      L2:{segs:[["C", "67:1.5 69:.5 67 65 64 65 67:2"], ["G7", "62:2 67:2"], ["C", "64 60:3"]]}},
    sections:[
      ["London Bridge is falling down,", "falling down,", "falling down,"],
      ["Build it up with iron bars,", "iron bars,", "iron bars,"],
      ["Iron bars will bend and break,", "bend and break,", "bend and break,"],
      ["Build it up with gold and silver,", "gold and silver,", "gold and silver,"]
    ].map((w, i) => ["Verse " + (i + 1), [["L1", ...w], ["L2", w[0], "my fair", "lady."]]])},
  {id:"s-joyful", title:"Ode to Joy (Joyful, Joyful)", note:"Beethoven, 1824 · lời Henry van Dyke, 1907 · public domain", bpm:100,
    phrases:{J1:{segs:[["C", "64 64 65 67"], ["G", "67 65 64 62"], ["C", "60 60 62 64"], ["G", "64:1.5 62:.5 62:2"]]},
      J2:{segs:[["C", "64 64 65 67"], ["G", "67 65 64 62"], ["C", "60 60 62 64"], ["G7", "62:1.5 60:.5"], ["C", "60:2"]]},
      J3:{segs:[["G", "62 62 64 60"], ["C", "62 64:.5 65:.5 64 60"], ["G", "62 64:.5 65:.5 64 62"], ["C", "60 62"], ["G", "55:2"]]}},
    sections:[
      ["Verse 1", [["J1", "Joyful, joyful,", "we adore Thee,", "God of glory,", "Lord of love;"], ["J2", "Hearts unfold like", "flowers before Thee,", "opening to the", "sun a-", "bove."],
        ["J3", "Melt the clouds of", "sin and sadness;", "drive the dark of", "doubt a-", "way;"], ["J2", "Giver of im-", "mortal gladness,", "fill us with the", "light of", "day!"]]],
      ["Verse 2", [["J1", "All Thy works with", "joy surround Thee,", "earth and heaven", "reflect Thy rays,"], ["J2", "Stars and angels", "sing around Thee,", "center of un-", "broken", "praise."],
        ["J3", "Field and forest,", "vale and mountain,", "flowery meadow,", "flashing", "sea,"], ["J2", "Singing bird and", "flowing fountain", "call us to re-", "joice in", "Thee."]]]]},
  {id:"s-greensleeves", title:"Greensleeves", note:"dân ca Anh, thế kỷ 16 · public domain", bpm:112,
    phrases:{G1:{pick:"57", segs:[["Am", "60:2 62"], ["G", "64:1.5 65:.5 64"], ["F", "62:2 59"], ["E", "55:1.5 57:.5 59"], ["Am", "60:2 57"], ["E", "57:1.5 56:.5 57 59:2 56"], ["E7", "52:2 57"]]},
      G2:{segs:[["Am", "60:2 62"], ["G", "64:1.5 65:.5 64"], ["F", "62:2 59"], ["E", "55:1.5 57:.5 59"], ["Am", "60:1.5 59:.5 57"], ["E7", "56:1.5 54:.5 56"], ["Am", "57:3 0:3"]]},
      G3:{segs:[["C", "67:2 67 67:1.5 66:.5 64"], ["G", "62:2 59"], ["Em", "55:1.5 57:.5 59"], ["Am", "60:2 57 57:1.5 56:.5 57"], ["E", "59:2 56 52:3"]]},
      G4:{segs:[["C", "67:2 67 67:1.5 66:.5 64"], ["G", "62:2 59"], ["Em", "55:1.5 57:.5 59"], ["Am", "60:1.5 59:.5 57"], ["E7", "56:1.5 54:.5 56"], ["Am", "57:3 0:3"]]}},
    sections:(() => {
      const chorus = ["Chorus", [["G3", "Greensleeves was all my", "joy, and", "Greensleeves was", "my de-", "light;"], ["G4", "Greensleeves was my", "heart of", "gold, and", "who but my", "lady", "Greensleeves."]]];
      return [
        ["Verse 1", [["G1", "A-", "las, my", "love, you", "do me", "wrong, to", "cast me", "off discourteous-", "ly, for"], ["G2", "I have", "loved you", "well and", "long, de-", "lighting", "in your", "company."]]], chorus,
        ["Verse 2", [["G1", "I", "have been", "ready", "at your", "hand, to", "grant what-", "ever you would", "crave; I"], ["G2", "have both", "wagered", "life and", "land, your", "love and", "good will", "for to have."]]], chorus,
        ["Verse 3", [["G1", "I", "bought thee", "kerchers", "to thy", "head, that", "were wrought", "fine and gallant-", "ly; I"], ["G2", "kept thee", "both at", "board and", "bed, which", "cost my", "purse well", "favouredly."]]], chorus];
    })()}
];
const SB_LEVEL = {"s-mary":1, "s-twinkle":1, "s-rowboat":1, "s-sleeping":1, "s-london":1, "s-birthday":2, "s-jingle":2, "s-silent":2, "s-joyful":2, "s-greensleeves":3};
const SB_SAMPLES = SB_SPECS.map(spec => ({
  id:spec.id, title:spec.title, note:spec.note, bpm:spec.bpm, level:SB_LEVEL[spec.id] || 1, ...sbBuild(spec)
})).sort((a,b) => a.level - b.level);

// ----- a strummed chord that keeps ringing until the next one (a longer, slower-decaying string than the tuner's) -----
const sbRingCache = new Map();
function sbRingBuffer(midi) {
  const rate = context.sampleRate, key = midi + ":" + rate;
  if (sbRingCache.has(key)) return sbRingCache.get(key);
  const length = Math.floor(rate * 5), period = Math.round(rate / hertz(midi));
  const buffer = context.createBuffer(1, length, rate), data = buffer.getChannelData(0);
  for (let i = 0; i < period; i++) data[i] = Math.random() * 2 - 1;
  for (let i = 1; i < period; i++) data[i] = (data[i] + data[i - 1]) / 2;
  for (let i = period; i < length; i++) data[i] = .9985 * .5 * (data[i - period] + (i - period - 1 >= 0 ? data[i - period - 1] : 0));
  let peak = 0;
  for (let i = 0; i < length; i++) peak = Math.max(peak, Math.abs(data[i]));
  if (peak) for (let i = 0; i < length; i++) data[i] *= .8 / peak;
  sbRingCache.set(key, buffer);
  return buffer;
}
let sbRingVoices = [];
function sbRingChord(name, at, volume, length, easy) {
  const lib = sbLibraryName(name);
  if (!lib || !volume) return;
  const bass = isBass(), open = bass ? BASS_LOW : OPEN_STRINGS;
  const shape = bass ? bassShape(lib, easy) : easy && EASY_SHAPES[lib] ? {...CHORD_INFO[lib], ...EASY_SHAPES[lib]} : CHORD_INFO[lib];
  if (!shape) return;
  for (const v of sbRingVoices) { try { v.gain.gain.cancelScheduledValues(at); v.gain.gain.setTargetAtTime(0, at, .04); } catch {} }
  sbRingVoices = [];
  let k = 0;
  shape.frets.forEach((fret, i) => {
    if (fret === null) return;
    const source = context.createBufferSource(), gain = context.createGain(), when = at + k * (bass ? .05 : .028);
    source.buffer = sbRingBuffer(open[i] + fret);
    gain.gain.setValueAtTime(volume * (1 - k * .05), when);
    const end = length ? Math.min(length, 5) : 5;
    if (length) gain.gain.setTargetAtTime(0, at + end - .05, .06);
    source.connect(gain).connect(context.destination);
    source.start(when); source.stop(at + end + .5);
    const voice = {source, gain};
    liveVoices.add(voice); sbRingVoices.push(voice);
    source.onended = () => liveVoices.delete(voice);
    k++;
  });
}

// song credits are written in Vietnamese; switch the few words when the page is in English
const sbNote = note => !note ? "" : language !== "en" ? note : note.replace("lời Anh", "English words").replace(/lời /g, "words: ")
  .replace("dân ca Anh, thế kỷ 16", "English folk song, 16th century").replace("dân ca Anh", "English folk song").replace("dân ca Pháp", "French folk song").replace("dân gian", "traditional");

// ----- storage (this browser only) -----
const sbKey = () => profileKey("songbook");
const sbMine = () => { try { return preferences.read(sbKey(), []) || []; } catch { return []; } };
const sbSaveMine = list => preferences.save(sbKey(), list);
const sbSettingsKey = id => profileKey("songbook:" + id);
const sbState = {id:null, editing:null, focus:null, pos:-1, bpm:80, per:4};
const sbAll = () => [...sbMine().map(s => ({...s, mine:true})), ...SB_SAMPLES];
const sbSong = id => sbAll().find(s => s.id === id);
function sbView(id) { return {shift:0, capo:0, simple:false, ...(preferences.read(sbSettingsKey(id), {}) || {})}; }
function sbSetView(id, patch) { if ("shift" in patch || "capo" in patch) sbStopTune(); preferences.save(sbSettingsKey(id), {...sbView(id), ...patch}); renderChords(); }

// ----- playing a chord from the sheet -----
function sbDiagram(name, easy) {
  if (isBass()) { const lib = sbLibraryName(name); return lib ? bassDiagram(lib, easy) : ""; }
  const lib = sbLibraryName(name);
  if (!lib) return "";
  const full = CHORD_INFO[lib];
  if (easy && EASY_SHAPES[lib]) CHORD_INFO[lib] = {...full, ...EASY_SHAPES[lib]};
  try { return bigMarks(chordDiagram(lib)); } finally { CHORD_INFO[lib] = full; }
}
function sbStrum(name, easy, length = 2.6) {
  if (sbState.mute) return;
  soundContext();
  sbRingChord(name, context.currentTime + .02, .2 * (volumeLevel() || 0), length, easy);
}

// ----- music files: kept in this browser (IndexedDB), never uploaded -----
let sbDb = null;
function sbOpenDb() {
  if (sbDb) return sbDb;
  sbDb = new Promise((resolve, reject) => {
    const req = indexedDB.open("doome-songbook", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("audio");
    req.onsuccess = () => resolve(req.result); req.onerror = () => { sbDb = null; reject(req.error); };
  });
  return sbDb;
}
const sbAudioKey = id => profileKey(id);
async function sbAudioGet(id) {
  try { const db = await sbOpenDb(); return await new Promise(res => { const q = db.transaction("audio").objectStore("audio").get(sbAudioKey(id)); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); }); }
  catch { return null; }
}
async function sbAudioPut(id, record) {
  const db = await sbOpenDb();
  await new Promise((res, rej) => { const t = db.transaction("audio", "readwrite"); t.objectStore("audio").put(record, sbAudioKey(id)); t.oncomplete = res; t.onerror = () => rej(t.error); });
}
async function sbAudioDel(id) {
  try { const db = await sbOpenDb(); await new Promise(res => { const t = db.transaction("audio", "readwrite"); t.objectStore("audio").delete(sbAudioKey(id)); t.oncomplete = res; t.onerror = res; }); } catch {}
}
let sbPlayer = {audio:null, url:null, id:null, tune:null};
function sbStopAudio() {
  if (sbPlayer.audio) { sbPlayer.audio.pause(); sbPlayer.audio.removeAttribute("src"); sbPlayer.audio.load(); }
  if (sbPlayer.url) URL.revokeObjectURL(sbPlayer.url);
  sbStopTune();
  sbPlayer = {audio:null, url:null, id:null, tune:null};
}
const sbClock = t => !isFinite(t) ? "0:00" : Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
function sbAudioBox(song) {
  const box = el("div", {class:"sb-audio"});
  sbAudioGet(song.id).then(rec => {
    if (!box.isConnected) return;
    if (!rec) { box.replaceChildren(); box.hidden = true; return; }
    if (sbPlayer.id !== song.id || !sbPlayer.audio) {
      sbStopAudio();
      const url = URL.createObjectURL(rec.blob), audio = new Audio(url);
      audio.preload = "metadata";
      sbPlayer = {audio, url, id:song.id, tune:null};
    }
    const audio = sbPlayer.audio;
    const play = el("button", {type:"button", class:"sb-play", "aria-label":tr("Phát"), text:audio.paused ? "▶" : "⏸", onclick:() => sbTogglePlay()});
    const seek = el("input", {type:"range", class:"sb-seek", min:"0", max:"1000", value:"0", "aria-label":tr("Tua nhạc"), oninput:e => { if (audio.duration) audio.currentTime = e.target.value / 1000 * audio.duration; }});
    const time = el("small", {class:"sb-time", text:"0:00 / 0:00"});
    const rate = el("select", {class:"sb-rate", "aria-label":tr("Tốc độ nhạc"), onchange:e => { audio.playbackRate = Number(e.target.value); }},
      ...[[.5, "0.5×"], [.75, "0.75×"], [1, "1×"], [1.25, "1.25×"]].map(([v, t]) => el("option", {value:String(v), selected:audio.playbackRate === v ? "" : null, text:t})));
    audio.preservesPitch = true;
    const sync = () => { if (!play.isConnected) return; play.textContent = audio.paused ? "▶" : "⏸"; time.textContent = sbClock(audio.currentTime) + " / " + sbClock(audio.duration);
      if (document.activeElement !== seek && audio.duration) seek.value = String(Math.round(audio.currentTime / audio.duration * 1000)); };
    // Each render replaces the controls and their listeners on the shared player.
    for (const event of ["play", "pause", "timeupdate", "loadedmetadata", "ended"]) audio["on" + event] = sync;
    box.replaceChildren(play, el("div", {class:"sb-audio-mid"}, el("small", {class:"sb-audio-name", text:"🎵 " + (rec.name || tr("Nhạc của bài"))}), seek), time, rate);
    sync();
  });
  return box;
}

// ----- playback: sample tune or auto backing (or the song's own audio), the sheet follows along -----
let sbTuneTimer = 0;
const sbMuteKey = () => profileKey("songbook:mute");
sbState.mute = (() => { try { return !!preferences.read(sbMuteKey(), false); } catch { return false; } })();
function sbStopTune() {
  cancelAnimationFrame(sbTuneTimer);
  if (sbPlayer.tune) { if (sbPlayer.tune.audio && sbPlayer.audio) sbPlayer.audio.pause(); else hushAll(); }
  sbPlayer.tune = null;
  document.querySelector("#chords .sb-count")?.remove();
  sbRefreshRun();
}
// songs pasted by the user: every chord gets "per" beats, strummed once and left to ring
function sbAutoSched(song) {
  const per = sbState.per;
  return sbParse(song.text).filter(l => l.type === "line").map(l => {
    const ch = l.segs.filter(seg => seg.chord);
    return {chords:ch.map((seg, i) => [seg.chord, i * per, per]), tune:[], len:ch.length * per};
  }).filter(l => l.len);
}
function sbTimeline(song) {
  const chords = [], notes = [];
  let t = 0;
  for (const line of song.sched || sbAutoSched(song)) {
    line.chords.forEach(([name, at, beats], k) => chords.push({name, at:t + at, beats, lineStart:t, first:k === 0}));
    let m = t;
    for (const [midi, beats] of line.tune) { notes.push({midi, at:m, beats}); m += beats; }
    t += line.len;
  }
  return {chords, notes, total:t};
}
function sbFollowLine(i) {
  const sheet = document.querySelector("#chords .sb-sheet"), line = document.querySelectorAll("#chords .sb-seg.has")[i]?.closest(".sb-line");
  if (sheet && line) { const top = line.getBoundingClientRect().top - sheet.getBoundingClientRect().top + sheet.scrollTop; sheet.scrollTo({top:top - sheet.clientHeight * .35, behavior:"smooth"}); }
}
function sbPlayFrom(k = 0) {
  const song = sbSong(sbState.id);
  if (!song) return;
  sbStopTune();
  const v = sbView(song.id), segCount = document.querySelectorAll("#chords .sb-seg.has").length;
  k = Math.max(0, Math.min(segCount - 1, k));
  // the song's own audio file: start at about the same place (spread evenly over the file) and follow it
  if (sbPlayer.audio && sbPlayer.id === song.id && sbPlayer.audio.duration && segCount) {
    const audio = sbPlayer.audio;
    audio.currentTime = k / segCount * audio.duration;
    audio.play().catch(() => {});
    sbPlayer.tune = {audio:true};
    let last = -1;
    const follow = () => {
      if (!sbPlayer.tune) return;
      if (audio.paused || audio.ended) { sbStopTune(); return; }
      const i = Math.min(segCount - 1, Math.floor(audio.currentTime / audio.duration * segCount));
      if (i !== last) { last = i; sbGo(i, {strum:false}); sbFollowLine(i); }
      sbTuneTimer = requestAnimationFrame(follow);
    };
    sbTuneTimer = requestAnimationFrame(follow);
    sbRefreshRun();
    return;
  }
  soundContext(); hushAll();
  const tl = sbTimeline(song);
  if (!tl.chords.length) return;
  k = Math.min(k, tl.chords.length - 1);
  const c0 = tl.chords[k], from = c0.first ? c0.lineStart : c0.at;
  const beat = 60 / (sbState.bpm * (opt.speed || 1)), vol = volumeLevel() || .6;
  // 3 · 2 · 1 on screen, then the music starts
  const step = Math.min(.9, Math.max(.55, beat)), now0 = context.currentTime + .1, t0 = now0 + 3 * step, at = b => t0 + (b - from) * beat;
  document.querySelector("#chords .sb-count")?.remove();
  document.querySelector("#chords .sb-sheet-wrap")?.append(el("div", {class:"sb-count", "aria-live":"polite"}));
  // songs without a melody keep a soft click on every beat when the chords are muted
  const hasTune = tl.notes.some(n => n.midi), ticks = [];
  const chordTimes = tl.chords.map(c => c.at >= from - 1e-6 ? at(c.at) : -1);
  tl.chords.forEach((c, i) => {
    if (chordTimes[i] < 0) return;
    if (sbState.mute) {
      // no melody to follow: a bass line (root, then the fifth) plus a soft beat, so it still sounds like a backing track
      if (!hasTune) {
        const real = sbParseChord(sbChordName(sbParseChord(c.name), v.shift));
        if (real) {
          const root = 40 + ((real.root - 4 + 12) % 12), fifth = root + 7 > 52 ? root - 5 : root + 7;
          for (let b = 0; b < c.beats; b++) {
            const when = chordTimes[i] + b * beat;
            if (b === 0) playPluck(root, when, .5 * vol, Math.min(c.beats, 2) * beat * .95);
            else if (b === 2 && c.beats >= 4) playPluck(fifth, when, .4 * vol, 2 * beat * .95);
            else if (c.beats === 3 && b === 1) playPluck(fifth, when, .32 * vol, beat * .9);
            ticks.push([when, b === 0]);
          }
        }
      }
      return;
    }
    const shown = sbChordName(sbParseChord(c.name), v.shift - v.capo);
    sbRingChord(v.simple ? sbSimplify(shown) : shown, chordTimes[i], .13 * vol, c.beats * beat + .05, v.simple);
  });
  for (const n of tl.notes) if (n.midi && n.at >= from - 1e-6) playPluck(n.midi + 12 + v.shift, at(n.at), .3 * vol, n.beats * beat * .95);
  sbPlayer.tune = {end:at(tl.total)};
  sbGo(k, {strum:false}); sbFollowLine(k);
  let last = -1, shownCount = 0, nextTick = 0;
  const follow = () => {
    if (!sbPlayer.tune) return;
    const now = context.currentTime, badge = document.querySelector("#chords .sb-count");
    if (now < t0) {
      const n = 3 - Math.min(2, Math.max(0, Math.floor((now - now0) / step)));
      if (badge && n !== shownCount) { shownCount = n; badge.textContent = String(n); badge.classList.remove("pop"); void badge.offsetWidth; badge.classList.add("pop"); }
    } else badge?.remove();
    // clicks are sent a moment ahead, so stopping the song also stops them
    while (nextTick < ticks.length && ticks[nextTick][0] <= now + .08) { const [when, first] = ticks[nextTick++]; if (when >= now - .02) metroTick(true, first && opt.accent, vol * .22, Math.max(when, now)); }
    if (now > sbPlayer.tune.end + .3) { sbStopTune(); return; }
    const i = chordTimes.findLastIndex(s => s >= 0 && s <= now);
    if (i >= 0 && i !== last) { last = i; sbGo(i, {strum:false}); sbFollowLine(i); }
    sbTuneTimer = requestAnimationFrame(follow);
  };
  sbTuneTimer = requestAnimationFrame(follow);
  sbRefreshRun();
}
function sbTogglePlay() { if (sbPlayer.tune) sbStopTune(); else sbPlayFrom(Math.max(0, sbState.pos)); }

// ----- OCR: read chords and lyrics from a photo or screenshot (runs in the browser) -----
let sbTesseract = null;
function sbLoadTesseract() {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  if (sbTesseract) return sbTesseract;
  sbTesseract = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
    s.onload = () => resolve(window.Tesseract); s.onerror = () => { sbTesseract = null; reject(new Error("load")); };
    document.head.append(s);
  });
  return sbTesseract;
}
// turn OCR words (text + bbox) into a song: rows by height, chord rows over lyric rows, chords placed by x position
function sbOcrToSong(words) {
  const clean = t => String(t).replace(/[‘’`´]/g, "'").replace(/[“”]/g, '"').trim();
  const ws = words.map(w => ({text:clean(w.text), x0:w.bbox.x0, x1:w.bbox.x1, y0:w.bbox.y0, y1:w.bbox.y1})).filter(w => w.text);
  if (!ws.length) return {title:"", text:""};
  ws.sort((a, b) => (a.y0 + a.y1) - (b.y0 + b.y1));
  const rows = [];
  for (const w of ws) {
    const cy = (w.y0 + w.y1) / 2, h = w.y1 - w.y0;
    const row = rows.find(r => Math.abs(r.cy - cy) < Math.max(h, r.h) * .55);
    if (row) { row.words.push(w); row.cy = (row.cy * (row.words.length - 1) + cy) / row.words.length; row.h = Math.max(row.h, h); }
    else rows.push({cy, h, words:[w]});
  }
  rows.sort((a, b) => a.cy - b.cy);
  // a chord as OCR tends to see it next to a bar line: "|C", "[Cc", "Jc", "IC", "@"
  const asChord = raw => {
    let t = raw.replace(/^[|\[\](){}JjIil!\/1Kk:;.,'"]+/, "").replace(/[|\]:;.,'"]+$/, "");
    if (!t) return "";
    if (/^[ceo@]$/.test(t)) return "C";
    if (t.length === 2 && /[A-Ga-g]/.test(t[0]) && t[0].toLowerCase() === t[1].toLowerCase()) t = t[0];
    t = t[0].toUpperCase() + t.slice(1);
    return sbIsChord(t) ? t : null;
  };
  for (const r of rows) {
    r.words.sort((a, b) => a.x0 - b.x0);
    const chords = r.words.map(w => ({w, name:asChord(w.text)}));
    r.isChords = chords.every(c => c.name !== null) && chords.some(c => c.name);
    // x of the chord letter itself (skip a bar line read in front of it)
    if (r.isChords) r.chords = chords.filter(c => c.name).map(c => { const lead = c.w.text.length - c.w.text.replace(/^[|\[\](){}JjIil!\/1Kk]+/, "").length; return {x:c.w.x0 + (c.w.x1 - c.w.x0) * lead / Math.max(1, c.w.text.length), name:c.name}; });
  }
  const heads = /^(verse|chorus|bridge|intro|outro|pre-?chorus|refrain|interlude|ending|điệp|đk|pk|phiên|lời|đoạn)$/i;
  const spacing = rows.slice(1).map((r, i) => r.cy - rows[i].cy).sort((a, b) => a - b)[Math.floor((rows.length - 1) / 2)] || 40;
  let title = "";
  const out = [];
  let prevBottom = null;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (prevBottom !== null && r.cy - prevBottom > spacing * 1.9 && out.length && out[out.length - 1] !== "") out.push("");
    prevBottom = r.cy;
    if (r.isChords) {
      const next = rows[i + 1];
      if (next && !next.isChords && next.cy - r.cy < spacing * 1.6) { r.over = next; continue; }
      out.push(r.chords.map(c => "[" + c.name + "]").join(" "));
      continue;
    }
    let words = r.words.slice();
    // "Verse 1:" at the start of a line becomes its own heading
    if (heads.test(words[0].text.replace(/[:.]$/, ""))) {
      let n = 1;
      while (n < Math.min(3, words.length) && !/:$/.test(words[n - 1].text) && /^\d+[:.]?$/.test(words[n].text)) n++;
      const label = words.slice(0, n).map(w => w.text).join(" ").replace(/[:.]$/, "");
      if (out.length && out[out.length - 1] !== "") out.push("");
      out.push(label);
      words = words.slice(n);
      if (!words.length) continue;
    }
    if (!title && !out.length && !rows.slice(0, i).some(x => x.isChords) && !(rows[i + 1]?.isChords === false && false)) {
      const above = rows[i - 1];
      if (!above?.isChords && words.length <= 10 && (rows[i + 1]?.isChords || (rows[i + 1] && rows[i + 1].cy - r.cy > spacing * 1.3))) { title = words.map(w => w.text).join(" "); continue; }
    }
    let line = "", starts = [];
    words.forEach((w, k) => { if (k) line += " "; starts.push(line.length); line += w.text; });
    const above = rows[i - 1];
    if (above?.isChords && above.over === r) {
      const ins = above.chords.map(c => {
        let pos;
        if (c.x <= words[0].x0) pos = 0;
        else {
          let k = words.findIndex((w, j) => c.x < (words[j + 1]?.x0 ?? Infinity));
          const w = words[k], frac = Math.max(0, Math.min(1, (c.x - w.x0) / Math.max(1, w.x1 - w.x0)));
          pos = c.x > w.x1 ? starts[k] + w.text.length + 1 : starts[k] + Math.round(frac * w.text.length);
          pos = Math.min(pos, line.length);
        }
        return {pos, name:c.name};
      });
      // snap to the start of a word when the chord lands just inside one
      // snap to a word start when the chord lands at the very start or end of a word
      for (const c of ins) {
        const k = starts.findIndex((s, j) => c.pos >= s && c.pos <= s + words[j].text.length);
        if (k < 0) continue;
        const end = starts[k] + words[k].text.length;
        if (c.pos - starts[k] <= 2) c.pos = starts[k];
        else if (end - c.pos <= 2 && k + 1 < words.length) c.pos = starts[k + 1];
      }
      for (const c of ins.sort((a, b) => b.pos - a.pos)) line = line.slice(0, c.pos) + "[" + c.name + "]" + line.slice(c.pos);
    }
    out.push(line);
  }
  while (out.length && out[out.length - 1] === "") out.pop();
  return {title, text:out.join("\n").replace(/\n{3,}/g, "\n\n")};
}
// photo → bigger, black-and-white picture (OCR reads chords next to bar lines much better this way)
async function sbPrepImage(file) {
  const bmp = await createImageBitmap(file);
  const scale = Math.max(1, Math.min(3, 1800 / bmp.width));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  const g = c.getContext("2d");
  g.imageSmoothingQuality = "high"; g.drawImage(bmp, 0, 0, c.width, c.height);
  const img = g.getImageData(0, 0, c.width, c.height), d = img.data, hist = new Array(256).fill(0);
  for (let i = 0; i < d.length; i += 4) { const v = Math.round(d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114); d[i] = v; hist[v]++; }
  // Otsu threshold
  const total = d.length / 4; let sum = 0, sumB = 0, wB = 0, best = 0, th = 160;
  for (let i = 0; i < 256; i++) sum += i * hist[i];
  for (let i = 0; i < 256; i++) { wB += hist[i]; if (!wB) continue; const wF = total - wB; if (!wF) break; sumB += i * hist[i];
    const mB = sumB / wB, mF = (sum - sumB) / wF, between = wB * wF * (mB - mF) ** 2; if (between > best) { best = between; th = i; } }
  let dark = 0;
  for (let i = 0; i < d.length; i += 4) { const v = d[i] > th ? 255 : 0; if (!v) dark++; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
  // light text on a dark background: flip it
  if (dark > total / 2) for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = 255 - d[i];
  g.putImageData(img, 0, 0);
  return c;
}
async function sbReadImage(file, status, area, titleIn) {
  status.textContent = tr("Đang tải bộ đọc chữ… (lần đầu cần mạng)");
  try {
    const T = await sbLoadTesseract();
    const worker = await T.createWorker(["vie", "eng"], 1, {logger:m => { if (m.status === "recognizing text") status.textContent = tr("Đang đọc ảnh…") + " " + Math.round(m.progress * 100) + "%"; }});
    await worker.setParameters({preserve_interword_spaces:"1", tessedit_pageseg_mode:"6"});
    const {data} = await worker.recognize(await sbPrepImage(file));
    await worker.terminate();
    const words = data.words?.length ? data.words : (data.lines || []).flatMap(l => l.words || []);
    let song = words.length ? sbOcrToSong(words) : {title:"", text:""};
    if (!song.text) song = {title:"", text:data.text.replace(/[‘’]/g, "'").replace(/\n{3,}/g, "\n\n").trim()};
    if (!song.text) throw new Error("empty");
    if (song.title && titleIn && !titleIn.value.trim()) titleIn.value = song.title;
    area.value = (area.value.trim() ? area.value.trim() + "\n\n" : "") + song.text;
    area.dispatchEvent(new Event("input"));
    status.textContent = "✓ " + tr("Đã đọc xong và xếp hợp âm vào lời. Xem lại một chút rồi bấm Lưu nhé.");
  } catch {
    status.textContent = tr("Chưa đọc được ảnh. Cần mạng để tải bộ đọc chữ lần đầu, hoặc thử ảnh rõ hơn.");
  }
}

// ----- a highlight that slides between tabs (Tuner instruments, Chords sections) instead of jumping -----
const PILL_GROUPS = [".tune-pills", "#chords .chord-tabs", "#chords .chord-inst"], pillLast = new Map();
function pillSlide(box, key) {
  box.classList.add("pill-box");
  let ind = box.querySelector(":scope > .pill-ind");
  if (!ind) { ind = el("span", {class:"pill-ind", "aria-hidden":"true"}); box.prepend(ind); }
  const set = r => Object.assign(ind.style, {transform:"translate(" + r.left + "px," + r.top + "px)", width:r.width + "px", height:r.height + "px"});
  const from = pillLast.get(key);
  if (from) { ind.style.transition = "none"; set(from); }
  // measure after layout, relative to the tab group itself
  requestAnimationFrame(() => {
    const on = box.querySelector('button[aria-checked="true"], button[aria-selected="true"]');
    if (!on || !box.isConnected) return;
    const b = box.getBoundingClientRect(), r = on.getBoundingClientRect();
    if (!r.width) return;
    const to = {left:r.left - b.left - box.clientLeft, top:r.top - b.top - box.clientTop, width:r.width, height:r.height};
    void ind.offsetWidth; ind.style.transition = "";
    set(to); pillLast.set(key, to);
  });
}
new MutationObserver(() => {
  for (const sel of PILL_GROUPS) document.querySelectorAll(sel).forEach(box => {
    const now = box.querySelector('[aria-checked="true"],[aria-selected="true"]')?.textContent || "";
    if (!box.querySelector(":scope > .pill-ind") || box.dataset.pillSeen !== now) { box.dataset.pillSeen = now; pillSlide(box, sel); }
  });
}).observe(document.body, {childList:true, subtree:true, attributes:true, attributeFilter:["aria-checked", "aria-selected"]});
addEventListener("resize", () => { for (const sel of PILL_GROUPS) document.querySelectorAll(sel).forEach(box => { pillLast.delete(sel); pillSlide(box, sel); }); });


// Keep the tuner warning next to AUTO, including in the compact landscape layout.
let tunerTopKey = "";
function placeTunerTopButtons() {
  const panel = $("tuner"), auto = document.querySelector("#tune-top .tune-auto");
  if (!panel || panel.hidden || !auto) return;
  const warn = document.querySelector("#tuner-help .tune-more>summary");
  if (!warn) return;
  // on a short (phone) screen the top row is full: make room just before AUTO
  const need = (warn.offsetWidth || 32) + 12;
  const phone = matchMedia("(orientation:landscape) and (max-height:520px), (max-width:670px)").matches;
  const wantMargin = phone ? need + "px" : "";
  if (auto.style.marginLeft !== wantMargin) auto.style.marginLeft = wantMargin;
  const pr = panel.getBoundingClientRect(), ar = auto.getBoundingClientRect();
  if (!ar.width) return;
  const key = [pr.left, pr.top, pr.width, ar.left, ar.top, ar.height, warn.offsetHeight, warn.style.top].join(",");
  if (key === tunerTopKey) return;
  const right = pr.right - panel.clientLeft - ar.left + 8;
  const top = panel.scrollTop + ar.top - pr.top - panel.clientTop + (ar.height - warn.offsetHeight) / 2;
  Object.assign(warn.style, {top:top + "px", bottom:"auto", right:right + "px", left:"auto"});
  tunerTopKey = key;
}
new MutationObserver(() => { if (activePage === "tuner") placeTunerTopButtons(); }).observe(document.body, {childList:true, subtree:true});
addEventListener("resize", () => { tunerTopKey = ""; requestAnimationFrame(placeTunerTopButtons); });
addEventListener("hashchange", () => { tunerTopKey = ""; setTimeout(placeTunerTopButtons, 60); });


// ----- Bass: 4 strings (E A D G), so chords are shown and played as bass shapes:
// root + fifth + octave, with the 3rd or 7th added on the top string when the root is on the E string -----
const bassCache = {};
// easy bass shape: just the root and the fifth (one or two fingers)
function bassShape(name, easy = false) {
  if (easy) {
    const full = bassShape(name);
    if (!full) return null;
    let n = 0;
    const frets = full.frets.map(f => f === null || n >= 2 ? null : (n++, f));
    const order = [...new Set(frets.filter(f => f > 0))].sort((a, b) => a - b);
    return {frets, fingers:frets.map(f => f > 0 ? order.indexOf(f) + 1 : 0)};
  }
  if (bassCache[name]) return bassCache[name];
  const info = CHORD_INFO[name], c = sbParseChord(name);
  if (!info || !c) return null;
  const pcs = new Set(info.frets.map((f, i) => f === null ? null : (OPEN_STRINGS[i] + f) % 12).filter(x => x !== null));
  const has = iv => pcs.has((c.root + iv) % 12), fe = (c.root - 4 + 12) % 12, fa = (c.root - 9 + 12) % 12;
  let frets;
  if (c.suffix === "dim") frets = [fe, fe + 1, fe + 2, fe];
  else if (fe <= fa) {
    const f = fe;
    frets = [f, f + 2, has(11) ? f + 1 : has(10) ? f : f + 2, has(4) ? f + 1 : has(3) ? f : has(5) ? f + 2 : null];
  } else {
    const f = fa;
    frets = [null, f, f + 2, has(10) ? f : has(11) ? f + 1 : f + 2];
  }
  const order = [...new Set(frets.filter(f => f > 0))].sort((a, b) => a - b);
  return bassCache[name] = {frets, fingers:frets.map(f => f > 0 ? Math.min(4, order.indexOf(f) + 1) : 0)};
}
function bassDiagram(name, easy = false) {
  const shape = bassShape(name, easy);
  if (!shape) return "";
  const played = shape.frets.filter(f => f > 0), high = played.length && Math.max(...played) > 4;
  const base = high ? Math.min(...played) - 1 : 0, frets = shape.frets.map(f => f ? f - base : f);
  const sx = 26, sy = 24, ox = high ? 34 : 18, oy = 26, w = ox + 18 + sx * 3, h = oy + sy * 4 + 22, color = CHORD_INFO[name].color;
  let svg = '<svg class="duo-chord" viewBox="0 0 ' + w + " " + h + '" aria-hidden="true">' + (high ? '<text x="2" y="' + (oy + sy * .5 + 4) + '" font-size="11" font-weight="700" fill="#6b5240">' + (base + 1) + 'fr</text>' : '<rect x="' + (ox - 1) + '" y="' + (oy - 3) + '" width="' + (sx * 3 + 2) + '" height="5" rx="1.5" fill="#6b5240"/>');
  for (let f = 1; f <= 4; f++) svg += '<line x1="' + ox + '" x2="' + (ox + sx * 3) + '" y1="' + (oy + f * sy) + '" y2="' + (oy + f * sy) + '" stroke="#b9a68b" stroke-width="2"/>';
  frets.forEach((fret, i) => {
    const x = ox + (opt.lefty ? 3 - i : i) * sx;
    svg += '<line x1="' + x + '" x2="' + x + '" y1="' + oy + '" y2="' + (oy + 4 * sy) + '" stroke="#7d6a55" stroke-width="' + (3 - i * .4) + '"/>';
    if (fret === null) svg += '<text x="' + x + '" y="' + (oy - 10) + '" text-anchor="middle" font-size="13" font-weight="700" fill="#a0505e">×</text>';
    else if (fret === 0) svg += '<circle cx="' + x + '" cy="' + (oy - 14) + '" r="5" fill="none" stroke="#2f7463" stroke-width="2"/>';
    else svg += '<circle cx="' + x + '" cy="' + (oy + (fret - .5) * sy) + '" r="9" fill="' + color + '"/><text x="' + x + '" y="' + (oy + (fret - .5) * sy + 4.5) + '" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">' + shape.fingers[i] + "</text>";
    svg += '<text x="' + x + '" y="' + (h - 4) + '" text-anchor="middle" font-size="10" fill="#7a8b84">' + (4 - i) + "</text>";
  });
  return svg + "</svg>";
}
function bassPlay(name, arp = false, easy = easyOn.has(name)) {
  const shape = bassShape(name, easy);
  if (!shape) return;
  soundContext(); hushAll();
  const vol = .32 * (volumeLevel() || 0), t = context.currentTime + .03;
  shape.frets.map((f, i) => f === null ? null : BASS_LOW[i] + f).filter(x => x !== null)
    .forEach((midi, k) => playPluck(midi, t + k * (arp ? .3 / opt.arpRate : .045), vol, arp ? 1.6 : 1.8));
}
const isBass = () => typeof guitar !== "undefined" && guitar === "bass";

function chordInstrumentControls() {
  const pick = type => { if (type === guitar) return; guitar = type; selectedString = 0; preferences.save("guitar", guitar);
    refreshTuning(); sbStopTune(); renderChords(); };
  return el("div", {class:"chord-top"},
    el("div", {class:"chord-inst", role:"radiogroup", "aria-label":tr("Chọn đàn")}, ...["classic", "electric", "bass"].map(type =>
      el("button", {type:"button", role:"radio", "aria-checked":String(guitar === type), title:HS_NAMES[type], onclick:() => pick(type)},
        el("span", {class:"tab-ico", html:TAB_ICONS[type]}), el("b", {text:HS_NAMES[type]})))));
}

// ----- views -----
function sbEditor() {
  const ed = sbState.editing, mineList = sbMine(), old = ed.id ? mineList.find(s => s.id === ed.id) : null;
  const title = el("input", {class:"sb-title-in", type:"text", maxlength:"80", placeholder:tr("Tên bài hát"), value:old?.title || ed.title || ""});
  const area = el("textarea", {class:"sb-area", spellcheck:"false", placeholder:tr("Dán lời bài hát và hợp âm vào đây. Ví dụ:") + "\n\n[C]Twinkle, twinkle, [F]little [C]star\n[F]How I [C]wonder [G]what you [C]are\n\n" + tr("hoặc") + "\n\nC" + " ".repeat(17) + "F      C\nTwinkle, twinkle, little star\nF     C      G        C\nHow I wonder what you are"});
  area.value = old?.text || ed.text || "";
  const status = el("small", {class:"sb-status", "aria-live":"polite"});
  const found = el("small", {class:"sb-found"});
  const preview = () => { const chords = sbChordsIn(sbParse(area.value)); found.textContent = chords.length ? tr("Tìm thấy hợp âm:") + " " + chords.join("  ") : tr("Chưa thấy hợp âm nào."); };
  area.addEventListener("input", preview); preview();
  const file = el("input", {type:"file", accept:"image/*", hidden:"", onchange:e => { const f = e.target.files[0]; if (f) sbReadImage(f, status, area, title); e.target.value = ""; }});
  // optional music file: with it the sheet follows the recording, without it DOOME strums the chords itself
  let audioFile = null, audioDrop = false;
  const audioName = el("small", {class:"sb-ed-audio-name"});
  const showAudio = name => {
    audioName.replaceChildren(name ? "🎵 " + name : tr("Chưa có file nhạc: DOOME sẽ tự đệm hợp âm theo bài."));
    if (name) audioName.append(el("button", {type:"button", class:"sb-btn icon", "aria-label":tr("Bỏ nhạc"), title:tr("Bỏ nhạc"), text:"✕", onclick:() => { audioFile = null; audioDrop = true; showAudio(""); }}));
  };
  showAudio("");
  if (old) sbAudioGet(old.id).then(rec => { if (rec && !audioFile && !audioDrop) showAudio(rec.name || tr("Nhạc của bài")); });
  const audioPick = el("input", {type:"file", accept:"audio/*,.mp3,.m4a,.wav,.ogg,.aac,.flac", hidden:"", onchange:e => {
    const f = e.target.files[0]; e.target.value = "";
    if (!f) return;
    if (f.size > 60 * 1024 * 1024) { status.textContent = tr("File nhạc lớn quá (tối đa 60 MB)."); return; }
    audioFile = f; audioDrop = false; showAudio(f.name);
  }});
  let bpmVal = old?.bpm || 80;
  const bpmOut = el("b", {class:"sb-bpm-v", text:String(bpmVal)});
  const bpmStep = d => { bpmVal = Math.max(40, Math.min(200, bpmVal + d)); bpmOut.textContent = String(bpmVal); };
  const bpmBox = el("div", {class:"sb-ed-bpm"},
    el("span", {class:"sb-ed-label", text:tr("Tốc độ bài (BPM)")}),
    el("div", {class:"sb-step"}, el("button", {type:"button", "aria-label":"BPM −", text:"−", onclick:() => bpmStep(-5)}), bpmOut, el("button", {type:"button", "aria-label":"BPM +", text:"+", onclick:() => bpmStep(5)})),
    el("small", {class:"sb-ed-hint", text:tr("Không biết thì để 80. Bài chậm khoảng 60–80, bài vui nhanh khoảng 100–130.")}));
  const save = async () => {
    const text = area.value.trim();
    if (!text) { status.textContent = tr("Chưa có nội dung để lưu."); return; }
    const list = sbMine(), id = old?.id || "u-" + Date.now().toString(36);
    if (audioFile) {
      status.textContent = tr("Đang lưu nhạc…");
      try { await sbAudioPut(id, {blob:audioFile, name:audioFile.name, type:audioFile.type}); }
      catch { status.textContent = tr("Trình duyệt không cho lưu file nhạc này."); return; }
    } else if (audioDrop) await sbAudioDel(id);
    if (sbPlayer.id === id) sbStopAudio();
    const song = {id, title:title.value.trim() || tr("Bài chưa đặt tên"), text, bpm:bpmVal, updated:Date.now()};
    sbSaveMine(old ? list.map(s => s.id === id ? song : s) : [song, ...list]);
    sbState.editing = null; sbState.id = id; sbState.pos = -1; sbState.bpm = bpmVal; renderChords();
  };
  return el("div", {class:"sb-editor"},
    el("div", {class:"sb-ed-head"}, title,
      el("button", {type:"button", class:"sb-btn", onclick:() => file.click()}, el("span", {"aria-hidden":"true", text:"📷 "}), tr("Tải ảnh")), file),
    area,
    bpmBox,
    el("div", {class:"sb-ed-audio"},
      el("button", {type:"button", class:"sb-btn", onclick:() => audioPick.click()}, el("span", {"aria-hidden":"true", text:"🎵 "}), tr("File nhạc (không bắt buộc)")), audioName, audioPick),
    el("div", {class:"sb-ed-foot"},
      el("div", {class:"sb-ed-info"}, found, status, el("small", {class:"sb-privacy", text:"🔒 " + tr("Bài cậu dán chỉ lưu trên máy cậu, không đăng lên đâu cả.")})),
      el("button", {type:"button", class:"sb-btn", text:tr("Huỷ"), onclick:() => { sbState.editing = null; renderChords(); }}),
      el("button", {type:"button", class:"sb-btn primary", text:tr("Lưu"), onclick:save})));
}
function sbSheet(song) {
  const v = sbView(song.id), parsed = sbParse(song.text), original = sbChordsIn(parsed);
  const shown = name => { const c = sbParseChord(name); if (!c) return name; const n = sbChordName(c, v.shift - v.capo); return v.simple ? sbSimplify(n) : n; };
  const used = [...new Set(original.map(shown))];
  const first = sbParseChord(original[0] || "C"), key = first ? sbChordName({...first, suffix:/^m(?!aj)/.test(first.suffix) ? "m" : "", bass:null}, v.shift) : "?";
  const advice = sbCapoAdvice(original, v.shift);
  const lines = parsed.map(line => {
    if (line.type === "gap") return el("div", {class:"sb-gap"});
    if (line.type === "head") return el("div", {class:"sb-head", text:line.text});
    return el("div", {class:"sb-line" + (line.chordsOnly ? " only" : "")}, ...line.segs.map(seg => {
      const name = seg.chord ? shown(seg.chord) : "";
      return el("span", {class:"sb-seg" + (name ? " has" : "") + (name && !seg.text.trim() ? " bare" : "")},
        name ? el("button", {type:"button", class:"sb-ch", text:name, title:tr("Phát từ đây")}) : el("span", {class:"sb-ch empty"}),
        el("span", {class:"sb-ly", text:seg.text || " "}));
    }));
  });
  const sheet = el("div", {class:"sb-sheet", tabindex:"0"}, ...lines, el("div", {class:"sb-end", text:"— " + tr("Hết bài") + " —"}));
  // tap anywhere in the words: play the song again from that chord (after a short pause)
  sheet.addEventListener("click", e => {
    if (e.target.closest(".sb-end")) return;
    const all = [...sheet.querySelectorAll(".sb-seg.has")];
    if (!all.length) return;
    const seg = e.target.closest(".sb-seg.has");
    let i = seg ? all.indexOf(seg) : all.findIndex(x => e.target.compareDocumentPosition(x) & Node.DOCUMENT_POSITION_FOLLOWING);
    if (i < 0) i = all.length - 1;
    sbState.focus = all[i].querySelector(".sb-ch")?.textContent || null;
    sbPlayFrom(i);
  });
  const stepper = (label, value, minus, plus, title) => el("div", {class:"sb-step", title},
    el("span", {class:"sb-step-l", text:label}),
    el("button", {type:"button", "aria-label":label + " −", text:"−", onclick:minus}),
    el("b", {text:value}),
    el("button", {type:"button", "aria-label":label + " +", text:"+", onclick:plus}));
  const tools = el("div", {class:"sb-tools"},
    stepper(tr("Tông"), key + (v.shift ? " (" + (v.shift > 0 ? "+" : "") + v.shift + ")" : ""), () => sbSetView(song.id, {shift:((v.shift - 1 + 18) % 12) - 6}), () => sbSetView(song.id, {shift:((v.shift + 1 + 18) % 12) - 6}), tr("Đổi tông cho vừa giọng")),
    stepper(tr("Capo"), v.capo ? tr("ngăn") + " " + v.capo : tr("không"), () => sbSetView(song.id, {capo:Math.max(0, v.capo - 1)}), () => sbSetView(song.id, {capo:Math.min(9, v.capo + 1)}), tr("Kẹp capo để bấm thế dễ hơn")),
    el("button", {type:"button", class:"sb-tog", role:"switch", "aria-checked":String(v.simple), onclick:e => { e.currentTarget.setAttribute("aria-checked", String(!v.simple)); preferences.save(sbSettingsKey(song.id), {...v, simple:!v.simple}); setTimeout(renderChords, 280); }}, el("i"), el("span", {text:"🤏 " + tr("Đơn giản")})),
    el("button", {type:"button", class:"sb-tog sb-mute", role:"switch", "aria-checked":String(sbState.mute), title:tr("Tắt tiếng đàn hợp âm để tự đánh theo"),
      onclick:e => { sbState.mute = !sbState.mute; e.currentTarget.setAttribute("aria-checked", String(sbState.mute)); try { preferences.save(sbMuteKey(), sbState.mute); } catch {} if (sbPlayer.tune && !sbPlayer.tune.audio) { const i = Math.max(0, sbState.pos); sbStopTune(); sbPlayFrom(i); } }},
      el("i"), el("span", {text:"🔇 " + tr("Tắt tiếng hợp âm")})));
  const tip = advice.capo && advice.capo !== v.capo && advice.easy > advice.now
    ? el("button", {type:"button", class:"sb-capo-tip", onclick:() => sbSetView(song.id, {capo:advice.capo})},
        "💡 " + tr("Kẹp capo ngăn") + " " + advice.capo + " → " + tr("bấm thế dễ hơn") + " (" + advice.easy + "/" + advice.total + ")")
    : v.capo ? el("span", {class:"sb-capo-note", text:"🎸 " + tr("Kẹp capo ở ngăn") + " " + v.capo + ", " + tr("bấm theo hợp âm bên dưới. Nghe ra tông") + " " + key + "."}) : "";
  const dias = el("div", {class:"sb-dias"}, ...used.map(name => {
    const html = sbDiagram(name, v.simple);
    return el("button", {type:"button", class:"sb-dia" + (sbState.focus === name ? " on" : ""), "data-name":name, title:tr("Nghe") + " " + name, onclick:() => sbStrum(name, v.simple)},
      el("b", {text:name}), html ? el("span", {html}) : el("span", {class:"sb-dia-none", text:"?"}));
  }));
  const head = el("div", {class:"sb-song-head"},
    el("div", {class:"sb-song-t"}, el("b", {text:song.title}), el("small", {text:song.mine ? "🔒 " + tr("Bài của cậu · chỉ trên máy này") : sbNote(song.note)})),
    song.mine ? el("div", {class:"sb-own"},
      el("button", {type:"button", class:"sb-btn", text:"✎ " + tr("Sửa"), onclick:() => { sbState.editing = {id:song.id}; renderChords(); }}),
      el("button", {type:"button", class:"sb-btn danger", text:"🗑", "aria-label":tr("Xoá bài"), onclick:e => {
        const b = e.currentTarget;
        if (!b.dataset.sure) { b.dataset.sure = "1"; b.textContent = tr("Bấm lần nữa để xoá"); setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = "🗑"; } }, 3000); return; }
        sbStopAudio(); sbAudioDel(song.id); sbSaveMine(sbMine().filter(s => s.id !== song.id)); sbState.id = null; renderChords(); }})) : "");
  if (song.mine) tools.append(sbAudioBox(song));
  const run = el("div", {class:"sb-run"},
    el("button", {type:"button", class:"sb-nav", "aria-label":tr("Hợp âm trước"), title:tr("Hợp âm trước") + " (←)", text:"◀", onclick:() => { sbStopTune(); sbGo(sbState.pos - 1); }}),
    el("div", {class:"sb-cur"}, el("small", {text:tr("Đang")}), el("b", {class:"sb-cur-name", text:"–"})),
    el("div", {class:"sb-next"}, el("small", {text:tr("Tiếp theo")}), el("b", {class:"sb-next-name", text:"–"})),
    el("button", {type:"button", class:"sb-nav", "aria-label":tr("Hợp âm sau"), title:tr("Hợp âm sau") + " (→)", text:"▶", onclick:() => { sbStopTune(); sbGo(sbState.pos + 1); }}),
    el("button", {type:"button", class:"sb-btn primary sb-go", title:tr("Phát từ hợp âm đang chọn") + " (Space)", onclick:() => sbTogglePlay()}),
    el("div", {class:"sb-step sb-bpm", title:tr("Tốc độ (BPM)")}, el("span", {class:"sb-step-l", text:"BPM"}),
      el("button", {type:"button", "aria-label":"BPM −", text:"−", onclick:() => { sbState.bpm = Math.max(40, sbState.bpm - 5); sbRefreshRun(); }}),
      el("b", {class:"sb-bpm-v"}), el("button", {type:"button", "aria-label":"BPM +", text:"+", onclick:() => { sbState.bpm = Math.min(180, sbState.bpm + 5); sbRefreshRun(); }})),
    song.sched ? el("span", {class:"sb-run-note", text:tr("Theo đúng nhịp bài")}) : el("div", {class:"sb-per", role:"radiogroup", "aria-label":tr("Số phách mỗi hợp âm")}, el("span", {class:"sb-step-l", text:tr("Phách")}),
      ...[2, 4, 8].map(n => el("button", {type:"button", role:"radio", "aria-checked":String(sbState.per === n), text:String(n), onclick:e => { sbState.per = n; sbStopTune(); e.currentTarget.parentElement.querySelectorAll("button").forEach(b => b.setAttribute("aria-checked", String(b === e.currentTarget))); }}))));
  requestAnimationFrame(() => { if (sbState.pos >= 0) sbGo(sbState.pos, {strum:false, smooth:false}); sbRefreshRun(); });
  return el("div", {class:"sb-view"}, head, tools, tip, run, el("div", {class:"sb-body"}, el("div", {class:"sb-sheet-wrap"}, sheet), dias));
}
// ----- step through the chords: the current chord and its words light up, karaoke style -----
function sbGo(i, {strum = true, smooth = true} = {}) {
  const segs = [...document.querySelectorAll("#chords .sb-seg.has")];
  if (!segs.length) return;
  i = Math.max(0, Math.min(segs.length - 1, i));
  sbState.pos = i;
  document.querySelectorAll("#chords .sb-seg.now, #chords .sb-seg.done").forEach(x => x.classList.remove("now", "done"));
  document.querySelectorAll("#chords .sb-line.now").forEach(x => x.classList.remove("now"));
  const seg = segs[i], line = seg.closest(".sb-line");
  seg.classList.add("now"); line?.classList.add("now");
  if (line) for (const other of line.querySelectorAll(".sb-seg.has")) { if (other === seg) break; other.classList.add("done"); }
  const name = seg.querySelector(".sb-ch").textContent, next = segs[i + 1]?.querySelector(".sb-ch").textContent || "–";
  const cur = document.querySelector("#chords .sb-cur-name"), nx = document.querySelector("#chords .sb-next-name");
  if (cur) cur.textContent = name;
  if (nx) nx.textContent = next;
  document.querySelectorAll("#chords .sb-dia").forEach(d => d.classList.toggle("on", d.dataset.name === name));
  const d = document.querySelector('#chords .sb-dia[data-name="' + CSS.escape(name) + '"]'), box = d?.parentElement;
  if (d && box) box.scrollTo({left:d.offsetLeft - box.clientWidth / 2 + d.offsetWidth / 2, top:d.offsetTop - box.clientHeight / 2 + d.offsetHeight / 2, behavior:smooth ? "smooth" : "auto"});
  const sheet = document.querySelector("#chords .sb-sheet");
  if (sheet && line && !sbPlayer.tune) {
    const top = line.getBoundingClientRect().top - sheet.getBoundingClientRect().top + sheet.scrollTop;
    sheet.scrollTo({top:top - sheet.clientHeight * .35, behavior:smooth ? "smooth" : "auto"});
  }
  if (strum) { const v = sbView(sbState.id); sbStrum(name, v.simple); }
}
function sbRefreshRun() {
  const b = document.querySelector("#chords .sb-go"), bpm = document.querySelector("#chords .sb-run .sb-bpm-v");
  if (b) b.textContent = sbPlayer.tune ? "⏹ " + tr("Dừng") : "▶ " + tr("Phát");
  if (bpm) bpm.textContent = String(sbState.bpm);
}
function renderSongbook() {
  // A detour to a preset must keep the unsaved song and its selected audio file.
  if (sbState.editing?.owner && sbState.editing.owner !== profileSpace) sbState.editing = null;
  const mine = sbMine();
  if (!sbState.editing && (!sbState.id || !sbSong(sbState.id))) { sbState.id = (mine[0] || SB_SAMPLES[0]).id; sbState.bpm = sbSong(sbState.id)?.bpm || 80; }
  const item = s => el("button", {type:"button", class:"sb-item", "aria-current":String(!sbState.editing && s.id === sbState.id),
    onclick:() => { sbStopTune(); if (s.id !== sbState.id) { sbStopAudio(); sbState.pos = -1; sbState.bpm = s.bpm || 80; } sbState.editing = null; sbState.id = s.id; sbState.focus = null; renderChords(); }},
    el("b", {text:s.title}), el("small", {text:sbChordsIn(sbParse(s.text)).slice(0, 5).join(" ")}));
  const list = el("div", {class:"sb-list"},
    el("button", {type:"button", class:"sb-add", "aria-current":String(!!sbState.editing && !sbState.editing.id), onclick:() => { sbState.editing = {}; renderChords(); }}, "＋ " + tr("Thêm bài")),
    mine.length ? el("small", {class:"sb-group", text:tr("Bài của cậu")}) : "",
    ...mine.map(s => item({...s, mine:true})),
    el("small", {class:"sb-group", text:tr("Bài mẫu (hết bản quyền)")}),
    ...[1, 2, 3].flatMap(lv => [el("small", {class:"sb-level sb-level-" + lv, text:tr(["", "Dễ", "Vừa", "Khó"][lv])}), ...SB_SAMPLES.filter(s => s.level === lv).map(item)]));
  if (sbState.editing) {
    sbLeave();
    sbState.editing.owner = profileSpace;
    sbState.editing.form ??= sbEditor();
  }
  const main = sbState.editing?.form ?? sbSheet(sbSong(sbState.id));
  const pane = el("div", {class:"chord-pane sb-pane"}, list, main);
  requestAnimationFrame(() => {
    const panel = $("chords"); if (panel) panel.scrollTop = 0;
    // keep the chosen song visible in the list
    const cur = list.querySelector('.sb-item[aria-current="true"]');
    if (cur) { const lr = list.getBoundingClientRect(), cr = cur.getBoundingClientRect();
      if (cr.top < lr.top || cr.bottom > lr.bottom) list.scrollTop += cr.top - lr.top - lr.height / 2 + cr.height / 2;
      if (cr.left < lr.left || cr.right > lr.right) list.scrollLeft += cr.left - lr.left - lr.width / 2 + cr.width / 2; }
  });
  return pane;
}
// leaving the Songs view (another page, another browser tab, or the window hidden) stops the music
function sbLeave() { sbStopTune(); if (sbPlayer.audio && !sbPlayer.audio.paused) sbPlayer.audio.pause(); }
addEventListener("hashchange", () => { if (!/chords/.test(location.hash)) { sbLeave(); sbStopAudio(); } });
document.addEventListener("visibilitychange", () => { if (document.hidden) sbLeave(); });
addEventListener("pagehide", sbLeave);

Object.assign(translations, {
  "Dễ": "Easy",
  "Vừa": "Medium",
  "Khó": "Hard",
  "Tốc độ bài (BPM)": "Song speed (BPM)",
  "Không biết thì để 80. Bài chậm khoảng 60–80, bài vui nhanh khoảng 100–130.": "Not sure? Leave it at 80. Slow songs are about 60–80, upbeat ones about 100–130.",
  "Lọc hợp âm": "Filter chords",
  "Chọn bài": "Pick a song",
  "Tắt tiếng hợp âm": "Mute chords",
  "Đã đọc xong và xếp hợp âm vào lời. Xem lại một chút rồi bấm Lưu nhé.": "Done: chords are placed over the words. Have a quick look, then press Save.",
  "Tắt tiếng đàn hợp âm để tự đánh theo": "Mute the chord strums so you can play along",
  "Phát từ hợp âm đang chọn": "Play from the selected chord",
  "Phát từ đây": "Play from here",
  "File nhạc (không bắt buộc)": "Music file (optional)",
  "Chưa có file nhạc: DOOME sẽ tự đệm hợp âm theo bài.": "No music file: DOOME will strum the chords for you.",
  "Theo đúng nhịp bài": "Follows the song's rhythm",
  "Bài hát": "Songs",
  "Thêm bài": "Add a song",
  "Bài của cậu": "Your songs",
  "Bài mẫu (hết bản quyền)": "Sample songs (public domain)",
  "Tên bài hát": "Song title",
  "Dán lời bài hát và hợp âm vào đây. Ví dụ:": "Paste the lyrics and chords here. For example:",
  "hoặc": "or",
  "Tải ảnh": "Upload photo",
  "Tìm thấy hợp âm:": "Chords found:",
  "Chưa thấy hợp âm nào.": "No chords found yet.",
  "Bài cậu dán chỉ lưu trên máy cậu, không đăng lên đâu cả.": "Songs you paste stay on this device and are never posted anywhere.",
  "Huỷ": "Cancel",
  "Chưa có nội dung để lưu.": "Nothing to save yet.",
  "Bài chưa đặt tên": "Untitled song",
  "Đang tải bộ đọc chữ… (lần đầu cần mạng)": "Loading the text reader… (needs internet the first time)",
  "Đang đọc ảnh…": "Reading the photo…",
  "Chưa đọc được ảnh. Cần mạng để tải bộ đọc chữ lần đầu, hoặc thử ảnh rõ hơn.": "Couldn't read the photo. The reader needs internet the first time, or try a clearer picture.",
  "Hết bài": "End",
  "Tông": "Key",
  "Capo": "Capo",
  "ngăn": "fret",
  "không": "none",
  "Đổi tông cho vừa giọng": "Change key to suit your voice",
  "Kẹp capo để bấm thế dễ hơn": "Use a capo for easier shapes",
  "Đơn giản": "Simplify",
  "Kẹp capo ngăn": "Capo on fret",
  "bấm thế dễ hơn": "easier shapes",
  "Kẹp capo ở ngăn": "Capo on fret",
  "bấm theo hợp âm bên dưới. Nghe ra tông": "play the shapes below. It sounds in",
  "Nghe": "Play",
  "Bài của cậu · chỉ trên máy này": "Your song · on this device only",
  "Sửa": "Edit",
  "Xoá bài": "Delete song",
  "Bấm lần nữa để xoá": "Tap again to delete",
  "File nhạc lớn quá (tối đa 60 MB).": "That file is too big (60 MB max).",
  "Đang lưu nhạc…": "Saving music…",
  "Trình duyệt không cho lưu file nhạc này.": "The browser couldn't store this file.",
  "Phát": "Play",
  "Tua nhạc": "Seek",
  "Tốc độ nhạc": "Playback speed",
  "Nhạc của bài": "Song audio",
  "Bỏ nhạc": "Remove music",
  "Nghe mẫu": "Play sample",
  "Dừng": "Stop",
  "Hợp âm trước": "Previous chord",
  "Hợp âm sau": "Next chord",
  "Đang": "Now",
  "Tiếp theo": "Next",
  "Tốc độ (BPM)": "Speed (BPM)",
  "Số phách mỗi hợp âm": "Beats per chord",
  "Phách": "Beats"
});

function renderChords(dir = 0) {
  if (activePage==="chords") deviceChecks.stopPractice();
  syncPresetButton();
  const root = $("chords-root");
  if (!root) return;
  $("chords")?.classList.toggle("songs-view", chordTab === "songs");
  const flat = innerHeight < 520 && innerWidth > innerHeight;
  root.style.setProperty("--cols", flat ? 5 : 3);
  if (chordTab !== "songs") { sbStopTune(); sbStopAudio(); }
  const tabs = el("div", {class:"lib-seg chord-tabs", role:"tablist"}, ...[["chords", "Hợp âm"], ["songs", "Bài hát"], ["camera", "Camera"]].map(([id, text]) =>
    el("button", {type:"button", role:"tab", "aria-selected":String(chordTab === id), onclick:() => { if (chordTab === id) return; chordTab = id; renderChords(); }},
      el("span", {class:"tab-ico", html:id === "camera" ?
        '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-4v12l-6-4z"/></svg>' : id === "songs" ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 8h16M9.3 3v18M14.7 3v18"/><circle cx="12" cy="13" r="1.6"/></svg>'}), el("b", {text:tr(text)}))));
  let body;
  if (chordTab === "chords" && chordPreset) {
    const first = chordPreset.sheet ? Math.floor(chordPreset.index / SHEET_CHORD_PAGE) * SHEET_CHORD_PAGE : 0;
    const visible = chordPreset.sheet ? chordPreset.chords.slice(first,first + SHEET_CHORD_PAGE) : chordPreset.chords;
    const tiles = visible.map((name,offset) => {
      const tile = chordTile(name);
      if (chordPreset.sheet) {
        if (chordPreset.index === first + offset) tile.setAttribute("aria-current","step");
        tile.addEventListener("click", () => {
          setSheetChordIndex(first + offset);
          tile.parentNode.querySelector('[aria-current="step"]')?.removeAttribute("aria-current");
          tile.setAttribute("aria-current","step");
        }, true);
      }
      return tile;
    });
    body = el("div", {class:"chord-pane chord-preset-view"},
      chordPresetHeading(),
      el("div", {class:"chord-grid9"}, ...tiles));
  } else if (chordTab === "chords") {
    const list = chordList();
    chordIdx = Math.min(chordIdx, Math.max(0, Math.ceil(list.length / CHORD_PAGE) - 1));
    const chips = (items, value, set) => el("div", {class:"chip-row"}, ...items.map(([id, text]) =>
      el("button", {type:"button", "aria-pressed":String(value === id), text:tr(text), onclick:() => { set(id); chordIdx = 0; renderChords(); }})));
    body = el("div", {class:"chord-pane chord-wide"}, el("div", {class:"chord-side"},
      el("small", {class:"chord-side-label", text:tr("Nốt gốc")}),
      chips([["all", "Tất cả"], ..."CDEFGAB".split("").map(r => [r, r])], chordRoot, v => { chordRoot = v; }),
      el("small", {class:"chord-side-label", text:tr("Loại hợp âm")}),
      chips(CHORD_TYPES, chordKind, v => { chordKind = v; }),
      el("p", {class:"chord-tip", text:"💡 " + tr("Hợp âm có thế bấm chuẩn sẵn, chỉ cần đặt ngón đúng phím và đúng dây. Tay nhỏ khó với? Chọn 🤏 Thế dễ.")})), el("div", {class:"chord-main"},
      list.length ? pageFlipper(el("div", {class:"chord-grid9"}, ...list.slice(chordIdx * CHORD_PAGE, chordIdx * CHORD_PAGE + CHORD_PAGE).map(chordTile)), Math.ceil(list.length / CHORD_PAGE), chordIdx)
        : el("p", {class:"chords-intro", text:tr("Không có hợp âm nào khớp bộ lọc.")})));
  } else body = chordTab==="camera" ? deviceChecks.chordCamera() : renderSongbook();
  const header = el("header", {class:"chord-library-header"}, tabs, chordInstrumentControls());
  root.replaceChildren(header, body);
  if (dir) root.querySelector(".chord-grid9")?.classList.add(dir > 0 ? "in-next" : "in-prev");
}
document.addEventListener("keydown", e => {
  if (activePage !== "chords" || document.querySelector("dialog[open]:not(#sheet-panel)") ||
      /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
  if (chordTab === "chords") {
    if (dir) chordStep(dir);
  } else if (chordTab==="songs" && !sbState.editing) {
    if (dir) { e.preventDefault(); sbStopTune(); sbGo(sbState.pos + dir); }
    else if (e.key === " " && !e.target.closest("button")) { e.preventDefault(); sbTogglePlay(); }
  }
});

const greetingName = $("greeting-name");
const greetingForm = $("greeting-name-form");
const greetingNameKey = () => "greeting-name:" + (account ? "account:" + profileSpace : "guest");

function showGreetingName() {
  const name = displayUsername() || preferences.read(greetingNameKey(), "") || (language === "en" ? "User" : "bạn");
  greetingName.value = name;
  greetingName.title = name;
  greetingForm.dataset.name = name;
}

const greetingNicknames = {
  en: [
    "Aria", "Coda", "Jazz", "Riff", "Echo", "Indie", "Milo", "Miso", "Lyra", "Juno",
    "Luna", "Daisy", "Maple", "Pip", "Sunny", "Clover", "Mochi", "Finn", "Taro", "Muse",
    "Rhythm", "Melody", "Tempo", "Chime", "Piper", "Banjo", "Lyric", "Bowie", "Cleo", "Solo",
    "Nova", "Ember", "Comet", "Atlas", "Rain", "Sky", "Orion", "Dawn", "Misty", "Star",
    "Hazel", "Birch", "Fern", "Sage", "Willow", "Cedar", "Moss", "Basil", "Lily", "Ivy",
    "Poppy", "Tulip", "Bloom", "Flora", "Holly", "Peach", "Cherry", "Olive", "Plum", "Kiwi",
    "Mango", "Fig", "Berry", "Honey", "Cookie", "Chai", "Toast", "Bean", "Cocoa", "Latte",
    "Waffle", "Jelly", "Sugar", "Pudding", "Choco", "Toffee", "Ginger", "Biscuit", "Muffin", "Mint",
    "Robin", "Bunny", "Bear", "Fox", "Otter", "Finch", "Wren", "Panda", "Teddy", "Dove",
    "Scout", "Pebble", "River", "Ocean", "Brook", "Coral", "Breeze", "Frost", "Snow", "Aspen",
    "Ollie", "Rio", "Kiki", "Nori", "Yuki", "Lulu", "Coco", "Remy", "Zuri", "Niko",
    "Theo", "Ruby", "Gem", "Pearl", "Bumble", "Lucky", "Doodle", "Pixie", "Ziggy", "Blue"
  ],
  vi: [
    "Bông", "Mây", "Nắng", "Gió", "Mơ", "Mít", "Bơ", "Cốm", "Mận", "Đậu",
    "Gạo", "Sáo", "Nốt", "Mè", "Kem", "Su", "Miu", "Na", "Tít", "Bắp",
    "Bống", "Bột", "Bún", "Sữa", "Cacao", "Mía", "Bánh", "Mứt", "Mật", "Gừng",
    "Dâu", "Lê", "Cam", "Quýt", "Xoài", "Đào", "Dừa", "Táo", "Nho", "Vải",
    "Hạt", "Khoai", "Chanh", "Măng", "Ổi", "Bưởi", "Dưa", "Bí", "Bầu", "Me",
    "Nếp", "Tép", "Cua", "Sò", "Hến", "Tôm", "Ốc", "Cá", "Sóc", "Thỏ",
    "Mèo", "Cún", "Nhím", "Gấu", "Nai", "Én", "Sẻ", "Ong", "Gà", "Cừu",
    "Mưa", "Sương", "Tuyết", "Trăng", "Sao", "Sóng", "Biển", "Suối", "Hồ", "Bình Minh",
    "Mai", "Lan", "Ly", "Sen", "Cúc", "Hồng", "Huệ", "Trúc", "Quỳnh", "Sim",
    "Lá", "Cỏ", "Tre", "Lúa", "Mầm", "Hoa", "Nụ", "Thông", "Rêu", "Chồi",
    "Bim", "Bin", "Bo", "Bon", "Bi", "Tí", "Tin", "Tũn", "Ken", "Zin",
    "Mi", "La", "Đô", "Si", "Sol", "Nhạc", "Nhịp", "Mộc", "Bổng", "Trầm"
  ]
};
function saveGreetingName(name) {
  if (account) {
    if (name !== displayUsername() || profileEdit.draft !== null) {
      previewUsername(name);
      commitUsername();
    }
  } else if (name !== greetingForm.dataset.name) {
    preferences.save(greetingNameKey(), name);
  }
  showGreetingName();
}
// Finish a full set before reusing names. Keep the last 30 out of the next draws, too.
function drawGreetingName(value = greetingName.value) {
  const key = "greeting-rolls:" + language + ":" + greetingNameKey();
  const current = value.trim().normalize().toLowerCase();
  const list = greetingNicknames[language];
  const {used = [], recent = list.filter(name => name.toLowerCase() === current)} = preferences.read(key, {});
  const seen = new Set(used);
  const names = list.filter(name => name.toLowerCase() !== current);
  let choices = names.filter(name => !seen.has(name));
  if (!choices.length) {
    seen.clear();
    choices = names;
  }
  const fresh = choices.filter(name => !recent.includes(name));
  const next = pick(fresh.length ? fresh : choices);
  seen.add(next);
  preferences.save(key, {used:[...seen], recent:[...recent, next].slice(-30)});
  return next;
}

$("greeting-random").onclick = () => {
  const next = drawGreetingName();
  saveGreetingName(next);
  $("greeting-announcement").textContent = $("greet").textContent + " " + next;
};

greetingName.onfocus = () => greetingName.select();
greetingName.oninput = () => {
  if (account) previewUsername(greetingName.value);
};
greetingName.onblur = () => saveGreetingName(greetingName.value.trim());
greetingForm.onsubmit = event => {
  event.preventDefault();
  greetingName.blur();
};
greetingName.addEventListener("keydown", event => {
  if (event.key !== "Escape" || event.isComposing) return;
  event.preventDefault();
  event.stopPropagation();
  greetingName.value = account || greetingForm.dataset.name;
  greetingName.blur();
});

function renderHello() {
  const now = new Date(), h = now.getHours();
  $("clock").textContent = String(h).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
  const greeting = tr(h < 5 || h >= 18 ? "Chào buổi tối" : h < 11 ? "Chào buổi sáng" : h < 13 ? "Chào buổi trưa" : "Chào buổi chiều");
  $("greet").textContent = greeting + ",";
  // A clock refresh must not replace a name while it is being typed.
  if (document.activeElement !== greetingName) showGreetingName();
}
setInterval(renderHello, 15000);
function renderInstrument() {
  syncStringSelectors();
  document.querySelectorAll("[data-instrument-select]").forEach(select => select.value = guitar);
  renderStrings();
}
document.querySelectorAll("[data-instrument-select]").forEach(select => {
  select.onchange = () => {
    guitar = select.value;
    preferences.save("guitar", guitar);
    refreshTuning();
    if (activePage === "learn") songLearn.render();
    if (activePage === "chord-practice") renderChordPractice();
    if (activePage === "chords" && chordTab !== "songs") renderChords();
  };
});
const practiceToggle = $("practice-toggle");
const practiceRoutes = {tempo:"speed", chords:"chord-practice", tuner:"ear-training"};
const basicTools = Object.fromEntries(Object.entries(practiceRoutes).map(([tool, route]) => [route, tool]));
// Existing precision-tuner bookmarks still open the calibrated Tuner.
const pageForRoute = route => route === "precision-tuner" ? "tuner" : route;
const toolForRoute = route => basicTools[route] ?? pageForRoute(route);
let activeRoute, practiceEnabled = false;

practiceToggle.onclick = () => {
  const tool = toolForRoute(activeRoute);
  if (!Object.hasOwn(practiceRoutes, tool)) return;
  location.hash = "#/" + (practiceEnabled ? tool : practiceRoutes[tool]);
};

function showPage(focusHeading = false) {
  $("theory-panel").close();
  $("sheet-panel").close();
  $("preset-panel").close();
  let route = location.hash.slice(2);
  if (route === "stats") {
    route = "tempo";
    history.replaceState(history.state, "", "#/tempo");
  }
  if (route.startsWith("learn?")) {
    route = "learn";
    history.replaceState(history.state,"","#/learn");
  }
  const setupRequest = route.startsWith("tempo?setup=") ? route.slice(12) : null;
  if (setupRequest !== null) route = "tempo";
  if ($("tool-settings").open) $("tool-settings").close();
  if ($("speed-editor").open) $("speed-editor").close();
  if ($("setup-preview").open) $("setup-preview").close();
  if (route === "sky") route = "settings";
  if (route === "signin" || route === "signup") {
    authMode = route;
    route = account ? "learn" : "account";
  }
  const nextRoute = views.some(view => view.id === pageForRoute(route)) ? route : "tempo";
  const next = pageForRoute(nextRoute);
  const tool = toolForRoute(nextRoute);
  const canPractice = Object.hasOwn(practiceRoutes, tool);
  if (canPractice) practiceEnabled = nextRoute === practiceRoutes[tool];
  const returningFromSettings = activePage === "settings" && nextRoute === settingsReturn;
  const resetScroll = canPractice && nextRoute !== activeRoute && !returningFromSettings;
  // Looking up a shortcut does not interrupt the current bar.
  if (speedRun && next !== "speed" && !(next === "settings" && settingsTab === "support")) stopTempo();
  if (activePage === "tuner" && next !== "tuner") {
    const micPanel = $("tuner").querySelector(".mic-quick[open]");
    if (micPanel) micPanel.open = false;
    stopMicTest();
    stopMic();
    stopTunerNote();
  }
  if (activePage === "ear-training" && next !== activePage) earTrainer.stop();
  const tempoRouteActive = activePage === "tempo" || (activePage === "settings" && settingsReturn === "tempo");
  if (tempoRouteActive && next !== "settings" && next !== "tempo") stopTempo();
  if (next === "settings" && activePage !== "settings") settingsReturn = activeRoute || "tempo";
  if (activePage === "settings" && next !== "settings") {
    studio.leaveSettings();
    settingsTab = "account";
  }
  if (activePage === "account" && next !== "account" && !account) songLearn.clearTrial();
  if (next === "account" && activePage !== "account" && activePage !== "settings") authReturn = activeRoute;
  document.body.dataset.page = next;
  if (activePage === "learn" && next !== "learn") songLearn.stop();
  if (activePage === "chords" && next !== "chords") { deviceChecks.stopPractice(); hushAll(); }
  if (activePage === "chord-practice" && next !== "chord-practice") {
    if (context) hushAll();
    if (next === "chords") chordTab = "chords";
  }
  if (next === "chords") renderChords();
  activePage = next;
  activeRoute = nextRoute;
  const backgroundRoute = next === "settings" ? settingsReturn : nextRoute;
  const backgroundPage = pageForRoute(backgroundRoute);
  for (const view of views) view.hidden = view.id !== next && view.id !== backgroundPage;
  showPrecisionTuner(backgroundRoute === "precision-tuner");
  document.querySelectorAll(".dock [data-page]").forEach(link => {
    const toolId = link.dataset.page;
    if (Object.hasOwn(practiceRoutes, toolId)) link.href = "#/" + (practiceEnabled ? practiceRoutes[toolId] : toolId);
    if (toolId === tool) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  practiceToggle.hidden = !canPractice;
  syncPresetButton();
  practiceToggle.setAttribute("aria-pressed", String(practiceEnabled));
  if (canPractice) {
    practiceToggle.setAttribute("aria-controls", tool + " " + practiceRoutes[tool]);
  } else {
    practiceToggle.removeAttribute("aria-controls");
  }
  if (resetScroll) $(next).scrollTop = 0;
  if (next === "learn") songLearn.render();
  if (next === "tuner") fitTuner();
  if (next === "ear-training") earTrainer.render();
  if (next === "speed") renderSpeed();
  if (next === "chord-practice") renderChordPractice();
  if (next === "account") renderAccount();
  if (next === "settings") {
    showSettingsTab(settingsTab);
    renderSettings();
  }
  if (focusHeading) {
    const heading = $(next + "-title");
    heading.tabIndex = -1;
    if (!canPractice || document.activeElement !== practiceToggle) heading.focus({preventScroll:true});
    if (resetScroll) window.scrollTo(0, 0);
  }
  if (setupRequest !== null) studio.preview(setupRequest);
}
addEventListener("hashchange", () => {
  showPage(true);
});
document.addEventListener("visibilitychange", () => { if (document.hidden) stopTempo(); });
addEventListener("pagehide", () => stopTempo());
$("fullscreen").disabled = !document.fullscreenEnabled;
$("fullscreen").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {}
};
document.addEventListener("fullscreenchange",() => $("fullscreen").setAttribute("aria-pressed",String(Boolean(document.fullscreenElement))));
function applyLanguage() {
  renderHello();
  document.documentElement.lang = language;
  $("language").value = language;
  renderOptions(); if (activePage === "settings") renderSettings();
  if (activePage === "chords") renderChords();
  document.querySelectorAll("[data-translate]").forEach(node => node.textContent = tr(node.dataset.translate));
  document.querySelectorAll("[data-translate-label]").forEach(node => node.setAttribute("aria-label",tr(node.dataset.translateLabel)));
  document.querySelectorAll("[data-translate-placeholder]").forEach(node => node.setAttribute("placeholder",tr(node.dataset.translatePlaceholder)));
  document.querySelectorAll("[data-translate-title]").forEach(node => node.setAttribute("title",tr(node.dataset.translateTitle)));
  document.querySelectorAll("[data-translate-alt]").forEach(node => node.setAttribute("alt",tr(node.dataset.translateAlt)));
  $("play").textContent = tr(timer === undefined || speedRun ? "Bắt đầu" : "Dừng");
  $("microphone").textContent = tr(stream ? "Tắt mic" : "Bật mic");
  if (activePage === "speed") renderSpeed();
  if (activePage === "ear-training") earTrainer.render();
  if (activePage === "chord-practice") renderChordPractice();
  if (activePage === "learn") songLearn.render();
  renderAccount();
  if (activePage === "settings") studio.showTab(settingsTab, true);
  renderStrings();
}
$("language").onchange = event => {
  language = event.target.value;
  preferences.save("language", language);
  applyLanguage();
};
$("volume").value = preferences.read("volume", .65);
function displayVolume() { $("volume-value").textContent = Math.round(volumeLevel() * 100) + "%"; }
$("volume").oninput = () => { displayVolume(); preferences.save("volume", volumeLevel()); };
const tempoSlider = $("tempo-bpm-slider");
// These are example speeds. Only an exact BPM match selects a preset.
const syncTempoPresets = (() => {
  const list = $("tempo-preset-list");
  const presets = [
    ["Largo", 50, "Very slow", "Rất chậm"],
    ["Adagio", 70, "Slow", "Chậm"],
    ["Andante", 90, "Walking pace", "Như đi bộ"],
    ["Moderato", 110, "Moderate", "Vừa phải"],
    ["Allegro", 140, "Fast, lively", "Nhanh, vui"],
    ["Presto", 180, "Very fast", "Rất nhanh"]
  ];
  const options = presets.map(([name, value]) => el("button", {
    type:"button", onclick:() => {
      setBpm(value);
      // Leave the list open for comparing tempos if the controls fit beside it.
      if ($("preset-panel").getBoundingClientRect().right >= $("tempo-controls").getBoundingClientRect().left) {
        closePresetPanel();
      }
    }
  }, el("b", {text:name, lang:"it"}), el("small"), el("strong", {text:value})));
  list.append(...options);
  let lastLanguage;
  return function sync() {
    const current = clampBpm(bpm.value);
    if (language !== lastLanguage) {
      const en = language === "en";
      presets.forEach(([name, value, english, vietnamese], i) => {
        const description = en ? english : vietnamese;
        options[i].querySelector("small").textContent = description;
        options[i].setAttribute("aria-label", name + ", " + value + " BPM, " + description);
      });
      lastLanguage = language;
    }
    presets.forEach(([, value], i) => {
      options[i].setAttribute("aria-pressed", String(value === current));
    });
  };
})();
// A number can be typed, stepped, or dragged in either mode.
function bindBpmInput(input, commit) {
  let before;
  input.addEventListener("focus", () => {
    before = input.value;
    input.select();
  });
  input.addEventListener("keydown", event => {
    if (event.key !== "Enter" && event.key !== "Escape") return;
    event.preventDefault();
    if (event.key === "Escape") {
      input.value = before;
      input.dispatchEvent(new Event("input"));
    }
    input.blur();
  });
  input.addEventListener("change", () => commit(input.value || before));
}
function randomBpm(current, high = 300) {
  const low = 30;
  if (high <= low) return low;
  if (current > high) return low + Math.floor(Math.random() * (high - low + 1));
  const choice = low + Math.floor(Math.random() * (high - low));
  return choice >= current ? choice + 1 : choice;
}
bindBpmInput(bpm, setBpm);
$("tempo-random").onclick = () => setBpm(randomBpm(clampBpm(bpm.value)));
tempoSlider.oninput = () => setBpm(tempoSlider.value);
bpm.addEventListener("input", syncBpmControls);

for (const setting of ["meter", "subdivision"]) {
  const select = $(setting);
  const group = $("tempo-" + setting + "-options").lastElementChild;
  for (const option of select.options) {
    const pick = () => {
      select.value = option.value;
      select.dispatchEvent(new Event("change", {bubbles:true}));
    };
    group.append(el("button", {type:"button", text:option.textContent, onclick:pick}));
  }
  const sync = () => [...group.children].forEach((button, index) =>
    button.setAttribute("aria-pressed", String(index === select.selectedIndex)));
  select.addEventListener("change", () => {
    sync();
    const value = Number(select.value) || select.value;
    if (speedConfig[setting] !== value) updateSpeedPlan({[setting]:value});
  });
  sync();
}

toolGuides.init();
initAccount();
initSpeedTrainer();
initPracticeTools();
initTuningLibrary();
earTrainer.init();
initPresets();
initTheory();
initSheetMusic();
studio.init();
displayVolume();
applyLanguage();
renderInstrument();
tempoAccents.highlight();
showPage();
restoreCloudUser();
setInterval(() => {
  if (timer === undefined) return;
  if (activePage === "settings" && settingsTab === "stats") studio.updateTime();
  if (activePage === "speed") updateSpeedClock();
}, 1000);
