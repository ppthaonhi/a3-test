"use strict";

// The original release used a generated login address, even when someone
// typed their email into the username box. Never show that internal address.
const internalAddress = email => /@accounts\.doome\.invalid$/i.test(email || "");
const loginEmail = user => internalAddress(user?.email) ? "" : user?.email || "";
const usableEmail = value => typeof value === "string" && !internalAddress(value) && /^[^@\s]+@[^@\s]+$/.test(value);

// Legacy sign-in addresses are aliases. The address the user actually typed
// can still be recovered from their own successful login or original name.
function profileEmail(user) {
  if (!user?.id) return "";
  return [user.new_email, loginEmail(user), preferences.read("original-email:" + user.id, ""),
    user.user_metadata?.email, user.user_metadata?.username,
    preferences.read("profile-space:" + user.id, "")].find(usableEmail) || "";
}
const accountCopy = (en, vi) => language === "en" ? en : vi;

function profileName(user) {
  if (!user) return null;
  const name = String(user.user_metadata?.username || user.email || "");
  return name.split("@")[0].trim().slice(0, 40) || "User";
}

function profileNamespace(user) {
  if (!user?.id) return "guest";
  // Keep the existing local songbook, recordings and history under their
  // original key. New accounts can share a display name without sharing data.
  const binding = "profile-space:" + user.id;
  const existing = preferences.read(binding, null);
  if (existing) return existing;
  const original = user.user_metadata?.username;
  if (internalAddress(user.email) && !user.user_metadata?.profile_renamed &&
      typeof original === "string" && original && original !== "guest" && !original.includes(":")) {
    preferences.save(binding, original);
    return original;
  }
  return "uid:" + user.id;
}

function initAccount() {
  Object.assign(translations, {
    "Tên người dùng":"Username", "Lưu thay đổi":"Save changes", "Đổi ảnh đại diện":"Change picture",
    "Gợi ý tên người dùng":"Suggest a username", "Đổi mật khẩu":"Change password",
    "Mật khẩu hiện tại":"Current password", "Mật khẩu mới":"New password",
    "Nhập lại mật khẩu mới":"Confirm new password",
    "Đang xác minh mật khẩu...":"Checking your password…",
    "Mật khẩu xác nhận không khớp.":"The new passwords don’t match.",
    "Mật khẩu đã được đổi thành công.":"Password changed.",
    "Mật khẩu hiện tại không đúng hoặc mật khẩu mới không hợp lệ.":"Check your current password and choose a valid new password.",
    "Không thể đổi mật khẩu. Vui lòng thử lại.":"Couldn’t change the password. Please try again."
  });
  for (const [button, input] of [["auth-random","auth-username"],["new-username-random","new-username"]]) {
    $(button).append($("greeting-random").querySelector("svg").cloneNode(true));
    $(button).onclick = () => {
      const field = $(input);
      field.value = drawGreetingName(field.value);
      field.dispatchEvent(new Event("input", {bubbles:true}));
      if (input === "new-username") commitUsername();
      field.focus({preventScroll:true});
      field.select();
    };
  }
  $("auth-switch").onclick = () => setAuthMode(authMode === "signup" ? "signin" : "signup");
  $("guest-continue").onclick = continueAsGuest;
  $("auth-form").onsubmit = submitAccount;
  $("new-username").oninput = event => previewUsername(event.target.value);
  $("new-username").onblur = commitUsername;
  $("new-username").onkeydown = event => {
    if (event.key !== "Escape" || event.isComposing) return;
    event.preventDefault();
    event.stopPropagation();
    previewUsername(account);
    event.target.value = account;
    event.target.blur();
  };
  $("username-change-form").onsubmit = event => {
    event.preventDefault();
    queueProfileSave(true);
  };
  $("username-change-form").oninput = () => { $("username-note").textContent = ""; };
}

// One draft drives the greeting, both account headings and the sidebar.
// The signed-in account and its storage namespace change only after a server reply.
let profileEdit = {owner:"", draft:null, queue:Promise.resolve()};
function displayUsername() {
  return account && profileEdit.owner === cloudSession?.user?.id ? profileEdit.draft || account : account;
}

function previewUsername(value) {
  clearTimeout(profileEdit.timer);
  const name = value.trim();
  profileEdit.draft = name === account && !profileEdit.saving ? null : name;
  $("username-note").textContent = "";
  $("greeting-announcement").removeAttribute("data-error");
  $("greeting-announcement").textContent = "";
  if (document.activeElement !== $("new-username")) $("new-username").value = name;
  if (usernameError(name)) return;
  $("profile-username").textContent = name;
  studio.updateUsername();
  if (document.activeElement !== greetingName) showGreetingName();
}

function commitUsername() {
  if (!account || profileEdit.draft === null) return;
  clearTimeout(profileEdit.timer);
  // Consecutive dice clicks and a blur followed by Save share one update.
  profileEdit.timer = setTimeout(() => queueProfileSave(false), 300);
}

function renderProfileFields() {
  const user = cloudSession?.user;
  const owner = user?.id || "";
  const editor = $("profile-editor");
  const changed = editor.dataset.owner !== owner;
  if (changed) {
    clearTimeout(profileEdit.timer);
    clearTimeout(profileEdit.notice);
    profileEdit = {owner, draft:null, queue:Promise.resolve()};
    $("username-save").disabled = false;
    $("greeting-announcement").removeAttribute("data-error");
    $("greeting-announcement").textContent = "";
    editor.dataset.owner = owner;
    $("password-change-form").reset();
  }
  if (changed || editor.dataset.language !== language) {
    editor.dataset.language = language;
    for (const id of ["avatar-note","username-note","password-note"]) $(id).textContent = "";
  }
  const email = profileEmail(user);
  const input = $("profile-email");
  if (changed || input.value === input.defaultValue) input.value = email;
  input.defaultValue = email;
  input.required = !!loginEmail(user);
  if (profileEdit.draft === null) $("new-username").value = account || "";
  $("profile-email-hint").textContent = user?.new_email
    ? accountCopy("Check your inbox to confirm the new email. Keep using your current login until then.",
      "Kiểm tra hộp thư để xác nhận email mới. Trong lúc chờ, vẫn dùng thông tin đăng nhập cũ.")
    : loginEmail(user) ? accountCopy("Use this email to sign in.", "Dùng email này để đăng nhập.")
    : email ? accountCopy("This is your original login. The email address is unverified.",
      "Đây là tên đăng nhập ban đầu. Địa chỉ email này chưa được xác nhận.")
    : accountCopy("Use your original username to sign in until you link an email.",
      "Dùng tên đăng nhập ban đầu cho đến khi liên kết email.");
}

function renderAccount() {
  renderProfileFields();
  renderHello();
  if (activePage === "settings") studio.refreshAccount();
  $("auth-area").hidden = Boolean(account);
  $("profile-editor").hidden = !account;
  $("auth-form").hidden = $("auth-switch").hidden = Boolean(account) || !cloudConfigured();
  $("profile-username").textContent = displayUsername() || "";
  $("account").classList.toggle("signed-in", Boolean(account));
  $("profile-preview").hidden = !avatarUrl;
  $("profile-preview").src = avatarUrl || "";
  $("profile-placeholder").hidden = Boolean(avatarUrl);

  const signup = authMode === "signup";
  playerProfile.renderSignup(signup && !account);
  $("auth-name-row").hidden = $("auth-name-label").hidden = $("auth-username").disabled = !signup;
  $("auth-email-label").textContent = signup ? "Email" : accountCopy("Email or original username", "Email hoặc tên đăng nhập ban đầu");
  $("auth-email").type = signup ? "email" : "text";
  $("auth-email").autocomplete = signup ? "email" : "username";
  $("auth-password").autocomplete = signup ? "new-password" : "current-password";
  $("auth-submit").textContent = tr(signup ? "Tạo tài khoản" : "Đăng nhập");
  $("account-title").textContent = account ? tr("Tài khoản") : $("auth-submit").textContent;
  $("auth-switch").textContent = tr(signup ? "Đã có tài khoản? Đăng nhập" : "Chưa có tài khoản? Tạo tài khoản");
  $("auth-note").textContent = !cloudConfigured()
    ? accountCopy("Online accounts are unavailable. You can still practise as a guest.", "Chưa thể kết nối tài khoản. Cậu vẫn có thể tập với chế độ khách.")
    : signup && !account ? accountCopy("Use your email to sign in. Your password needs at least 8 characters.",
      "Dùng email để đăng nhập. Mật khẩu cần ít nhất 8 ký tự.") : "";
}

function setAuthMode(mode) {
  authMode = mode;
  $("auth-password").value = "";
  if (mode === "signup" && !$("auth-email").value.includes("@")) $("auth-email").value = "";
  renderAccount();
}

function usernameError(name) {
  if (!name || name.length > 40 || /[\u0000-\u001F\u007F]/u.test(name)) {
    return accountCopy("Enter a username with 1 to 40 characters.", "Tên người dùng cần từ 1 đến 40 ký tự.");
  }
  if (name.includes("@")) return accountCopy("Choose a username without @. Enter your email separately.",
    "Chọn tên người dùng không chứa @ và điền email vào ô riêng.");
  return "";
}

function signInWithPassword(email, password) {
  return rawCloudRequest("/auth/v1/token?grant_type=password", {
    method:"POST", auth:false, body:{email, password}
  });
}

async function signInWithIdentifier(identifier, password) {
  if (identifier.includes("@") && !internalAddress(identifier)) {
    try {
      return await signInWithPassword(identifier, password);
    } catch (error) {
      // An old username may itself have looked like an email. Never retry
      // service, verification or rate-limit errors as another login type.
      if (error.code !== "invalid_credentials" || identifier.length > 40) throw error;
    }
  }
  return signInWithPassword(await usernameEmail(identifier), password);
}

function accountError(error) {
  if (error.status === 429) return accountCopy("Too many attempts. Please wait before trying again.", "Thử quá nhiều lần. Vui lòng chờ một chút rồi thử lại.");
  if (error.code === "email_not_confirmed") return accountCopy("Confirm your email before signing in.", "Xác nhận email trước khi đăng nhập.");
  if (error.code === "weak_password") return accountCopy("Choose a stronger password.", "Hãy chọn mật khẩu mạnh hơn.");
  if (error.code === "invalid_credentials" || /invalid login credentials/i.test(error.message)) {
    return accountCopy("Check your login and password.", "Kiểm tra lại thông tin đăng nhập và mật khẩu.");
  }
  if (/already|duplicate|unique|registered|exists/i.test(error.code + " " + error.message)) {
    return accountCopy("That username or email is already in use.", "Tên người dùng hoặc email này đã được sử dụng.");
  }
  return accountCopy("Couldn’t complete the request. Please try again.", "Chưa thể thực hiện yêu cầu. Cậu thử lại nhé.");
}

async function submitAccount(event) {
  event.preventDefault();
  const form = event.currentTarget, submit = $("auth-submit"), note = $("auth-note");
  if (!cloudConfigured() || submit.disabled) return;
  const signup = authMode === "signup";
  const username = $("auth-username").value.trim();
  const email = $("auth-email").value.trim();
  const password = $("auth-password").value;
  const answers = signup ? playerProfile.signupAnswers() : null;
  if (signup && usernameError(username)) { note.textContent = usernameError(username); return; }
  if (!email || internalAddress(email)) {
    note.textContent = accountCopy("Enter a valid email address.", "Nhập địa chỉ email hợp lệ."); return;
  }
  submit.disabled = true;
  note.textContent = "";
  try {
    const result = signup
      ? await rawCloudRequest("/auth/v1/signup", {method:"POST", auth:false, body:{email,password,data:{username,player_profile:answers}}})
      : await signInWithIdentifier(email,password);
    if (signup && !result?.access_token && (result?.id || result?.user?.id)) {
      // Only import this browser's guest practice for the account just created.
      preferences.save("pending-signup", {id:result.user?.id || result.id, answers});
      setAuthMode("signin");
      note.textContent = accountCopy("Check your inbox to confirm your email, then sign in.",
        "Kiểm tra hộp thư để xác nhận email, sau đó đăng nhập.");
      return;
    }
    if (!result?.access_token || !result?.user?.id) throw new Error("no-session");
    if (internalAddress(result.user.email) && usableEmail(email)) {
      preferences.save("original-email:" + result.user.id, email);
    }
    const pending = preferences.read("pending-signup",null);
    const confirmed = (pending?.id || pending) === result.user.id;
    persistCloudSession(result);
    playerProfile.seed(answers || (confirmed && pending.answers) || result.user.user_metadata?.player_profile);
    form.reset();
    await restoreCloudProgress();
    if (cloudSession?.user?.id !== result.user.id) return;
    if (signup || confirmed) {
      migrateGuestProgressToAccount();
      if (confirmed) preferences.save("pending-signup", null);
    }
    const continuation=songLearn.acceptTrial();
    renderAccount();
    if (continuation) location.hash = "#/learn";
    else if (activePage === "settings") studio.afterAuth();
    else location.hash = "#/learn";
  } catch (error) {
    note.textContent = accountError(error);
  } finally {
    submit.disabled = false;
  }
}

function profileSaveError(message) {
  $("username-note").textContent = message;
  if (activePage !== "settings" && activePage !== "account") {
    const notice = $("greeting-announcement");
    notice.textContent = message;
    notice.dataset.error = "true";
    clearTimeout(profileEdit.notice);
    profileEdit.notice = setTimeout(() => notice.removeAttribute("data-error"), 4500);
  }
}

function queueProfileSave(explicit) {
  const edit = profileEdit;
  if (!edit.owner || !cloudSession?.access_token) return;
  clearTimeout(edit.timer);
  const username = $("new-username").value.trim();
  const email = explicit ? $("profile-email").value.trim() : "";
  // Serialize edits so a slower request can never overwrite the last choice.
  edit.queue = edit.queue.then(async () => {
    if (edit !== profileEdit) return;
    const user = cloudSession?.user;
    if (user?.id !== edit.owner) return;
    const note = $("username-note");
    const invalid = usernameError(username);
    if (invalid || internalAddress(email)) {
      edit.draft = null;
      renderAccount();
      profileSaveError(invalid || accountCopy("Enter a valid email address.", "Nhập địa chỉ email hợp lệ."));
      return;
    }
    const body = {};
    if (username !== profileName(user)) {
      body.data = {username};
      if (internalAddress(user.email)) body.data.profile_renamed = true;
    }
    // Automatic username saves never change the sign-in address, including
    // when an old account has a prefilled but unconfirmed email.
    if (email && email.toLowerCase() !== profileEmail(user).toLowerCase()) body.email = email;
    if (!body.data && !body.email) {
      if (explicit && !note.textContent) note.textContent = accountCopy("No changes to save.", "Không có thay đổi để lưu.");
      return;
    }
    edit.saving = true;
    if (explicit) $("username-save").disabled = true;
    note.textContent = accountCopy("Saving…", "Đang lưu…");
    try {
      const updated = await cloudRequest("/auth/v1/user", {method:"PUT", body});
      if (edit !== profileEdit || cloudSession?.user?.id !== user.id) return;
      if (updated?.id !== user.id || (body.data && updated.user_metadata?.username !== username)) throw new Error("profile-not-saved");
      persistCloudSession({...cloudSession, user:updated});
      if (edit.draft === username) edit.draft = null;
      if (body.email && $("profile-email").value.trim() === email) $("profile-email").value = profileEmail(updated);
      renderAccount();
      if (edit.draft !== null) return;
      note.textContent = body.email && loginEmail(updated).toLowerCase() !== email.toLowerCase()
        ? accountCopy("Check your inbox to confirm the new email.", "Kiểm tra hộp thư để xác nhận email mới.")
        : body.email ? accountCopy("Changes saved.", "Đã lưu thay đổi.")
        : accountCopy("Username saved.", "Đã lưu tên người dùng.");
    } catch (error) {
      if (edit !== profileEdit || cloudSession?.user?.id !== user.id) return;
      if (edit.draft === username) {
        edit.draft = null;
        renderAccount();
        $("new-username").value = username;
      }
      profileSaveError(accountError(error));
    } finally {
      edit.saving = false;
      if (edit === profileEdit) $("username-save").disabled = false;
    }
  });
}
