"use strict";

async function validateSheetImage(file) {
  if (!file.size || file.size > 15*1024*1024) return false;
  const bytes = new Uint8Array(await file.slice(0,12).arrayBuffer());
  const head = String.fromCharCode(...bytes);
  if (!(head.startsWith("\xff\xd8\xff") || head.startsWith("\x89PNG\r\n\x1a\n") ||
      (head.startsWith("RIFF") && head.slice(8) === "WEBP"))) return false;
  const sample = new Image();
  sample.src = URL.createObjectURL(file);
  try {
    await sample.decode();
    return sample.naturalWidth > 0 && sample.naturalHeight > 0;
  } catch { return false; }
  finally { URL.revokeObjectURL(sample.src); }
}

function initSheetMusic() {
  const validate = validateSheetImage;
  translations["Bản nhạc"] = "Music Sheet";
  const panel = $("sheet-panel"), toggle = $("sheet-toggle");
  const copy = (en, vi) => language === "vi" ? vi : en;
  const icon = path => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    const line = document.createElementNS(svg.namespaceURI,"path");
    line.setAttribute("d",path);
    svg.append(line);
    return svg;
  };
  function label(button, text) {
    button.title = text;
    button.setAttribute("aria-label", text);
  }
  const pane = el("div",{id:"sheet-pane"});
  const files = el("input",{type:"file",id:"sheet-files",accept:"image/jpeg,image/png,image/webp",multiple:"",hidden:""});
  const button = (id,path) => el("button",{type:"button",id},icon(path));
  const add = button("sheet-add","M12 16V3m-5 5 5-5 5 5M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5");
  const choose = el("button",{type:"button",id:"sheet-choose",class:"set-btn"});
  const help = el("span",{}), privacy = el("small",{});
  const cover = $("sheet-toggle").querySelector("svg").cloneNode(true);
  const direct = el("button",{type:"button",id:"sheet-direct",class:"sheet-secondary"});
  const directHint = el("small",{});
  const empty = el("div",{class:"sheet-empty"},cover,choose,privacy,direct,directHint,help);
  const title = el("h2",{id:"sheet-title"});
  const trash = button("sheet-delete","M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7");
  const closeButton = button("sheet-close","M6 6l12 12M18 6L6 18");
  closeButton.className = "studio-close";
  const cancel = el("button",{type:"button",class:"sheet-secondary"});
  const clear = el("button",{type:"button",class:"set-btn"});
  const question = el("strong",{id:"sheet-question"});
  const confirm = el("div",{class:"sheet-confirm",role:"group","aria-labelledby":question.id,hidden:""},question,cancel,clear);
  const scan = button("sheet-scan","M3 8V4h5m8 0h5v4m0 8v4h-5M8 20H3v-4M3 12h18");
  const scanText = el("span",{});
  scan.append(scanText);
  const header = el("header",{},title,scan,add,trash,closeButton);
  const instrument = el("select",{id:"sheet-instrument"},
    ...HS_ORDER.map(key=>new Option(HS_NAMES[key],key)));
  const instrumentLabel = el("span",{});
  const instrumentRow = el("label",{class:"sheet-instrument",hidden:""},instrumentLabel,instrument);
  const status = el("div",{class:"sheet-status",role:"status",hidden:""});
  const back = button("sheet-prev","m15 5-7 7 7 7");
  const next = button("sheet-next","m9 5 7 7-7 7");
  const number = el("span",{class:"sheet-number","aria-live":"polite"});
  const minus = button("sheet-minus","M5 12h14");
  const plus = button("sheet-plus","M5 12h14M12 5v14");
  const fit = el("button",{type:"button",id:"sheet-fit"});
  const expand = button("sheet-expand","M8 4H4v4m12-4h4v4M4 16v4h4m8 0h4v-4");
  const side = button("sheet-side","M3 4h18v16H3zM15 4v16M6 12h6m-3-3 3 3-3 3");
  const controls = el("div",{class:"sheet-controls"},back,number,next,el("i",{}),side,minus,fit,plus,expand);
  const image = el("img",{draggable:"false",alt:""});
  const viewport = el("div",{class:"sheet-viewport",tabindex:"0",role:"region"},image);
  pane.append(files,status,empty,viewport,controls);
  const importer = initSheetImport({panel,copy,validate,instrument,activePageFile:()=>pages[index]?.file});
  panel.append(header,instrumentRow,confirm,pane,importer.card);

  let pages = [], index = 0, scale = 100, url, owner, generation = 0;
  const user = () => cloudSession?.user?.id || "guest";
  const rightAligned = new Set();
  function position() {
    const right = rightAligned.has(activePage);
    panel.classList.toggle("sheet-right",right);
    label(side,right ? copy("Move to the left","Chuyển sang trái") : copy("Move to the right","Chuyển sang phải"));
  }
  const positionKey = () => "doome-sheet-page:" + owner;
  const active = token => generation === token && owner === user() && panel.open && !pane.hidden;
  function message(text) {
    status.textContent = text;
    status.hidden = !text;
  }

  // Each upload commits all its pages together, in selection order.
  async function access(mode, run) {
    const db = await new Promise((resolve,reject) => {
      const request = indexedDB.open("doome-music",1);
      request.onupgradeneeded = () => {
        const store = request.result.createObjectStore("pages",{keyPath:"id",autoIncrement:true});
        store.createIndex("owner","owner");
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise((resolve,reject) => {
        const tx = db.transaction("pages",mode);
        const request = run(tx.objectStore("pages"));
        tx.oncomplete = () => resolve(request?.result);
        tx.onabort = () => reject(tx.error);
      });
    } finally { db.close(); }
  }

  function releaseImage() {
    image.removeAttribute("src");
    if (url) URL.revokeObjectURL(url);
    url = null;
  }
  function zoom(value) {
    scale = Math.max(50,Math.min(300,value));
    image.style.width = scale + "%";
    fit.textContent = scale + "%";
    minus.disabled = scale === 50;
    plus.disabled = scale === 300;
  }
  function reading(wide) {
    panel.classList.toggle("is-reading",wide);
    expand.setAttribute("aria-pressed",String(wide));
    label(expand,wide ? copy("Shrink view","Thu gọn") : copy("Expand view","Mở rộng"));
  }
  function showPageAt(position) {
    releaseImage();
    index = Math.max(0,Math.min(position,pages.length-1));
    const page = pages[index];
    panel.classList.toggle("has-music",!!page);
    controls.hidden = viewport.hidden = scan.hidden = add.hidden = trash.hidden = !page;
    empty.hidden = !!page;
    try {
      if (page) localStorage.setItem(positionKey(),String(page.id));
      else localStorage.removeItem(positionKey());
    } catch {}
    if (!page) return reading(false);
    number.textContent = (index+1) + " / " + pages.length;
    back.disabled = index === 0;
    next.disabled = index === pages.length-1;
    image.alt = page.name;
    viewport.setAttribute("aria-label",page.name);
    url = URL.createObjectURL(page.file);
    image.src = url;
    viewport.scrollTo(0,0);
  }
  function busy(value) {
    pane.setAttribute("aria-busy",String(value));
    direct.disabled = choose.disabled = scan.disabled = add.disabled = trash.disabled = controls.inert = value;
  }
  async function refresh(token, preferred) {
    const id = owner;
    const result = await access("readonly",store => store.index("owner").getAll(id));
    if (!active(token)) return;
    pages = result;
    if (!preferred) {
      try { preferred = Number(localStorage.getItem(positionKey())); } catch {}
    }
    showPageAt(pages.findIndex(page => page.id === preferred));
  }
  function storageError() {
    message(copy("Can’t save pages here. Check browser storage and available space.",
      "Không lưu được bản nhạc. Hãy kiểm tra bộ nhớ và dung lượng trống của trình duyệt."));
  }
  async function open() {
    const token = ++generation;
    owner = user();
    const chords = toolForRoute(activePage) === "chords";
    instrumentRow.hidden = !chords;
    instrumentLabel.textContent = copy("Instrument","Chọn đàn");
    instrument.value = guitar;
    title.textContent = tr("Bản nhạc");
    cancel.textContent = copy("Cancel","Hủy");
    clear.textContent = copy("Delete","Xóa");
    question.textContent = copy("Delete this page?","Xóa trang này?");
    label(closeButton,copy("Close","Đóng"));
    label(trash,copy("Delete this page","Xóa trang này"));
    label(scan,chords ? copy("Scan chords","Quét hợp âm") : copy("Scan tempo and meter","Quét tốc độ và số chỉ nhịp"));
    scanText.textContent = copy("Scan","Quét");
    direct.textContent = chords ? copy("Scan chords","Quét hợp âm") : copy("Scan & apply","Quét và áp dụng");
    directHint.textContent = importer.hint();
    position();
    label(add,copy("Add pages","Thêm trang"));
    label(back,copy("Previous page","Trang trước"));
    label(next,copy("Next page","Trang sau"));
    label(minus,copy("Zoom out","Thu nhỏ"));
    label(plus,copy("Zoom in","Phóng to"));
    label(fit,copy("Fit to width","Vừa chiều rộng"));
    choose.textContent = copy("Upload Music Sheet","Tải bản nhạc lên");
    help.textContent = copy("JPG, PNG or WebP · Up to 15 MB per page","JPG, PNG hoặc WebP · Tối đa 15 MB mỗi trang");
    privacy.textContent = copy("Saved only in this browser","Chỉ lưu trong trình duyệt này");
    message("");
    reading(false);
    zoom(100);
    scan.hidden = trash.hidden = add.hidden = controls.hidden = viewport.hidden = empty.hidden = true;
    busy(true);
    try { await refresh(token); }
    catch {
      if (active(token)) {
        empty.hidden = false;
        storageError();
      }
    } finally { if (active(token)) busy(false); }
  }
  function close() {
    generation++;
    importer.reset();
    ask(false);
    releaseImage();
    pages = [];
    add.hidden = true;
    panel.classList.remove("has-music","is-reading","sheet-right");
    pane.classList.remove("is-dragging");
  }

  async function upload(list) {
    const token = generation, id = owner;
    if (!active(token) || choose.disabled || !list.length) return;
    busy(true);
    message(copy("Adding pages…","Đang thêm trang…"));
    try {
      for (const file of list) {
        const valid = await validate(file);
        if (!active(token)) return;
        if (!valid) {
          message(copy("No pages added. Choose valid JPG, PNG or WebP images up to 15 MB each.",
            "Chưa thêm trang nào. Hãy chọn ảnh JPG, PNG hoặc WebP hợp lệ, tối đa 15 MB mỗi ảnh."));
          return;
        }
      }
      const first = await access("readwrite",store => {
        const requests = list.map(file => store.add({owner:id,file,name:file.name}));
        return requests[0];
      });
      if (!active(token)) return;
      await refresh(token,first);
      if (active(token)) {
        message("");
        zoom(100);
        reading(false);
        importer.scanPage(list.length > 1);
      }
    } catch { if (active(token)) storageError(); }
    finally { if (active(token)) busy(false); }
  }
  async function remove() {
    const token = generation;
    if (!active(token) || !pages[index] || trash.disabled) return;
    const current = pages[index], neighbor = pages[index+1] || pages[index-1];
    busy(true);
    message("");
    try {
      await access("readwrite",store => store.delete(current.id));
      if (active(token)) await refresh(token,neighbor?.id);
    } catch { if (active(token)) storageError(); }
    finally { if (active(token)) busy(false); }
  }
  choose.onclick = add.onclick = () => files.click();
  files.onchange = () => {
    const list = Array.from(files.files);
    files.value = "";
    upload(list);
  };
  pane.ondragover = event => {
    event.preventDefault();
    if (!choose.disabled) pane.classList.add("is-dragging");
  };
  pane.ondragleave = event => {
    if (!pane.contains(event.relatedTarget)) pane.classList.remove("is-dragging");
  };
  pane.ondrop = event => {
    event.preventDefault();
    pane.classList.remove("is-dragging");
    upload(Array.from(event.dataTransfer.files));
  };
  back.onclick = () => showPageAt(index-1);
  next.onclick = () => showPageAt(index+1);
  viewport.onkeydown = event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    if (viewport.scrollWidth > viewport.clientWidth || controls.inert) return;
    event.preventDefault();
    (event.key === "ArrowLeft" ? back : next).click();
  };
  minus.onclick = () => zoom(scale-25);
  plus.onclick = () => zoom(scale+25);
  fit.onclick = () => zoom(100);
  expand.onclick = () => reading(!panel.classList.contains("is-reading"));
  side.onclick = () => {
    if (rightAligned.has(activePage)) rightAligned.delete(activePage);
    else rightAligned.add(activePage);
    position();
  };
  image.onerror = () => {
    if (url && image.src === url) message(copy("This page couldn’t be opened.","Không mở được trang này."));
  };
  function ask(show) {
    confirm.hidden = !show;
    pane.inert = add.inert = scan.inert = show;
    if (show) cancel.focus();
  }
  trash.onclick = () => ask(true);
  cancel.onclick = () => { ask(false); trash.focus(); };
  clear.onclick = () => { ask(false); remove(); };
  scan.onclick = () => { reading(false); importer.options(); };
  direct.onclick = importer.pick;
  toggle.onclick = () => {
    if (panel.open) return panel.close();
    $("preset-panel").close();
    panel.show();
    toggle.setAttribute("aria-expanded","true");
    open();
  };
  function escape() {
    if (!confirm.hidden) cancel.click();
    else if (!importer.card.hidden) importer.reset();
    else if (panel.classList.contains("is-reading")) reading(false);
    else {
      panel.close();
      toggle.focus({preventScroll:true});
    }
  }
  panel.onkeydown = event => {
    event.stopPropagation();
    if (event.key === "Escape" && !event.isComposing) { event.preventDefault(); escape(); }
  };
  document.addEventListener("keydown", event => {
    if (panel.open && event.key === "Escape" && !event.defaultPrevented) {
      event.preventDefault();
      escape();
    }
  });
  panel.addEventListener("close", () => {
    if (!panel.open) close();
    toggle.setAttribute("aria-expanded",String(panel.open));
  });
  document.addEventListener("focusin", event => {
    if (panel.open && !panel.contains(event.target) && !toggle.contains(event.target) &&
        event.target.closest("dialog, #preset-toggle, [data-tool-settings], [aria-haspopup=dialog], .tool-actions")) panel.close();
  });
}
