"use strict";

// Quarter-note meters keep their original numeric values in saved settings and links.
// In /8 meters the numbered pulses (and the BPM) count eighth notes.
const tempoAccents = (() => {
  const tempoMeters = {
    2: [1], 3: [1], 4: [1, 3], 5: [1, 4], 6: [1, 4], 7: [1, 5],
    "6/8": [1, 4], "7/8": [1, 4, 6]
  };
  // Speed Trainer can count between one and twelve quarter notes per bar.
  const defaults = {
    ...tempoMeters, 1:[1], 8:[1,5], 9:[1,4,7], 10:[1,4,6,9], 11:[1,4,7,10], 12:[1,4,7,10]
  };
  const quarter = [["1/4", "Nốt đen"], ["1/8", "Móc đơn"], ["1/8T", "Liên ba"], ["1/16", "Móc kép"]];
  const eighth = [["1/8", "Móc đơn"], ["1/16", "Móc kép"], ["1/16T", "Liên ba móc kép"], ["1/32", "Móc ba"]];
  const meter = () => $("meter").value;
  const count = (key = meter()) => parseInt(key, 10);
  const signature = (key = meter()) => String(key).includes("/") ? key : key + "/4";
  const divisions = key => signature(key).endsWith("/8") ? eighth : quarter;
  const storeKey = key => "beat-accents:" + signature(key);
  const beats = document.getElementById("beats");
  const resetButton = document.querySelector("#tempo-accents .accent-reset");
  // The switch controls editing. Automatic playback never overwrites the saved pattern.
  const patterns = {};
  function pattern(key) {
    if (!patterns[key]) {
      const saved = preferences.read(storeKey(key), null);
      patterns[key] = validPattern(key, saved) ? saved : defaults[key];
    }
    return patterns[key];
  }
  const accented = (beat, key = meter()) => (opt.accent ? pattern(key) : defaults[key]).includes(beat);

  function validPattern(key, values) {
    return Array.isArray(values) && values.length <= count(key) &&
      values.every((n, i) => Number.isInteger(n) && n >= 1 && n <= count(key) && (!i || values[i-1] < n));
  }
  function save(values, key = meter()) {
    stopClickPreview();
    if (values.join() === defaults[key].join()) forget(storeKey(key));
    else preferences.save(storeKey(key), values);
    patterns[key] = values;
  }
  function reset(key) {
    if (!opt.accent) return;
    save(defaults[key], key);
    render();
  }
  function toggle(beat, key) {
    if (!opt.accent) return;
    const values = pattern(key);
    save(values.includes(beat) ? values.filter(n => n !== beat) : [...values, beat].sort((a,b) => a-b), key);
    render();
    // A tap auditions the new sound only while stopped. Live edits never add a click.
    if (timer === undefined && volumeLevel() && opt.clickLevel) {
      soundContext();
      metroTick(true, accented(beat, key), volumeLevel() * opt.clickLevel);
    }
  }
  function highlight(position = -1, row = beats) {
    [...row.children].forEach((button, i) => button.classList.toggle("active", i === position));
  }
  function renderRow(key, row, resetControl) {
    const numbers = defaults[key].join(", ");
    const en = language === "en", automatic = !opt.accent;
    const lockedHint = en ? "Turn on Beat accents in Tempo settings to edit." : "Bật Nhấn phách trong cài đặt Tempo để chỉnh.";
    if (row.dataset.meter !== String(key)) {
      row.dataset.meter = key;
      row.replaceChildren(...Array.from({length:count(key)}, (_, i) =>
        el("button", {type:"button", class:"beat", text:i+1, onclick:() => toggle(i+1, key)})));
    }
    [...row.children].forEach((button, i) => {
      button.disabled = automatic;
      button.setAttribute("aria-pressed", String(accented(i+1, key)));
      const label = automatic ? (en ? "Beat " : "Phách ") : (en ? "Accent beat " : "Nhấn phách ");
      button.title = automatic ? lockedHint : label + (i+1);
      button.setAttribute("aria-label", label + (i+1));
    });
    const resetLabel = automatic ? (en ? "Auto " : "Tự động ") : (en ? "Default " : "Mặc định ");
    resetControl.classList.toggle("automatic", automatic);
    resetControl.title = automatic ? lockedHint :
      (en ? "Restore default accents for " : "Khôi phục phách nhấn mặc định cho nhịp ") + signature(key) + " (" + numbers + ")";
    resetControl.setAttribute("aria-label", automatic ? resetLabel + numbers + ". " + lockedHint : resetControl.title);
    resetControl.disabled = automatic || pattern(key).join() === defaults[key].join();
    resetControl.querySelector("span").textContent = resetLabel + numbers;
  }
  function renderDivision(key, unit, group) {
    unit.textContent = divisions(key) === eighth ? (language === "en" ? " · eighth note" : " · nốt móc đơn") : "";
    group.querySelectorAll("button").forEach((button, i) => {
      const [value, name] = divisions(key)[i];
      button.textContent = value;
      button.title = tr(name);
      button.setAttribute("aria-label", button.title);
    });
  }
  function render() {
    $("accent-switch").setAttribute("aria-checked", String(opt.accent));
    renderRow(meter(), beats, resetButton);
    renderRow(speedConfig.meter, $("speed-beats"), $("speed-reset"));
    renderDivision(meter(), $("tempo-unit"), $("tempo-subdivision-options"));
    renderDivision(speedConfig.meter, $("speed-unit-note"), $("speed-subdivision-options"));
  }
  function changeMeter() {
    stopClickPreview();
    tick = 0;
    render();
    highlight();
  }
  function init() {
    Object.assign(translations, {
      "Nhấn phách":"Beat accents",
      "Tắt để dùng mẫu mặc định. Bật để tự chọn phách trên màn hình Tempo.":"Off uses the default pattern. Turn on to choose beats on the Tempo screen.",
      "Liên ba móc kép":"Sixteenth-note triplets", "Móc ba":"Thirty-second notes"
    });
    for (const key of Object.keys(tempoMeters)) {
      const name = signature(key), selected = key === "4";
      $("meter").add(new Option(name, key, selected, selected));
    }
    const last = preferences.read("meter", 4);
    if (Object.hasOwn(tempoMeters, last)) $("meter").value = String(last);
    $("meter").onchange = () => {
      preferences.save("meter", Number(meter()) || meter());
      changeMeter();
    };
    resetButton.onclick = () => reset(meter());
    $("speed-reset").onclick = () => reset(speedConfig.meter);
    $("accent-switch").onclick = () => {
      stopClickPreview();
      opt.accent = !opt.accent;
      preferences.save("options", opt);
      render();
    };
    changeMeter();
  }
  return {
    init, render, count, signature, accented, highlight, divisions, validPattern,
    defaultBeats: key => defaults[key].slice(),
    key: () => Number(meter()) || meter(),
    custom: () => !opt.accent || pattern(meter()).join() === defaults[meter()].join() ? null : pattern(meter()),
    apply: values => { save(values ?? defaults[meter()]); render(); }
  };
})();
